export interface BenchBar {
  label: string;
  sublabel: string;
  ms: number;
  display: string;
  tone: 'primary' | 'dark';
}

export interface HeadToHeadBench {
  id: string;
  tabLabel: string;
  title: string;
  subtitle: string;
  headlineRatio: string;
  headlineNote: string;
  bars: readonly BenchBar[];
  methodology: string;
  reproduceCmd: string;
}

export interface PluginBenchRow {
  plugin: string;
  workload: string;
  oshWarm: string;
  oshNoCache: string;
  nativeMs: string;
  nativeShell: string;
  delta: string;
}

export const PLUGIN_BENCH_METHOD =
  'Linux x86-64, 16 cores. Unmodified upstream plugins with isolated completion cache per shell. Median of 9 runs after 2 warmups; identical output verified.';

const HERO_NOTE = 'Linux x86-64 · median of 9 runs · identical output';

export const PLUGIN_BENCH_ROWS: readonly PluginBenchRow[] = [
  {
    plugin: 'zsh-autosuggestions',
    workload: '200 live lookups (502 history)',
    oshWarm: '6.56 ms',
    oshNoCache: '7.22 ms',
    nativeMs: '11.97 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.82x faster',
  },
  {
    plugin: 'rupa/z',
    workload: 'z.sh source load',
    oshWarm: '1.00 ms',
    oshNoCache: '1.26 ms',
    nativeMs: '1.46 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '32% faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: 'Source load',
    oshWarm: '1.60 ms',
    oshNoCache: '2.17 ms',
    nativeMs: '1.93 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '17% faster',
  },
  {
    plugin: 'compinit -C',
    workload: 'Warm dump (1,815 comps)',
    oshWarm: '3.93 ms',
    oshNoCache: '4.94 ms',
    nativeMs: '5.14 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '24% faster',
  },
  {
    plugin: 'bash-completion',
    workload: 'Source load',
    oshWarm: '4.21 ms',
    oshNoCache: '7.29 ms',
    nativeMs: '5.55 ms',
    nativeShell: 'bash 5.3.20',
    delta: '24% faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '4.24 ms',
    oshNoCache: '6.27 ms',
    nativeMs: '5.59 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '24% faster',
  },
  {
    plugin: 'fast-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '6.39 ms',
    oshNoCache: '6.91 ms',
    nativeMs: '7.17 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '11% faster',
  },
  {
    plugin: 'Powerlevel10k',
    workload: 'Source load',
    oshWarm: '15.4 ms',
    oshNoCache: '21.2 ms',
    nativeMs: '17.0 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '10% faster',
  },
  {
    plugin: 'Modern Zsh (5 plugins)',
    workload: 'compinit + P10k + autosuggest + syntax-hl + rupa/z',
    oshWarm: '20.5 ms',
    oshNoCache: '30.6 ms',
    nativeMs: '24.7 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '17% faster',
  },
  {
    plugin: 'Oh My Zsh (4 plugins)',
    workload: 'git, autosuggest, syntax-hl, you-should-use',
    oshWarm: '37.5 ms',
    oshNoCache: '46.3 ms',
    nativeMs: '38.9 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.5 ms faster',
  },
  {
    plugin: 'OMZ + fast-syntax-hl',
    workload: 'git, autosuggest, fast-syntax-hl, zsh-completions',
    oshWarm: '37.7 ms',
    oshNoCache: '42.7 ms',
    nativeMs: '37.0 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '5.0 ms cache win',
  },
  {
    plugin: 'OMZ + P10k + 3 plugins',
    workload: 'Startup, warm dump',
    oshWarm: '47.2 ms',
    oshNoCache: '60.9 ms',
    nativeMs: '47.6 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '13.7 ms cache win',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: '100 live highlights (860 spans)',
    oshWarm: '140.1 ms',
    oshNoCache: '142.5 ms',
    nativeMs: '145.2 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '3.5% faster',
  },
];

export const HERO_BENCHMARKS: readonly HeadToHeadBench[] = [
  {
    id: 'hot-loop',
    tabLabel: 'Hot loop',
    title: 'Arithmetic loop (200k)',
    subtitle: 'Lower is better',
    headlineRatio: '118x faster',
    headlineNote: 'vs Bash 5.3',
    bars: [
      { label: 'osh bash', sublabel: 'JIT', ms: 1.94, display: '1.94 ms', tone: 'primary' },
      { label: 'zsh', sublabel: '5.9.3', ms: 108.11, display: '108.1 ms', tone: 'dark' },
      { label: 'bash', sublabel: '5.3.20', ms: 229.29, display: '229.3 ms', tone: 'dark' },
    ],
    methodology: HERO_NOTE,
    reproduceCmd:
      's=0; i=0; while (( i < 200000 )); do (( s += (i * 3) ^ (i >> 1) )); (( i++ )); done; echo $s',
  },
  {
    id: 'subshells',
    tabLabel: 'Subshells',
    title: 'Subshell $(echo) (2,000x)',
    subtitle: 'In-process, lower is better',
    headlineRatio: '44x faster',
    headlineNote: 'vs Bash 5.3',
    bars: [
      { label: 'osh zsh', sublabel: 'in-process', ms: 13.55, display: '13.6 ms', tone: 'primary' },
      { label: 'zsh', sublabel: '5.9.3', ms: 533.92, display: '533.9 ms', tone: 'dark' },
      { label: 'bash', sublabel: '5.3.20', ms: 635.82, display: '635.8 ms', tone: 'dark' },
    ],
    methodology: HERO_NOTE,
    reproduceCmd:
      'i=0; n=0; while (( i < 2000 )); do x=$(echo "item-$i"); (( n += ${#x} )); (( i++ )); done; echo $n',
  },
  {
    id: 'functions',
    tabLabel: 'Functions',
    title: 'Function calls (50k)',
    subtitle: 'Lower is better',
    headlineRatio: '76x faster',
    headlineNote: 'vs Zsh 5.9.3',
    bars: [
      { label: 'osh bash', sublabel: 'JIT', ms: 2.12, display: '2.12 ms', tone: 'primary' },
      { label: 'bash', sublabel: '5.3.20', ms: 137.33, display: '137.3 ms', tone: 'dark' },
      { label: 'zsh', sublabel: '5.9.3', ms: 198.17, display: '198.2 ms', tone: 'dark' },
    ],
    methodology: HERO_NOTE,
    reproduceCmd:
      'add3() { (( r = $1 + $2 + $3 )); }; s=0; i=0; while (( i < 50000 )); do add3 $i 7 13; (( s += r )); (( i++ )); done; echo $s',
  },
  {
    id: 'plugins',
    tabLabel: 'Plugins',
    title: 'Zsh plugins',
    subtitle: 'Built-in cache, lower is better',
    headlineRatio: 'Up to 1.82x faster',
    headlineNote: 'vs Zsh 5.9.3',
    bars: [
      { label: '5-plugin stack', sublabel: 'osh', ms: 20.52, display: '20.5 ms', tone: 'primary' },
      { label: '5-plugin stack', sublabel: 'zsh 5.9.3', ms: 24.66, display: '24.7 ms', tone: 'dark' },
      { label: 'autosuggest 200x', sublabel: 'osh', ms: 6.56, display: '6.56 ms', tone: 'primary' },
      { label: 'autosuggest 200x', sublabel: 'zsh 5.9.3', ms: 11.97, display: '11.97 ms', tone: 'dark' },
    ],
    methodology: HERO_NOTE,
    reproduceCmd:
      'compinit -C -d /tmp/zcd; source powerlevel10k.zsh-theme; source zsh-autosuggestions.zsh; source zsh-syntax-highlighting.zsh; source z.sh',
  },
];
