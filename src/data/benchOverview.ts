export interface BenchMiniBar {
  label: string;
  oshPct: number;
  speedLabel: string;
}

export interface BenchSummaryCard {
  id: string;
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

export const BENCH_SUMMARY_CARDS: readonly BenchSummaryCard[] = [
  {
    id: 'compute',
    title: 'Script compute',
    tag: 'zsh / bash / dash',
    question: 'How fast are hot loops, calls, and subshells?',
    oshValue: '2.92 ms',
    oshCaption: 'osh zsh, 50k calls',
    badge: '118x faster',
    nativeValue: '344.2 ms',
    nativeCaption: 'zsh 5.9.2',
    summary: '19x to 118x faster across all 9 compute workloads in Zsh, Bash, and POSIX.',
    meta: '3 dialects · 9 workloads',
    href: '#compute',
    linkLabel: 'See compute',
    bars: [
      { label: 'zsh 50k calls', oshPct: 0.85, speedLabel: '118x' },
      { label: 'bash 200k loop', oshPct: 0.99, speedLabel: '100x' },
      { label: 'zsh 200k loop', oshPct: 1.7, speedLabel: '59x' },
      { label: 'bash subshells', oshPct: 2.37, speedLabel: '42x' },
      { label: 'dash 100k loop', oshPct: 2.54, speedLabel: '39x' },
    ],
  },
  {
    id: 'plugins',
    title: 'Interactive plugins',
    tag: 'osh zsh vs zsh 5.9.2',
    question: 'How fast do unmodified Zsh plugins respond and load?',
    oshValue: '116.9 ms',
    oshCaption: '100 live highlights',
    badge: '2.04x faster',
    nativeValue: '238.4 ms',
    nativeCaption: 'zsh 5.9.2',
    summary: 'Faster on every tested Zsh plugin, including 2.04x on live syntax highlighting.',
    meta: '6 Zsh plugin workloads',
    href: '#plugins',
    linkLabel: 'See plugins',
    bars: [
      { label: 'syntax-hl (live)', oshPct: 49.0, speedLabel: '2.04x' },
      { label: 'autosuggest (live)', oshPct: 58.8, speedLabel: '1.70x' },
      { label: 'fast-syntax-hl', oshPct: 72.9, speedLabel: '27%' },
      { label: 'syntax-hl (load)', oshPct: 73.9, speedLabel: '26%' },
      { label: 'Powerlevel10k', oshPct: 93.9, speedLabel: '6%' },
    ],
  },
  {
    id: 'startup',
    title: 'Frameworks & startup',
    tag: 'osh vs zsh / bash',
    question: 'How much faster do full setups and completions load?',
    oshValue: '25.8 ms',
    oshCaption: 'Oh My Bash default',
    badge: '28% faster',
    nativeValue: '35.8 ms',
    nativeCaption: 'bash 5.3.20',
    summary: '13% to 28% faster warm startup across Oh My Bash, Oh My Zsh, and completions.',
    meta: '8 startup workloads',
    href: '#plugins',
    linkLabel: 'See startup',
    bars: [
      { label: 'Oh My Bash', oshPct: 72.1, speedLabel: '28%' },
      { label: 'Oh My Zsh (4)', oshPct: 78.9, speedLabel: '21%' },
      { label: 'bash-completion', oshPct: 79.6, speedLabel: '20%' },
      { label: 'OMZ + P10k', oshPct: 84.8, speedLabel: '15%' },
      { label: 'compinit -C', oshPct: 85.4, speedLabel: '15%' },
    ],
  },
];
