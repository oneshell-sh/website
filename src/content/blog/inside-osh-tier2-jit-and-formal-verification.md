---
title: 'How osh JIT-compiles hot shell loops without LLVM'
description: 'Inside the dual-tier VM and Forge JIT compiler in osh, 24-byte SmallBytes, rkyv bytecode cache, W^X page sealing, Miri Tree Borrows, and seven TLA+ models.'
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
tldr: 'Cold shell scripts should never pay SSA compilation latency. OneShell executes cold code on a direct HIR bytecode VM cached on disk with rkyv (OSHB v10), tiers hot loops at 32 backedges and hot functions at 16 calls into a pure-Rust Forge JIT with no LLVM runtime, confines unsafe code to 2 of 11 crates, and verifies 7 TLA+ state machines with 20 mutants and Miri Tree Borrows.'
keyFacts:
  - 'Workspace: 11 Rust crates (517 non-test .rs files, 199,672 non-test lines at commit 76befc1). Nine of 11 enforce #![forbid(unsafe_code)].'
  - 'Tier-2 thresholds: loops enter osh-jit at 32+ backedges and functions at 16+ calls. Lowering emits osh-forge-ir (0.2.2) directly without forge-opt.'
  - 'Compact data shapes: 24-byte binary-safe SmallBytes and 40-byte OptionBits (two fields inside Copy ShellOptions) covering 185 Zsh options and 52 Bash shopt bits.'
  - 'Verification: 7 TLA+ models, 20 negative-control mutants via everystate, live Rust trace conformance, and Miri Tree Borrows checks.'
featured: false
---

Compiling shell scripts with LLVM fails for the exact reason shell startup matters. Short scripts execute once and exit in a few milliseconds. Paying tens of milliseconds to lower IR through LLVM makes every prompt render and completion lookup slower, and bundles a large runtime library into the binary.

OneShell (`osh`) avoids both costs with a dual-tier execution engine over a single arena-backed HIR, paired with a pure-Rust backend (`osh-forge-*` `0.2.2` published from `oneshell-sh/forge`).

## Eleven crates in a lower-triangular DAG

The workspace at commit `76befc1` contains 11 crates, 517 non-test `.rs` files, and 199,672 non-test lines (668 total `.rs` files and 255,601 total lines). `scripts/check-structure.sh` enforces a 750-line cap per `.rs` file, zero `.unwrap()` calls in non-test production code, and `#![forbid(unsafe_code)]` on 9 of the 11 crates.

Only two crates contain `unsafe`:

- `osh-sys`: unsafe boundary #1, wrapping POSIX syscalls, signals, `dlopen`, TZif/POSIX `TZ` parsing, and xattr behind the 7-trait `OsWorld` supertrait (`FdIo`, `ProcessOps`, `SignalOps`, `FsOps`, `TtyOps`, `HostInfo`, `NetOps`).
- `osh-jit`: unsafe boundary #2, managing the page-sealed `CodeArena`, Forge lowering, and the `OsrBridge` pointer table.

Between them sit pure-safe crates with strict single ownership: `osh-core` (strings, options, IDs), `osh-hir` (arena tree and lazy `rkyv` archive), `osh-pattern` (the sole owner of `regex` and `fancy-regex`), `osh-parse` (unified Bourne-family lexer and dialect frontends), `osh-state` (lifecycle-split state), `osh-vm` (Tier-1 bytecode compiler and VM), `osh-builtins` (builtins and 26 Zsh modules), `osh-zle` (interactive line editor), and `osh` (thin CLI and disk cache).

## Cold path: direct HIR bytecode and the `rkyv` cache

Cold code never builds SSA. Tier 1 (`crates/osh-vm/src/bytecode.rs`) compiles `HirUnit` in a single pass into statement-sized bytecode and executes over reusable heap `CallFrame` values with a static PC-range `UnwindTable`.

File-backed scripts of 2,048 bytes or more (plus 2-hit admitted `eval` batches) are cached on disk in the `OSHB` v10 wire format using `rkyv` 0.8 lazy archives. An 80-byte header carries `BYTECODE_CACHE_VERSION = 10`, `BYTECODE_SCHEMA_HASH` (read from `OSH_BYTECODE_SCHEMA_HASH`, computed in `osh-vm/build.rs` over archived `osh-core` types, `osh-hir/src`, `../osh-parse/src` when present, `src/bytecode`, and target ABI), a payload checksum, and a 48-byte `FileStamp`. `Cargo.lock` is fingerprinted separately in `crates/osh/build.rs`.

Version 10 stores per-group local symbol tables inside the 16-byte-aligned `rkyv` `body_blob` (`LazyHirBody`). Uncalled lazy function symbols are never hashed, bytechecked, or interned at startup. `LazyHirArchive` validates headers in place via `rkyv::access` and deserializes a body only on its first call via `OnceLock`.

An earlier release build (`12,006,408` bytes, 2 warmups and 15 runs p50 on a real `~/.zshrc`) explains why `rkyv` earns its dependency slot:

| Startup arm | p50 | Difference vs no cache |
| --- | ---: | ---: |
| Warm `rkyv` cache (`bc-v1`, 34 files, 2.06 MB) | `89.447 ms` | `11.317 ms` faster |
| No disk cache (`OSH_NO_CACHE=1`) | `100.764 ms` | baseline |
| Cold `rkyv` cache (fresh `XDG_CACHE_HOME`) | `110.529 ms` | `9.765 ms` slower |
| `/usr/bin/zsh -ic exit` | `103.943 ms` | host reference (max `694.297 ms`) |

The same `rkyv` archive machinery backs `zcompile` `.zwc` bundles required by Zsh's `A09zwc.ztst` suite.

## Hot path: Tier-2 OSR and six optimization passes

When code heats up, `osh` hands off to `osh-jit`:

- Hot loops enter via on-stack replacement (OSR) at 32 or more backedge hits.
- Hot functions compile at 16 or more call hits, keyed by `FunctionEntry::id` behind `FuncTable::epoch()` invalidation (no `arc-swap`).

`osh-jit` lowers `HirUnit` into a compact SSA IR covering unboxed `Int64`, `Float64`, `Bool`, `Status`, and `Bytes` operations, promoted local slots, array helpers, `TrimFast`, `IntToBytes`, `BytesConcat`, `SwitchBytes`, `GuardEpoch`, and `Safepoint`. Non-literal globs inside JIT code delegate directly to `osh_pattern::compile_pattern_bytes`.

Before native lowering, `osh-jit` runs 6 passes:

1. Constant folding
2. Dead code elimination (DCE)
3. Epoch guard hoisting
4. Dominator fact propagation
5. Global value numbering (GVN)
6. Pure loop-invariant code motion (LICM)

After optimization, `ForgeJitBackend` emits `osh-forge-ir` directly without `forge-opt` and compiles native machine code through `osh-forge-x86_64` or `osh-forge-aarch64` (`0.2.2`). Skipping both LLVM and `forge-opt` keeps compile latency tiny and the Linux x86-64 release binary around 13.1 MB. If you want to disable the JIT for debugging, pass `--no-jit` or set `OSH_NO_JIT=1`.

## Data shapes that stay small

Shell interpreters spend most of their time copying short strings, checking option flags, and cloning state for subshells. Three data-shape choices in `osh-core` and `osh-state` keep hot paths tight:

- **`SmallBytes` (24 bytes, compile-time asserted).** A private 4-variant representation storing strings inline up to 22 bytes, shared `Arc<[u8]>`, bit-packed 28-bit `Slice`, and cold `HugeSlice` above 256 MiB. Slices and trims adjust offsets without copying and preserve embedded NUL bytes.
- **`OptionBits` (40 bytes, `Copy`) inside `ShellOptions`.** `OptionBits([u64; 5])` covers 185 canonical Zsh options (words `0..=2`), 52 Bash `shopt` bits (word `3`), and Bash `set -o` plus shared syntax flags (word `4`). `ShellOptions` holds `bits`, `explicit`, `dialect`, and `emulation` (no heap allocation). `osh-parse` sees only a compact `SyntaxOptions` projection so parsing never depends on runtime flags.
- **Lifecycle-split `ShellState`.** `CoreState` carries subshell copy-on-write state (interner, scopes, options, aliases, functions, traps, private FDs, `path_table`, RNG). `SessionState` carries process-level state (jobs, directory stack, history, `HistFileTracker`, module state, lazy `ZleState`, lazy `CompletionState`, and `RegexCache`).

## Single-threaded core, W^X sealing, and Tree Borrows

The shell core spawns zero background threads. External commands run via `posix_spawn` or `clone(CLONE_VM | CLONE_VFORK)` with a guard-paged spawn stack, and pipelines fork single-threaded children.

For JIT memory safety, `CodeArena` allocates 64 KiB `CodeChunk` slabs. On Linux, page 0 (shared GOT and helper veneers) stays permanently `PROT_READ | PROT_EXEC`, and untouched tail pages start `PROT_NONE`. Each publish aligns `entry_off` to the OS page boundary, moves only fresh pages from `PROT_NONE` to `RW` to `RX`, and never remaps a published page back to writable. `JitFaultHook` lets tests inject budget and W^X failures directly.

Across the native boundary, `OsrBridge` stores `owned_slots_ptr: *mut SmallBytes` and `owned_slots_len: usize` derived once before entering machine code. That avoids aliasing violations on inline `FastSlice` pointers under both Tree Borrows and Stacked Borrows.

## Seven TLA+ models, twenty mutants, and Miri

Shell edge cases hide in signals, job control, file descriptors, history syncing, and deoptimization. OneShell checks seven state machines with TLA+ via `everystate`:

- `HistFileSync`
- `FgJobControl`
- `OsrDeoptBridge`
- `ZleFdWatchFairness`
- `PipeAboveStdio`
- `FdTableLifecycle`
- `JitCodeArenaLifecycle`

Each spec is paired with negative-control mutants (20 total) that prove the model rejects real bugs. All 7 models also verify live Rust execution traces via `everystate conform`. On top of that, Miri Tree Borrows checks run across `osh-core`, `osh-hir`, `osh-zle`, and `osh-jit` with zero undefined behavior.

Read [docs/architecture.md](https://github.com/oneshell-sh/osh/blob/main/docs/architecture.md) and [docs/ir-spec.md](https://github.com/oneshell-sh/osh/blob/main/docs/ir-spec.md) for the full diagrams and crate contracts, or see the [stable benchmarks](/benchmarks) and the [Blood Edition rewrite](/blog/rewriting-oneshell-in-blood).
