---
title: 'We had a fast shell in Rust. Then we rewrote it in Blood.'
description: 'What happened when we rewrote osh in Blood v0.0.23: 7.85 MiB binary, typed effects, pure-Blood x86-64 OSR JIT, benchmarks vs Rust, and alpha boundaries.'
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
tldr: 'osh-blood (v0.1.0-alpha.2) is an experimental clean-room rewrite of OneShell in Blood v0.0.23. It builds into a 7.85 MiB LTO binary with zero LLVM runtime, replaces Rust trait callbacks with typed effects and enum dispatch, runs a pure-Blood x86-64 OSR JIT, and beats Rust osh 0.1.2 across all 9 x86-64 dialect workloads plus POSIX startup under performance governor. It is an alpha experiment, not a replacement for stable Rust osh v0.1.3.'
keyFacts:
  - 'Size and toolchain: 7.85 MiB binary (LTO full, no LLVM runtime), Blood v0.0.23, 6 packages, 386 production files, 150,585 production LOC.'
  - 'Peak vs Rust osh 0.1.2 (performance governor, Linux x86-64): 1.90x faster Dash glob & trim (1.13 ms vs 2.14 ms), 1.36x faster Zsh 50k calls (129x vs zsh 5.9.3), 1.43x faster startup.'
  - 'Parity: 1,108/1,108 unit tests, 65/65 POSIX diff, 86/86 GNU Bash 5.3, 1,454/1,454 executed Zsh 5.9.3 diff cases (384 env skips), 36 built-in Zsh modules.'
  - 'Alpha limits: do not use as a login shell. Tier-2 JIT executes on x86-64 only (ARM64 falls back to Tier-1 VM). Four upstream Zsh files remain tracked.'
featured: false
---

OneShell (`osh`) in Rust already passes the Zsh 5.9.3 differential suite and GNU Bash 5.3 suite with a 13.1 MB binary and no LLVM runtime. Rewriting a ~200k-line Rust shell in a young systems language sounds unnecessary until you want to stress-test typed effects, enum-based runtime decoupling, and a pure-language OSR JIT on a real program with ugly POSIX semantics.

That is what `osh-blood` (`v0.1.0-alpha.2`) is. It targets the same dotfiles and multicall shims as Rust `osh`, written in [Blood](https://blood-lang.org) `v0.0.23`.

## Rust vs Blood architectural mapping

The rewrite fits into 6 Blood packages (`osh`, `osh.sys`, `osh.jit`, `osh.zle`, `osh.runtime`, and `osh-cli`), totaling 386 production files and 150,585 production LOC (plus 194 test files and 47,072 test LOC). The largest `.blood` file is 720 lines, enforced by `scripts/check-parity-gate.sh` along with zero `.unwrap(` calls in production code.

| Concern | Rust `osh` (`v0.1.3`) | Blood `osh-blood` (`v0.1.0-alpha.2`) |
| --- | --- | --- |
| Binary-safe strings | `SmallBytes` (`24 B` enum) | `osh.core.ByteStr` wrapping `std.bytes.Bytes` |
| OS capability boundary | 7-trait `OsWorld` and `MockWorld` | Typed effects (`FdIo`, `ProcessOps`, `FsOps`, `SignalOps`, `JobCtlOps`, `TtyOps`, `ShellExtOps`) |
| Unsafe and C isolation | `osh-sys` and `osh-jit` | `osh/sys/osh_sys.c` and `osh/jit/osh_jit.c` only |
| Builtin dispatch seam | `&mut dyn EvalHost<W>` callbacks | `BuiltinKind` and `BuiltinOutcome` enums (no `builtins -> vm` edge) |
| Tier-2 JIT backend | `osh-forge-*` crates (`0.2.2`) | Pure-Blood MIR, `osh/jit/x64.blood`, and `osh/jit/arm64.blood` |
| Built-in Zsh modules | 26 modules | 36 modules |
| Formal verification | 7 TLA+ specs (`20` mutants) | 5 TLA+ specs (`11` mutants) plus 8 `pkg/verify` `Spec.conform` suites (`23` mutants) |

Two constraints shaped the Blood design:

- **Capability handler confinement.** Blood `0.0.23` cannot self-handle recursive or effect-polymorphic `provide { ... }` blocks inside library layers (`anomalyco/blood#5465`). As a result, `provide { ... }` lives only in `app/`, `osh/sys/` test mocks, and `*_tests.blood`. Library code declares `needs { ... }` effects and receives live or mock handlers from the boundary.
- **No `builtins -> vm` edge.** In Rust `osh`, `osh-builtins` still retains a narrow `EvalHost` callback seam into `osh-vm`. In `osh-blood`, builtins return `BuiltinOutcome` enum values and remove that edge completely.

The release binary uses `--lto full`, links zero LLVM runtime, embeds Blood's pure `pkg/regex` engine, and lands at `7.85 MiB`.

## Pure-Blood Tier-2 OSR JIT

`osh/jit/lower_hir.blood` lowers `Stmt.While` and `Stmt.ForArith` loops (including `until`, `if`/`elif`/`else`, `&&`/`||`, `break`, `continue`, pure-arithmetic function inlining, and string-slice `case` loops) into compact SSA MIR with `read_mask`, `write_mask`, and `cond_write_mask` tracking up to 64 slots.

Four optimization passes run before codegen: loop-invariant slot hoisting into block 0, constant folding with wrapping overflow, copy propagation with redundant `LoadSlot` elimination, and dead-code elimination preserving `StoreSlot`, `DivMod`, and `Safepoint`.

On x86-64, `osh/jit/x64.blood` and `codegen_x64.blood` emit machine code directly in Blood. They promote up to 6 loop slots into `r15`, `r8`, `r9`, `r10`, `rsi`, and `rdi`, track dirty slots in `rbx`, poll `pending_sig_ptr` at loop headers, and guard divide-by-zero and `INT64_MIN / -1` before `idiv`. On Linux, `CodeArena` transitions fresh pages from `PROT_NONE` to `RW` to `RX` with `0xCC` trap padding. On macOS, it uses `MAP_JIT` with `pthread_jit_write_protect_np` and `sys_icache_invalidate`.

Loops enter native code after `OSR_THRESHOLD = 32` hits unless `OSH_NO_JIT=1`, `xtrace`, `verbose`, `noexec`, `allexport`, or active traps disable it.

## Benchmarks vs Rust `osh 0.1.2`

Important methodological note: these numbers come from a separate run using Linux x86-64 with the **`performance`** governor (median of 9 interleaved runs, identical stdout, `scripts/bench-vs-rust.py`). Do **not** compare raw milliseconds here directly against the stable Rust `v0.1.1` **`powersave`** suite published on [the main benchmark cards](/benchmarks).

| Dialect | Workload | `osh-blood` | Rust `osh 0.1.2` | vs Rust | Native | vs Native |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Zsh | 50k function calls | `1.59 ms` | `2.17 ms` | `1.36x` | `204.2 ms` (`zsh 5.9.3`) | `129x` |
| Zsh | Syntax highlighting load | `3.03 ms` | `3.71 ms` | `1.22x` | `5.36 ms` (`zsh 5.9.3`) | `1.77x` |
| Zsh | Oh My Zsh startup | `18.5 ms` | `20.6 ms` | `1.11x` | `24.7 ms` (`zsh 5.9.3`) | `1.33x` |
| Bash | 200k arithmetic loop | `1.65 ms` | `2.37 ms` | `1.44x` | `242.4 ms` (`bash 5.3`) | `147x` |
| Bash | 50k function calls | `1.61 ms` | `2.44 ms` | `1.51x` | `142.9 ms` (`bash 5.3`) | `89x` |
| Bash | `bash-completion` | `2.55 ms` | `3.66 ms` | `1.43x` | `5.45 ms` (`bash 5.3`) | `2.14x` |
| Dash | 100k arithmetic loop | `1.24 ms` | `2.08 ms` | `1.68x` | `81.2 ms` (`dash`) | `66x` |
| Dash | 50k function calls | `1.12 ms` | `2.01 ms` | `1.80x` | `56.2 ms` (`dash`) | `50x` |
| Dash | Glob & trim (20k) | `1.13 ms` | `2.14 ms` | `1.90x` | `24.6 ms` (`dash`) | `22x` |
| POSIX | Startup (`50x -c ':'`) | `32.7 ms` | `46.7 ms` | `1.43x` | n/a | n/a |

## Verification and formal checks

On `./osh-blood-release`:

- `blood check` and `blood lint`: `0` errors, `0` warnings.
- `blood test` (workspace): `1,108 / 1,108` passed.
- `scripts/diff-posix.sh`: `65 / 65` passed (both JIT ON and JIT OFF).
- `scripts/run-rust-posix-tests.py`: `33 / 33` passed (both JIT ON and JIT OFF).
- GNU Bash 5.3 upstream suite: `86 / 86` passed, `0` differing lines.
- Zsh 5.9.3 differential (`.ztst`): `1,454 / 1,454` executed (`384` env skips, `0` timeouts).
- Upstream `Test/ztst.zsh` (65 files): `60` pass, `1` skip (`P01privileged.ztst`), `4` tracked (`A05execution.ztst`, `D03procsubst.ztst`, `D04parameter.ztst`, `E03posix.ztst`).
- Live PTY regression suites: `4 / 4` passed (`zle`, `jobctl`, `autosuggest`, `atuin`).
- Formal verification: 5 TLA+ specs (`11` mutants via `everystate`), `8` `pkg/verify` `Spec.conform` suites, `23` `verify.breaks` mutants, `11` property tests, and 3-way JIT differential checks.

## Honest alpha boundaries

Do not set `osh-blood` as your default login shell yet. Three limits remain open in `v0.1.0-alpha.2`:

1. **ARM64 JIT execution is not yet verified on hardware.** `osh/jit/arm64.blood` and `codegen_arm64.blood` instruction encodings are checked with `llvm-mc -triple=aarch64 -disassemble`, and non-x86-64 hosts currently fall back to the Tier-1 VM via `JitRuntime.arch_supported()`.
2. **Broader OSR coverage.** String, glob, and array hot loops still have room to lower into Tier-2 MIR.
3. **Interactive plugin polish.** Rust `osh v0.1.3` stays the recommended binary for daily terminal use.

To test Blood Edition safely in isolation without touching an existing Rust `osh` install:

```sh
curl -fsSL https://oneshell.sh/install.sh | bash -s -- --blood
~/.local/opt/osh-blood/bin/osh zsh
```

Prebuilt archives exist for Linux x86-64, Linux ARM64, and macOS Apple Silicon (no Intel Mac prebuilt). Explore the interactive race comparison on [the Blood Edition page](/blood) or browse the [osh-blood repository](https://github.com/oneshell-sh/osh-blood).
