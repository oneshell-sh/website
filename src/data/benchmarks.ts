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
    oshWarm: '118.4 ms',
    nativeMs: '238.2 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '2.01x faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: '200 live lookups (502 history)',
    oshWarm: '6.11 ms',
    nativeMs: '11.02 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '1.80x faster',
  },
  {
    plugin: 'Oh My Bash (default)',
    workload: 'font theme, git + bashmarks startup',
    oshWarm: '26.0 ms',
    nativeMs: '35.5 ms',
    nativeShell: 'bash 5.3.20',
    delta: '27% faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '5.30 ms',
    nativeMs: '6.99 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '24% faster',
  },
  {
    plugin: 'fast-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '7.63 ms',
    nativeMs: '9.22 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '17% faster',
  },
  {
    plugin: 'Oh My Zsh (4 plugins)',
    workload: 'git, autosuggest, syntax-hl, you-should-use',
    oshWarm: '44.2 ms',
    nativeMs: '51.0 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '13% faster',
  },
  {
    plugin: 'Powerlevel10k',
    workload: 'Source load',
    oshWarm: '13.5 ms',
    nativeMs: '15.3 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '12% faster',
  },
  {
    plugin: 'OMZ + fast-syntax-hl',
    workload: 'git, autosuggest, fast-syntax-hl, zsh-completions',
    oshWarm: '38.5 ms',
    nativeMs: '43.1 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '11% faster',
  },
  {
    plugin: 'compinit -C',
    workload: 'Warm dump (1,810 comps)',
    oshWarm: '5.78 ms',
    nativeMs: '6.31 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '8% faster',
  },
  {
    plugin: 'bash-completion',
    workload: 'Source load',
    oshWarm: '8.22 ms',
    nativeMs: '8.94 ms',
    nativeShell: 'bash 5.3.20',
    delta: '8% faster',
  },
  {
    plugin: 'rupa/z',
    workload: 'z.sh source load',
    oshWarm: '2.22 ms',
    nativeMs: '2.39 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '7% faster',
  },
  {
    plugin: 'Oh My Bash (200 prompts)',
    workload: 'font theme + git plugin prompt loop',
    oshWarm: '1090.9 ms',
    nativeMs: '1166.0 ms',
    nativeShell: 'bash 5.3.20',
    delta: '6% faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: 'Source load',
    oshWarm: '2.89 ms',
    nativeMs: '2.73 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '0.2 ms slower',
  },
  {
    plugin: 'OMZ + P10k + 3 plugins',
    workload: 'Startup, warm dump',
    oshWarm: '69.2 ms',
    nativeMs: '64.4 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '4.8 ms slower',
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
        speedup: '129x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.694,
        oshDisplay: '2.69 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 346.94,
        nativeDisplay: '346.9 ms',
      },
      {
        label: 'Arithmetic loop (200k)',
        speedup: '56x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.273,
        oshDisplay: '2.27 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 128.11,
        nativeDisplay: '128.1 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '37x faster',
        oshLabel: 'osh zsh',
        oshMs: 19.348,
        oshDisplay: '19.3 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 712.79,
        nativeDisplay: '712.8 ms',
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
        speedup: '99x faster',
        oshLabel: 'osh bash',
        oshMs: 2.64,
        oshDisplay: '2.64 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 262.67,
        nativeDisplay: '262.7 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '58x faster',
        oshLabel: 'osh bash',
        oshMs: 2.817,
        oshDisplay: '2.82 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 162.91,
        nativeDisplay: '162.9 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '46x faster',
        oshLabel: 'osh bash',
        oshMs: 19.901,
        oshDisplay: '19.9 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 921.58,
        nativeDisplay: '921.6 ms',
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
        speedup: '42x faster',
        oshLabel: 'osh dash',
        oshMs: 2.252,
        oshDisplay: '2.25 ms',
        nativeLabel: 'dash',
        nativeMs: 94.86,
        nativeDisplay: '94.9 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '27x faster',
        oshLabel: 'osh dash',
        oshMs: 2.514,
        oshDisplay: '2.51 ms',
        nativeLabel: 'dash',
        nativeMs: 68.82,
        nativeDisplay: '68.8 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '20x faster',
        oshLabel: 'osh dash',
        oshMs: 18.472,
        oshDisplay: '18.5 ms',
        nativeLabel: 'dash',
        nativeMs: 365.54,
        nativeDisplay: '365.5 ms',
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
        oshMs: 118.43,
        oshDisplay: '118.4 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 238.18,
        nativeDisplay: '238.2 ms',
      },
      {
        label: 'zsh-autosuggestions (200x)',
        speedup: '1.80x faster',
        oshLabel: 'osh zsh',
        oshMs: 6.11,
        oshDisplay: '6.11 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 11.02,
        nativeDisplay: '11.02 ms',
      },
      {
        label: 'Oh My Bash (default)',
        speedup: '27% faster',
        oshLabel: 'osh bash',
        oshMs: 26.01,
        oshDisplay: '26.0 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 35.53,
        nativeDisplay: '35.5 ms',
      },
      {
        label: 'Oh My Zsh (4 plugins)',
        speedup: '13% faster',
        oshLabel: 'osh zsh',
        oshMs: 44.19,
        oshDisplay: '44.2 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 51.01,
        nativeDisplay: '51.0 ms',
      },
      {
        label: 'bash-completion (load)',
        speedup: '8% faster',
        oshLabel: 'osh bash',
        oshMs: 8.22,
        oshDisplay: '8.22 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 8.94,
        nativeDisplay: '8.94 ms',
      },
    ],
    reproduceCmd:
      'source zsh-syntax-highlighting.zsh; BUFFER="git commit -m \'hello world\' && cargo test --release | rg -i pattern"; for i in {1..100}; do region_highlight=(); _zsh_highlight_highlighter_main_paint; done',
  },
];
