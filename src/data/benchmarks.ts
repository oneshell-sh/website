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
    oshWarm: '5.98 ms',
    oshNoCache: '6.39 ms',
    nativeMs: '11.38 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '1.90x faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: '100 live highlights (1,300 spans)',
    oshWarm: '118.6 ms',
    oshNoCache: '120.9 ms',
    nativeMs: '235.6 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '1.99x faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '5.44 ms',
    oshNoCache: '7.73 ms',
    nativeMs: '7.16 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '24% faster',
  },
  {
    plugin: 'bash-completion',
    workload: 'Source load',
    oshWarm: '8.60 ms',
    oshNoCache: '11.9 ms',
    nativeMs: '9.35 ms',
    nativeShell: 'bash 5.3.20',
    delta: '8% faster',
  },
  {
    plugin: 'Oh My Bash (200 prompts)',
    workload: 'font theme + git plugin prompt loop',
    oshWarm: '1034.8 ms',
    oshNoCache: '1077.9 ms',
    nativeMs: '1150.7 ms',
    nativeShell: 'bash 5.3.20',
    delta: '10% faster',
  },
  {
    plugin: 'rupa/z',
    workload: 'z.sh source load',
    oshWarm: '2.19 ms',
    oshNoCache: '2.35 ms',
    nativeMs: '2.55 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '14% faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: 'Source load',
    oshWarm: '2.58 ms',
    oshNoCache: '3.52 ms',
    nativeMs: '2.66 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '3% faster',
  },
  {
    plugin: 'compinit -C',
    workload: 'Warm dump (1,810 comps)',
    oshWarm: '6.15 ms',
    oshNoCache: '6.93 ms',
    nativeMs: '6.40 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '4% faster',
  },
  {
    plugin: 'fast-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '7.16 ms',
    oshNoCache: '7.80 ms',
    nativeMs: '8.93 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '20% faster',
  },
  {
    plugin: 'Powerlevel10k',
    workload: 'Source load',
    oshWarm: '13.4 ms',
    oshNoCache: '20.0 ms',
    nativeMs: '15.3 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '13% faster',
  },
  {
    plugin: 'Oh My Zsh (4 plugins)',
    workload: 'git, autosuggest, syntax-hl, you-should-use',
    oshWarm: '43.1 ms',
    oshNoCache: '50.2 ms',
    nativeMs: '51.1 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '16% faster',
  },
  {
    plugin: 'OMZ + fast-syntax-hl',
    workload: 'git, autosuggest, fast-syntax-hl, zsh-completions',
    oshWarm: '38.1 ms',
    oshNoCache: '44.1 ms',
    nativeMs: '43.8 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '13% faster',
  },
  {
    plugin: 'OMZ + P10k + 3 plugins',
    workload: 'Startup, warm dump',
    oshWarm: '66.6 ms',
    oshNoCache: '70.7 ms',
    nativeMs: '65.5 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '1.1 ms slower',
  },
  {
    plugin: 'Oh My Bash (default)',
    workload: 'font theme, git + bashmarks startup',
    oshWarm: '36.0 ms',
    oshNoCache: '34.5 ms',
    nativeMs: '36.9 ms',
    nativeShell: 'bash 5.3.20',
    delta: '2.4% faster',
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
        speedup: '121x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.841,
        oshDisplay: '2.84 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 344.162,
        nativeDisplay: '344.2 ms',
      },
      {
        label: 'Arithmetic loop (200k)',
        speedup: '57x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.263,
        oshDisplay: '2.26 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 128.109,
        nativeDisplay: '128.1 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '36x faster',
        oshLabel: 'osh zsh',
        oshMs: 19.122,
        oshDisplay: '19.1 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 694.426,
        nativeDisplay: '694.4 ms',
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
        speedup: '101x faster',
        oshLabel: 'osh bash',
        oshMs: 2.601,
        oshDisplay: '2.60 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 263.182,
        nativeDisplay: '263.2 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '62x faster',
        oshLabel: 'osh bash',
        oshMs: 2.628,
        oshDisplay: '2.63 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 163.941,
        nativeDisplay: '163.9 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '41x faster',
        oshLabel: 'osh bash',
        oshMs: 20.004,
        oshDisplay: '20.0 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 826.59,
        nativeDisplay: '826.6 ms',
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
        speedup: '39x faster',
        oshLabel: 'osh dash',
        oshMs: 2.483,
        oshDisplay: '2.48 ms',
        nativeLabel: 'dash',
        nativeMs: 96.404,
        nativeDisplay: '96.4 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '30x faster',
        oshLabel: 'osh dash',
        oshMs: 2.433,
        oshDisplay: '2.43 ms',
        nativeLabel: 'dash',
        nativeMs: 71.915,
        nativeDisplay: '71.9 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '19x faster',
        oshLabel: 'osh dash',
        oshMs: 19.447,
        oshDisplay: '19.4 ms',
        nativeLabel: 'dash',
        nativeMs: 368.303,
        nativeDisplay: '368.3 ms',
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
        speedup: '1.99x faster',
        oshLabel: 'osh zsh',
        oshMs: 118.584,
        oshDisplay: '118.6 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 235.61,
        nativeDisplay: '235.6 ms',
      },
      {
        label: 'zsh-autosuggestions (200x)',
        speedup: '1.90x faster',
        oshLabel: 'osh zsh',
        oshMs: 5.981,
        oshDisplay: '5.98 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 11.382,
        nativeDisplay: '11.38 ms',
      },
      {
        label: 'Oh My Zsh (4 plugins)',
        speedup: '16% faster',
        oshLabel: 'osh zsh',
        oshMs: 43.12,
        oshDisplay: '43.1 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 51.108,
        nativeDisplay: '51.1 ms',
      },
      {
        label: 'Oh My Bash (200 prompts)',
        speedup: '10% faster',
        oshLabel: 'osh bash',
        oshMs: 1034.815,
        oshDisplay: '1034.8 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 1150.743,
        nativeDisplay: '1150.7 ms',
      },
      {
        label: 'bash-completion (load)',
        speedup: '8% faster',
        oshLabel: 'osh bash',
        oshMs: 8.596,
        oshDisplay: '8.60 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 9.349,
        nativeDisplay: '9.35 ms',
      },
    ],
    reproduceCmd:
      'source zsh-syntax-highlighting.zsh; BUFFER="git commit -m \'hello world\' && cargo test --release | rg -i pattern"; for i in {1..100}; do region_highlight=(); _zsh_highlight_highlighter_main_paint; done',
  },
];
