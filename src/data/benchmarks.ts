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
    plugin: 'zsh-autosuggestions',
    workload: '200 live lookups (502 history)',
    oshWarm: '5.88 ms',
    nativeMs: '12.0 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '2.04x faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: '100 live highlights (1,300 spans)',
    oshWarm: '117.9 ms',
    nativeMs: '236.8 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '2.01x faster',
  },
  {
    plugin: 'Oh My Bash (default)',
    workload: 'font theme, git + bashmarks startup',
    oshWarm: '25.9 ms',
    nativeMs: '35.9 ms',
    nativeShell: 'bash 5.3.20',
    delta: '28% faster',
  },
  {
    plugin: 'fast-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '6.66 ms',
    nativeMs: '9.04 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '26% faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '5.05 ms',
    nativeMs: '6.82 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '26% faster',
  },
  {
    plugin: 'rupa/z',
    workload: 'z.sh source load',
    oshWarm: '1.95 ms',
    nativeMs: '2.38 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '18% faster',
  },
  {
    plugin: 'compinit -C',
    workload: 'Warm dump (1,810 comps)',
    oshWarm: '5.52 ms',
    nativeMs: '6.51 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '15% faster',
  },
  {
    plugin: 'Oh My Zsh (4 plugins)',
    workload: 'git, autosuggest, syntax-hl, you-should-use',
    oshWarm: '42.6 ms',
    nativeMs: '50.2 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '15% faster',
  },
  {
    plugin: 'OMZ + fast-syntax-hl',
    workload: 'git, autosuggest, fast-syntax-hl, zsh-completions',
    oshWarm: '37.9 ms',
    nativeMs: '44.6 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '15% faster',
  },
  {
    plugin: 'bash-completion',
    workload: 'Source load',
    oshWarm: '8.03 ms',
    nativeMs: '9.28 ms',
    nativeShell: 'bash 5.3.20',
    delta: '13% faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: 'Source load',
    oshWarm: '2.89 ms',
    nativeMs: '3.31 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '13% faster',
  },
  {
    plugin: 'OMZ + P10k + 3 plugins',
    workload: 'Startup, warm dump',
    oshWarm: '47.6 ms',
    nativeMs: '54.3 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '12% faster',
  },
  {
    plugin: 'Oh My Bash (200 prompts)',
    workload: 'font theme + git plugin prompt loop',
    oshWarm: '1079.5 ms',
    nativeMs: '1195.7 ms',
    nativeShell: 'bash 5.3.20',
    delta: '10% faster',
  },
  {
    plugin: 'Powerlevel10k',
    workload: 'Source load',
    oshWarm: '6.32 ms',
    nativeMs: '4.43 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '1.9 ms slower',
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
        speedup: '113x faster',
        oshLabel: 'osh zsh',
        oshMs: 3.07,
        oshDisplay: '3.07 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 347.35,
        nativeDisplay: '347.3 ms',
      },
      {
        label: 'Arithmetic loop (200k)',
        speedup: '54x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.4,
        oshDisplay: '2.40 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 128.38,
        nativeDisplay: '128.4 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '36x faster',
        oshLabel: 'osh zsh',
        oshMs: 19.29,
        oshDisplay: '19.3 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 693.46,
        nativeDisplay: '693.5 ms',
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
        speedup: '103x faster',
        oshLabel: 'osh bash',
        oshMs: 2.57,
        oshDisplay: '2.57 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 264.97,
        nativeDisplay: '265.0 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '58x faster',
        oshLabel: 'osh bash',
        oshMs: 2.82,
        oshDisplay: '2.82 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 164.36,
        nativeDisplay: '164.4 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '43x faster',
        oshLabel: 'osh bash',
        oshMs: 19.94,
        oshDisplay: '19.9 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 862.04,
        nativeDisplay: '862.0 ms',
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
        oshMs: 2.39,
        oshDisplay: '2.39 ms',
        nativeLabel: 'dash',
        nativeMs: 92.88,
        nativeDisplay: '92.9 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '26x faster',
        oshLabel: 'osh dash',
        oshMs: 2.5,
        oshDisplay: '2.50 ms',
        nativeLabel: 'dash',
        nativeMs: 64.93,
        nativeDisplay: '64.9 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '19x faster',
        oshLabel: 'osh dash',
        oshMs: 20.14,
        oshDisplay: '20.1 ms',
        nativeLabel: 'dash',
        nativeMs: 385.0,
        nativeDisplay: '385.0 ms',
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
        speedup: '2.04x faster',
        oshLabel: 'osh zsh',
        oshMs: 5.88,
        oshDisplay: '5.88 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 12.01,
        nativeDisplay: '12.0 ms',
      },
      {
        label: 'zsh-syntax-highlighting (100x)',
        speedup: '2.01x faster',
        oshLabel: 'osh zsh',
        oshMs: 117.92,
        oshDisplay: '117.9 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 236.84,
        nativeDisplay: '236.8 ms',
      },
      {
        label: 'Oh My Bash (default)',
        speedup: '28% faster',
        oshLabel: 'osh bash',
        oshMs: 25.88,
        oshDisplay: '25.9 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 35.94,
        nativeDisplay: '35.9 ms',
      },
      {
        label: 'Oh My Zsh (4 plugins)',
        speedup: '15% faster',
        oshLabel: 'osh zsh',
        oshMs: 42.59,
        oshDisplay: '42.6 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 50.24,
        nativeDisplay: '50.2 ms',
      },
      {
        label: 'OMZ + P10k + 3 plugins',
        speedup: '12% faster',
        oshLabel: 'osh zsh',
        oshMs: 47.59,
        oshDisplay: '47.6 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 54.32,
        nativeDisplay: '54.3 ms',
      },
    ],
    reproduceCmd:
      'source zsh-syntax-highlighting.zsh; BUFFER="git commit -m \'hello world\' && cargo test --release | rg -i pattern"; for i in {1..100}; do region_highlight=(); _zsh_highlight_highlighter_main_paint; done',
  },
];
