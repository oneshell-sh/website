---
title: 'How osh JIT-compiles hot shell loops without LLVM'
description: 'How osh skips LLVM with a bytecode VM, lazy disk cache, pure-Rust JIT, W^X sealing, and TLA+ models.'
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
tldr: 'LLVM makes sense for servers that run for hours, not shell scripts that exit in two milliseconds. OneShell runs cold code on a bytecode VM with a lazy rkyv cache, promotes hot loops to a pure-Rust Forge JIT, and guards the unsafe edges with W^X sealing, Miri, and seven TLA+ models.'
keyFacts:
  - 'Nine of eleven Rust crates forbid unsafe code; only osh-sys and osh-jit cross the boundary.'
  - 'Loops enter Tier-2 via OSR at 32 backedge hits and functions compile at 16 calls without LLVM.'
  - 'W^X page sealing, Miri Tree Borrows checks, and seven TLA+ state machines guard the runtime.'
featured: false
---

LLVM is fantastic when a binary runs for hours. A shell script runs for two milliseconds and exits. Paying tens of milliseconds to lower IR through LLVM hurts every prompt render and drags a huge runtime into a tool that is supposed to feel instant.

So we skipped LLVM completely. OneShell (`osh`) runs two execution tiers over one arena-backed high-level IR (HIR), paired with a pure-Rust code generator (`osh-forge-*` `0.2.2` from `oneshell-sh/forge`).

## Two unsafe boundaries across eleven crates

Shell code is full of weird interactions with the OS, signals, and raw memory. Rather than scatter `unsafe` blocks across the workspace, nine of our eleven crates enforce `#![forbid(unsafe_code)]`. Only `osh-sys` and `osh-jit` are allowed to cross that line.

| Layer | Crates | Role | Unsafe |
| --- | --- | --- | --- |
| Foundation | `osh-core`, `osh-hir`, `osh-pattern` | Strings, options, HIR arena, lazy `rkyv` archive, `regex` and `fancy-regex` | Forbidden |
| Frontend and state | `osh-parse`, `osh-state` | Unified Bourne-family lexer, dialect frontends, lifecycle-split state | Forbidden |
| Execution and UI | `osh-vm`, `osh-builtins`, `osh-zle`, `osh` | Tier-1 VM, 26 Zsh modules, line editor, CLI and disk cache | Forbidden |
| System and JIT | `osh-sys`, `osh-jit` | `OsWorld` syscall boundary, `CodeArena`, Forge lowering, `OsrBridge` | Allowed |

`osh-sys` wraps POSIX syscalls, signals, `dlopen`, and timezone parsing behind an `OsWorld` trait so we can swap in a deterministic mock in tests. That is how we test foreground job control and signal handling without spawning a pile of real terminals. `osh-jit` owns executable memory and the native entry bridge, and nothing else touches either one.

## Cold scripts: bytecode and a disk cache that skips uncalled code

Cold scripts never even build SSA form. Tier 1 (`crates/osh-vm/src/bytecode.rs`) compiles `HirUnit` in a single pass into statement-sized bytecode and runs it over reusable heap `CallFrame` values.

File-backed scripts of 2,048 bytes or more get cached on disk in the `OSHB` v10 format using `rkyv` 0.8 lazy archives; repeated `eval` batches join after 2 hits. Four fields in the 80-byte header decide whether a cached file is still safe to trust:

- `BYTECODE_CACHE_VERSION = 10` to reject older formats immediately.
- `BYTECODE_SCHEMA_HASH` to catch any change in archived types, bytecode layout, or target ABI.
- A payload checksum to spot truncated or corrupted cache files.
- A 48-byte `FileStamp` matching the source file metadata.

`crates/osh/build.rs` fingerprints `Cargo.lock` separately. Here is the part that actually moved the startup needle: your `~/.zshrc` probably defines dozens of helper functions you never call in a given session. Earlier caches parsed or verified everything up front. Version 10 puts local symbol tables inside each 16-byte-aligned `body_blob` (`LazyHirBody`) and validates headers in place with `rkyv::access`. Uncalled functions are never hashed, bytechecked, or interned at startup. They deserialize on first call through `OnceLock`.

An earlier disk-cache benchmark (`bc-v1`, measured on a real `~/.zshrc` before we moved to the v10 lazy-body format) shows why we kept persistent caching around:

| Startup mode | p50 | Difference vs no cache |
| --- | ---: | ---: |
| Warm `rkyv` cache (`bc-v1`) | 89.4 ms | 11.3 ms faster |
| No disk cache (`OSH_NO_CACHE=1`) | 100.8 ms | baseline |
| Cold `rkyv` cache (fresh `XDG_CACHE_HOME`) | 110.5 ms | 9.8 ms slower |
| `/usr/bin/zsh -ic exit` | 103.9 ms | host reference |

Bonus: the exact same `rkyv` archive format backs `zcompile` `.zwc` bundles for Zsh's `A09zwc.ztst` suite.

## Hot loops: OSR without LLVM

If a script finishes quickly, the JIT never wakes up. Only hot loops (32 backedge hits) and hot functions (16 call hits) cross into `osh-jit`. Loops enter mid-iteration via on-stack replacement (OSR), switching straight from bytecode to native code without waiting for the loop to exit.

What kills shell loop performance is boring: boxing every integer and copying strings on every `${x#*/}` trim. So `osh-jit` lowers `HirUnit` into a compact SSA IR with unboxed integers, floats, booleans, and byte slices, plus direct epoch guards and safepoints. Non-literal globs hand off straight to `osh_pattern::compile_pattern_bytes`.

Before lowering, we run six straightforward passes: constant folding, dead code elimination, epoch guard hoisting, dominator fact propagation, global value numbering, and pure loop-invariant code motion.

Then `ForgeJitBackend` emits `osh-forge-ir` directly without `forge-opt`, compiling machine code via `osh-forge-x86_64` or `osh-forge-aarch64` (`0.2.2`). Skipping both LLVM and `forge-opt` keeps compile latency tiny and holds the Linux x86-64 binary near 13.1 MB. If you ever suspect a JIT bug, pass `--no-jit` or set `OSH_NO_JIT=1` to drop cleanly to Tier 1.

## Why subshells stay cheap

Interpreters spend most of their time copying short strings, checking option flags, and cloning state when a script runs `( ... )`. Three compact layouts keep that cheap:

- `SmallBytes` is locked at 24 bytes at compile time. Strings up to 22 bytes live inline; slices and trims adjust offsets without copying and keep embedded NUL bytes intact. Larger buffers use shared `Arc<[u8]>` or a cold `HugeSlice` path above 256 MiB.
- `OptionBits([u64; 5])` fits 185 Zsh options, 52 Bash `shopt` bits, and shared syntax flags into 40 `Copy` bytes with zero heap allocation. The parser only reads a compact `SyntaxOptions` view so parsing never depends on runtime flags.
- `ShellState` is split by lifecycle. When `( ... )` forks a subshell, why clone your entire history file and line editor? `CoreState` carries the copy-on-write execution state (scopes, options, aliases, functions, traps, private FDs), while `SessionState` stays at process level (jobs, directory stack, history, lazy ZLE, and completion caches).

## Zero background threads and W^X pages

Forking from a multithreaded process is asking for deadlocks. Our shell core spawns zero background threads. External commands launch through `posix_spawn` or `clone(CLONE_VM | CLONE_VFORK)` with a guard-paged spawn stack, and pipelines fork single-threaded children.

On the JIT side, `CodeArena` allocates 64 KiB `CodeChunk` slabs and enforces strict W^X: a memory page is never writable and executable at the same time. On Linux, page 0 (shared veneers) stays `PROT_READ | PROT_EXEC`, untouched tail pages start `PROT_NONE`, and each publish transitions only new pages from `PROT_NONE` to `RW` to `RX`. A published page is never remapped writable again. `JitFaultHook` lets tests inject budget and W^X failures on demand.

Crossing into machine code is also where aliasing bugs love to hide. `OsrBridge` derives `owned_slots_ptr: *mut SmallBytes` once before entering native code, avoiding aliasing violations on inline slice pointers under Tree Borrows and Stacked Borrows.

## TLA+ models for the bugs tests miss

Unit tests are great for happy paths. The ugly shell bugs hide in signals, job control, file descriptors, history sync, and deoptimization. We model seven state machines in TLA+ with `everystate`:

| Model | Invariant checked |
| --- | --- |
| `HistFileSync` | Concurrent shells append and reload history without losing entries |
| `FgJobControl` | Terminal foreground ownership returns cleanly after jobs stop or exit |
| `OsrDeoptBridge` | Deoptimization transfers live slots back to Tier 1 without corruption |
| `ZleFdWatchFairness` | `zle -F` file-descriptor watchers stay responsive without starvation |
| `PipeAboveStdio` | Internal shell file descriptors stay above stdio slots 0, 1, and 2 |
| `FdTableLifecycle` | Redirect save and restore never leaks or closes active descriptors |
| `JitCodeArenaLifecycle` | Arena pages transition strictly from `PROT_NONE` to `RW` to `RX` |

Each model is also run against deliberately broken variants that must fail the check, and live Rust traces are checked through `everystate conform`. Miri checks our core test suites (`osh-core`, `osh-hir`, `osh-zle`, and `osh-jit`) under Tree Borrows with no detected undefined behavior.

If you want the full diagrams and crate contracts, read [docs/architecture.md](https://github.com/oneshell-sh/osh/blob/main/docs/architecture.md) and [docs/ir-spec.md](https://github.com/oneshell-sh/osh/blob/main/docs/ir-spec.md). Or jump straight to [the benchmarks](/benchmarks) and [the experimental Blood rewrite](/blog/rewriting-oneshell-in-blood).
