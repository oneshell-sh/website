import { getComputeGroup, getPluginRow } from './benchmarks';

export type ShellId = 'zsh' | 'bash' | 'dash';

export interface InstallMethod {
  id: 'script' | 'brew' | 'binstall' | 'agent';
  label: string;
  cmd: string;
  copyLabel: string;
  copiedStatus: string;
}

export const INSTALL_METHODS: readonly InstallMethod[] = [
  {
    id: 'script',
    label: 'Script',
    cmd: 'curl -fsSL https://oneshell.sh/install.sh | bash',
    copyLabel: 'Copy install script command',
    copiedStatus: 'Command copied.',
  },
  {
    id: 'brew',
    label: 'Homebrew',
    cmd: 'brew tap oneshell-sh/tap && brew trust oneshell-sh/tap && brew install osh',
    copyLabel: 'Copy Homebrew install command',
    copiedStatus: 'Command copied.',
  },
  {
    id: 'binstall',
    label: 'binstall',
    cmd: 'cargo binstall osh && osh install-shims',
    copyLabel: 'Copy cargo-binstall command',
    copiedStatus: 'Command copied.',
  },
  {
    id: 'agent',
    label: 'Agent',
    cmd: 'Read https://oneshell.sh/setup.md and set up osh safely on this machine.',
    copyLabel: 'Copy agent setup prompt',
    copiedStatus: 'Prompt copied.',
  },
];

export interface RaceScene {
  id: string;
  label: string;
  ratio: string;
  leftName: string;
  rightName: string;
  leftMs: number;
  rightMs: number;
}

export interface ShellInstrumentData {
  id: ShellId;
  scenes: readonly RaceScene[];
}

export const SHELL_ORDER: readonly ShellId[] = ['zsh', 'bash', 'dash'];

function formatMultiplier(nativeMs: number, oshMs: number): string {
  const ratio = oshMs > 0 ? nativeMs / oshMs : 1;
  return ratio >= 10 ? `${Math.round(ratio)}x` : `${ratio.toFixed(2)}x`;
}

const zshCalls = getComputeGroup('zsh', 0);
const zshSyntaxLive = getPluginRow('zsh-syntax-highlighting', '100 live highlights');
const omzFour = getPluginRow('Oh My Zsh (4 plugins)', 'git, autosuggest');

const bashLoop = getComputeGroup('bash', 0);
const ombDefault = getPluginRow('Oh My Bash (default)', 'font theme');
const bashComp = getPluginRow('bash-completion', 'Source load');

const dashLoop = getComputeGroup('posix', 0);
const dashCalls = getComputeGroup('posix', 1);
const dashSub = getComputeGroup('posix', 2);

export const SHELL_DATA: Record<ShellId, ShellInstrumentData> = {
  zsh: {
    id: 'zsh',
    scenes: [
      {
        id: 'calls50k',
        label: '50k function calls',
        ratio: formatMultiplier(zshCalls.nativeMs, zshCalls.oshMs),
        leftName: zshCalls.nativeLabel,
        rightName: zshCalls.oshLabel,
        leftMs: zshCalls.nativeMs,
        rightMs: zshCalls.oshMs,
      },
      {
        id: 'highlight',
        label: 'Syntax highlighting',
        ratio: formatMultiplier(zshSyntaxLive.nativeMsNum, zshSyntaxLive.oshMs),
        leftName: zshSyntaxLive.nativeShell,
        rightName: 'osh zsh',
        leftMs: zshSyntaxLive.nativeMsNum,
        rightMs: zshSyntaxLive.oshMs,
      },
      {
        id: 'omz',
        label: 'Oh My Zsh startup',
        ratio: formatMultiplier(omzFour.nativeMsNum, omzFour.oshMs),
        leftName: omzFour.nativeShell,
        rightName: 'osh zsh',
        leftMs: omzFour.nativeMsNum,
        rightMs: omzFour.oshMs,
      },
    ],
  },
  bash: {
    id: 'bash',
    scenes: [
      {
        id: 'loop200k',
        label: '200k loop',
        ratio: formatMultiplier(bashLoop.nativeMs, bashLoop.oshMs),
        leftName: bashLoop.nativeLabel,
        rightName: bashLoop.oshLabel,
        leftMs: bashLoop.nativeMs,
        rightMs: bashLoop.oshMs,
      },
      {
        id: 'omb',
        label: 'Oh My Bash startup',
        ratio: formatMultiplier(ombDefault.nativeMsNum, ombDefault.oshMs),
        leftName: ombDefault.nativeShell,
        rightName: 'osh bash',
        leftMs: ombDefault.nativeMsNum,
        rightMs: ombDefault.oshMs,
      },
      {
        id: 'bcomp',
        label: 'bash-completion',
        ratio: formatMultiplier(bashComp.nativeMsNum, bashComp.oshMs),
        leftName: bashComp.nativeShell,
        rightName: 'osh bash',
        leftMs: bashComp.nativeMsNum,
        rightMs: bashComp.oshMs,
      },
    ],
  },
  dash: {
    id: 'dash',
    scenes: [
      {
        id: 'ploop',
        label: '100k loop',
        ratio: formatMultiplier(dashLoop.nativeMs, dashLoop.oshMs),
        leftName: dashLoop.nativeLabel,
        rightName: dashLoop.oshLabel,
        leftMs: dashLoop.nativeMs,
        rightMs: dashLoop.oshMs,
      },
      {
        id: 'pcalls',
        label: '50k function calls',
        ratio: formatMultiplier(dashCalls.nativeMs, dashCalls.oshMs),
        leftName: dashCalls.nativeLabel,
        rightName: dashCalls.oshLabel,
        leftMs: dashCalls.nativeMs,
        rightMs: dashCalls.oshMs,
      },
      {
        id: 'psub',
        label: '2k subshells',
        ratio: formatMultiplier(dashSub.nativeMs, dashSub.oshMs),
        leftName: dashSub.nativeLabel,
        rightName: dashSub.oshLabel,
        leftMs: dashSub.nativeMs,
        rightMs: dashSub.oshMs,
      },
    ],
  },
};
