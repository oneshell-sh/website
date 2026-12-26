---
title: 'How osh JIT-compiles hot shell loops without LLVM'
description: 'Inside the osh bytecode VM, rkyv disk cache, pure-Rust Forge JIT, W^X page sealing, Miri Tree Borrows checks, and seven TLA+ state machines.'
pubDate: 2026-12-26
updatedDate: 2026-12-26
author: 'OneShell Team'
section: 'Engineering'
tags:
  - jit
  - compilers
  - rust
  - formal-verification
  - tla-plus
  - miri
ogImage: '/og/blog-inside-osh-tier2-jit-and-formal-verification.png'
ogImageAlt: 'OneShell Forge JIT architecture diagram with zero LLVM dependency and seven TLA+ specs'
tldr: 'OneShell runs cold scripts on a direct bytecode VM backed by a lazy rkyv cache (OSHB v10). Only hot loops and functions enter a pure-Rust Forge JIT with no LLVM runtime, and seven TLA+ models plus Miri Tree Borrows guard the unsafe boundaries.'
keyFacts:
  - 'Nine of 11 Rust crates forbid unsafe code; only osh-sys and osh-jit contain unsafe blocks.'
  - 'Loops enter Tier-2 at 32 backedge hits and functions at 16 call hits via osh-forge-ir 0.2.2.'
  - 'Seven TLA+ models, 20 negative-control mutants, and Miri Tree Borrows verify key invariants.'
featured: false
---

LLVM works poorly for short-lived shell scripts. Most scripts run once and finish in a few milliseconds. Paying tens of milliseconds to lower IR through LLVM slows down every prompt render and completion lookup, and it bloats the binary with a large runtime library.

OneShell (`osh`) avoids both costs. It pairs a dual-tier execution engine over one arena-backed high-level intermediate representation (HIR) with a pure-Rust code generator (`osh-forge-*` `0.2.2` from `oneshell-sh/forge`).

## Eleven crates, two unsafe boundaries

At commit `76befc1`, the workspace has 11 crates, 517 non-test `.rs` files, and 199,672 non-test lines (668 files and 255,601 lines including tests). `scripts/check-structure.sh` enforces a 750-line cap per `.rs` file and zero `.unwrap()` calls in production code. Nine of the 11 crates set `#![forbid(unsafe_code)]`.

| Layer | Crates | Role | Unsafe |
| --- | --- | --- | --- |
| Foundation | `osh-core`, `osh-hir`, `osh-pattern` | Strings, options, HIR arena, lazy `rkyv` archive, `regex` and `fancy-regex` | Forbidden |
| Frontend and state | `osh-parse`, `osh-state` | Unified Bourne-family lexer, dialect frontends, lifecycle-split state | Forbidden |
| Execution and UI | `osh-vm`, `osh-builtins`, `osh-zle`, `osh` | Tier-1 VM, 26 Zsh modules, line editor, CLI and disk cache | Forbidden |
| System and JIT | `osh-sys`, `osh-jit` | `OsWorld` 7-trait syscall boundary, `CodeArena`, Forge lowering, `OsrBridge` | Allowed |

`osh-sys` isolates POSIX syscalls, signals, `dlopen`, TZif and POSIX `TZ` parsing, and extended attributes behind the `OsWorld` supertrait (`FdIo`, `ProcessOps`, `SignalOps`, `FsOps`, `TtyOps`, `HostInfo`, and `NetOps`). `osh-jit` isolates executable memory and the native entry bridge.

## Cold path: bytecode VM and lazy rkyv cache

Cold code never builds static single assignment (SSA) form. Tier 1 (`crates/osh-vm/src/bytecode.rs`) compiles `HirUnit` in a single pass into statement-sized bytecode. It executes over reusable heap `CallFrame` values and a static PC-range `UnwindTable`.

File-backed scripts of 2,048 bytes or more are cached on disk in the `OSHB` v10 format using `rkyv` 0.8 lazy archives. Repeated `eval` batches join the cache after 2 hits. Each file starts with an 80-byte header that carries four fields:

- `BYTECODE_CACHE_VERSION = 10` to reject older formats.
- `BYTECODE_SCHEMA_HASH` (from `OSH_BYTECODE_SCHEMA_HASH` in `osh-vm/build.rs`), which hashes archived `osh-core` types, `osh-hir/src`, `../osh-parse/src` when present, `src/bytecode`, and the target ABI.
- A payload checksum to detect truncated or corrupted cache files.
- A 48-byte `FileStamp` to match the source file metadata.

`crates/osh/build.rs` fingerprints `Cargo.lock` separately. Version 10 stores local symbol tables inside each 16-byte-aligned `body_blob` (`LazyHirBody`). Because `LazyHirArchive` validates headers in place via `rkyv::access`, uncalled lazy functions are never hashed, bytechecked, or interned at startup. A function body deserializes only on its first call through `OnceLock`.

An earlier release build (12,006,408 bytes, 2 warmups, 15 runs p50 on a real `~/.zshrc`) shows the startup impact of the cache:

| Startup mode | p50 | Difference vs no cache |
| --- | ---: | ---: |
| Warm `rkyv` cache (`bc-v1`, 34 files, 2.06 MB) | 89.447 ms | 11.317 ms faster |
| No disk cache (`OSH_NO_CACHE=1`) | 100.764 ms | baseline |
| Cold `rkyv` cache (fresh `XDG_CACHE_HOME`) | 110.529 ms | 9.765 ms slower |
| `/usr/bin/zsh -ic exit` | 103.943 ms | host reference (max 694.297 ms) |

The same `rkyv` archive format also backs `zcompile` `.zwc` bundles required by Zsh's `A09zwc.ztst` suite.

## Hot path: Tier-2 OSR and six optimization passes

When a script runs long enough to matter, `osh` hands off hot code to `osh-jit`:

- Hot loops enter via on-stack replacement (OSR) at 32 or more backedge hits. OSR switches execution from the bytecode VM to native code while the loop is still running.
- Hot functions compile at 16 or more call hits. Entries are keyed by `FunctionEntry::id` behind `FuncTable::epoch()` invalidation instead of `arc-swap`.

`osh-jit` lowers `HirUnit` into a compact SSA IR with unboxed `Int64`, `Float64`, `Bool`, `Status`, and `Bytes` operations. It also supports promoted local slots, array helpers, `TrimFast`, `IntToBytes`, `BytesConcat`, `SwitchBytes`, `GuardEpoch`, and `Safepoint`. Non-literal globs delegate directly to `osh_pattern::compile_pattern_bytes`.

Before native lowering, `osh-jit` runs six passes:

1. Constant folding
2. Dead code elimination (DCE)
3. Epoch guard hoisting
4. Dominator fact propagation
5. Global value numbering (GVN)
6. Pure loop-invariant code motion (LICM)

After those passes, `ForgeJitBackend` emits `osh-forge-ir` directly without `forge-opt`. It compiles machine code through `osh-forge-x86_64` or `osh-forge-aarch64` (`0.2.2`). Skipping both LLVM and `forge-opt` keeps compile latency low and keeps the Linux x86-64 binary near 13.1 MB. Pass `--no-jit` or set `OSH_NO_JIT=1` to disable the JIT during debugging.

## Small data shapes for fast subshells

Shell interpreters spend a large share of CPU time copying short strings, checking option flags, and cloning state for subshells. Three data layouts keep those costs low.

### `SmallBytes` (24 bytes)

`SmallBytes` has a compile-time asserted size of 24 bytes. It uses four private variants: inline storage up to 22 bytes, shared `Arc<[u8]>`, bit-packed 28-bit `Slice`, and cold `HugeSlice` above 256 MiB. Slices and trims adjust offsets without copying, and they preserve embedded NUL bytes.

### `OptionBits` (40 bytes, `Copy`)

`OptionBits([u64; 5])` packs 185 canonical Zsh options (words 0 to 2), 52 Bash `shopt` bits (word 3), and Bash `set -o` plus shared syntax flags (word 4). `ShellOptions` holds `bits`, `explicit`, `dialect`, and `emulation` with no heap allocation. `osh-parse` reads only a compact `SyntaxOptions` projection so parsing does not depend on runtime flags.

### Lifecycle-split `ShellState`

`CoreState` holds state that subshells copy on write: interner, scopes, options, aliases, functions, traps, private file descriptors, `path_table`, and RNG. `SessionState` holds process-level state: jobs, directory stack, history, `HistFileTracker`, module state, lazy `ZleState`, lazy `CompletionState`, and `RegexCache`.

## Single-threaded core and W^X page sealing

The shell core spawns zero background threads. External commands launch through `posix_spawn` or `clone(CLONE_VM | CLONE_VFORK)` with a guard-paged spawn stack. Pipelines fork single-threaded children.

For executable memory, `osh-jit` enforces W^X (a memory page is never writable and executable at the same time). `CodeArena` allocates 64 KiB `CodeChunk` slabs. On Linux, page 0 (shared GOT and helper veneers) stays `PROT_READ | PROT_EXEC`, and untouched tail pages start `PROT_NONE`. Each publish aligns `entry_off` to the OS page boundary, moves only new pages from `PROT_NONE` to `RW` to `RX`, and never remaps a published page back to writable. `JitFaultHook` lets tests inject budget and W^X failures.

Across the native boundary, `OsrBridge` stores `owned_slots_ptr: *mut SmallBytes` and `owned_slots_len: usize`. It derives that pointer once before entering machine code, which avoids aliasing violations on inline `FastSlice` pointers under Tree Borrows and Stacked Borrows.

## Seven TLA+ models, twenty mutants, and Miri

Subtle shell bugs hide in signals, job control, file descriptors, history sync, and deoptimization. OneShell checks seven state machines in TLA+ with `everystate`:

| Model | Invariant checked |
| --- | --- |
| `HistFileSync` | Concurrent shells append and reload history without losing entries |
| `FgJobControl` | Terminal foreground ownership returns cleanly after jobs stop or exit |
| `OsrDeoptBridge` | Deoptimization transfers live slots back to Tier 1 without corruption |
| `ZleFdWatchFairness` | `zle -F` file-descriptor watchers stay responsive without starvation |
| `PipeAboveStdio` | Internal shell file descriptors stay above stdio slots 0, 1, and 2 |
| `FdTableLifecycle` | Redirect save and restore never leaks or closes active descriptors |
| `JitCodeArenaLifecycle` | Arena pages transition strictly from `PROT_NONE` to `RW` to `RX` |

Twenty negative-control mutants prove the models reject real bugs. All seven models also check live Rust execution traces through `everystate conform`. Miri runs Tree Borrows checks across `osh-core`, `osh-hir`, `osh-zle`, and `osh-jit` with zero undefined behavior.

Read [docs/architecture.md](https://github.com/oneshell-sh/osh/blob/main/docs/architecture.md) and [docs/ir-spec.md](https://github.com/oneshell-sh/osh/blob/main/docs/ir-spec.md) for the full diagrams and crate contracts. You can also check [the stable benchmarks](/benchmarks) or read about [the experimental Blood rewrite](/blog/rewriting-oneshell-in-blood).
