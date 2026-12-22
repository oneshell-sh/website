import { getComputeGroup, getPluginRow, parseMs, shortSpeedup } from './benchmarks';

export type ShellId = 'zsh' | 'bash' | 'dash';

export interface RaceScene {
  id: string;
  label: string;
  ratio: string;
  delta: string;
  meta: string;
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

export const SHELL_ORDER: readonly ShellId[] = ['zsh', 'bash', 'dash'];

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
    shellLabel: 'osh zsh',
    defaultScene: 'calls50k',
    scenes: [
      {
        id: 'calls50k',
        label: '50k Calls',
        ratio: shortSpeedup(zshCalls.speedup),
        delta: `faster than ${zshCalls.nativeLabel}`,
        meta: 'identical stdout · warm',
        leftName: zshCalls.nativeLabel,
        rightName: zshCalls.oshLabel,
        leftMs: parseMs(zshCalls.nativeDisplay),
        rightMs: parseMs(zshCalls.oshDisplay),
        output: '1250975000',
      },
      {
        id: 'highlight',
        label: 'Live Highlight',
        ratio: shortSpeedup(zshSyntaxLive.delta),
        delta: `faster than ${zshSyntaxLive.nativeShell}`,
        meta: 'unmodified plugin · warm',
        leftName: zshSyntaxLive.nativeShell,
        rightName: 'osh zsh',
        leftMs: parseMs(zshSyntaxLive.nativeMs),
        rightMs: parseMs(zshSyntaxLive.oshWarm),
        output: '100 redraws',
      },
      {
        id: 'omz',
        label: 'Oh My Zsh',
        ratio: shortSpeedup(omzFour.delta),
        delta: `faster than ${omzFour.nativeShell}`,
        meta: 'warm startup · default JIT',
        leftName: omzFour.nativeShell,
        rightName: 'osh zsh',
        leftMs: parseMs(omzFour.nativeMs),
        rightMs: parseMs(omzFour.oshWarm),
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
        ratio: shortSpeedup(bashLoop.speedup),
        delta: `faster than ${bashLoop.nativeLabel}`,
        meta: 'identical stdout · warm',
        leftName: bashLoop.nativeLabel,
        rightName: bashLoop.oshLabel,
        leftMs: parseMs(bashLoop.nativeDisplay),
        rightMs: parseMs(bashLoop.oshDisplay),
        output: '61320287008',
      },
      {
        id: 'omb',
        label: 'Oh My Bash',
        ratio: shortSpeedup(ombDefault.delta),
        delta: `faster than ${ombDefault.nativeShell}`,
        meta: 'warm startup · default JIT',
        leftName: ombDefault.nativeShell,
        rightName: 'osh bash',
        leftMs: parseMs(ombDefault.nativeMs),
        rightMs: parseMs(ombDefault.oshWarm),
        output: 'prompt ready',
      },
      {
        id: 'bcomp',
        label: 'Completions',
        ratio: shortSpeedup(bashComp.delta),
        delta: `faster than ${bashComp.nativeShell}`,
        meta: 'warm startup · default JIT',
        leftName: bashComp.nativeShell,
        rightName: 'osh bash',
        leftMs: parseMs(bashComp.nativeMs),
        rightMs: parseMs(bashComp.oshWarm),
        output: 'loaded',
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
        ratio: shortSpeedup(dashLoop.speedup),
        delta: `faster than ${dashLoop.nativeLabel}`,
        meta: 'identical stdout · warm',
        leftName: dashLoop.nativeLabel,
        rightName: dashLoop.oshLabel,
        leftMs: parseMs(dashLoop.nativeDisplay),
        rightMs: parseMs(dashLoop.oshDisplay),
        output: '15329963792',
      },
      {
        id: 'pcalls',
        label: '50k Calls',
        ratio: shortSpeedup(dashCalls.speedup),
        delta: `faster than ${dashCalls.nativeLabel}`,
        meta: 'identical stdout · warm',
        leftName: dashCalls.nativeLabel,
        rightName: dashCalls.oshLabel,
        leftMs: parseMs(dashCalls.nativeDisplay),
        rightMs: parseMs(dashCalls.oshDisplay),
        output: '50000 calls',
      },
      {
        id: 'psub',
        label: 'Subshells',
        ratio: shortSpeedup(dashSub.speedup),
        delta: `faster than ${dashSub.nativeLabel}`,
        meta: 'identical stdout · warm',
        leftName: dashSub.nativeLabel,
        rightName: dashSub.oshLabel,
        leftMs: parseMs(dashSub.nativeDisplay),
        rightMs: parseMs(dashSub.oshDisplay),
        output: '2000 subshells',
      },
    ],
  },
};
