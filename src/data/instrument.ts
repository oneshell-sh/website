export type ShellId = 'zsh' | 'bash' | 'sh' | 'dash';

export interface RaceScene {
  id: string;
  label: string;
  ratio: string;
  delta: string;
  leftName: string;
  rightName: string;
  leftMs: number;
  rightMs: number;
  typing?: boolean;
  cmd: string;
  output: string;
}

export interface StageStat {
  val: string;
  label: string;
}

export interface ShellInstrumentData {
  id: ShellId;
  shellLabel: string;
  defaultScene: string;
  stageStats: readonly StageStat[];
  scenes: readonly RaceScene[];
}

export const SHELL_ORDER: readonly ShellId[] = ['zsh', 'bash', 'sh', 'dash'];

export const SHELL_DATA: Record<ShellId, ShellInstrumentData> = {
  zsh: {
    id: 'zsh',
    shellLabel: 'osh zsh',
    defaultScene: 'calls50k',
    stageStats: [
      { val: '118x', label: 'compute loops' },
      { val: '2.04x', label: 'live highlighting' },
      { val: '1,454 / 1,454', label: 'Zsh 5.9.3 tests' },
    ],
    scenes: [
      {
        id: 'calls50k',
        label: '50k Calls',
        ratio: '118x',
        delta: 'faster than zsh 5.9.2',
        leftName: 'zsh 5.9.2',
        rightName: 'osh zsh',
        leftMs: 344.2,
        rightMs: 2.92,
        cmd: 'add3() { (( r = $1 + $2 + $3 )); }; while (( i < 50000 )); do add3 $i 7 13; done',
        output: '1250975000',
      },
      {
        id: 'highlight',
        label: 'Live Highlight',
        ratio: '2.04x',
        delta: 'faster than zsh 5.9.2',
        leftName: 'zsh 5.9.2',
        rightName: 'osh zsh',
        leftMs: 238.4,
        rightMs: 116.9,
        typing: true,
        cmd: 'git commit -m "perf: fast highlight" --amend',
        output: '100 redraws',
      },
      {
        id: 'omz',
        label: 'Oh My Zsh',
        ratio: '21%',
        delta: 'faster than zsh 5.9.2',
        leftName: 'zsh 5.9.2',
        rightName: 'osh zsh',
        leftMs: 51.2,
        rightMs: 40.4,
        cmd: 'source $ZSH/oh-my-zsh.sh  # git, autosuggest, syntax-hl, you-should-use',
        output: 'prompt ready',
      },
    ],
  },
  bash: {
    id: 'bash',
    shellLabel: 'osh bash',
    defaultScene: 'loop200k',
    stageStats: [
      { val: '100x', label: 'arithmetic loops' },
      { val: '28%', label: 'Oh My Bash' },
      { val: '86 / 86', label: 'Bash 5.3 tests' },
    ],
    scenes: [
      {
        id: 'loop200k',
        label: '200k Loop',
        ratio: '100x',
        delta: 'faster than bash 5.3',
        leftName: 'bash 5.3',
        rightName: 'osh bash',
        leftMs: 263.5,
        rightMs: 2.62,
        cmd: 's=0; i=0; while (( i < 200000 )); do (( s += (i * 3) ^ (i >> 1) )); (( i++ )); done',
        output: '200000 iters',
      },
      {
        id: 'omb',
        label: 'Oh My Bash',
        ratio: '28%',
        delta: 'faster than bash 5.3',
        leftName: 'bash 5.3.20',
        rightName: 'osh bash',
        leftMs: 35.8,
        rightMs: 25.8,
        cmd: 'OSH_THEME="font" source ~/.oh-my-bash/oh-my-bash.sh',
        output: 'prompt ready',
      },
      {
        id: 'bcomp',
        label: 'Completions',
        ratio: '20%',
        delta: 'faster than bash 5.3',
        leftName: 'bash 5.3.20',
        rightName: 'osh bash',
        leftMs: 9.8,
        rightMs: 7.8,
        cmd: 'source /usr/share/bash-completion/bash_completion',
        output: 'loaded',
      },
    ],
  },
  sh: {
    id: 'sh',
    shellLabel: 'osh sh',
    defaultScene: 'ploop',
    stageStats: [
      { val: '39x', label: 'arithmetic loops' },
      { val: '30x', label: 'function calls' },
      { val: '19x', label: 'subshells' },
    ],
    scenes: [
      {
        id: 'ploop',
        label: '100k Loop',
        ratio: '39x',
        delta: 'faster than dash',
        leftName: 'dash',
        rightName: 'osh sh',
        leftMs: 94.6,
        rightMs: 2.4,
        cmd: 's=0; i=0; while [ "$i" -lt 100000 ]; do s=$((s + i)); i=$((i + 1)); done',
        output: '4999950000',
      },
      {
        id: 'pcalls',
        label: '50k Calls',
        ratio: '30x',
        delta: 'faster than dash',
        leftName: 'dash',
        rightName: 'osh sh',
        leftMs: 69.3,
        rightMs: 2.33,
        cmd: 'f() { x=$(( $1 + 1 )); }; while [ "$i" -lt 50000 ]; do f "$i"; i=$((i + 1)); done',
        output: '50000 calls',
      },
      {
        id: 'psub',
        label: 'Subshells',
        ratio: '19x',
        delta: 'faster than dash',
        leftName: 'dash',
        rightName: 'osh sh',
        leftMs: 371.7,
        rightMs: 19.2,
        cmd: 'i=0; while [ "$i" -lt 2000 ]; do x=$(echo "$i"); i=$((i + 1)); done',
        output: '2000 subshells',
      },
    ],
  },
  dash: {
    id: 'dash',
    shellLabel: 'osh dash',
    defaultScene: 'ploop',
    stageStats: [
      { val: '39x', label: 'arithmetic loops' },
      { val: '30x', label: 'function calls' },
      { val: '19x', label: 'subshells' },
    ],
    scenes: [
      {
        id: 'ploop',
        label: '100k Loop',
        ratio: '39x',
        delta: 'faster than dash',
        leftName: 'dash',
        rightName: 'osh dash',
        leftMs: 94.6,
        rightMs: 2.4,
        cmd: 's=0; i=0; while [ "$i" -lt 100000 ]; do s=$((s + i)); i=$((i + 1)); done',
        output: '4999950000',
      },
      {
        id: 'pcalls',
        label: '50k Calls',
        ratio: '30x',
        delta: 'faster than dash',
        leftName: 'dash',
        rightName: 'osh dash',
        leftMs: 69.3,
        rightMs: 2.33,
        cmd: 'f() { x=$(( $1 + 1 )); }; while [ "$i" -lt 50000 ]; do f "$i"; i=$((i + 1)); done',
        output: '50000 calls',
      },
      {
        id: 'psub',
        label: 'Subshells',
        ratio: '19x',
        delta: 'faster than dash',
        leftName: 'dash',
        rightName: 'osh dash',
        leftMs: 371.7,
        rightMs: 19.2,
        cmd: 'i=0; while [ "$i" -lt 2000 ]; do x=$(echo "$i"); i=$((i + 1)); done',
        output: '2000 subshells',
      },
    ],
  },
};
