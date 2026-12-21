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
  'Linux x86-64, 16 cores. Default JIT mode on unmodified upstream plugins with isolated completion cache per shell. Median of 9 runs after 2 warmups; identical output verified.';

export const PLUGIN_BENCH_ROWS: readonly PluginBenchRow[] = [
  {
    plugin: 'zsh-autosuggestions',
    workload: '200 live lookups (502 history)',
    oshWarm: '6.55 ms',
    oshNoCache: '7.45 ms',
    nativeMs: '12.07 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.84x faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: '100 live highlights (1,300 spans)',
    oshWarm: '111.1 ms',
    oshNoCache: '114.8 ms',
    nativeMs: '176.5 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.59x faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '4.24 ms',
    oshNoCache: '6.88 ms',
    nativeMs: '6.01 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '29% faster',
  },
  {
    plugin: 'bash-completion',
    workload: 'Source load',
    oshWarm: '4.36 ms',
    oshNoCache: '7.39 ms',
    nativeMs: '5.84 ms',
    nativeShell: 'bash 5.3.20',
    delta: '25% faster',
  },
  {
    plugin: 'Oh My Bash (200 prompts)',
    workload: 'font theme + git plugin prompt loop',
    oshWarm: '836.6 ms',
    oshNoCache: '831.7 ms',
    nativeMs: '981.1 ms',
    nativeShell: 'bash 5.3.20',
    delta: '15% faster',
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
    oshWarm: '1.99 ms',
    oshNoCache: '2.55 ms',
    nativeMs: '2.23 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '11% faster',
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
    plugin: 'Oh My Zsh (4 plugins)',
    workload: 'git, autosuggest, syntax-hl, you-should-use',
    oshWarm: '37.2 ms',
    oshNoCache: '45.5 ms',
    nativeMs: '38.1 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '2.5% faster',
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
    plugin: 'Oh My Bash (default)',
    workload: 'font theme, git + bashmarks startup',
    oshWarm: '47.3 ms',
    oshNoCache: '43.7 ms',
    nativeMs: '37.1 ms',
    nativeShell: 'bash 5.3.20',
    delta: '10.2 ms slower',
  },
];

export const DIALECT_BENCH_TABS: readonly DialectBenchTab[] = [
  {
    id: 'zsh',
    tabLabel: 'Zsh',
    comparison: 'osh zsh vs zsh 5.9.3',
    groups: [
      {
        label: 'Function calls (50k)',
        speedup: '76x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.6,
        oshDisplay: '2.60 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 198.17,
        nativeDisplay: '198.2 ms',
      },
      {
        label: 'Arithmetic loop (200k)',
        speedup: '45x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.41,
        oshDisplay: '2.41 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 108.11,
        nativeDisplay: '108.1 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '39x faster',
        oshLabel: 'osh zsh',
        oshMs: 13.55,
        oshDisplay: '13.6 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 533.92,
        nativeDisplay: '533.9 ms',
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
        speedup: '118x faster',
        oshLabel: 'osh bash',
        oshMs: 1.94,
        oshDisplay: '1.94 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 229.29,
        nativeDisplay: '229.3 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '65x faster',
        oshLabel: 'osh bash',
        oshMs: 2.12,
        oshDisplay: '2.12 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 137.33,
        nativeDisplay: '137.3 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '44x faster',
        oshLabel: 'osh bash',
        oshMs: 14.4,
        oshDisplay: '14.4 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 635.82,
        nativeDisplay: '635.8 ms',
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
        speedup: '37x faster',
        oshLabel: 'osh dash',
        oshMs: 2.15,
        oshDisplay: '2.15 ms',
        nativeLabel: 'dash',
        nativeMs: 79.5,
        nativeDisplay: '79.5 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '30x faster',
        oshLabel: 'osh dash',
        oshMs: 1.87,
        oshDisplay: '1.87 ms',
        nativeLabel: 'dash',
        nativeMs: 56.25,
        nativeDisplay: '56.3 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '25x faster',
        oshLabel: 'osh dash',
        oshMs: 16.29,
        oshDisplay: '16.3 ms',
        nativeLabel: 'dash',
        nativeMs: 413.41,
        nativeDisplay: '413.4 ms',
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
        label: 'zsh-autosuggestions (200x)',
        speedup: '1.84x faster',
        oshLabel: 'osh zsh',
        oshMs: 6.55,
        oshDisplay: '6.55 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 12.07,
        nativeDisplay: '12.07 ms',
      },
      {
        label: 'zsh-syntax-highlighting (100x)',
        speedup: '1.59x faster',
        oshLabel: 'osh zsh',
        oshMs: 111.09,
        oshDisplay: '111.1 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 176.45,
        nativeDisplay: '176.5 ms',
      },
      {
        label: 'bash-completion (load)',
        speedup: '25% faster',
        oshLabel: 'osh bash',
        oshMs: 4.36,
        oshDisplay: '4.36 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 5.84,
        nativeDisplay: '5.84 ms',
      },
      {
        label: 'Oh My Bash (200 prompts)',
        speedup: '15% faster',
        oshLabel: 'osh bash',
        oshMs: 836.6,
        oshDisplay: '836.6 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 981.06,
        nativeDisplay: '981.1 ms',
      },
      {
        label: 'Oh My Zsh (4 plugins)',
        speedup: '2.5% faster',
        oshLabel: 'osh zsh',
        oshMs: 37.17,
        oshDisplay: '37.2 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 38.11,
        nativeDisplay: '38.1 ms',
      },
    ],
    reproduceCmd:
      'source zsh-syntax-highlighting.zsh; BUFFER="git commit -m \'hello world\' && cargo test --release | rg -i pattern"; for i in {1..100}; do region_highlight=(); _zsh_highlight_highlighter_main_paint; done',
  },
];
