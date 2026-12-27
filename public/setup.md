# OneShell (osh) Agent Setup Runbook

Machine-friendly runbook for installing, verifying, activating, upgrading, and rolling back OneShell (`osh` 0.1.3).

Rules for autonomous agents:
- Prefer **Tier A** activation (interactive trial, `PATH`, or terminal config) by default.
- Require explicit user confirmation before running `sudo`, editing `/etc/shells`, or changing the login shell with `chsh` / `usermod`.
- Never register bare osh as a login shell. Only register a dialect shim (`.../libexec/osh/zsh` or `.../libexec/osh/bash`).
- Always keep the current terminal session open until a new login session is verified.
- Always revert `chsh` before uninstalling if the account login shell points to an `osh` shim.

Prebuilt release targets (`v0.1.3`): `x86_64-unknown-linux-gnu` (`glibc 2.28+`), `aarch64-unknown-linux-gnu` (`glibc 2.28+`), `aarch64-apple-darwin`, `x86_64-apple-darwin`. Older Linux distributions build from source.

## 0. Inspect environment

Run these read-only checks first:

```sh
uname -s
uname -m

# Account login shell (system record)
# Linux:
getent passwd "$USER" | cut -d: -f7
# macOS:
dscl . -read "/Users/$USER" UserShell

printf 'SHELL=%s\n' "${SHELL:-}"
printf 'PATH=%s\n' "$PATH"
case ":$PATH:" in
  *":$HOME/.local/bin:"*) echo "PATH includes ~/.local/bin" ;;
  *) echo "PATH missing ~/.local/bin" ;;
esac
case ":$PATH:" in
  *":$HOME/.cargo/bin:"*) echo "PATH includes ~/.cargo/bin" ;;
  *) echo "PATH missing ~/.cargo/bin" ;;
esac

command -v curl || true
command -v brew || true
command -v cargo-binstall || true
command -v osh || true
```

Record the output of the account login shell command so rollback can restore the exact previous path.

## 1. Install osh

Pick one method matching the machine and available tools.

### Hosted release script (Linux and macOS)

```sh
curl -fsSL https://oneshell.sh/install.sh | bash
```

- Binary: `~/.local/bin/osh`
- Shims: `~/.local/libexec/osh` (`zsh`, `bash`, `rbash`, `sh`, `dash`)
- If `~/.local/bin` is missing from `PATH`, run:

```sh
export PATH="$HOME/.local/bin:$PATH"
```

Pass `--dry-run` to preview actions without writing files: `curl -fsSL https://oneshell.sh/install.sh | bash -s -- --dry-run`.

### Homebrew (macOS and Linux)

```sh
brew tap oneshell-sh/tap && brew trust oneshell-sh/tap && brew install osh
```

Homebrew 6.0+ requires trusting third-party taps first (omit `brew trust` on Homebrew < 6.0, or use `brew trust --formula oneshell-sh/tap/osh` to trust only this formula).

- Binary: `$(brew --prefix)/bin/osh`
- Shims: `$(brew --prefix)/opt/osh/libexec/osh`

### cargo-binstall

```sh
cargo binstall osh && osh install-shims
```

- Binary: `~/.cargo/bin/osh` (or `$CARGO_HOME/bin/osh`)
- Shims: `~/.cargo/libexec/osh` (or `$CARGO_HOME/libexec/osh`), NOT `~/.local/libexec/osh`
- Confirm with `osh shims-dir`.

### Source build (older Linux or custom builds)

```sh
git clone https://github.com/oneshell-sh/osh.git && cd osh && scripts/install-local.sh
```

- Binary: `~/.local/bin/osh` (unless overridden)
- Shims: `~/.local/libexec/osh` (pass `--no-shims` to skip symlinks)

## 2. Verify non-destructively

Confirm the installed binary and dialect shim load dotfiles cleanly with exit code `0`:

```sh
osh --version
# Expected: osh 0.1.3 ...

osh doctor

# Zsh check
SHIM="$(osh shims-dir)/zsh"
"$SHIM" -lic 'echo "$ZSH_VERSION"'

# Or Bash check
SHIM="$(osh shims-dir)/bash"
"$SHIM" -lic 'echo "$BASH_VERSION"'
```

Do not proceed to activation if `osh doctor` reports broken paths or the `-lic` smoke test exits non-zero.

## 3. Activate safely

### Tier A: Zero-risk activation (default for autonomous agents)

Interactive trial inside the current terminal (type `exit` to return):

```sh
osh zsh
# or: osh bash
```

`PATH` activation (routes `zsh`, `bash`, `rbash`, `sh`, and `dash` through `osh` without touching `/etc/shells`):

```sh
export PATH="$(osh shims-dir):$PATH"
```

Terminal emulator / multiplexer config (replace `/path/to/shim` with the literal output of `echo "$(osh shims-dir)/zsh"` or `/bash`):

- Ghostty (`~/.config/ghostty/config`):
  ```ini
  command = /path/to/shim
  ```
- tmux (`~/.tmux.conf`):
  ```tmux
  set -g default-shell /path/to/shim
  ```
- WezTerm (`~/.wezterm.lua`):
  ```lua
  config.default_prog = { '/path/to/shim', '-l' }
  ```
- Kitty (`~/.config/kitty/kitty.conf`):
  ```conf
  shell /path/to/shim
  ```
- Alacritty (`~/.config/alacritty/alacritty.toml`):
  ```toml
  [terminal.shell]
  program = "/path/to/shim"
  ```
- VS Code / Cursor (`settings.json`):
  ```json
  "terminal.integrated.profiles.osx": {
    "osh-zsh": { "path": "/path/to/shim", "args": ["-l"] }
  },
  "terminal.integrated.profiles.linux": {
    "osh-zsh": { "path": "/path/to/shim", "args": ["-l"] }
  }
  ```
  (Select `osh-zsh` as default via `terminal.integrated.defaultProfile.osx` or `.linux` if desired.)
- iTerm2: Settings -> Profiles -> General -> Command -> select `Command` and enter `/path/to/shim`.

### Tier B: Default login shell via chsh (explicit user confirmation required)

Stop and obtain explicit user approval before running `sudo` or modifying `/etc/shells`.

1. Record the original login shell path from section 0.
2. Select a dialect shim. Never register bare `osh` in `/etc/shells` or pass bare `osh` to `chsh` (login passes `-<name>` as `argv[0]`, and bare `osh` runs strictly as the multicall dispatcher).
3. Smoke-test, register idempotently, and switch:

```sh
# Preview without changing /etc/shells or chsh
osh login-shell set zsh --dry-run

# Smoke-test, record previous shell, register in /etc/shells, and switch
osh login-shell set zsh    # or: osh login-shell set bash
osh login-shell status
# Linux fallback when chsh is unavailable:
# sudo usermod -s "$(osh shims-dir)/zsh" "$USER"
```

4. Keep the current terminal session open. Open a **new** login session and verify:

```sh
echo "$SHELL"
"$SHELL" --version
# Zsh shim:  zsh 5.9.3 (osh 0.1.3)
# Bash shim: GNU bash, version 5.3.0(1)-osh
osh --version
```

## 4. Upgrade & cache

Re-run the command matching the original install method:

```sh
# Hosted script:
curl -fsSL https://oneshell.sh/install.sh | bash

# Homebrew:
brew upgrade osh

# cargo-binstall:
cargo binstall osh
```

Inspect or clear cached startup artifacts:

```sh
osh cache status
osh cache clear
```

## 5. Rollback & uninstall

Always revert the login shell **first**. Never run bare `command -v zsh` when resolving the fallback shell because `PATH` may point to an `osh` shim; restrict `PATH=/usr/bin:/bin`:

```sh
# Revert to the shell recorded by osh login-shell:
osh login-shell revert
# Manual fallback if not recorded:
chsh -s "$(PATH=/usr/bin:/bin command -v zsh || PATH=/usr/bin:/bin command -v bash || echo /bin/sh)"
# Root recovery if login fails:
# sudo chsh -s /bin/sh <username>
```

Confirm the account login shell no longer points to `osh`, then uninstall:

```sh
# Hosted script:
curl -fsSL https://oneshell.sh/install.sh | bash -s -- --uninstall

# Homebrew:
brew uninstall osh

# cargo-binstall / Cargo (defaults to ${CARGO_HOME:-$HOME/.cargo}/libexec/osh):
SHIMS_DIR="$(osh shims-dir)" && cargo uninstall osh && rm -rf "$SHIMS_DIR"
```

Finally, remove any `osh` `PATH` export from your shell profile and any custom terminal config referencing `libexec/osh`.

## 6. Troubleshooting

- Disable JIT compilation for one command: `osh --no-jit zsh -lic exit` (or `osh --no-jit bash -lic exit`).
- Disable JIT compilation across subprocesses and scripts: `OSH_NO_JIT=1`.
- Disable terminal sync frames and prompt markers: `OSH_TERM_INTEGRATION=0`.
- Clear stale startup caches: `osh cache clear`.
- Inspect binary path, shims, `PATH` order, cache status, and terminal settings: `osh doctor`.

## 7. Optional: Register `osh mcp` for AI coding agents

`osh mcp [zsh|bash|sh|dash] [OPTIONS]` runs a native stdio JSON-RPC 2.0 MCP server (`2025-03-26` / `2024-11-05`) with four lazily forked resident shell workers (`bash`, `zsh`, `sh`, `dash`) and 8 tools (`inspect`, `exec`, `snapshot`, `restore`, `state`, `snapshots`, `reset`, `job`). It needs no Python wrapper, Tokio, or LLVM runtime. Standard shell applets stay pure upstream-flag interfaces (`--dialect` is removed).

Register with Claude Code, Codex CLI, or any JSON stdio MCP client:

```sh
# Claude Code
claude mcp add --transport stdio oneshell -- osh mcp --timeout-ms 60000 --max-output 32768 --truncate middle

# Codex CLI
codex mcp add oneshell -- osh mcp --timeout-ms 60000 --max-output 32768 --truncate middle
```

```json
{
  "mcpServers": {
    "oneshell": {
      "command": "osh",
      "args": ["mcp", "--timeout-ms", "60000", "--max-output", "32768", "--truncate", "middle"]
    }
  }
}
```

Security note: `ExecPolicy` flags (`--no-external`, `--no-write-redir`, `--no-network`, `--allow-cmd`, `--deny-cmd`, `--allow-write-dir`) guard shell-level dispatch, redirections, write directories, and network pseudo-devices. They do not sandbox already-allowed native executables after `execve`. See [https://oneshell.sh/docs#mcp](https://oneshell.sh/docs#mcp) and [https://github.com/oneshell-sh/osh/blob/main/docs/agent.md](https://github.com/oneshell-sh/osh/blob/main/docs/agent.md) for flags and protocol details.
