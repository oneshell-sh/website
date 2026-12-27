export interface FaqLink {
  readonly label: string;
  readonly href: string;
}

export interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
  readonly links?: readonly FaqLink[];
}

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: 'vs-other-shells',
    question: 'How is OneShell (osh) different from Zsh, Bash, Fish, and Nushell?',
    answer:
      'OneShell (osh) is a single drop-in multicall binary for Zsh 5.9.3, Bash 5.3, POSIX sh, and dash. It runs your existing ~/.zshrc, ~/.bashrc, scripts, and plugins without new syntax, unlike Fish and Nushell. OneShell (osh) is also a separate project from Oils for Unix (oils.pub), which publishes its own shell named osh.',
    links: [
      { label: 'Introducing OneShell', href: '/blog/introducing-oneshell' },
      { label: 'Compatibility tables', href: '/docs#compatibility' },
    ],
  },
  {
    id: 'plugin-support',
    question: 'Does osh work with Oh My Zsh, Powerlevel10k, Starship, fzf, Atuin, and direnv?',
    answer:
      'Yes. OneShell includes 26 built-in Zsh modules and is interactive PTY-verified with Oh My Zsh, Oh My Bash, Powerlevel10k, Starship, fzf, fzf-tab, Atuin, direnv, zoxide, and tmux. On v0.1.1 benchmarks, live zsh-syntax-highlighting runs 2.05x faster, live zsh-autosuggestions runs 1.92x faster, and Oh My Zsh (4 plugins) warm startup runs 1.21x faster than native zsh 5.9.3.',
    links: [{ label: 'Plugin benchmarks', href: '/benchmarks#plugins' }],
  },
  {
    id: 'jit-without-llvm',
    question: 'How does osh speed up shell code without requiring LLVM?',
    answer:
      'Cold scripts run on a Tier-1 bytecode VM backed by an on-disk rkyv bytecode cache (OSHB v10), so startup avoids SSA compilation overhead. Hot loops at 32 or more backedges and hot functions at 16 or more calls tier up into a pure-Rust Forge JIT compiler (osh-forge-* 0.2.2) with no LLVM runtime library. The Linux x86-64 binary stays around 13.1 MB.',
    links: [
      {
        label: 'How osh JIT-compiles without LLVM',
        href: '/blog/inside-osh-tier2-jit-and-formal-verification',
      },
    ],
  },
  {
    id: 'compatibility-and-gaps',
    question: 'How compatible is osh with Zsh 5.9.3 and GNU Bash 5.3, and what are the known gaps?',
    answer:
      'On v0.1.1, the Zsh 5.9.3 differential suite passes 1,454 of 1,454 executed cases (384 environment skips across 1,838 parsed, 0 timeouts). The upstream Test/ztst.zsh runner (65 files) records 59 pass, 1 root-only skip (P01privileged.ztst), 1 pinned gap (A05execution.ztst where Zsh 5.9.3 marks wait %% returning 0 as TBD while osh returns POSIX 127), and 4 xpass_only files. The GNU Bash 5.3 official suite passes 86 of 86 tests with 0 differing lines.',
    links: [{ label: 'Exclusions and known gaps', href: '/docs#compatibility' }],
  },
  {
    id: 'p10k-slowdown',
    question: 'Why is Powerlevel10k source load slower in osh?',
    answer:
      'On the v0.1.1 release benchmark, Powerlevel10k source load takes 4.31 ms in osh zsh versus 3.83 ms in native zsh 5.9.3, a 0.5 ms (1.12x) slowdown. The full stack benchmark for Oh My Zsh, Powerlevel10k, and 3 plugins still starts 1.22x faster at 45.8 ms versus 56.0 ms.',
    links: [{ label: 'Full benchmark table', href: '/benchmarks#plugins' }],
  },
  {
    id: 'safe-trial-and-rollback',
    question: 'How do I try osh safely without changing my login shell, and how do I roll back?',
    answer:
      'Run osh zsh or osh bash inside any terminal to load your dotfiles without touching system files, or prepend $(osh shims-dir) to PATH. When you want a default login shell, run osh login-shell set zsh (or bash), which smoke-tests the dialect shim and records your previous shell. Run osh login-shell revert to roll back, and never register bare osh in /etc/shells.',
    links: [{ label: 'Replace your local shell', href: '/docs#replace-shell' }],
  },
  {
    id: 'blood-edition',
    question: 'What is OneShell Blood Edition, and should I use it instead of Rust osh?',
    answer:
      'OneShell Blood Edition (v0.1.0-alpha.2) is a rewrite of osh in Blood with a 7.85 MiB LTO binary and a pure-Blood x86-64 OSR JIT (Tier-1 VM fallback on ARM64). It installs to ~/.local/bin/osh via install.sh --blood and beats Rust osh across Linux x86-64 dialect workloads.',
    links: [
      { label: 'Blood Edition page', href: '/blood' },
      { label: 'Rewriting OneShell in Blood', href: '/blog/rewriting-oneshell-in-blood' },
    ],
  },
  {
    id: 'agent-setup',
    question: 'How can AI coding agents set up osh safely?',
    answer:
      'Point your agent at https://oneshell.sh/setup.md or install the cross-agent skill from https://oneshell.sh/SKILL.md. Both runbooks enforce read-only environment inspection first, Tier A reversible activation by default, and explicit user confirmation before sudo, /etc/shells edits, or chsh.',
    links: [
      { label: 'Agent setup runbook', href: '/setup.md' },
      { label: 'Agent skill (SKILL.md)', href: '/SKILL.md' },
    ],
  },
  {
    id: 'mcp-server',
    question: 'How do AI coding agents use the native osh mcp server?',
    answer:
      'Run osh mcp [zsh|bash|sh|dash] to start a native stdio JSON-RPC 2.0 MCP server (2025-03-26 / 2024-11-05) with no Python wrapper or Tokio runtime. It manages four lazily forked resident shell workers (bash, zsh, sh, dash) and exposes 8 tools: inspect, exec (with background: true), snapshot, restore, state, snapshots, reset, and job. ExecPolicy guards shell-level external dispatch, redirections, write dirs, and network pseudo-devices, not already-allowed native executables after execve.',
    links: [
      { label: 'MCP server docs', href: '/docs#mcp' },
      { label: 'docs/agent.md on GitHub', href: 'https://github.com/oneshell-sh/osh/blob/main/docs/agent.md' },
    ],
  },
];
