export interface BenchGroup {
  label: string;
  speedup: string;
  oshLabel: string;
  oshMs: number;
  oshDisplay: string;
  nativeLabel: string;
  nativeMs: number;
  nativeDisplay: string;
}

export interface DialectBenchTab {
  id: string;
  tabLabel: string;
  comparison: string;
  groups: readonly BenchGroup[];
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
  'Linux x86-64 (AMD Ryzen 7 8845HS, 16 threads). Default JIT mode on unmodified upstream plugins with isolated completion cache per shell. Median of 9 runs after 2 warmups; identical output verified.';

export const PLUGIN_BENCH_ROWS: readonly PluginBenchRow[] = [
  {
    plugin: 'zsh-autosuggestions',
    workload: '200 live lookups (502 history)',
    oshWarm: '6.18 ms',
    oshNoCache: '6.49 ms',
    nativeMs: '11.70 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '1.89x faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: '100 live highlights (1,300 spans)',
    oshWarm: '116.8 ms',
    oshNoCache: '121.3 ms',
    nativeMs: '234.9 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '2.01x faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '5.56 ms',
    oshNoCache: '7.83 ms',
    nativeMs: '6.91 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '20% faster',
  },
  {
    plugin: 'bash-completion',
    workload: 'Source load',
    oshWarm: '8.57 ms',
    oshNoCache: '12.1 ms',
    nativeMs: '9.32 ms',
    nativeShell: 'bash 5.3.20',
    delta: '8% faster',
  },
  {
    plugin: 'Oh My Bash (200 prompts)',
    workload: 'font theme + git plugin prompt loop',
    oshWarm: '1048.9 ms',
    oshNoCache: '1058.5 ms',
    nativeMs: '1159.8 ms',
    nativeShell: 'bash 5.3.20',
    delta: '10% faster',
  },
  {
    plugin: 'rupa/z',
    workload: 'z.sh source load',
    oshWarm: '2.24 ms',
    oshNoCache: '2.24 ms',
    nativeMs: '2.53 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '12% faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: 'Source load',
    oshWarm: '2.65 ms',
    oshNoCache: '3.61 ms',
    nativeMs: '2.93 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '10% faster',
  },
  {
    plugin: 'compinit -C',
    workload: 'Warm dump (1,810 comps)',
    oshWarm: '5.67 ms',
    oshNoCache: '6.59 ms',
    nativeMs: '6.09 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '7% faster',
  },
  {
    plugin: 'fast-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '7.61 ms',
    oshNoCache: '7.51 ms',
    nativeMs: '9.09 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '16% faster',
  },
  {
    plugin: 'Powerlevel10k',
    workload: 'Source load',
    oshWarm: '13.6 ms',
    oshNoCache: '20.8 ms',
    nativeMs: '15.4 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '11% faster',
  },
  {
    plugin: 'Oh My Zsh (4 plugins)',
    workload: 'git, autosuggest, syntax-hl, you-should-use',
    oshWarm: '47.3 ms',
    oshNoCache: '55.4 ms',
    nativeMs: '48.7 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '2.7% faster',
  },
  {
    plugin: 'OMZ + fast-syntax-hl',
    workload: 'git, autosuggest, fast-syntax-hl, zsh-completions',
    oshWarm: '44.0 ms',
    oshNoCache: '48.0 ms',
    nativeMs: '43.9 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '3.9 ms cache win',
  },
  {
    plugin: 'OMZ + P10k + 3 plugins',
    workload: 'Startup, warm dump',
    oshWarm: '72.7 ms',
    oshNoCache: '74.8 ms',
    nativeMs: '64.4 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '8.3 ms slower',
  },
  {
    plugin: 'Oh My Bash (default)',
    workload: 'font theme, git + bashmarks startup',
    oshWarm: '36.8 ms',
    oshNoCache: '36.0 ms',
    nativeMs: '36.6 ms',
    nativeShell: 'bash 5.3.20',
    delta: '0.2 ms diff',
  },
];

export const DIALECT_BENCH_TABS: readonly DialectBenchTab[] = [
  {
    id: 'zsh',
    tabLabel: 'Zsh',
    comparison: 'osh zsh vs zsh 5.9.2',
    groups: [
      {
        label: 'Function calls (50k)',
        speedup: '128x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.725,
        oshDisplay: '2.72 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 349.262,
        nativeDisplay: '349.3 ms',
      },
      {
        label: 'Arithmetic loop (200k)',
        speedup: '53x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.435,
        oshDisplay: '2.44 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 128.151,
        nativeDisplay: '128.2 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '37x faster',
        oshLabel: 'osh zsh',
        oshMs: 18.606,
        oshDisplay: '18.6 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 680.369,
        nativeDisplay: '680.4 ms',
      },
    ],
    reproduceCmd:
      'add3() { (( r = $1 + $2 + $3 )); }; s=0; i=0; while (( i < 50000 )); do add3 $i 7 13; (( s += r )); (( i++ )); done; echo $s',
  },
  {
    id: 'bash',
    tabLabel: 'Bash',
    comparison: 'osh bash vs bash 5.3',
    groups: [
      {
        label: 'Arithmetic loop (200k)',
        speedup: '94x faster',
        oshLabel: 'osh bash',
        oshMs: 2.874,
        oshDisplay: '2.87 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 270.351,
        nativeDisplay: '270.4 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '61x faster',
        oshLabel: 'osh bash',
        oshMs: 2.735,
        oshDisplay: '2.73 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 167.596,
        nativeDisplay: '167.6 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '41x faster',
        oshLabel: 'osh bash',
        oshMs: 19.911,
        oshDisplay: '19.9 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 824.226,
        nativeDisplay: '824.2 ms',
      },
    ],
    reproduceCmd:
      's=0; i=0; while (( i < 200000 )); do (( s += (i * 3) ^ (i >> 1) )); (( i++ )); done; echo $s',
  },
  {
    id: 'posix',
    tabLabel: 'POSIX',
    comparison: 'osh dash vs dash',
    groups: [
      {
        label: 'Arithmetic loop (100k)',
        speedup: '36x faster',
        oshLabel: 'osh dash',
        oshMs: 2.685,
        oshDisplay: '2.68 ms',
        nativeLabel: 'dash',
        nativeMs: 96.251,
        nativeDisplay: '96.3 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '27x faster',
        oshLabel: 'osh dash',
        oshMs: 2.561,
        oshDisplay: '2.56 ms',
        nativeLabel: 'dash',
        nativeMs: 68.285,
        nativeDisplay: '68.3 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '21x faster',
        oshLabel: 'osh dash',
        oshMs: 19.048,
        oshDisplay: '19.0 ms',
        nativeLabel: 'dash',
        nativeMs: 405.004,
        nativeDisplay: '405.0 ms',
      },
    ],
    reproduceCmd:
      's=0; i=0; while [ "$i" -lt 100000 ]; do s=$(( s + ((i * 3) ^ (i >> 1)) )); i=$(( i + 1 )); done; echo "$s"',
  },
  {
    id: 'plugins',
    tabLabel: 'Plugins',
    comparison: 'osh vs native shell',
    groups: [
      {
        label: 'zsh-syntax-highlighting (100x)',
        speedup: '2.01x faster',
        oshLabel: 'osh zsh',
        oshMs: 116.838,
        oshDisplay: '116.8 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 234.922,
        nativeDisplay: '234.9 ms',
      },
      {
        label: 'zsh-autosuggestions (200x)',
        speedup: '1.89x faster',
        oshLabel: 'osh zsh',
        oshMs: 6.177,
        oshDisplay: '6.18 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 11.701,
        nativeDisplay: '11.70 ms',
      },
      {
        label: 'Oh My Bash (200 prompts)',
        speedup: '10% faster',
        oshLabel: 'osh bash',
        oshMs: 1048.877,
        oshDisplay: '1048.9 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 1159.82,
        nativeDisplay: '1159.8 ms',
      },
      {
        label: 'bash-completion (load)',
        speedup: '8% faster',
        oshLabel: 'osh bash',
        oshMs: 8.568,
        oshDisplay: '8.57 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 9.322,
        nativeDisplay: '9.32 ms',
      },
      {
        label: 'Oh My Zsh (4 plugins)',
        speedup: '2.7% faster',
        oshLabel: 'osh zsh',
        oshMs: 47.344,
        oshDisplay: '47.3 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 48.667,
        nativeDisplay: '48.7 ms',
      },
    ],
    reproduceCmd:
      'source zsh-syntax-highlighting.zsh; BUFFER="git commit -m \'hello world\' && cargo test --release | rg -i pattern"; for i in {1..100}; do region_highlight=(); _zsh_highlight_highlighter_main_paint; done',
  },
];
