---
title: 'OneShell (osh): Drop-in Zsh and Bash with a Tier-2 JIT'
description: 'Why we built a single-binary multicall shell for Zsh 5.9.3, Bash 5.3, and dash, how we verify compatibility, where it is faster, and how to try it safely.'
pubDate: 2026-12-26
updatedDate: 2026-12-26
author: 'OneShell Team'
section: 'Release'
tags:
  - osh
  - zsh
  - bash
  - rust
  - shell
  - jit
ogImage: '/og/blog-introducing-oneshell.png'
ogImageAlt: 'OneShell (osh) v0.1.3 drop-in multicall shell benchmark and compatibility card'
tldr: 'OneShell (osh) is a 13.1 MB Rust multicall binary that replaces Zsh 5.9.3, Bash 5.3, POSIX sh, and dash without rewriting your dotfiles. It beats native shells on 22 of 23 measured v0.1.1 benchmarks, passes 1,454 of 1,454 executed Zsh differential cases and 86 of 86 GNU Bash 5.3 tests, and ships reversible login-shell switching.'
keyFacts:
  - 'Stable release: osh v0.1.3 (MIT OR Apache-2.0, ~13.1 MB Linux x86-64 binary, zero LLVM runtime dependency).'
  - 'Interactive plugin wins (v0.1.1): live zsh-syntax-highlighting 2.05x faster, live zsh-autosuggestions 1.92x faster, Oh My Zsh (4 plugins) 1.21x faster.'
  - 'Known trade-off: Powerlevel10k source load is 4.31 ms vs 3.83 ms in native zsh 5.9.3 (0.5 ms slower), while OMZ + P10k + 3 plugins startup is 1.22x faster.'
  - 'Compatibility: 1,454/1,454 executed Zsh 5.9.3 diff cases (384 env skips), 59/65 upstream Test/ztst.zsh pass, 86/86 GNU Bash 5.3 pass.'
featured: true
---

Most developers accept two compromises with their shell. Either you keep Zsh or Bash with years of dotfiles and put up with sluggish prompts, tearing redraws, and slow script loops. Or you switch to Fish or Nushell and rewrite your shell config, muscle memory, and scripts from scratch.

OneShell (`osh`) takes a third path. It is a single BusyBox-style multicall binary written in Rust that runs Zsh 5.9.3, GNU Bash 5.3, POSIX `sh`, and `dash` using your existing `~/.zshrc`, `~/.bashrc`, and upstream plugins. It ships as one ~13.1 MB binary on Linux x86-64 with a built-in Tier-2 JIT compiler and zero runtime LLVM dependency.

Note on naming: OneShell (`osh` at `oneshell.sh`) is a separate project from Oils for Unix (`oils.pub`), which also ships a shell named `osh`.

## Why keep the existing dialects

Shell configs accumulate edge cases. You rely on `compinit`, `direnv`, `zoxide`, `fzf`, `fzf-tab`, Atuin, Oh My Zsh, Oh My Bash, and Powerlevel10k. Those tools expect Bourne-family semantics down to word splitting, parameter expansion flags, subshell scoping, and ZLE widget behavior.

Changing syntax buys speed at the cost of breaking that ecosystem. Keeping the dialects keeps the ecosystem intact:

| Shell | Existing dotfiles & plugins | Built-in JIT | Single binary for Zsh, Bash, sh, dash | Runtime LLVM dependency |
| --- | --- | --- | --- | --- |
| OneShell (`osh`) | Yes (Zsh 5.9.3, Bash 5.3, POSIX, dash) | Yes (Forge Tier-2) | Yes (~13.1 MB Linux x86-64) | No |
| Native `zsh`, `bash`, `dash` | Yes (one binary per shell) | No | No | No |
| Fish / Nushell | No (new syntax and plugin ecosystem) | No | No | No |

## Where OneShell is faster (and where it is not)

We benchmarked the official `osh v0.1.1` release binary (commit `cc5dc3f`, portable LLVM `--release`) on Linux x86-64 (AMD Ryzen 7 8845HS, 16 threads, `powersave` governor, warm default JIT mode, median of 9 runs after 2 warmups) against unmodified `zsh 5.9.3`, `bash 5.3.20`, and `dash 0.5.13.5-1`. Every run verified identical stdout.

Compute loops and subshell storms show the largest gaps because native shells interpret every iteration:

| Dialect pair | Workload | `osh` | Native | Speedup |
| --- | --- | ---: | ---: | ---: |
| `osh zsh` vs `zsh 5.9.3` | Function calls (50k) | `2.92 ms` | `356.1 ms` | `122x faster` |
| `osh zsh` vs `zsh 5.9.3` | Arithmetic loop (200k) | `2.33 ms` | `112.5 ms` | `48x faster` |
| `osh zsh` vs `zsh 5.9.3` | Subshells `$(echo)` (2,000x) | `19.4 ms` | `817.2 ms` | `42x faster` |
| `osh bash` vs `bash 5.3` | Arithmetic loop (200k) | `2.74 ms` | `259.8 ms` | `95x faster` |
| `osh bash` vs `bash 5.3` | Function calls (50k) | `2.86 ms` | `163.7 ms` | `57x faster` |
| `osh bash` vs `bash 5.3` | Subshells `$(echo)` (2,000x) | `21.1 ms` | `849.4 ms` | `40x faster` |
| `osh dash` vs `dash 0.5.13.5-1` | Arithmetic loop (100k) | `2.20 ms` | `93.7 ms` | `43x faster` |
| `osh dash` vs `dash 0.5.13.5-1` | Function calls (50k) | `2.58 ms` | `69.2 ms` | `27x faster` |
| `osh dash` vs `dash 0.5.13.5-1` | Subshells `$(echo)` (2,000x) | `19.2 ms` | `368.3 ms` | `19x faster` |

Most users care more about typing latency and startup than arithmetic loops. On unmodified upstream plugins and frameworks, `osh` runs ahead in 13 of 14 workloads:

| Plugin or framework | Workload | `osh` | Native | Delta |
| --- | --- | ---: | ---: | ---: |
| `zsh-syntax-highlighting` | 100 live highlights (1,300 spans) | `117.2 ms` | `240.5 ms` | `2.05x faster` |
| `zsh-autosuggestions` | 200 live lookups (502 history) | `6.30 ms` | `12.1 ms` | `1.92x faster` |
| `zsh-syntax-highlighting` | Source load | `5.00 ms` | `8.37 ms` | `1.68x faster` |
| Oh My Bash (default) | `font` theme, git + bashmarks startup | `25.0 ms` | `36.2 ms` | `1.45x faster` |
| `fast-syntax-highlighting` | Source load | `7.09 ms` | `9.59 ms` | `1.35x faster` |
| `compinit -C` | Warm dump (2,067 comps) | `5.62 ms` | `7.16 ms` | `1.27x faster` |
| OMZ + `fast-syntax-hl` | 4 plugins startup | `39.4 ms` | `48.7 ms` | `1.24x faster` |
| OMZ + P10k + 3 plugins | Startup, warm dump | `45.8 ms` | `56.0 ms` | `1.22x faster` |
| Oh My Zsh (4 plugins) | git, autosuggest, syntax-hl, you-should-use | `43.7 ms` | `52.9 ms` | `1.21x faster` |
| `bash-completion` | Source load | `8.13 ms` | `8.97 ms` | `1.10x faster` |
| Powerlevel10k | Source load | `4.31 ms` | `3.83 ms` | `1.12x slower (0.5 ms)` |

We report the Powerlevel10k source load regression openly. That single file loads 0.5 ms slower than native `zsh 5.9.3`, while the full OMZ + Powerlevel10k + 3 plugins startup stack still finishes 10.1 ms faster (`55.96 - 45.843 = 10.117 ms`). You can download the aggregated summary medians from [/benchmarks-summary.json](/benchmarks-summary.json) and inspect every paired self-check command on [the benchmarks page](/benchmarks).

## Compatibility you can audit

A drop-in shell lives or dies by edge cases. Here is what the `v0.1.1` compatibility suites record:

- Zsh 5.9.3 differential suite (`.ztst`) passes `1,454 / 1,454` executed cases (`100.0%`), with `384` environment skips across `1,838` parsed cases and `0` timeouts.
- Upstream `Test/ztst.zsh` (65 files) records `59` pass, `1` root-only skip (`P01privileged.ztst`), `1` known gap (`A05execution.ztst`), and `4` `xpass_only` files where `osh` passes upstream `XFail` cases (`D03procsubst.ztst`, `D04parameter.ztst`, `D06subscript.ztst`, and `E03posix.ztst`).
- Upstream `Test/A05execution.ztst:399-400` marks `wait %%` returning `0` as a `# TBD` bug in Zsh 5.9.3. OneShell keeps the POSIX-correct exit status `127` and pins that single case.
- GNU Bash 5.3 official suite passes `86 / 86` tests with `0` differing lines.
- Live `/usr/bin/zsh` parity shows `0` missing builtins and `0` option diffs, with 26 standard Zsh modules built in.
- Interactive PTY verification covers Starship, Powerlevel10k, Oh My Zsh, Oh My Bash, zoxide, direnv, fzf, fzf-tab, Atuin, and tmux.

Interactive use also gets modern terminal defaults out of the box: DEC 2026 synchronized frame updates to stop tearing, OSC 133 prompt markers for jumping between prompts, Shift+Enter and Alt+Enter multiline input, and `osh doctor` for checking paths and cache status. Set `OSH_TERM_INTEGRATION=0` if you prefer to turn off terminal sync frames and prompt markers.

## Try it safely in 30 seconds

OneShell never modifies `/bin` or `/usr/bin`. Prebuilt `v0.1.3` release archives cover Linux x86-64 (`glibc 2.28+`), Linux ARM64 (`glibc 2.28+`), macOS Apple Silicon, and macOS Intel. Older Linux distributions build from source with Rust 1.88 or later.

Install with the hosted script (verifies `SHA256SUMS` and smoke-tests `--version` before swapping):

```sh
curl -fsSL https://oneshell.sh/install.sh | bash
```

Or use Homebrew (omit `brew trust` on Homebrew older than 6.0):

```sh
brew tap oneshell-sh/tap && brew trust oneshell-sh/tap && brew install osh
```

Or use `cargo-binstall` (creates shims under `~/.cargo/libexec/osh`):

```sh
cargo binstall osh && osh install-shims
```

Then try `osh zsh` or `osh bash` inside your current terminal with zero system changes. Type `exit` to return. When you want to switch your default login shell, `osh login-shell set zsh` smoke-tests the dialect shim, records your previous shell, registers the shim in `/etc/shells`, and runs `chsh`. Never register bare `osh` in `/etc/shells`, because login passes `-<name>` in `argv[0]` and bare `osh` acts strictly as the multicall dispatcher.

To roll back at any time, run:

```sh
osh login-shell revert
```

If you prefer an AI coding agent to handle setup, point it at [setup.md](/setup.md) or install [SKILL.md](/SKILL.md). Both require read-only inspection first and default to reversible activation.

## What is next

We are continuing to tighten interactive startup and ZLE completion ergonomics on the stable Rust line, while running an experimental rewrite in Blood (`osh-blood v0.1.0-alpha.2`) to test typed effects and a pure-Blood Tier-2 JIT. Read [how osh JIT-compiles hot shell loops without LLVM](/blog/inside-osh-tier2-jit-and-formal-verification) for the Rust internals, or [the Blood rewrite post](/blog/rewriting-oneshell-in-blood) for the experiment.
