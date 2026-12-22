export type ShellId = 'zsh' | 'bash' | 'sh' | 'dash';

export interface DeckBarRow {
  label: string;
  sub: string;
  oshMs: number;
  oshStr: string;
  natMs: number;
  natStr: string;
  delta: string;
}

export interface InstrumentBenchRow {
  label: string;
  sub: string;
  osh: number;
  oshStr: string;
  nat: number;
  natStr: string;
  delta: string;
}

export interface EcoEntry {
  name: string;
  detail: string;
}

export interface ShellInstrumentData {
  id: ShellId;
  oshName: string;
  nativeName: string;
  tryCmd: string;
  rcFile: string;
  benchTitle: string;
  benchSub: string;
  deckBars: readonly DeckBarRow[];
  configLines: readonly string[];
  rows: readonly InstrumentBenchRow[];
  eco: readonly EcoEntry[];
}

export const SHELL_ORDER: readonly ShellId[] = ['zsh', 'bash', 'sh', 'dash'];

export const TERMINAL_UX_ITEMS: readonly EcoEntry[] = [
  { name: 'Zero-flicker redraws', detail: 'Synchronized frame updates on fast typing and menus.' },
  { name: 'Prompt jump marks', detail: 'Jump cleanly between commands and exit codes.' },
  { name: 'Multiline input', detail: 'Shift+Enter or Alt+Enter inserts a literal newline.' },
  { name: 'osh doctor & cache', detail: 'Inspect symlinks, terminal status, and cache health.' },
];

export const SHELL_DATA: Record<ShellId, ShellInstrumentData> = {
  zsh: {
    id: 'zsh',
    oshName: 'osh zsh',
    nativeName: 'zsh 5.9.2',
    tryCmd: 'osh zsh',
    rcFile: '~/.zshrc',
    benchTitle: 'More Zsh measurements',
    benchSub: 'Additional warm runs of osh zsh against zsh 5.9.2 on unmodified scripts and plugins.',
    deckBars: [
      {
        label: 'Oh My Zsh startup',
        sub: '4 plugins, warm',
        oshMs: 40.4,
        oshStr: '40.4 ms',
        natMs: 51.2,
        natStr: '51.2 ms',
        delta: '21% faster',
      },
      {
        label: 'Live syntax highlighting',
        sub: '100 live redraws',
        oshMs: 116.9,
        oshStr: '116.9 ms',
        natMs: 238.4,
        natStr: '238.4 ms',
        delta: '2.04x faster',
      },
      {
        label: 'Function calls (50k)',
        sub: 'Compute ceiling',
        oshMs: 2.92,
        oshStr: '2.92 ms',
        natMs: 344.2,
        natStr: '344.2 ms',
        delta: '118x faster',
      },
    ],
    configLines: [
      'export ZSH="$HOME/.oh-my-zsh"',
      'ZSH_THEME="powerlevel10k/powerlevel10k"',
      'plugins=(git zsh-autosuggestions zsh-syntax-highlighting)',
      'source "$ZSH/oh-my-zsh.sh"',
      'eval "$(starship init zsh)"',
      'eval "$(direnv hook zsh)"',
    ],
    rows: [
      { label: 'Subshells (2,000x)', sub: 'Command substitution', osh: 19.5, oshStr: '19.5 ms', nat: 701.6, natStr: '701.6 ms', delta: '36x faster' },
      { label: 'zsh-autosuggestions', sub: '200 live lookups', osh: 6.41, oshStr: '6.41 ms', nat: 10.9, natStr: '10.9 ms', delta: '1.70x faster' },
      { label: 'fast-syntax-highlighting', sub: 'Source load', osh: 7.04, oshStr: '7.04 ms', nat: 9.66, natStr: '9.66 ms', delta: '27% faster' },
      { label: 'compinit -C', sub: '1,810 completions', osh: 5.52, oshStr: '5.52 ms', nat: 6.46, natStr: '6.46 ms', delta: '15% faster' },
      { label: 'Powerlevel10k', sub: 'Source load', osh: 3.4, oshStr: '3.40 ms', nat: 3.62, natStr: '3.62 ms', delta: '6% faster' },
    ],
    eco: [
      { name: 'Oh My Zsh', detail: 'Themes, aliases, and plugins' },
      { name: 'Powerlevel10k', detail: 'Instant prompt and compiled scripts' },
      { name: 'Starship', detail: 'Prompt segments and status indicators' },
      { name: 'fzf + fzf-tab', detail: 'Ctrl-R history and Tab completion picker' },
      { name: 'Atuin', detail: 'History search and Esc recovery' },
      { name: 'direnv + zoxide', detail: 'Directory env loading and fast cd jump' },
      { name: 'tmux', detail: 'Interactive panes and sessions' },
    ],
  },
  bash: {
    id: 'bash',
    oshName: 'osh bash',
    nativeName: 'bash 5.3',
    tryCmd: 'osh bash',
    rcFile: '~/.bashrc',
    benchTitle: 'More Bash measurements',
    benchSub: 'Additional warm runs of osh bash against bash 5.3 on unmodified scripts and startups.',
    deckBars: [
      {
        label: 'Oh My Bash startup',
        sub: 'font theme + git',
        oshMs: 25.8,
        oshStr: '25.8 ms',
        natMs: 35.8,
        natStr: '35.8 ms',
        delta: '28% faster',
      },
      {
        label: 'bash-completion load',
        sub: 'Unmodified upstream',
        oshMs: 7.8,
        oshStr: '7.80 ms',
        natMs: 9.8,
        natStr: '9.80 ms',
        delta: '20% faster',
      },
      {
        label: 'Arithmetic loop (200k)',
        sub: 'Compute ceiling',
        oshMs: 2.62,
        oshStr: '2.62 ms',
        natMs: 263.5,
        natStr: '263.5 ms',
        delta: '100x faster',
      },
    ],
    configLines: [
      'export OSH="$HOME/.oh-my-bash"',
      'OSH_THEME="font"',
      'plugins=(git bashmarks)',
      'source "$OSH/oh-my-bash.sh"',
      'eval "$(starship init bash)"',
      'eval "$(direnv hook bash)"',
    ],
    rows: [
      { label: 'Function calls (50k)', sub: 'Compute loop', osh: 2.68, oshStr: '2.68 ms', nat: 164.4, natStr: '164.4 ms', delta: '61x faster' },
      { label: 'Subshells (2,000x)', sub: 'Command substitution', osh: 20.4, oshStr: '20.4 ms', nat: 860.7, natStr: '860.7 ms', delta: '42x faster' },
      { label: 'Oh My Bash (200 prompts)', sub: 'Prompt loop', osh: 1053.1, oshStr: '1053.1 ms', nat: 1217.0, natStr: '1217.0 ms', delta: '13% faster' },
    ],
    eco: [
      { name: 'Oh My Bash', detail: 'Default theme, git, and aliases' },
      { name: 'bash-completion', detail: 'System and tool completions' },
      { name: 'fzf', detail: 'Ctrl-R and file search via bind -x' },
      { name: 'Atuin', detail: 'History search and Esc recovery' },
      { name: 'Starship', detail: 'Prompt segments and status indicators' },
      { name: 'direnv + zoxide', detail: 'Directory env loading and fast cd jump' },
    ],
  },
  sh: {
    id: 'sh',
    oshName: 'osh sh',
    nativeName: 'dash',
    tryCmd: 'osh sh',
    rcFile: 'deploy.sh',
    benchTitle: 'POSIX measurements',
    benchSub: 'Warm runs of osh sh against dash on identical POSIX workloads.',
    deckBars: [
      {
        label: 'Subshells (2,000x)',
        sub: 'Command substitution',
        oshMs: 19.2,
        oshStr: '19.2 ms',
        natMs: 371.7,
        natStr: '371.7 ms',
        delta: '19x faster',
      },
      {
        label: 'Function calls (50k)',
        sub: 'POSIX call loop',
        oshMs: 2.33,
        oshStr: '2.33 ms',
        natMs: 69.3,
        natStr: '69.3 ms',
        delta: '30x faster',
      },
      {
        label: 'Arithmetic loop (100k)',
        sub: 'POSIX integer math',
        oshMs: 2.4,
        oshStr: '2.40 ms',
        natMs: 94.6,
        natStr: '94.6 ms',
        delta: '39x faster',
      },
    ],
    configLines: [
      '#!/bin/sh',
      'set -eu',
      'build_step() {',
      '  printf "%s\\n" "$1"',
      '}',
      'build_step "ready"',
    ],
    rows: [
      { label: 'Arithmetic loop (100k)', sub: 'POSIX integer math', osh: 2.4, oshStr: '2.40 ms', nat: 94.6, natStr: '94.6 ms', delta: '39x faster' },
      { label: 'Function calls (50k)', sub: 'POSIX call loop', osh: 2.33, oshStr: '2.33 ms', nat: 69.3, natStr: '69.3 ms', delta: '30x faster' },
      { label: 'Subshells (2,000x)', sub: 'Command substitution', osh: 19.2, oshStr: '19.2 ms', nat: 371.7, natStr: '371.7 ms', delta: '19x faster' },
    ],
    eco: [
      { name: '#!/bin/sh scripts', detail: 'Selected automatically from argv[0]' },
      { name: 'Build and CI hooks', detail: 'Faster shell loops with zero edits' },
      { name: 'Single binary', detail: 'Shared install with zsh, bash, and dash' },
    ],
  },
  dash: {
    id: 'dash',
    oshName: 'osh dash',
    nativeName: 'dash',
    tryCmd: 'osh dash',
    rcFile: 'hook.dash',
    benchTitle: 'dash measurements',
    benchSub: 'Warm runs of osh dash against dash on identical POSIX workloads.',
    deckBars: [
      {
        label: 'Subshells (2,000x)',
        sub: 'Command substitution',
        oshMs: 19.2,
        oshStr: '19.2 ms',
        natMs: 371.7,
        natStr: '371.7 ms',
        delta: '19x faster',
      },
      {
        label: 'Function calls (50k)',
        sub: 'POSIX call loop',
        oshMs: 2.33,
        oshStr: '2.33 ms',
        natMs: 69.3,
        natStr: '69.3 ms',
        delta: '30x faster',
      },
      {
        label: 'Arithmetic loop (100k)',
        sub: 'POSIX integer math',
        oshMs: 2.4,
        oshStr: '2.40 ms',
        natMs: 94.6,
        natStr: '94.6 ms',
        delta: '39x faster',
      },
    ],
    configLines: [
      '#!/bin/dash',
      'set -eu',
      'run_hook() {',
      '  printf "%s\\n" "$1"',
      '}',
      'run_hook "ready"',
    ],
    rows: [
      { label: 'Arithmetic loop (100k)', sub: 'POSIX integer math', osh: 2.4, oshStr: '2.40 ms', nat: 94.6, natStr: '94.6 ms', delta: '39x faster' },
      { label: 'Function calls (50k)', sub: 'POSIX call loop', osh: 2.33, oshStr: '2.33 ms', nat: 69.3, natStr: '69.3 ms', delta: '30x faster' },
      { label: 'Subshells (2,000x)', sub: 'Command substitution', osh: 19.2, oshStr: '19.2 ms', nat: 371.7, natStr: '371.7 ms', delta: '19x faster' },
    ],
    eco: [
      { name: '#!/bin/dash scripts', detail: 'Selected automatically from argv[0]' },
      { name: 'Build and CI hooks', detail: 'Faster shell loops with zero edits' },
      { name: 'Single binary', detail: 'Shared install with zsh, bash, and sh' },
    ],
  },
};
