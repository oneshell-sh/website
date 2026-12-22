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
  output: string;
}

export interface ShellInstrumentData {
  id: ShellId;
  shellLabel: string;
  defaultScene: string;
  scenes: readonly RaceScene[];
}

export const SHELL_ORDER: readonly ShellId[] = ['zsh', 'bash', 'sh', 'dash'];

export const SHELL_DATA: Record<ShellId, ShellInstrumentData> = {
  zsh: {
    id: 'zsh',
    shellLabel: 'osh zsh',
    defaultScene: 'calls50k',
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
        output: 'prompt ready',
      },
    ],
  },
  bash: {
    id: 'bash',
    shellLabel: 'osh bash',
    defaultScene: 'loop200k',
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
        output: 'loaded',
      },
    ],
  },
  sh: {
    id: 'sh',
    shellLabel: 'osh sh',
    defaultScene: 'ploop',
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
        output: '2000 subshells',
      },
    ],
  },
  dash: {
    id: 'dash',
    shellLabel: 'osh dash',
    defaultScene: 'ploop',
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
        output: '2000 subshells',
      },
    ],
  },
};
