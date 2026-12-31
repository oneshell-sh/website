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
  category: 'plugin' | 'startup';
  oshMs: number;
  nativeMsNum: number;
  oshWarm: string;
  nativeMs: string;
  nativeShell: string;
  delta: string;
}

export const MIN_BAR_PCT = 2;

export const BENCH_META = {
  oshVersion: 'v0.1.7',
  commit: '0a7025f',
  buildProfile: 'portable LLVM --release',
  host: 'Linux x86-64, AMD Ryzen 7 8845HS (16 threads, performance)',
  hostShort: 'Ryzen 7 8845HS · Linux x86-64',
  mode: 'Warm default JIT',
  sampling: 'Median of 9 runs after 2 warmups',
  verification: 'Identical stdout verified',
  baselines: {
    zsh: 'zsh 5.9.3',
    bash: 'bash 5.3.20',
    posix: 'dash 0.5.13.5-1',
  },
} as const;

export const PLUGIN_BENCH_METHOD =
  'Official osh v0.1.7 release binary (tag v0.1.7, commit 0a7025f, portable LLVM --release). Linux x86-64 (AMD Ryzen 7 8845HS, 16 threads, performance governor). Warm startup in default JIT mode vs zsh 5.9.3, bash 5.3.20, and dash 0.5.13.5-1 with isolated ZDOTDIR and cache per shell. Median of 9 runs after 2 warmups; identical output verified.';

export const PLUGIN_BENCH_ROWS: readonly PluginBenchRow[] = [
  {
    plugin: 'Powerlevel10k',
    workload: 'Source load',
    category: 'plugin',
    oshMs: 4.02,
    nativeMsNum: 16.342,
    oshWarm: '4.02 ms',
    nativeMs: '16.3 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '4.07x faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: '100 live highlights (1,300 spans)',
    category: 'plugin',
    oshMs: 87.862,
    nativeMsNum: 133.249,
    oshWarm: '87.9 ms',
    nativeMs: '133.2 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.52x faster',
  },
  {
    plugin: 'OMZ + P10k + 3 plugins',
    workload: 'Startup, warm dump',
    category: 'startup',
    oshMs: 31.363,
    nativeMsNum: 47.269,
    oshWarm: '31.4 ms',
    nativeMs: '47.3 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.51x faster',
  },
  {
    plugin: 'rupa/z',
    workload: 'z.sh source load',
    category: 'plugin',
    oshMs: 1.136,
    nativeMsNum: 1.574,
    oshWarm: '1.14 ms',
    nativeMs: '1.57 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.39x faster',
  },
  {
    plugin: 'bash-completion',
    workload: 'Source load',
    category: 'startup',
    oshMs: 5.206,
    nativeMsNum: 7.181,
    oshWarm: '5.21 ms',
    nativeMs: '7.18 ms',
    nativeShell: 'bash 5.3.20',
    delta: '1.38x faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: 'Source load',
    category: 'plugin',
    oshMs: 4.685,
    nativeMsNum: 6.131,
    oshWarm: '4.68 ms',
    nativeMs: '6.13 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.31x faster',
  },
  {
    plugin: 'compinit -C',
    workload: 'Warm dump (2,067 comps)',
    category: 'startup',
    oshMs: 4.529,
    nativeMsNum: 5.838,
    oshWarm: '4.53 ms',
    nativeMs: '5.84 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.29x faster',
  },
  {
    plugin: 'OMZ + fast-syntax-hl',
    workload: 'git, autosuggest, fast-syntax-hl, zsh-completions',
    category: 'startup',
    oshMs: 29.803,
    nativeMsNum: 37.485,
    oshWarm: '29.8 ms',
    nativeMs: '37.5 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.26x faster',
  },
  {
    plugin: 'Oh My Zsh (4 plugins)',
    workload: 'git, autosuggest, syntax-hl, you-should-use',
    category: 'startup',
    oshMs: 33.218,
    nativeMsNum: 41.175,
    oshWarm: '33.2 ms',
    nativeMs: '41.2 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.24x faster',
  },
  {
    plugin: 'Oh My Bash (200 prompts)',
    workload: 'font theme + git plugin prompt loop',
    category: 'startup',
    oshMs: 834.394,
    nativeMsNum: 1007.056,
    oshWarm: '834.4 ms',
    nativeMs: '1007.1 ms',
    nativeShell: 'bash 5.3.20',
    delta: '1.21x faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: 'Source load',
    category: 'plugin',
    oshMs: 1.795,
    nativeMsNum: 2.145,
    oshWarm: '1.79 ms',
    nativeMs: '2.15 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.19x faster',
  },
  {
    plugin: 'fast-syntax-highlighting',
    workload: 'Source load',
    category: 'plugin',
    oshMs: 8.147,
    nativeMsNum: 9.026,
    oshWarm: '8.15 ms',
    nativeMs: '9.03 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.11x faster',
  },
  {
    plugin: 'Oh My Bash (default)',
    workload: 'font theme, git + bashmarks startup',
    category: 'startup',
    oshMs: 24.072,
    nativeMsNum: 23.232,
    oshWarm: '24.1 ms',
    nativeMs: '23.2 ms',
    nativeShell: 'bash 5.3.20',
    delta: '1.04x slower (0.8 ms)',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: '200 live lookups (502 history)',
    category: 'plugin',
    oshMs: 6.302,
    nativeMsNum: 5.443,
    oshWarm: '6.30 ms',
    nativeMs: '5.44 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.16x slower (0.9 ms)',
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
        speedup: '85x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.722,
        oshDisplay: '2.72 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 231.096,
        nativeDisplay: '231.1 ms',
      },
      {
        label: 'Arithmetic loop (200k)',
        speedup: '45x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.766,
        oshDisplay: '2.77 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 124.44,
        nativeDisplay: '124.4 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '173x faster',
        oshLabel: 'osh zsh',
        oshMs: 3.918,
        oshDisplay: '3.92 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 678.47,
        nativeDisplay: '678.5 ms',
      },
    ],
    reproduceCmd: [
      `s='add3() { (( r = $1 + $2 + $3 )); }; s=0; i=0; while (( i < 50000 )); do add3 $i 7 13; (( s += r )); (( i++ )); done; echo $s'`,
      'test "$(osh zsh -fc "$s")" = "$(zsh -fc "$s")" && echo "stdout identical"',
      'time osh zsh -fc "$s" >/dev/null',
      'time zsh -fc "$s" >/dev/null',
    ].join('\n'),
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
        oshMs: 2.552,
        oshDisplay: '2.55 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 258.528,
        nativeDisplay: '258.5 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '55x faster',
        oshLabel: 'osh bash',
        oshMs: 2.819,
        oshDisplay: '2.82 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 153.786,
        nativeDisplay: '153.8 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '184x faster',
        oshLabel: 'osh bash',
        oshMs: 3.844,
        oshDisplay: '3.84 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 705.533,
        nativeDisplay: '705.5 ms',
      },
    ],
    reproduceCmd: [
      `s='s=0; i=0; while (( i < 200000 )); do (( s += (i * 3) ^ (i >> 1) )); (( i++ )); done; echo $s'`,
      'test "$(osh bash --norc --noprofile -c "$s")" = "$(bash --norc --noprofile -c "$s")" && echo "stdout identical"',
      'time osh bash --norc --noprofile -c "$s" >/dev/null',
      'time bash --norc --noprofile -c "$s" >/dev/null',
    ].join('\n'),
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
        oshMs: 2.485,
        oshDisplay: '2.48 ms',
        nativeLabel: 'dash',
        nativeMs: 92.16,
        nativeDisplay: '92.2 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '22x faster',
        oshLabel: 'osh dash',
        oshMs: 2.744,
        oshDisplay: '2.74 ms',
        nativeLabel: 'dash',
        nativeMs: 60.884,
        nativeDisplay: '60.9 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '84x faster',
        oshLabel: 'osh dash',
        oshMs: 5.518,
        oshDisplay: '5.52 ms',
        nativeLabel: 'dash',
        nativeMs: 465.573,
        nativeDisplay: '465.6 ms',
      },
    ],
    reproduceCmd: [
      `s='s=0; i=0; while [ "$i" -lt 100000 ]; do s=$(( s + ((i * 3) ^ (i >> 1)) )); i=$(( i + 1 )); done; echo "$s"'`,
      'test "$(osh dash -c "$s")" = "$(dash -c "$s")" && echo "stdout identical"',
      'time osh dash -c "$s" >/dev/null',
      'time dash -c "$s" >/dev/null',
    ].join('\n'),
  },
];

export const TOTAL_BENCHMARKS =
  DIALECT_BENCH_TABS.reduce((sum, tab) => sum + tab.groups.length, 0) + PLUGIN_BENCH_ROWS.length;

export function barWidthPct(valueMs: number, maxMs: number): number {
  if (maxMs <= 0) return 100;
  return Math.min(100, Math.max(MIN_BAR_PCT, Number(((valueMs / maxMs) * 100).toFixed(2))));
}

export function formatMs(val: number): string {
  return val < 10 ? `${val.toFixed(2)} ms` : `${val.toFixed(1)} ms`;
}

export function shortSpeedup(value: string): string {
  return value.replace(/\s+faster$/i, '').replace(/\s*\([^)]*\)$/, '');
}

export function getComputeGroup(tabId: DialectBenchTab['id'], index: number): BenchGroup {
  const tab = DIALECT_BENCH_TABS.find((item) => item.id === tabId);
  const group = tab?.groups[index];
  if (!group) {
    throw new Error(`Missing compute benchmark group: ${tabId}[${index}]`);
  }
  return group;
}

export function getPluginRow(plugin: string, workloadMatch: string): PluginBenchRow {
  const row = PLUGIN_BENCH_ROWS.find(
    (item) => item.plugin === plugin && item.workload.includes(workloadMatch),
  );
  if (!row) {
    throw new Error(`Missing plugin benchmark row: ${plugin} / ${workloadMatch}`);
  }
  return row;
}
