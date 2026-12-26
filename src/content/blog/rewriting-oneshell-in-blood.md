---
title: 'We had a fast shell in Rust. Then we rewrote it in Blood.'
description: 'A clean-room rewrite of osh in Blood v0.0.23 with typed effects, a 7.85 MiB binary, a pure-Blood x86-64 OSR JIT, benchmarks, and alpha limits.'
pubDate: 2026-12-26
updatedDate: 2026-12-26
author: 'OneShell Team'
section: 'Experiments'
tags:
  - blood
  - compilers
  - jit
  - formal-verification
  - shell
  - alpha
ogImage: '/og/blog-rewriting-oneshell-in-blood.png'
ogImageAlt: 'OneShell Blood Edition v0.1.0-alpha.2 benchmark card vs Rust osh 0.1.2'
tldr: 'osh-blood is an experimental rewrite of OneShell in Blood v0.0.23 that ships a 7.85 MiB binary with typed effects and a pure-Blood x86-64 OSR JIT. It beats Rust osh 0.1.2 on all nine x86-64 benchmarks under the performance governor, but it remains an alpha experiment.'
keyFacts:
  - 'The LTO release binary is 7.85 MiB across 6 Blood packages, 386 production files, and 150,585 lines.'
  - 'It passes 1,108 of 1,108 unit tests, 86 of 86 Bash 5.3 tests, and 1,454 of 1,454 executed Zsh diff cases.'
  - 'Do not set it as your login shell; ARM64 JIT falls back to Tier-1 VM and Rust osh v0.1.3 stays recommended.'
featured: false
---

OneShell (`osh`) in Rust already passes the Zsh 5.9.3 differential suite and GNU Bash 5.3 suite with a 13.1 MB binary and no LLVM runtime. Rewriting a 200k-line Rust shell in a young systems language only makes sense if you want to test language design on hard POSIX rules.

We built `osh-blood` (`v0.1.0-alpha.2`) in [Blood](https://blood-lang.org) `v0.0.23` to test three ideas on real software: typed effects, enum-based runtime decoupling, and a pure-language on-stack replacement (OSR) JIT. It targets the same dotfiles and multicall shims as Rust `osh`.

## How the architecture changed from Rust

The rewrite spans 6 Blood packages (`osh`, `osh.sys`, `osh.jit`, `osh.zle`, `osh.runtime`, and `osh-cli`), with 386 production files and 150,585 production lines (plus 194 test files and 47,072 test lines). `scripts/check-parity-gate.sh` keeps every `.blood` file under 720 lines and blocks `.unwrap(` in production code. The release binary builds with `--lto full`, embeds Blood's pure `pkg/regex`, links no LLVM runtime, and measures 7.85 MiB.

| Concern | Rust `osh` (`v0.1.3`) | Blood `osh-blood` (`v0.1.0-alpha.2`) |
| --- | --- | --- |
| Binary-safe strings | `SmallBytes` (24-byte enum) | `osh.core.ByteStr` over `std.bytes.Bytes` |
| OS capability boundary | 7-trait `OsWorld` and `MockWorld` | Typed effects (`FdIo`, `ProcessOps`, `FsOps`, `SignalOps`, `JobCtlOps`, `TtyOps`, `ShellExtOps`) |
| Unsafe and C isolation | `osh-sys` and `osh-jit` | `osh/sys/osh_sys.c` and `osh/jit/osh_jit.c` only |
| Builtin dispatch seam | `&mut dyn EvalHost<W>` callbacks | `BuiltinKind` and `BuiltinOutcome` enums |
| Tier-2 JIT backend | `osh-forge-*` crates (0.2.2) | Pure-Blood MIR, `osh/jit/x64.blood`, and `osh/jit/arm64.blood` |
| Built-in Zsh modules | 26 modules | 36 modules |
| Formal verification | 7 TLA+ specs (20 mutants) | 5 TLA+ specs (11 mutants), 8 `Spec.conform` suites (23 mutants) |

Two constraints drove those differences. First, Blood `0.0.23` cannot self-handle recursive or effect-polymorphic `provide { ... }` blocks inside library layers (`anomalyco/blood#5465`). Because of that limit, `provide { ... }` lives only in `app/`, `osh/sys/` test mocks, and `*_tests.blood`. Library code declares `needs { ... }` effects and receives live or mock handlers from the boundary.

Second, Rust `osh-builtins` keeps a narrow `EvalHost` callback seam into `osh-vm`. In `osh-blood`, builtins return `BuiltinOutcome` enum values instead, which removes the `builtins -> vm` dependency edge completely.

## Pure-Blood Tier-2 OSR JIT

`osh/jit/lower_hir.blood` lowers `Stmt.While` and `Stmt.ForArith` loops into a compact SSA mid-level IR (MIR). It supports `until`, `if`, `elif`, `else`, `&&`, `||`, `break`, `continue`, pure-arithmetic function inlining, and string-slice `case` loops. Bitmasks (`read_mask`, `write_mask`, and `cond_write_mask`) track up to 64 slots.

Four optimization passes run before code generation:

1. Loop-invariant slot hoisting into block 0
2. Constant folding with wrapping overflow
3. Copy propagation with redundant `LoadSlot` removal
4. Dead code elimination that keeps `StoreSlot`, `DivMod`, and `Safepoint`

On x86-64, `osh/jit/x64.blood` and `codegen_x64.blood` emit machine code directly in Blood. They promote up to 6 loop slots into `r15`, `r8`, `r9`, `r10`, `rsi`, and `rdi` and track dirty slots in `rbx`. Loop headers poll `pending_sig_ptr`, and `idiv` paths guard against divide-by-zero and `INT64_MIN / -1`.

Memory sealing keeps executable pages non-writable. On Linux, `CodeArena` moves new pages from `PROT_NONE` to `RW` to `RX` with `0xCC` trap padding. On macOS, it uses `MAP_JIT` with `pthread_jit_write_protect_np` and `sys_icache_invalidate`. Loops enter native code at `OSR_THRESHOLD = 32` unless `OSH_NO_JIT=1`, `xtrace`, `verbose`, `noexec`, `allexport`, or active traps turn OSR off.

## Benchmarks against Rust osh 0.1.2

> **Governor difference.** These numbers come from a separate Linux x86-64 run with the **performance** CPU governor (median of 9 interleaved runs via `scripts/bench-vs-rust.py`, identical stdout). Do not compare raw milliseconds here directly against the stable Rust `v0.1.1` **powersave** suite on [the main benchmark page](/benchmarks).

| Workload | `osh-blood` | Rust `0.1.2` | vs Rust | vs Native |
| --- | ---: | ---: | ---: | ---: |
| Zsh 50k function calls | 1.59 ms | 2.17 ms | 1.36x | 129x |
| Oh My Zsh startup | 18.5 ms | 20.6 ms | 1.11x | 1.33x |
| Bash 200k arithmetic loop | 1.65 ms | 2.37 ms | 1.44x | 147x |
| Bash `bash-completion` load | 2.55 ms | 3.66 ms | 1.43x | 2.14x |
| Dash glob and trim (20k) | 1.13 ms | 2.14 ms | 1.90x | 22x |
| POSIX startup (50 runs of `-c ':'`) | 32.7 ms | 46.7 ms | 1.43x | Not measured |

Explore all nine dialect workloads and interactive comparisons on [the Blood Edition page](/blood).

## Parity and formal checks

We verified the `./osh-blood-release` binary across static checks, shell suites, PTY regressions, and formal models:

| Layer | Result | Details |
| --- | --- | --- |
| Build and unit tests | 1,108 of 1,108 pass | `blood check` and `blood lint` report 0 errors and 0 warnings |
| POSIX and Bash suites | 65 of 65 POSIX, 33 of 33 Rust POSIX, 86 of 86 Bash 5.3 | POSIX runs pass with JIT on and off; Bash has 0 differing lines |
| Zsh and PTY suites | 1,454 of 1,454 Zsh diff, 60 of 65 `Test/ztst.zsh`, 4 of 4 PTY | 384 env skips, 1 privileged skip, 4 tracked Zsh files; `zle`, `jobctl`, `autosuggest`, and `atuin` pass |
| Formal checks | 5 TLA+ specs, 8 `Spec.conform` suites | 11 `everystate` mutants, 23 `verify.breaks` mutants, 11 property tests, and 3-way JIT differential checks |

The four tracked upstream Zsh files are `A05execution.ztst`, `D03procsubst.ztst`, `D04parameter.ztst`, and `E03posix.ztst`.

## Honest alpha limits

Do not set `osh-blood` as your default login shell yet. Three limits remain open in `v0.1.0-alpha.2`:

1. **ARM64 JIT is unverified on hardware.** `osh/jit/arm64.blood` and `codegen_arm64.blood` encodings are disassembled with `llvm-mc -triple=aarch64 -disassemble`, but non-x86-64 hosts currently fall back to the Tier-1 VM via `JitRuntime.arch_supported()`.
2. **OSR coverage is narrower than Rust `osh`.** String, glob, and array hot loops still have room to lower into Tier-2 MIR.
3. **Interactive polish lags behind stable `osh`.** Rust `osh v0.1.3` remains the recommended shell for daily terminal work.

Test Blood Edition in isolation without touching an existing Rust `osh` install:

```sh
curl -fsSL https://oneshell.sh/install.sh | bash -s -- --blood
~/.local/opt/osh-blood/bin/osh zsh
```

Prebuilt archives cover Linux x86-64, Linux ARM64, and macOS Apple Silicon (there is no Intel Mac archive). Read [the Blood install notes](/docs#blood-edition), visit [the Blood Edition page](/blood), or inspect the [osh-blood repository](https://github.com/oneshell-sh/osh-blood).
