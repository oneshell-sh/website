---
title: 'We had a fast shell in Rust. Then we rewrote it in Blood.'
description: 'Why we rewrote osh in Blood with typed effects and a pure-language x86-64 JIT, and what we learned.'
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
tldr: 'We already had a fast Rust shell. Rewriting it in Blood was an experiment to test typed effects, enum-based decoupling, and a pure-language x86-64 OSR JIT on real POSIX rules. It beats Rust osh 0.1.2 across nine x86-64 workloads, and it is still an opt-in alpha.'
keyFacts:
  - 'The LTO release binary is 8.2 MB (7.85 MiB) with zero external runtime dependencies.'
  - 'Typed effects replace OS traits, and enum return outcomes remove the builtins-to-VM dependency edge.'
  - 'Do not set it as your default login shell yet; ARM64 falls back to the Tier-1 VM and Rust osh remains recommended for daily use.'
featured: false
---

We already had a Rust shell passing the Zsh 5.9.3 and GNU Bash 5.3 suites, shipping as a standalone 13.1 MB binary. Starting over in a young systems language is not a decision you make for practical reasons.

We built `osh-blood` (`v0.1.0-alpha.2`) in [Blood](https://blood-lang.org) `v0.0.23` anyway because a shell is a brutal testbed. We wanted to see if typed effects, enum-based builtin decoupling, and writing an x86-64 OSR JIT directly in the host language hold up when you throw decades of POSIX edge cases at them.

## What changed when we left Rust

The rewrite splits the shell into six Blood packages with a strict dependency DAG. With `--lto full` and Blood's pure regex engine, the release binary lands at 8.2 MB (7.85 MiB) versus 13.1 MB for Rust `osh`, still as a single standalone binary.

| Concern | Rust `osh` (`v0.1.3`) | Blood `osh-blood` (`v0.1.0-alpha.2`) |
| --- | --- | --- |
| Binary-safe strings | `SmallBytes` (24-byte enum) | `osh.core.ByteStr` over `std.bytes.Bytes` |
| OS capability boundary | 7-trait `OsWorld` and `MockWorld` | Typed effects (`FdIo`, `ProcessOps`, `FsOps`, and friends) |
| Unsafe and C isolation | `osh-sys` and `osh-jit` | `osh/sys/osh_sys.c` and `osh/jit/osh_jit.c` only |
| Builtin dispatch seam | `&mut dyn EvalHost<W>` callbacks | `BuiltinKind` and `BuiltinOutcome` enums |
| Tier-2 JIT backend | `osh-forge-*` crates (0.2.2) | Pure-Blood MIR, `osh/jit/x64.blood`, and `osh/jit/arm64.blood` |
| Formal verification | TLA+ state-machine models | TLA+ models and runtime conformance suites |

The best architectural change actually happened because of a compiler limitation. Blood `0.0.23` cannot self-handle recursive or effect-polymorphic `provide { ... }` blocks inside library layers (`anomalyco/blood#5465`). At first that felt annoying. In practice, it forced a cleaner boundary than we had in Rust: library code only declares `needs { ... }` effects, and `provide { ... }` lives strictly at the edges (`app/`, test mocks, and `*_tests.blood`).

The other big cleanup happened in builtin dispatch. Rust `osh-builtins` keeps a narrow `EvalHost` callback seam back into `osh-vm`. In `osh-blood`, builtins just return `BuiltinOutcome` enum values, which deleted the `builtins -> vm` dependency edge altogether.

## Writing an x86-64 OSR JIT in pure Blood

`osh/jit/lower_hir.blood` lowers hot `while` and arithmetic `for` loops into a compact SSA mid-level IR (MIR) with bitmasks tracking up to 64 slots. It handles conditionals, `break`, `continue`, pure-arithmetic function inlining, and string-slice `case` loops.

Before emitting machine code, we run four passes: loop-invariant slot hoisting, constant folding with wrapping overflow, copy propagation to kill redundant slot loads, and dead code elimination that preserves stores, division, and safepoints.

On x86-64, `osh/jit/x64.blood` emits bytes directly in Blood. It promotes up to six hot variables into callee-saved and scratch registers and tracks dirty slots in `rbx`. Two details matter a lot when running native code inside a shell: loop headers poll `pending_sig_ptr` so `Ctrl-C` still breaks you out of a runaway loop, and integer division guards against divide-by-zero and `INT64_MIN / -1` so bad arithmetic cannot crash the process.

Executable memory sealing follows the same W^X rule as Rust `osh`. On Linux, `CodeArena` moves new pages strictly from `PROT_NONE` to `RW` to `RX` with `0xCC` trap padding. A macOS `MAP_JIT` path is implemented for future ARM64 enablement, though JIT execution currently runs on x86-64 only. Loops cross into native code at `OSR_THRESHOLD = 32` unless debugging flags or active traps keep them in the VM.

## How it ran against Rust osh 0.1.2

| Workload | `osh-blood` | Rust `0.1.2` | vs Rust | vs Native |
| --- | ---: | ---: | ---: | ---: |
| Zsh 50k function calls | 1.59 ms | 2.17 ms | 1.36x | 129x |
| Oh My Zsh startup | 18.5 ms | 20.6 ms | 1.11x | 1.33x |
| Bash 200k arithmetic loop | 1.65 ms | 2.37 ms | 1.44x | 147x |
| Bash `bash-completion` load | 2.55 ms | 3.66 ms | 1.43x | 2.14x |
| Dash glob and trim (20k) | 1.13 ms | 2.14 ms | 1.90x | 22x |
| POSIX startup (50 runs of `-c ':'`) | 32.7 ms | 46.7 ms | 1.43x | Not measured |

This comparison ran under different CPU settings from our main Rust suite, so read the ratios rather than comparing raw milliseconds across posts. All nine dialect workloads live on [the Blood Edition page](/blood).

## Compatibility so far

The Blood release passes the GNU Bash 5.3 suite, the Zsh 5.9.3 differential suite, interactive PTY tests (ZLE, job control, autosuggestions, and Atuin), and five TLA+ state-machine models. Full test matrices and formal specs are in the [osh-blood repository](https://github.com/oneshell-sh/osh-blood).

## Where it is still an alpha

Do not set `osh-blood` as your default login shell yet. It is fast and genuinely fun to hack on, but a few gaps are still open in `v0.1.0-alpha.2`.

The ARM64 JIT encodings (`osh/jit/arm64.blood`) have only been checked through `llvm-mc -triple=aarch64 -disassemble`, not on real Apple Silicon or Linux ARM64 hardware, so non-x86-64 hosts stay on the Tier-1 VM for now. OSR coverage is also narrower than Rust `osh`: more string, glob, and array loops still have room to lower into MIR. And day-to-day interactive polish still favors Rust `osh`, which remains the shell we recommend for daily work.

If you want to try Blood Edition in isolation without touching an existing Rust `osh` install, pass `--dest` and `--no-shims`:

```sh
curl -fsSL https://oneshell.sh/install.sh | bash -s -- --blood --dest "$HOME/.local/opt/osh-blood/bin" --no-shims
"$HOME/.local/opt/osh-blood/bin/osh" zsh
```

Omitting `--dest` and `--no-shims` installs to `~/.local/bin/osh` with shims, matching the default installer layout.

Prebuilt archives cover Linux x86-64, Linux ARM64, and macOS Apple Silicon (there is no Intel Mac archive). Read [the Blood install notes](/docs#blood-edition), visit [the Blood Edition page](/blood), or browse the [osh-blood repository](https://github.com/oneshell-sh/osh-blood).
