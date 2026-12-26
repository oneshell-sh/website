---
title: 'OneShell (osh): Drop-in Zsh and Bash with a Tier-2 JIT'
description: 'How OneShell runs Zsh 5.9.3, Bash 5.3, and dash in one Rust binary with a Tier-2 JIT, where it beats native shells, and how to try it safely.'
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
tldr: 'OneShell keeps your Zsh, Bash, POSIX sh, and dash dotfiles intact inside one 13.1 MB Rust binary with a built-in Tier-2 JIT. It runs faster than native shells on 22 of 23 measured v0.1.1 workloads and supports reversible login-shell switching.'
keyFacts:
  - 'Stable release osh v0.1.3 ships under MIT or Apache-2.0 with no LLVM runtime dependency.'
  - 'Live zsh-syntax-highlighting runs 2.05x faster; standalone Powerlevel10k source load runs 0.5 ms slower.'
  - 'Compatibility covers 1,454 of 1,454 executed Zsh 5.9.3 diff cases and 86 of 86 GNU Bash 5.3 tests.'
featured: true
---

Most developers pick between two compromises for their shell. You can keep Zsh or Bash with years of dotfiles and accept slow prompts, tearing redraws, and sluggish loops. Or you can move to Fish or Nushell and rewrite your config, muscle memory, and scripts from scratch.

OneShell (`osh`) avoids that trade-off. It is a single multicall binary in Rust that runs Zsh 5.9.3, GNU Bash 5.3, POSIX `sh`, and `dash` against your existing `~/.zshrc`, `~/.bashrc`, and upstream plugins. The Linux x86-64 binary is about 13.1 MB, includes a pure-Rust Tier-2 JIT compiler, and needs no LLVM runtime.

> **Naming note.** OneShell (`osh` at `oneshell.sh`) is separate from Oils for Unix (`oils.pub`), which also ships a shell named `osh`.

## Why keep existing shell dialects

Mature shell setups encode subtle behavior. Tools like `compinit`, `direnv`, `zoxide`, `fzf`, `fzf-tab`, Atuin, Oh My Zsh, Oh My Bash, and Powerlevel10k expect Bourne-family rules for word splitting, parameter expansion, subshell scoping, and ZLE widgets.

New syntax can speed up scripts, but it breaks that ecosystem. Keeping the existing dialects lets you keep your dotfiles and plugins intact:

| Shell | Existing dotfiles and plugins | Built-in JIT | Single multicall binary |
| --- | --- | --- | --- |
| OneShell (`osh`) | Yes | Yes (Forge Tier-2) | Yes (13.1 MB on Linux x86-64) |
| Native `zsh`, `bash`, and `dash` | Yes | No | No |
| Fish or Nushell | No | No | No |

## Where osh is faster, and where it is not

We tested the official `osh v0.1.1` release binary (commit `cc5dc3f`, portable `--release` build) against unmodified `zsh 5.9.3`, `bash 5.3.20`, and `dash 0.5.13.5-1`. All runs used Linux x86-64 on an AMD Ryzen 7 8845HS (16 threads, `powersave` governor, warm default JIT mode, median of 9 runs after 2 warmups) and verified identical stdout.

The table below highlights the largest compute wins, key interactive plugins, and the one regression in the 23-workload suite:

| Workload | `osh` | Native | Delta |
| --- | ---: | ---: | ---: |
| `osh zsh` function calls (50k) | 2.92 ms | 356.1 ms | 122x faster |
| `osh bash` arithmetic loop (200k) | 2.74 ms | 259.8 ms | 95x faster |
| `osh zsh` subshells `$(echo)` (2,000x) | 19.4 ms | 817.2 ms | 42x faster |
| `zsh-syntax-highlighting` (100 live runs) | 117.2 ms | 240.5 ms | 2.05x faster |
| OMZ, Powerlevel10k, and 3 plugins startup | 45.8 ms | 56.0 ms | 1.22x faster |
| Powerlevel10k standalone source load | 4.31 ms | 3.83 ms | 1.12x slower |

Tight loops and repeated subshells show the biggest gap because native shells interpret every iteration. For interactive work, `osh` finishes ahead in 13 of 14 plugin and framework workloads.

Powerlevel10k standalone source load is the lone regression: it runs 0.5 ms slower than native `zsh 5.9.3`. Even so, the full OMZ, Powerlevel10k, and 3 plugins startup stack finishes 10.1 ms faster (45.84 ms compared to 55.96 ms). Inspect all 23 rows on [the benchmarks page](/benchmarks) or download [benchmarks-summary.json](/benchmarks-summary.json).

## How we verify compatibility

Edge cases determine whether a shell can actually replace your daily setup. Here is what the `v0.1.1` compatibility suites record:

| Suite | Result | Notes |
| --- | --- | --- |
| Zsh 5.9.3 diff (`.ztst`) | 1,454 of 1,454 executed | 384 environment skips out of 1,838 cases, 0 timeouts |
| Upstream `Test/ztst.zsh` | 59 of 65 files pass | 1 root-only skip, 1 known gap, 4 `xpass_only` files |
| GNU Bash 5.3 suite | 86 of 86 pass | 0 differing output lines |
| Live `/usr/bin/zsh` parity | 0 missing builtins | 0 option diffs, 26 built-in Zsh modules |

The single known gap in `Test/A05execution.ztst` is an upstream `# TBD` bug where Zsh 5.9.3 returns exit status 0 from `wait %%`. OneShell keeps the POSIX exit status 127 and pins that case. On the four `xpass_only` files (`D03procsubst.ztst`, `D04parameter.ztst`, `D06subscript.ztst`, and `E03posix.ztst`), `osh` passes cases that Zsh marks as expected failures.

Interactive PTY checks cover Starship, Powerlevel10k, Oh My Zsh, Oh My Bash, `zoxide`, `direnv`, `fzf`, `fzf-tab`, Atuin, and `tmux`. By default, `osh` enables DEC 2026 synchronized frame updates, OSC 133 prompt markers, and Shift+Enter multiline input. Set `OSH_TERM_INTEGRATION=0` to turn off sync frames and prompt markers.

## Try osh safely

OneShell never modifies `/bin` or `/usr/bin`. Prebuilt `v0.1.3` archives target Linux x86-64 (`glibc 2.28+`), Linux ARM64 (`glibc 2.28+`), macOS Apple Silicon, and macOS Intel. Older Linux systems can build from source with Rust 1.88 or later.

Run the hosted installer, which checks `SHA256SUMS` and smoke-tests `--version` before it replaces any binary:

```sh
curl -fsSL https://oneshell.sh/install.sh | bash
```

Start a nested session with `osh zsh` or `osh bash` to test your dotfiles without system changes. Type `exit` to return. For Homebrew, `cargo-binstall`, and source build commands, read [the install docs](/docs#install).

When you want to change your login shell, run `osh login-shell set zsh`. It smoke-tests the dialect shim, saves your previous shell, registers the shim in `/etc/shells`, and runs `chsh`. Never register bare `osh` in `/etc/shells`, because login passes `-<name>` in `argv[0]` and bare `osh` acts only as the multicall dispatcher.

To roll back your login shell at any time, run:

```sh
osh login-shell revert
```

Read [the safe setup guide](/docs#replace-shell) for full details. If you use a coding agent for installation, point it at [setup.md](/setup.md) or [SKILL.md](/SKILL.md).

## Next reads

Read [how osh JIT-compiles hot shell loops without LLVM](/blog/inside-osh-tier2-jit-and-formal-verification) for the Rust architecture and formal verification models. To see the experimental rewrite in Blood, read [the Blood Edition post](/blog/rewriting-oneshell-in-blood).
