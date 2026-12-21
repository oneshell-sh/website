export interface TerminalLine {
  kind: 'prompt' | 'out' | 'ok' | 'dim';
  prompt?: string;
  text: string;
}

export interface DialectSpec {
  id: string;
  label: string;
  applet: string;
  mode: string;
  summary: string;
  argvNote: string;
  lines: readonly TerminalLine[];
}

export const DIALECTS: readonly DialectSpec[] = [
  {
    id: 'zsh',
    label: 'osh zsh',
    applet: 'zsh',
    mode: 'Zsh 5.9.2 primary dialect',
    summary:
      'Runs Zsh syntax, interactive ZLE, programmable completion, and 26 standard modules against shared runtime state.',
    argvNote: 'argv[0] = zsh',
    lines: [
      { kind: 'prompt', prompt: '$', text: "osh zsh -fc 'print $ZSH_VERSION; zmodload zsh/zprof; whence -w zprof'" },
      { kind: 'out', text: '5.9.2' },
      { kind: 'ok', text: 'zprof: builtin' },
      { kind: 'prompt', prompt: '$', text: "osh zsh -fc 'print -l ${(k)builtins[(I)z*]} | head -n 4'" },
      { kind: 'out', text: 'zcurses  zdelattr  zformat  zftp' },
      { kind: 'dim', text: 'Upstream .ztst differential: 1,443/1,443 pass, 0 timeouts' },
    ],
  },
  {
    id: 'bash',
    label: 'osh bash',
    applet: 'bash',
    mode: 'GNU Bash 5.3 dialect',
    summary:
      'Executes Bash 5.3 arrays, PROMPT_COMMAND arrays, programmable completion, checkjobs, huponexit, and gnu_errfmt.',
    argvNote: 'argv[0] = bash',
    lines: [
      { kind: 'prompt', prompt: '$', text: "osh bash -c 'echo $BASH_VERSION; shopt -s gnu_errfmt; shopt gnu_errfmt'" },
      { kind: 'out', text: '5.3.0(1)-release' },
      { kind: 'ok', text: 'gnu_errfmt      on' },
      { kind: 'prompt', prompt: '$', text: "osh bash -c 'arr=(core hir jit vm); printf \"%s\\n\" \"${arr[@]}\" | wc -l'" },
      { kind: 'out', text: '4' },
      { kind: 'dim', text: 'Official Bash 5.3 test suite: 86/86 pass, 0 differing lines' },
    ],
  },
  {
    id: 'sh',
    label: 'osh sh',
    applet: 'sh',
    mode: 'POSIX via Zsh emulation',
    summary:
      'Maps sh invocations to POSIX compatibility rules inside the same HIR, bytecode VM, and OS syscall boundary.',
    argvNote: 'argv[0] = sh',
    lines: [
      { kind: 'prompt', prompt: '$', text: "osh sh -c 'printf \"%s\\n\" \"posix-via-zsh-emulation\"'" },
      { kind: 'out', text: 'posix-via-zsh-emulation' },
      { kind: 'prompt', prompt: '$', text: "osh sh -c 'set -eu; x=ok; test \"$x\" = ok && echo passed'" },
      { kind: 'ok', text: 'passed' },
      { kind: 'dim', text: 'Shares osh-vm bytecode and rkyv cache with zsh and bash' },
    ],
  },
  {
    id: 'dash',
    label: 'osh dash',
    applet: 'dash',
    mode: 'Strict POSIX sh',
    summary:
      'Provides strict POSIX shell dispatch without Bash or Zsh extensions when scripts need predictable minimal semantics.',
    argvNote: 'argv[0] = dash',
    lines: [
      { kind: 'prompt', prompt: '$', text: "osh dash -c 'echo strict-posix'" },
      { kind: 'out', text: 'strict-posix' },
      { kind: 'prompt', prompt: '$', text: 'osh --no-jit dash -c "i=0; while [ \\$i -lt 3 ]; do i=\\$((i+1)); done; echo \\$i"' },
      { kind: 'ok', text: '3' },
      { kind: 'dim', text: 'Disabling JIT via --no-jit or OSH_NO_JIT=1 keeps Tier-1 VM' },
    ],
  },
  {
    id: 'shims',
    label: 'install-shims',
    applet: 'osh',
    mode: 'Multicall symlinks',
    summary:
      'Installs zsh, bash, rbash, sh, dash, and ksh symlinks into an isolated shims directory without overwriting /bin.',
    argvNote: 'osh install-shims',
    lines: [
      { kind: 'prompt', prompt: '$', text: 'osh --version' },
      { kind: 'out', text: 'osh 0.1.0 (multicall: zsh 5.9.2, bash 5.3, posix sh)' },
      { kind: 'prompt', prompt: '$', text: 'osh install-shims ~/.local/libexec/osh' },
      { kind: 'ok', text: 'Linked zsh, bash, rbash, sh, dash, ksh -> osh' },
      { kind: 'dim', text: 'export PATH="$HOME/.local/libexec/osh:$PATH"' },
    ],
  },
];

export interface InstallMethod {
  id: string;
  label: string;
  summary: string;
  command: string;
  notes: string;
}

export const INSTALL_METHODS: readonly InstallMethod[] = [
  {
    id: 'release',
    label: 'Release script',
    summary:
      'Downloads the matching tarball from GitHub Releases, verifies SHA256SUMS, and installs osh plus multicall shims.',
    command: `curl -fsSL https://oneshell.sh/install.sh | bash -s -- --version v0.1.0
export PATH="$HOME/.local/libexec/osh:$PATH"`,
    notes:
      'Supports --dest <dir>, --shims-dir <dir>, --no-shims, and --dry-run. For private repositories, export GITHUB_TOKEN or GH_TOKEN, or authenticate gh.',
  },
  {
    id: 'source',
    label: 'Build from source',
    summary:
      'Compiles with native ~/.cargo/bin/cargo, full LTO, and -C target-cpu=native on your host.',
    command: `git clone https://github.com/oneshell-sh/osh.git
cd osh
scripts/install-local.sh`,
    notes:
      'Pass --pgo for profile-guided optimization, or --no-shims to install only the osh binary into ~/.local/bin.',
  },
  {
    id: 'shims',
    label: 'Preview dry run',
    summary:
      'Inspect the resolved repository, version, target triple, archive name, and shim directory before downloading.',
    command: `curl -fsSL https://oneshell.sh/install.sh | bash -s -- --version v0.1.0 --dry-run`,
    notes:
      'Use osh shims-dir to print the active shims path (overridable via OSH_SHIMS_DIR).',
  },
];
