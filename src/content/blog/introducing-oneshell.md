---
title: 'OneShell (osh): Drop-in Zsh and Bash with a Tier-2 JIT'
description: 'Why OneShell runs Zsh, Bash, and dash in one Rust binary with a Tier-2 JIT, and where it beats native shells.'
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
tldr: 'Keep your Zsh, Bash, POSIX sh, and dash dotfiles. OneShell runs them inside a single 13.1 MB Rust binary with a built-in Tier-2 JIT, beats stock shells on 22 of 23 measured workloads, and lets you switch or revert your login shell safely.'
keyFacts:
  - 'One 13.1 MB binary under MIT or Apache-2.0, with zero external runtime dependencies.'
  - 'Live zsh-syntax-highlighting runs twice as fast, and full OMZ + Powerlevel10k startup finishes 10 ms ahead of stock zsh.'
  - 'Passes the GNU Bash 5.3 suite and the executed Zsh 5.9.3 differential suite, with one-command login-shell rollback.'
featured: true
---

You open a new terminal tab and wait. Powerlevel10k ticks in, `compinit` pokes the disk, three plugins fight over ZLE hooks, and a shell loop you wrote in 2019 still crawls. If you ask how to fix it, the usual answer is to switch to Fish or Nushell and rewrite years of dotfiles, aliases, and muscle memory.

We didn't want to do that. OneShell (`osh`) keeps the shells you already know. It is a single Rust binary around 13.1 MB on Linux x86-64 that runs Zsh 5.9.3, GNU Bash 5.3, POSIX `sh`, and `dash` directly against your existing `~/.zshrc`, `~/.bashrc`, and upstream plugins. It ships with a built-in pure-Rust Tier-2 JIT compiler and zero external runtime dependencies.

> **Naming note.** OneShell (`osh` at `oneshell.sh`) is unrelated to Oils for Unix (`oils.pub`), which also ships a shell named `osh`.

## Why we kept Zsh and Bash syntax

Inventing a cleaner shell language is the fun part. The hard part is that mature setups depend on decades of weird, load-bearing rules. Tools like `compinit`, `direnv`, `zoxide`, `fzf`, `fzf-tab`, Atuin, Oh My Zsh, Oh My Bash, and Powerlevel10k all expect Bourne-family word splitting, parameter expansion, subshell scoping, and ZLE widgets.

Change the syntax and you win on paper while breaking every plugin you actually use. Keeping the existing dialects lets you keep your config intact and still get a JIT underneath.

| Shell | Existing dotfiles and plugins | Built-in JIT | Single multicall binary |
| --- | --- | --- | --- |
| OneShell (`osh`) | Yes | Yes (Forge Tier-2) | Yes (13.1 MB on Linux x86-64) |
| Native `zsh`, `bash`, and `dash` | Yes | No | No |
| Fish or Nushell | No | No | No |

## Where osh is fast (and the one place it isn't)

We measured the official `osh v0.1.1` release against stock `zsh 5.9.3`, `bash 5.3`, and `dash` on the same Linux x86-64 machine, checking that stdout matched byte for byte. You can inspect the full setup and all 23 rows on [the benchmarks page](/benchmarks).

| Workload | `osh` | Native | Delta |
| --- | ---: | ---: | ---: |
| `osh zsh` function calls (50k) | 2.92 ms | 356.1 ms | 122x faster |
| `osh bash` arithmetic loop (200k) | 2.74 ms | 259.8 ms | 95x faster |
| `osh zsh` subshells `$(echo)` (2,000x) | 19.4 ms | 817.2 ms | 42x faster |
| `zsh-syntax-highlighting` (100 live runs) | 117.2 ms | 240.5 ms | 2.05x faster |
| OMZ, Powerlevel10k, and 3 plugins startup | 45.8 ms | 56.0 ms | 1.22x faster |
| Powerlevel10k standalone source load | 4.31 ms | 3.83 ms | 1.12x slower |

Tight loops and repeated subshells show the wildest gaps because stock shells interpret every iteration from scratch. In real interactive work, `zsh-syntax-highlighting` running twice as fast is the number you actually feel while typing.

And yes, there is one regression. Loading Powerlevel10k completely by itself is 0.5 ms slower than stock `zsh 5.9.3`. In the combined Oh My Zsh plus Powerlevel10k startup stack, though, `osh` still lands 10.1 ms ahead. Grab the raw summary in [benchmarks-summary.json](/benchmarks-summary.json) if you want to check the rest of the table.

## Compatibility is the whole game

Speed means nothing if your prompt breaks on Tuesday morning. Here is where the `v0.1.1` compatibility suites stand:

| Suite | Result | Notes |
| --- | --- | --- |
| Zsh 5.9.3 diff (`.ztst`) | 1,454 of 1,454 executed | Full pass across executed cases |
| Upstream `Test/ztst.zsh` | 63 of 65 pass / xpass | 1 privileged skip, 1 tracked case |
| GNU Bash 5.3 suite | 86 of 86 pass | 0 differing output lines |
| Live `/usr/bin/zsh` parity | 0 missing builtins | 0 option diffs |

There is one place where we disagree with Zsh 5.9.3 on purpose. In upstream `Test/A05execution.ztst`, a `# TBD` case lets `wait %%` return exit status `0`; we kept the POSIX exit status `127`. Full suite details live in [compatibility docs](/docs#compatibility).

On the terminal side, interactive PTY checks cover Starship, Powerlevel10k, Oh My Zsh, Oh My Bash, `zoxide`, `direnv`, `fzf`, `fzf-tab`, Atuin, and `tmux`. By default, `osh` turns on DEC 2026 synchronized frame updates, OSC 133 prompt markers, and Shift+Enter multiline input so redraws stop tearing. If you prefer your terminal raw, set `OSH_TERM_INTEGRATION=0`.

## Trying it without breaking your setup

OneShell never touches `/bin` or `/usr/bin`. Prebuilt `v0.1.4` archives cover Linux x86-64 and ARM64 (`glibc 2.28+`), plus Apple Silicon and Intel Macs. Older Linux systems can build from source with Rust 1.88 or later.

The hosted installer checks `SHA256SUMS` and smoke-tests `--version` before it replaces any binary:

```sh
curl -fsSL https://oneshell.sh/install.sh | bash
```

Start with a nested session: run `osh zsh` or `osh bash`, poke around your normal dotfiles, and type `exit` to leave. Homebrew, `cargo-binstall`, and source build commands are on [the install docs](/docs#install).

When you are ready to switch your login shell, run `osh login-shell set zsh`. It smoke-tests the dialect shim, saves your previous shell, adds the shim to `/etc/shells`, and runs `chsh`. Never register bare `osh` in `/etc/shells`: login passes `-<name>` in `argv[0]`, and bare `osh` only acts as the multicall dispatcher.

If you ever want to go back:

```sh
osh login-shell revert
```

Check [the safe setup guide](/docs#replace-shell) for the full walk-through, or hand [setup.md](/setup.md) or [SKILL.md](/SKILL.md) to your coding agent.

If you want to see how the JIT avoids LLVM (and why we bother with TLA+ models for a shell), read [the compiler internals post](/blog/inside-osh-tier2-jit-and-formal-verification). And if you enjoy slightly reckless language experiments, there is also [the rewrite in Blood](/blog/rewriting-oneshell-in-blood).
