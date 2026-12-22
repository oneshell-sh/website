import {
  getComputeGroup,
  getPluginRow,
  parseMs,
  shortSpeedup,
  type BenchGroup,
  type PluginBenchRow,
} from './benchmarks';

export interface BenchMiniBar {
  label: string;
  oshPct: number;
  speedLabel: string;
}

export interface BenchSummaryCard {
  title: string;
  tag: string;
  question: string;
  oshValue: string;
  oshCaption: string;
  badge: string;
  nativeValue: string;
  nativeCaption: string;
  summary: string;
  meta: string;
  href: string;
  linkLabel: string;
  bars: readonly BenchMiniBar[];
}

function pctFromMs(oshMs: number, nativeMs: number): number {
  if (nativeMs <= 0) return 100;
  return Number(((oshMs / nativeMs) * 100).toFixed(2));
}

function barFromGroup(label: string, group: BenchGroup): BenchMiniBar {
  return {
    label,
    oshPct: pctFromMs(group.oshMs, group.nativeMs),
    speedLabel: shortSpeedup(group.speedup),
  };
}

function barFromPlugin(label: string, row: PluginBenchRow): BenchMiniBar {
  return {
    label,
    oshPct: pctFromMs(parseMs(row.oshWarm), parseMs(row.nativeMs)),
    speedLabel: shortSpeedup(row.delta),
  };
}

const zshCalls = getComputeGroup('zsh', 0);
const zshLoop = getComputeGroup('zsh', 1);
const bashLoop = getComputeGroup('bash', 0);
const bashSub = getComputeGroup('bash', 2);
const dashLoop = getComputeGroup('posix', 0);

const zshSyntaxLive = getPluginRow('zsh-syntax-highlighting', '100 live highlights');
const zshAutoLive = getPluginRow('zsh-autosuggestions', '200 live lookups');
const fastSyntaxLoad = getPluginRow('fast-syntax-highlighting', 'Source load');
const zshSyntaxLoad = getPluginRow('zsh-syntax-highlighting', 'Source load');
const p10kLoad = getPluginRow('Powerlevel10k', 'Source load');

const ombDefault = getPluginRow('Oh My Bash (default)', 'font theme');
const omzFour = getPluginRow('Oh My Zsh (4 plugins)', 'git, autosuggest');
const bashComp = getPluginRow('bash-completion', 'Source load');
const omzP10k = getPluginRow('OMZ + P10k + 3 plugins', 'Startup');
const compinitC = getPluginRow('compinit -C', 'Warm dump');

export const BENCH_SUMMARY_CARDS: readonly BenchSummaryCard[] = [
  {
    title: 'Script compute',
    tag: 'zsh / bash / dash',
    question: 'How fast are hot loops, calls, and subshells?',
    oshValue: zshCalls.oshDisplay,
    oshCaption: 'osh zsh, 50k calls',
    badge: zshCalls.speedup,
    nativeValue: zshCalls.nativeDisplay,
    nativeCaption: zshCalls.nativeLabel,
    summary: '19x to 118x faster across all 9 compute workloads in Zsh, Bash, and POSIX.',
    meta: '3 dialects · 9 workloads',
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
    tag: 'osh zsh vs zsh 5.9.2',
    question: 'How fast do unmodified Zsh plugins respond and load?',
    oshValue: zshSyntaxLive.oshWarm,
    oshCaption: '100 live highlights',
    badge: zshSyntaxLive.delta,
    nativeValue: zshSyntaxLive.nativeMs,
    nativeCaption: zshSyntaxLive.nativeShell,
    summary: 'Faster on every tested Zsh plugin, including 2.04x on live syntax highlighting.',
    meta: '6 Zsh plugin workloads',
    href: '#plugins',
    linkLabel: 'See plugins',
    bars: [
      barFromPlugin('syntax-hl (live)', zshSyntaxLive),
      barFromPlugin('autosuggest (live)', zshAutoLive),
      barFromPlugin('fast-syntax-hl', fastSyntaxLoad),
      barFromPlugin('syntax-hl (load)', zshSyntaxLoad),
      barFromPlugin('Powerlevel10k', p10kLoad),
    ],
  },
  {
    title: 'Frameworks & startup',
    tag: 'osh vs zsh / bash',
    question: 'How much faster do full setups and completions load?',
    oshValue: ombDefault.oshWarm,
    oshCaption: 'Oh My Bash default',
    badge: ombDefault.delta,
    nativeValue: ombDefault.nativeMs,
    nativeCaption: ombDefault.nativeShell,
    summary: '13% to 28% faster warm startup across Oh My Bash, Oh My Zsh, and completions.',
    meta: '8 startup workloads',
    href: '#plugins',
    linkLabel: 'See startup',
    bars: [
      barFromPlugin('Oh My Bash', ombDefault),
      barFromPlugin('Oh My Zsh (4)', omzFour),
      barFromPlugin('bash-completion', bashComp),
      barFromPlugin('OMZ + P10k', omzP10k),
      barFromPlugin('compinit -C', compinitC),
    ],
  },
];
