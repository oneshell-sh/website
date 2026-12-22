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
  id: 'zsh' | 'bash' | 'posix';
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
    oshWarm: '114.8 ms',
    nativeMs: '240.2 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '2.09x faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: '200 live lookups (502 history)',
    oshWarm: '5.92 ms',
    nativeMs: '12.0 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '2.03x faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '4.72 ms',
    nativeMs: '8.34 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.77x faster',
  },
  {
    plugin: 'Oh My Bash (default)',
    workload: 'font theme, git + bashmarks startup',
    oshWarm: '26.1 ms',
    nativeMs: '36.6 ms',
    nativeShell: 'bash 5.3.20',
    delta: '29% faster',
  },
  {
    plugin: 'fast-syntax-highlighting',
    workload: 'Source load',
    oshWarm: '7.22 ms',
    nativeMs: '9.47 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '24% faster',
  },
  {
    plugin: 'compinit -C',
    workload: 'Warm dump (2,067 comps)',
    oshWarm: '5.64 ms',
    nativeMs: '7.33 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '23% faster',
  },
  {
    plugin: 'rupa/z',
    workload: 'z.sh source load',
    oshWarm: '1.93 ms',
    nativeMs: '2.45 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '21% faster',
  },
  {
    plugin: 'OMZ + fast-syntax-hl',
    workload: 'git, autosuggest, fast-syntax-hl, zsh-completions',
    oshWarm: '39.3 ms',
    nativeMs: '48.4 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '19% faster',
  },
  {
    plugin: 'Oh My Zsh (4 plugins)',
    workload: 'git, autosuggest, syntax-hl, you-should-use',
    oshWarm: '42.6 ms',
    nativeMs: '52.3 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '18% faster',
  },
  {
    plugin: 'OMZ + P10k + 3 plugins',
    workload: 'Startup, warm dump',
    oshWarm: '44.2 ms',
    nativeMs: '54.0 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '18% faster',
  },
  {
    plugin: 'bash-completion',
    workload: 'Source load',
    oshWarm: '7.70 ms',
    nativeMs: '9.43 ms',
    nativeShell: 'bash 5.3.20',
    delta: '18% faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: 'Source load',
    oshWarm: '2.73 ms',
    nativeMs: '3.21 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '15% faster',
  },
  {
    plugin: 'Oh My Bash (200 prompts)',
    workload: 'font theme + git plugin prompt loop',
    oshWarm: '1097.1 ms',
    nativeMs: '1226.2 ms',
    nativeShell: 'bash 5.3.20',
    delta: '11% faster',
  },
  {
    plugin: 'Powerlevel10k',
    workload: 'Source load',
    oshWarm: '3.95 ms',
    nativeMs: '3.82 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '0.1 ms slower',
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
        speedup: '129x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.75,
        oshDisplay: '2.75 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 353.97,
        nativeDisplay: '354.0 ms',
      },
      {
        label: 'Arithmetic loop (200k)',
        speedup: '46x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.49,
        oshDisplay: '2.49 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 113.85,
        nativeDisplay: '113.9 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '42x faster',
        oshLabel: 'osh zsh',
        oshMs: 20.05,
        oshDisplay: '20.0 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 840.72,
        nativeDisplay: '840.7 ms',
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
        speedup: '95x faster',
        oshLabel: 'osh bash',
        oshMs: 2.82,
        oshDisplay: '2.82 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 266.81,
        nativeDisplay: '266.8 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '63x faster',
        oshLabel: 'osh bash',
        oshMs: 2.61,
        oshDisplay: '2.61 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 164.4,
        nativeDisplay: '164.4 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '44x faster',
        oshLabel: 'osh bash',
        oshMs: 20.1,
        oshDisplay: '20.1 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 879.17,
        nativeDisplay: '879.2 ms',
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
        speedup: '38x faster',
        oshLabel: 'osh dash',
        oshMs: 2.46,
        oshDisplay: '2.46 ms',
        nativeLabel: 'dash',
        nativeMs: 92.88,
        nativeDisplay: '92.9 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '28x faster',
        oshLabel: 'osh dash',
        oshMs: 2.41,
        oshDisplay: '2.41 ms',
        nativeLabel: 'dash',
        nativeMs: 66.92,
        nativeDisplay: '66.9 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '19x faster',
        oshLabel: 'osh dash',
        oshMs: 19.52,
        oshDisplay: '19.5 ms',
        nativeLabel: 'dash',
        nativeMs: 380.03,
        nativeDisplay: '380.0 ms',
      },
    ],
    reproduceCmd:
      's=0; i=0; while [ "$i" -lt 100000 ]; do s=$(( s + ((i * 3) ^ (i >> 1)) )); i=$(( i + 1 )); done; echo "$s"',
  },
];

export const TOTAL_BENCHMARKS =
  DIALECT_BENCH_TABS.reduce((sum, tab) => sum + tab.groups.length, 0) + PLUGIN_BENCH_ROWS.length;

export function parseMs(value: string): number {
  return Number.parseFloat(value) || 0;
}

export function shortSpeedup(value: string): string {
  return value.replace(/\s+faster$/i, '');
}

export function getComputeGroup(tabId: DialectBenchTab['id'], index: number): BenchGroup {
  const tab = DIALECT_BENCH_TABS.find((item) => item.id === tabId);
  const group = tab?.groups[index];
  if (!group) {
    throw new Error(`Missing benchmark group: ${tabId}[${index}]`);
  }
  return group;
}

export function getPluginRow(plugin: string, workloadMatch: string): PluginBenchRow {
  const row = PLUGIN_BENCH_ROWS.find(
    (item) => item.plugin === plugin && item.workload.includes(workloadMatch),
  );
  if (!row) {
    throw new Error(`Missing plugin benchmark row: ${plugin} (${workloadMatch})`);
  }
  return row;
}
