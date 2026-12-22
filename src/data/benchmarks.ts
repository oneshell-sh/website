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
  nativeMs: string;
  nativeShell: string;
  delta: string;
}

export const PLUGIN_BENCH_METHOD =
  'Linux x86-64 (AMD Ryzen 7 8845HS, 16 threads). Warm startup in default JIT mode on unmodified upstream plugins with isolated completion cache per shell. Median of 9 runs after 2 warmups; identical output verified.';

export const PLUGIN_BENCH_ROWS: readonly PluginBenchRow[] = [
  {
    plugin: 'zsh-syntax-highlighting',
    workload: '100 live highlights (1,300 spans)',
    oshWarm: '116.9 ms',
    nativeMs: '238.4 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '2.04x faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: '200 live lookups (502 history)',
    oshWarm: '6.41 ms',
    nativeMs: '10.9 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '1.70x faster',
  },
  {
    plugin: 'Oh My Bash (default)',
    workload: 'font theme, git + bashmarks startup',
    oshWarm: '25.8 ms',
    nativeMs: '35.8 ms',
    nativeShell: 'bash 5.3.20',
    delta: '28% faster',
  },
  {
    plugin: 'fast-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '7.04 ms',
    nativeMs: '9.66 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '27% faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '5.37 ms',
    nativeMs: '7.27 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '26% faster',
  },
  {
    plugin: 'Oh My Zsh (4 plugins)',
    workload: 'git, autosuggest, syntax-hl, you-should-use',
    oshWarm: '40.4 ms',
    nativeMs: '51.2 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '21% faster',
  },
  {
    plugin: 'bash-completion',
    workload: 'Source load',
    oshWarm: '7.80 ms',
    nativeMs: '9.80 ms',
    nativeShell: 'bash 5.3.20',
    delta: '20% faster',
  },
  {
    plugin: 'rupa/z',
    workload: 'z.sh source load',
    oshWarm: '2.16 ms',
    nativeMs: '2.65 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '19% faster',
  },
  {
    plugin: 'OMZ + P10k + 3 plugins',
    workload: 'Startup, warm dump',
    oshWarm: '43.5 ms',
    nativeMs: '51.3 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '15% faster',
  },
  {
    plugin: 'OMZ + fast-syntax-hl',
    workload: 'git, autosuggest, fast-syntax-hl, zsh-completions',
    oshWarm: '38.4 ms',
    nativeMs: '45.1 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '15% faster',
  },
  {
    plugin: 'compinit -C',
    workload: 'Warm dump (1,810 comps)',
    oshWarm: '5.52 ms',
    nativeMs: '6.46 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '15% faster',
  },
  {
    plugin: 'Oh My Bash (200 prompts)',
    workload: 'font theme + git plugin prompt loop',
    oshWarm: '1053.1 ms',
    nativeMs: '1217.0 ms',
    nativeShell: 'bash 5.3.20',
    delta: '13% faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: 'Source load',
    oshWarm: '2.79 ms',
    nativeMs: '2.88 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '3% faster',
  },
  {
    plugin: 'Powerlevel10k',
    workload: 'Source load',
    oshWarm: '3.92 ms',
    nativeMs: '3.57 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '0.3 ms slower',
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
        speedup: '118x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.92,
        oshDisplay: '2.92 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 344.23,
        nativeDisplay: '344.2 ms',
      },
      {
        label: 'Arithmetic loop (200k)',
        speedup: '59x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.18,
        oshDisplay: '2.18 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 128.25,
        nativeDisplay: '128.2 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '36x faster',
        oshLabel: 'osh zsh',
        oshMs: 19.49,
        oshDisplay: '19.5 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 701.6,
        nativeDisplay: '701.6 ms',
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
        speedup: '100x faster',
        oshLabel: 'osh bash',
        oshMs: 2.62,
        oshDisplay: '2.62 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 263.48,
        nativeDisplay: '263.5 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '61x faster',
        oshLabel: 'osh bash',
        oshMs: 2.68,
        oshDisplay: '2.68 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 164.36,
        nativeDisplay: '164.4 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '42x faster',
        oshLabel: 'osh bash',
        oshMs: 20.42,
        oshDisplay: '20.4 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 860.72,
        nativeDisplay: '860.7 ms',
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
        oshMs: 2.4,
        oshDisplay: '2.40 ms',
        nativeLabel: 'dash',
        nativeMs: 94.57,
        nativeDisplay: '94.6 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '30x faster',
        oshLabel: 'osh dash',
        oshMs: 2.33,
        oshDisplay: '2.33 ms',
        nativeLabel: 'dash',
        nativeMs: 69.31,
        nativeDisplay: '69.3 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '19x faster',
        oshLabel: 'osh dash',
        oshMs: 19.2,
        oshDisplay: '19.2 ms',
        nativeLabel: 'dash',
        nativeMs: 371.7,
        nativeDisplay: '371.7 ms',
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
        speedup: '2.04x faster',
        oshLabel: 'osh zsh',
        oshMs: 116.92,
        oshDisplay: '116.9 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 238.41,
        nativeDisplay: '238.4 ms',
      },
      {
        label: 'zsh-autosuggestions (200x)',
        speedup: '1.70x faster',
        oshLabel: 'osh zsh',
        oshMs: 6.41,
        oshDisplay: '6.41 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 10.9,
        nativeDisplay: '10.9 ms',
      },
      {
        label: 'Oh My Bash (default)',
        speedup: '28% faster',
        oshLabel: 'osh bash',
        oshMs: 25.77,
        oshDisplay: '25.8 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 35.82,
        nativeDisplay: '35.8 ms',
      },
      {
        label: 'Oh My Zsh (4 plugins)',
        speedup: '21% faster',
        oshLabel: 'osh zsh',
        oshMs: 40.42,
        oshDisplay: '40.4 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 51.25,
        nativeDisplay: '51.2 ms',
      },
      {
        label: 'OMZ + P10k + 3 plugins',
        speedup: '15% faster',
        oshLabel: 'osh zsh',
        oshMs: 43.55,
        oshDisplay: '43.5 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 51.26,
        nativeDisplay: '51.3 ms',
      },
    ],
    reproduceCmd:
      'source zsh-syntax-highlighting.zsh; BUFFER="git commit -m \'hello world\' && cargo test --release | rg -i pattern"; for i in {1..100}; do region_highlight=(); _zsh_highlight_highlighter_main_paint; done',
  },
];
