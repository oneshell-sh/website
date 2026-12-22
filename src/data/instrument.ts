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

export interface StageStat {
  val: string;
  label: string;
}

export interface ShellInstrumentData {
  id: ShellId;
  rcFile: string;
  symlink: string;
  defaultScene: string;
  stageStats: readonly StageStat[];
  scenes: readonly RaceScene[];
}

export const SHELL_ORDER: readonly ShellId[] = ['zsh', 'bash', 'sh', 'dash'];

export const SHELL_DATA: Record<ShellId, ShellInstrumentData> = {
  zsh: {
    id: 'zsh',
    rcFile: '~/.zshrc',
    symlink: '/usr/local/bin/zsh',
    defaultScene: 'calls50k',
    stageStats: [
      { val: '118x', label: 'compute loops' },
      { val: '2.04x', label: 'live highlighting' },
      { val: '0', label: 'config lines changed' },
    ],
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
        label: 'Highlight',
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
        ],
      },
    ],
  },
  bash: {
    id: 'bash',
    rcFile: '~/.bashrc',
    symlink: '/usr/local/bin/bash',
    defaultScene: 'loop200k',
    stageStats: [
      { val: '100x', label: 'arithmetic loops' },
      { val: '28%', label: 'Oh My Bash startup' },
      { val: '86 / 86', label: 'Bash 5.3 suite' },
    ],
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
        label: 'Completions',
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
        ],
      },
    ],
  },
  sh: {
    id: 'sh',
    rcFile: '#!/bin/sh',
    symlink: '/usr/local/bin/sh',
    defaultScene: 'ploop',
    stageStats: [
      { val: '39x', label: 'arithmetic loops' },
      { val: '30x', label: 'function calls' },
      { val: '0', label: 'script edits needed' },
    ],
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
  },
  dash: {
    id: 'dash',
    rcFile: '#!/bin/dash',
    symlink: '/usr/local/bin/dash',
    defaultScene: 'ploop',
    stageStats: [
      { val: '39x', label: 'arithmetic loops' },
      { val: '30x', label: 'function calls' },
      { val: '0', label: 'script edits needed' },
    ],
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
  },
};
