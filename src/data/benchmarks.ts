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
    oshWarm: '117.1 ms',
    nativeMs: '232.2 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '1.98x faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: '200 live lookups (502 history)',
    oshWarm: '6.22 ms',
    nativeMs: '11.95 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '1.92x faster',
  },
  {
    plugin: 'Oh My Bash (default)',
    workload: 'font theme, git + bashmarks startup',
    oshWarm: '26.7 ms',
    nativeMs: '36.0 ms',
    nativeShell: 'bash 5.3.20',
    delta: '26% faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '5.39 ms',
    nativeMs: '7.26 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '26% faster',
  },
  {
    plugin: 'fast-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '7.26 ms',
    nativeMs: '9.62 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '25% faster',
  },
  {
    plugin: 'Powerlevel10k',
    workload: 'Source load',
    oshWarm: '13.5 ms',
    nativeMs: '16.0 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '16% faster',
  },
  {
    plugin: 'compinit -C',
    workload: 'Warm dump (1,810 comps)',
    oshWarm: '5.64 ms',
    nativeMs: '6.64 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '15% faster',
  },
  {
    plugin: 'OMZ + fast-syntax-hl',
    workload: 'git, autosuggest, fast-syntax-hl, zsh-completions',
    oshWarm: '38.9 ms',
    nativeMs: '45.2 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '14% faster',
  },
  {
    plugin: 'Oh My Zsh (4 plugins)',
    workload: 'git, autosuggest, syntax-hl, you-should-use',
    oshWarm: '43.4 ms',
    nativeMs: '50.2 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '14% faster',
  },
  {
    plugin: 'rupa/z',
    workload: 'z.sh source load',
    oshWarm: '2.06 ms',
    nativeMs: '2.27 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '9% faster',
  },
  {
    plugin: 'Oh My Bash (200 prompts)',
    workload: 'font theme + git plugin prompt loop',
    oshWarm: '1105.2 ms',
    nativeMs: '1210.9 ms',
    nativeShell: 'bash 5.3.20',
    delta: '9% faster',
  },
  {
    plugin: 'bash-completion',
    workload: 'Source load',
    oshWarm: '8.48 ms',
    nativeMs: '9.26 ms',
    nativeShell: 'bash 5.3.20',
    delta: '8% faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: 'Source load',
    oshWarm: '2.92 ms',
    nativeMs: '2.90 ms',
    nativeShell: 'zsh 5.9.2',
    delta: 'tied',
  },
  {
    plugin: 'OMZ + P10k + 3 plugins',
    workload: 'Startup, warm dump',
    oshWarm: '69.0 ms',
    nativeMs: '64.0 ms',
    nativeShell: 'zsh 5.9.2',
    delta: '5.0 ms slower',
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
        speedup: '117x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.95,
        oshDisplay: '2.95 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 345.46,
        nativeDisplay: '345.5 ms',
      },
      {
        label: 'Arithmetic loop (200k)',
        speedup: '50x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.52,
        oshDisplay: '2.52 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 126.79,
        nativeDisplay: '126.8 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '37x faster',
        oshLabel: 'osh zsh',
        oshMs: 18.9,
        oshDisplay: '18.9 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 693.59,
        nativeDisplay: '693.6 ms',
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
        speedup: '91x faster',
        oshLabel: 'osh bash',
        oshMs: 2.89,
        oshDisplay: '2.89 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 262.27,
        nativeDisplay: '262.3 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '62x faster',
        oshLabel: 'osh bash',
        oshMs: 2.66,
        oshDisplay: '2.66 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 165.13,
        nativeDisplay: '165.1 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '42x faster',
        oshLabel: 'osh bash',
        oshMs: 20.39,
        oshDisplay: '20.4 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 864.12,
        nativeDisplay: '864.1 ms',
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
        oshMs: 2.66,
        oshDisplay: '2.66 ms',
        nativeLabel: 'dash',
        nativeMs: 96.79,
        nativeDisplay: '96.8 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '26x faster',
        oshLabel: 'osh dash',
        oshMs: 2.68,
        oshDisplay: '2.68 ms',
        nativeLabel: 'dash',
        nativeMs: 69.89,
        nativeDisplay: '69.9 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '19x faster',
        oshLabel: 'osh dash',
        oshMs: 19.51,
        oshDisplay: '19.5 ms',
        nativeLabel: 'dash',
        nativeMs: 366.02,
        nativeDisplay: '366.0 ms',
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
        speedup: '1.98x faster',
        oshLabel: 'osh zsh',
        oshMs: 117.05,
        oshDisplay: '117.1 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 232.18,
        nativeDisplay: '232.2 ms',
      },
      {
        label: 'zsh-autosuggestions (200x)',
        speedup: '1.92x faster',
        oshLabel: 'osh zsh',
        oshMs: 6.22,
        oshDisplay: '6.22 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 11.95,
        nativeDisplay: '11.95 ms',
      },
      {
        label: 'Oh My Bash (default)',
        speedup: '26% faster',
        oshLabel: 'osh bash',
        oshMs: 26.66,
        oshDisplay: '26.7 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 35.96,
        nativeDisplay: '36.0 ms',
      },
      {
        label: 'Powerlevel10k (load)',
        speedup: '16% faster',
        oshLabel: 'osh zsh',
        oshMs: 13.46,
        oshDisplay: '13.5 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 15.97,
        nativeDisplay: '16.0 ms',
      },
      {
        label: 'Oh My Zsh (4 plugins)',
        speedup: '14% faster',
        oshLabel: 'osh zsh',
        oshMs: 43.4,
        oshDisplay: '43.4 ms',
        nativeLabel: 'zsh 5.9.2',
        nativeMs: 50.23,
        nativeDisplay: '50.2 ms',
      },
    ],
    reproduceCmd:
      'source zsh-syntax-highlighting.zsh; BUFFER="git commit -m \'hello world\' && cargo test --release | rg -i pattern"; for i in {1..100}; do region_highlight=(); _zsh_highlight_highlighter_main_paint; done',
  },
];
