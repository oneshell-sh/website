export type ShellId = 'zsh' | 'bash' | 'sh' | 'dash';

export interface RaceScene {
  id: string;
  label: string;
  isDiff?: boolean;
  ratio: string;
  delta: string;
  caption: string;
  leftName?: string;
  rightName?: string;
  leftMs?: number;
  rightMs?: number;
  typing?: boolean;
  cmdText?: string;
  cmd?: string;
  output?: string;
  diffFile?: string;
  diffLink?: string;
  diffDesc?: string;
  diffLines?: readonly string[];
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
  rcFile: string;
  symlink: string;
  parityShort: string;
  benchTitle: string;
  benchSub: string;
  ecoTitle: string;
  defaultScene: string;
  scenes: readonly RaceScene[];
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
    rcFile: '~/.zshrc',
    symlink: '/usr/local/bin/zsh',
    parityShort: '1,454 / 1,454 Zsh 5.9.3',
    benchTitle: 'Zsh warm measurements',
    benchSub: 'Comparing osh zsh directly against zsh 5.9.2 on identical workloads.',
    ecoTitle: 'Works unmodified',
    defaultScene: 'calls50k',
    scenes: [
      {
        id: 'calls50k',
        label: '50k Calls',
        ratio: '118x',
        delta: '118x faster',
        caption: 'Warm execution of 50,000 shell function calls with identical stdout.',
        leftName: 'zsh 5.9.2',
        rightName: 'osh zsh',
        leftMs: 344.2,
        rightMs: 2.92,
        cmd: '$ add3() { (( r = $1 + $2 + $3 )); }\n$ while (( i < 50000 )); do add3 $i 7 13; done',
        output: '1250975000',
      },
      {
        id: 'highlight',
        label: 'Live Highlight',
        ratio: '2.04x',
        delta: '2.04x faster',
        caption: '100 live zsh-syntax-highlighting redraws across 1,300 spans.',
        leftName: 'zsh 5.9.2',
        rightName: 'osh zsh',
        leftMs: 238.4,
        rightMs: 116.9,
        typing: true,
        cmdText: 'git commit -m "perf: fast highlight" --amend',
        output: '100 redraws rendered',
      },
      {
        id: 'omz',
        label: 'Oh My Zsh',
        ratio: '21%',
        delta: '21% faster',
        caption: 'Oh My Zsh warm startup with git, autosuggest, syntax-hl, and you-should-use.',
        leftName: 'zsh 5.9.2',
        rightName: 'osh zsh',
        leftMs: 51.2,
        rightMs: 40.4,
        cmd: '$ source $ZSH/oh-my-zsh.sh\nplugins=(git autosuggest syntax-hl ysu)',
        output: 'prompt ready',
      },
      {
        id: 'diff',
        label: '0-Line Diff',
        isDiff: true,
        ratio: '0',
        delta: '0 lines changed',
        caption: 'Identical dotfiles before and after installing osh.',
        diffFile: '~/.zshrc',
        diffLink: '/usr/local/bin/zsh',
        diffDesc: 'Zero additions and zero deletions across your rc files, aliases, completions, and plugins.',
        diffLines: [
          'export ZSH="$HOME/.oh-my-zsh"',
          'ZSH_THEME="powerlevel10k/powerlevel10k"',
          'plugins=(git zsh-autosuggestions zsh-syntax-highlighting)',
          'source "$ZSH/oh-my-zsh.sh"',
          'eval "$(starship init zsh)"',
          'eval "$(direnv hook zsh)"',
          'eval "$(atuin init zsh --disable-up-arrow)"',
          'source /usr/share/fzf/key-bindings.zsh',
        ],
      },
    ],
    rows: [
      { label: 'Function calls (50k)', sub: 'Compute loop', osh: 2.92, oshStr: '2.92 ms', nat: 344.2, natStr: '344.2 ms', delta: '118x faster' },
      { label: 'Arithmetic loop (200k)', sub: 'Integer math', osh: 2.18, oshStr: '2.18 ms', nat: 128.2, natStr: '128.2 ms', delta: '59x faster' },
      { label: 'Subshells (2,000x)', sub: 'Command substitution', osh: 19.5, oshStr: '19.5 ms', nat: 701.6, natStr: '701.6 ms', delta: '36x faster' },
      { label: 'zsh-syntax-highlighting', sub: '100 live highlights', osh: 116.9, oshStr: '116.9 ms', nat: 238.4, natStr: '238.4 ms', delta: '2.04x faster' },
      { label: 'zsh-autosuggestions', sub: '200 live lookups', osh: 6.41, oshStr: '6.41 ms', nat: 10.9, natStr: '10.9 ms', delta: '1.70x faster' },
      { label: 'fast-syntax-highlighting', sub: 'Source load', osh: 7.04, oshStr: '7.04 ms', nat: 9.66, natStr: '9.66 ms', delta: '27% faster' },
      { label: 'Oh My Zsh (4 plugins)', sub: 'Warm startup', osh: 40.4, oshStr: '40.4 ms', nat: 51.2, natStr: '51.2 ms', delta: '21% faster' },
      { label: 'OMZ + P10k + 3 plugins', sub: 'Warm startup', osh: 43.5, oshStr: '43.5 ms', nat: 51.3, natStr: '51.3 ms', delta: '15% faster' },
      { label: 'compinit -C', sub: '1,810 completions', osh: 5.52, oshStr: '5.52 ms', nat: 6.46, natStr: '6.46 ms', delta: '15% faster' },
      { label: 'Powerlevel10k', sub: 'Source load', osh: 3.92, oshStr: '3.92 ms', nat: 3.57, natStr: '3.57 ms', delta: '0.3 ms slower' },
    ],
    eco: [
      { name: 'Oh My Zsh', detail: '4 plugins startup 40.4 ms' },
      { name: 'Powerlevel10k', detail: 'Source load 3.92 ms' },
      { name: 'Starship', detail: 'Prompt hooks in PTY' },
      { name: 'fzf + fzf-tab', detail: 'Ctrl-R and Tab picker' },
      { name: 'Atuin', detail: 'Ctrl-R and Esc recovery' },
      { name: 'direnv + zoxide', detail: 'Trap hooks and cd jump' },
      { name: 'tmux', detail: 'Interactive pane sessions' },
    ],
  },
  bash: {
    id: 'bash',
    rcFile: '~/.bashrc',
    symlink: '/usr/local/bin/bash',
    parityShort: '86 / 86 Bash 5.3',
    benchTitle: 'Bash warm measurements',
    benchSub: 'Comparing osh bash directly against bash 5.3 on identical workloads.',
    ecoTitle: 'Works unmodified',
    defaultScene: 'loop200k',
    scenes: [
      {
        id: 'loop200k',
        label: '200k Loop',
        ratio: '100x',
        delta: '100x faster',
        caption: 'Warm execution of 200,000 integer arithmetic iterations with identical stdout.',
        leftName: 'bash 5.3',
        rightName: 'osh bash',
        leftMs: 263.5,
        rightMs: 2.62,
        cmd: '$ s=0; i=0\n$ while (( i < 200000 )); do (( s += (i * 3) ^ (i >> 1) )); (( i++ )); done',
        output: '200000 iterations done',
      },
      {
        id: 'omb',
        label: 'Oh My Bash',
        ratio: '28%',
        delta: '28% faster',
        caption: 'Oh My Bash default warm startup with font theme, git, and bashmarks.',
        leftName: 'bash 5.3.20',
        rightName: 'osh bash',
        leftMs: 35.8,
        rightMs: 25.8,
        cmd: '$ source ~/.oh-my-bash/oh-my-bash.sh\nOSH_THEME="font"',
        output: 'prompt ready',
      },
      {
        id: 'bcomp',
        label: 'bash-completion',
        ratio: '20%',
        delta: '20% faster',
        caption: 'Warm source load of unmodified upstream bash-completion.',
        leftName: 'bash 5.3.20',
        rightName: 'osh bash',
        leftMs: 9.8,
        rightMs: 7.8,
        cmd: '$ source /usr/share/bash-completion/bash_completion',
        output: 'completions loaded',
      },
      {
        id: 'diff',
        label: '0-Line Diff',
        isDiff: true,
        ratio: '0',
        delta: '0 lines changed',
        caption: 'Identical dotfiles before and after installing osh.',
        diffFile: '~/.bashrc',
        diffLink: '/usr/local/bin/bash',
        diffDesc: 'Keep Oh My Bash, readline bind -x shortcuts, and completion scripts untouched.',
        diffLines: [
          'export OSH="$HOME/.oh-my-bash"',
          'OSH_THEME="font"',
          'plugins=(git bashmarks)',
          'source "$OSH/oh-my-bash.sh"',
          'eval "$(starship init bash)"',
          'eval "$(direnv hook bash)"',
          'eval "$(atuin init bash --disable-up-arrow)"',
          'source /usr/share/fzf/key-bindings.bash',
        ],
      },
    ],
    rows: [
      { label: 'Arithmetic loop (200k)', sub: 'Integer math', osh: 2.62, oshStr: '2.62 ms', nat: 263.5, natStr: '263.5 ms', delta: '100x faster' },
      { label: 'Function calls (50k)', sub: 'Compute loop', osh: 2.68, oshStr: '2.68 ms', nat: 164.4, natStr: '164.4 ms', delta: '61x faster' },
      { label: 'Subshells (2,000x)', sub: 'Command substitution', osh: 20.4, oshStr: '20.4 ms', nat: 860.7, natStr: '860.7 ms', delta: '42x faster' },
      { label: 'Oh My Bash (default)', sub: 'font theme + git', osh: 25.8, oshStr: '25.8 ms', nat: 35.8, natStr: '35.8 ms', delta: '28% faster' },
      { label: 'bash-completion', sub: 'Source load', osh: 7.8, oshStr: '7.80 ms', nat: 9.8, natStr: '9.80 ms', delta: '20% faster' },
      { label: 'Oh My Bash (200 prompts)', sub: 'Prompt loop', osh: 1053.1, oshStr: '1053.1 ms', nat: 1217.0, natStr: '1217.0 ms', delta: '13% faster' },
    ],
    eco: [
      { name: 'Oh My Bash', detail: 'Default startup 25.8 ms' },
      { name: 'bash-completion', detail: 'Source load 7.80 ms' },
      { name: 'fzf', detail: 'Ctrl-R via bind -x' },
      { name: 'Atuin', detail: 'Ctrl-R and Esc recovery' },
      { name: 'Starship', detail: 'Prompt hooks in PTY' },
      { name: 'direnv + zoxide', detail: 'Trap hooks and cd jump' },
    ],
  },
  sh: {
    id: 'sh',
    rcFile: '#!/bin/sh',
    symlink: '/usr/local/bin/sh',
    parityShort: 'POSIX sh',
    benchTitle: 'POSIX warm measurements',
    benchSub: 'Comparing osh dash directly against dash on identical POSIX workloads.',
    ecoTitle: 'Works unmodified',
    defaultScene: 'ploop',
    scenes: [
      {
        id: 'ploop',
        label: '100k Loop',
        ratio: '39x',
        delta: '39x faster',
        caption: 'Warm execution of 100,000 POSIX arithmetic iterations.',
        leftName: 'dash',
        rightName: 'osh sh',
        leftMs: 94.6,
        rightMs: 2.4,
        cmd: '$ s=0; i=0\n$ while [ "$i" -lt 100000 ]; do s=$((s + i)); i=$((i + 1)); done',
        output: '4999950000',
      },
      {
        id: 'pcalls',
        label: '50k Calls',
        ratio: '30x',
        delta: '30x faster',
        caption: 'Warm execution of 50,000 POSIX function calls.',
        leftName: 'dash',
        rightName: 'osh sh',
        leftMs: 69.3,
        rightMs: 2.33,
        cmd: '$ f() { x=$(( $1 + 1 )); }\n$ while [ "$i" -lt 50000 ]; do f "$i"; i=$((i + 1)); done',
        output: '50000 calls done',
      },
      {
        id: 'diff',
        label: '0-Line Diff',
        isDiff: true,
        ratio: '0',
        delta: '0 lines changed',
        caption: 'Zero script rewrites required.',
        diffFile: 'deploy.sh',
        diffLink: '/usr/local/bin/sh',
        diffDesc: 'Existing POSIX scripts keep their shebang and behavior untouched.',
        diffLines: [
          '#!/bin/sh',
          'set -eu',
          'build_step() {',
          '  printf "%s\\n" "$1"',
          '}',
          'build_step "ready"',
        ],
      },
    ],
    rows: [
      { label: 'Arithmetic loop (100k)', sub: 'POSIX math', osh: 2.4, oshStr: '2.40 ms', nat: 94.6, natStr: '94.6 ms', delta: '39x faster' },
      { label: 'Function calls (50k)', sub: 'POSIX call loop', osh: 2.33, oshStr: '2.33 ms', nat: 69.3, natStr: '69.3 ms', delta: '30x faster' },
    ],
    eco: [
      { name: '#!/bin/sh scripts', detail: 'Auto-detected via argv[0]' },
      { name: 'Build and CI hooks', detail: 'Faster loop-heavy steps' },
      { name: 'Single binary', detail: 'Shared install with zsh and bash' },
    ],
  },
  dash: {
    id: 'dash',
    rcFile: '#!/bin/dash',
    symlink: '/usr/local/bin/dash',
    parityShort: 'dash',
    benchTitle: 'dash warm measurements',
    benchSub: 'Comparing osh dash directly against dash on identical workloads.',
    ecoTitle: 'Works unmodified',
    defaultScene: 'ploop',
    scenes: [
      {
        id: 'ploop',
        label: '100k Loop',
        ratio: '39x',
        delta: '39x faster',
        caption: 'Warm execution of 100,000 POSIX arithmetic iterations.',
        leftName: 'dash',
        rightName: 'osh dash',
        leftMs: 94.6,
        rightMs: 2.4,
        cmd: '$ s=0; i=0\n$ while [ "$i" -lt 100000 ]; do s=$((s + i)); i=$((i + 1)); done',
        output: '4999950000',
      },
      {
        id: 'pcalls',
        label: '50k Calls',
        ratio: '30x',
        delta: '30x faster',
        caption: 'Warm execution of 50,000 POSIX function calls.',
        leftName: 'dash',
        rightName: 'osh dash',
        leftMs: 69.3,
        rightMs: 2.33,
        cmd: '$ f() { x=$(( $1 + 1 )); }\n$ while [ "$i" -lt 50000 ]; do f "$i"; i=$((i + 1)); done',
        output: '50000 calls done',
      },
      {
        id: 'diff',
        label: '0-Line Diff',
        isDiff: true,
        ratio: '0',
        delta: '0 lines changed',
        caption: 'Zero script rewrites required.',
        diffFile: 'hook.dash',
        diffLink: '/usr/local/bin/dash',
        diffDesc: 'Existing dash scripts keep their shebang and behavior untouched.',
        diffLines: [
          '#!/bin/dash',
          'set -eu',
          'run_hook() {',
          '  printf "%s\\n" "$1"',
          '}',
          'run_hook "ready"',
        ],
      },
    ],
    rows: [
      { label: 'Arithmetic loop (100k)', sub: 'POSIX math', osh: 2.4, oshStr: '2.40 ms', nat: 94.6, natStr: '94.6 ms', delta: '39x faster' },
      { label: 'Function calls (50k)', sub: 'POSIX call loop', osh: 2.33, oshStr: '2.33 ms', nat: 69.3, natStr: '69.3 ms', delta: '30x faster' },
    ],
    eco: [
      { name: '#!/bin/dash scripts', detail: 'Auto-detected via argv[0]' },
      { name: 'Build and CI hooks', detail: 'Faster loop-heavy steps' },
      { name: 'Single binary', detail: 'Shared install with zsh and bash' },
    ],
  },
};
