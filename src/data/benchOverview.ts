import {
  DIALECT_BENCH_TABS,
  PLUGIN_BENCH_ROWS,
  barWidthPct,
  getComputeGroup,
  getPluginRow,
  shortSpeedup,
  type BenchGroup,
  type PluginBenchRow,
} from './benchmarks';

export interface BenchMiniBar {
  label: string;
  oshPct: number;
  nativePct: number;
  speedLabel: string;
  isSlower?: boolean;
}

export interface BenchSummaryCard {
  title: string;
  tag: string;
  oshValue: string;
  oshCaption: string;
  badge: string;
  nativeValue: string;
  nativeCaption: string;
  meta: string;
  href: string;
  linkLabel: string;
  bars: readonly BenchMiniBar[];
}

function barFromGroup(label: string, group: BenchGroup): BenchMiniBar {
  const maxMs = Math.max(group.oshMs, group.nativeMs);
  return {
    label,
    oshPct: barWidthPct(group.oshMs, maxMs),
    nativePct: barWidthPct(group.nativeMs, maxMs),
    speedLabel: shortSpeedup(group.speedup),
    isSlower: group.oshMs > group.nativeMs,
  };
}

function barFromPlugin(label: string, row: PluginBenchRow): BenchMiniBar {
  const maxMs = Math.max(row.oshMs, row.nativeMsNum);
  return {
    label,
    oshPct: barWidthPct(row.oshMs, maxMs),
    nativePct: barWidthPct(row.nativeMsNum, maxMs),
    speedLabel: shortSpeedup(row.delta),
    isSlower: row.oshMs > row.nativeMsNum,
  };
}

const computeCount = DIALECT_BENCH_TABS.reduce((sum, tab) => sum + tab.groups.length, 0);
const pluginCount = PLUGIN_BENCH_ROWS.filter((row) => row.category === 'plugin').length;
const startupCount = PLUGIN_BENCH_ROWS.filter((row) => row.category === 'startup').length;

const zshCalls = getComputeGroup('zsh', 0);
const zshLoop = getComputeGroup('zsh', 1);
const bashLoop = getComputeGroup('bash', 0);
const bashSub = getComputeGroup('bash', 2);
const dashLoop = getComputeGroup('posix', 0);

const zshSyntaxLive = getPluginRow('zsh-syntax-highlighting', '100 live highlights');
const zshAutoLive = getPluginRow('zsh-autosuggestions', '200 live lookups');
const zshSyntaxLoad = getPluginRow('zsh-syntax-highlighting', 'Source load');
const fastSyntaxLoad = getPluginRow('fast-syntax-highlighting', 'Source load');
const p10kLoad = getPluginRow('Powerlevel10k', 'Source load');

const ombDefault = getPluginRow('Oh My Bash (default)', 'font theme');
const compinitC = getPluginRow('compinit -C', 'Warm dump');
const omzFast = getPluginRow('OMZ + fast-syntax-hl', 'git, autosuggest');
const omzFour = getPluginRow('Oh My Zsh (4 plugins)', 'git, autosuggest');
const bashComp = getPluginRow('bash-completion', 'Source load');

export const BENCH_SUMMARY_CARDS: readonly BenchSummaryCard[] = [
  {
    title: 'Script compute',
    tag: 'zsh / bash / dash',
    oshValue: zshCalls.oshDisplay,
    oshCaption: 'osh zsh, 50k calls',
    badge: zshCalls.speedup,
    nativeValue: zshCalls.nativeDisplay,
    nativeCaption: zshCalls.nativeLabel,
    meta: `${DIALECT_BENCH_TABS.length} dialects · ${computeCount} workloads`,
    href: '#compute',
    linkLabel: 'See compute',
    bars: [
      barFromGroup('zsh 50k calls', zshCalls),
      barFromGroup('bash 200k loop', bashLoop),
      barFromGroup('zsh 200k loop', zshLoop),
      barFromGroup('bash subshells', bashSub),
      barFromGroup('dash 100k loop', dashLoop),
    ],
  },
  {
    title: 'Interactive plugins',
    tag: 'osh zsh vs zsh 5.9.3',
    oshValue: zshSyntaxLive.oshWarm,
    oshCaption: '100 highlights',
    badge: zshSyntaxLive.delta,
    nativeValue: zshSyntaxLive.nativeMs,
    nativeCaption: zshSyntaxLive.nativeShell,
    meta: `${pluginCount} Zsh plugin workloads`,
    href: '#plugins',
    linkLabel: 'See plugins',
    bars: [
      barFromPlugin('syntax-hl (live)', zshSyntaxLive),
      barFromPlugin('autosuggest (live)', zshAutoLive),
      barFromPlugin('syntax-hl (load)', zshSyntaxLoad),
      barFromPlugin('fast-syntax-hl', fastSyntaxLoad),
      barFromPlugin('Powerlevel10k', p10kLoad),
    ],
  },
  {
    title: 'Frameworks & startup',
    tag: 'osh vs zsh / bash',
    oshValue: ombDefault.oshWarm,
    oshCaption: 'Oh My Bash',
    badge: ombDefault.delta,
    nativeValue: ombDefault.nativeMs,
    nativeCaption: ombDefault.nativeShell,
    meta: `${startupCount} startup workloads`,
    href: '#plugins',
    linkLabel: 'See startup',
    bars: [
      barFromPlugin('Oh My Bash', ombDefault),
      barFromPlugin('compinit -C', compinitC),
      barFromPlugin('OMZ + fast-syntax', omzFast),
      barFromPlugin('Oh My Zsh (4)', omzFour),
      barFromPlugin('bash-completion', bashComp),
    ],
  },
];
