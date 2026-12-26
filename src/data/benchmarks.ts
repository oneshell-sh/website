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
  oshVersion: 'v0.1.1',
  commit: 'cc5dc3f',
  buildProfile: 'portable LLVM --release',
  host: 'Linux x86-64, AMD Ryzen 7 8845HS (16 threads, powersave)',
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
  'Official osh v0.1.1 release binary (tag v0.1.1, commit cc5dc3f, portable LLVM --release). Linux x86-64 (AMD Ryzen 7 8845HS, 16 threads, powersave governor). Warm startup in default JIT mode vs zsh 5.9.3, bash 5.3.20, and dash 0.5.13.5-1 with isolated completion cache per shell. Median of 9 runs after 2 warmups; identical output verified.';

export const PLUGIN_BENCH_ROWS: readonly PluginBenchRow[] = [
  {
    plugin: 'zsh-syntax-highlighting',
    workload: '100 live highlights (1,300 spans)',
    category: 'plugin',
    oshMs: 117.172,
    nativeMsNum: 240.48,
    oshWarm: '117.2 ms',
    nativeMs: '240.5 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '2.05x faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: '200 live lookups (502 history)',
    category: 'plugin',
    oshMs: 6.304,
    nativeMsNum: 12.085,
    oshWarm: '6.30 ms',
    nativeMs: '12.1 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.92x faster',
  },
  {
    plugin: 'zsh-syntax-highlighting',
    workload: 'Source load',
    category: 'plugin',
    oshMs: 4.998,
    nativeMsNum: 8.373,
    oshWarm: '5.00 ms',
    nativeMs: '8.37 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.68x faster',
  },
  {
    plugin: 'Oh My Bash (default)',
    workload: 'font theme, git + bashmarks startup',
    category: 'startup',
    oshMs: 24.953,
    nativeMsNum: 36.205,
    oshWarm: '25.0 ms',
    nativeMs: '36.2 ms',
    nativeShell: 'bash 5.3.20',
    delta: '1.45x faster',
  },
  {
    plugin: 'fast-syntax-highlighting',
    workload: 'Source load',
    category: 'plugin',
    oshMs: 7.088,
    nativeMsNum: 9.591,
    oshWarm: '7.09 ms',
    nativeMs: '9.59 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.35x faster',
  },
  {
    plugin: 'compinit -C',
    workload: 'Warm dump (2,067 comps)',
    category: 'startup',
    oshMs: 5.623,
    nativeMsNum: 7.158,
    oshWarm: '5.62 ms',
    nativeMs: '7.16 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.27x faster',
  },
  {
    plugin: 'OMZ + fast-syntax-hl',
    workload: 'git, autosuggest, fast-syntax-hl, zsh-completions',
    category: 'startup',
    oshMs: 39.423,
    nativeMsNum: 48.727,
    oshWarm: '39.4 ms',
    nativeMs: '48.7 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.24x faster',
  },
  {
    plugin: 'OMZ + P10k + 3 plugins',
    workload: 'Startup, warm dump',
    category: 'startup',
    oshMs: 45.843,
    nativeMsNum: 55.96,
    oshWarm: '45.8 ms',
    nativeMs: '56.0 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.22x faster',
  },
  {
    plugin: 'Oh My Zsh (4 plugins)',
    workload: 'git, autosuggest, syntax-hl, you-should-use',
    category: 'startup',
    oshMs: 43.706,
    nativeMsNum: 52.887,
    oshWarm: '43.7 ms',
    nativeMs: '52.9 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.21x faster',
  },
  {
    plugin: 'zsh-autosuggestions',
    workload: 'Source load',
    category: 'plugin',
    oshMs: 2.552,
    nativeMsNum: 3.045,
    oshWarm: '2.55 ms',
    nativeMs: '3.04 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.19x faster',
  },
  {
    plugin: 'rupa/z',
    workload: 'z.sh source load',
    category: 'plugin',
    oshMs: 1.969,
    nativeMsNum: 2.256,
    oshWarm: '1.97 ms',
    nativeMs: '2.26 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.15x faster',
  },
  {
    plugin: 'Oh My Bash (200 prompts)',
    workload: 'font theme + git plugin prompt loop',
    category: 'startup',
    oshMs: 1091.635,
    nativeMsNum: 1214.507,
    oshWarm: '1091.6 ms',
    nativeMs: '1214.5 ms',
    nativeShell: 'bash 5.3.20',
    delta: '1.11x faster',
  },
  {
    plugin: 'bash-completion',
    workload: 'Source load',
    category: 'startup',
    oshMs: 8.133,
    nativeMsNum: 8.969,
    oshWarm: '8.13 ms',
    nativeMs: '8.97 ms',
    nativeShell: 'bash 5.3.20',
    delta: '1.10x faster',
  },
  {
    plugin: 'Powerlevel10k',
    workload: 'Source load',
    category: 'plugin',
    oshMs: 4.311,
    nativeMsNum: 3.834,
    oshWarm: '4.31 ms',
    nativeMs: '3.83 ms',
    nativeShell: 'zsh 5.9.3',
    delta: '1.12x slower (0.5 ms)',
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
        speedup: '122x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.925,
        oshDisplay: '2.92 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 356.075,
        nativeDisplay: '356.1 ms',
      },
      {
        label: 'Arithmetic loop (200k)',
        speedup: '48x faster',
        oshLabel: 'osh zsh',
        oshMs: 2.326,
        oshDisplay: '2.33 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 112.46,
        nativeDisplay: '112.5 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '42x faster',
        oshLabel: 'osh zsh',
        oshMs: 19.411,
        oshDisplay: '19.4 ms',
        nativeLabel: 'zsh 5.9.3',
        nativeMs: 817.169,
        nativeDisplay: '817.2 ms',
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
        speedup: '95x faster',
        oshLabel: 'osh bash',
        oshMs: 2.736,
        oshDisplay: '2.74 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 259.77,
        nativeDisplay: '259.8 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '57x faster',
        oshLabel: 'osh bash',
        oshMs: 2.856,
        oshDisplay: '2.86 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 163.67,
        nativeDisplay: '163.7 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '40x faster',
        oshLabel: 'osh bash',
        oshMs: 21.092,
        oshDisplay: '21.1 ms',
        nativeLabel: 'bash 5.3',
        nativeMs: 849.352,
        nativeDisplay: '849.4 ms',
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
        speedup: '43x faster',
        oshLabel: 'osh dash',
        oshMs: 2.204,
        oshDisplay: '2.20 ms',
        nativeLabel: 'dash',
        nativeMs: 93.697,
        nativeDisplay: '93.7 ms',
      },
      {
        label: 'Function calls (50k)',
        speedup: '27x faster',
        oshLabel: 'osh dash',
        oshMs: 2.581,
        oshDisplay: '2.58 ms',
        nativeLabel: 'dash',
        nativeMs: 69.215,
        nativeDisplay: '69.2 ms',
      },
      {
        label: 'Subshells $(echo) (2,000x)',
        speedup: '19x faster',
        oshLabel: 'osh dash',
        oshMs: 19.224,
        oshDisplay: '19.2 ms',
        nativeLabel: 'dash',
        nativeMs: 368.293,
        nativeDisplay: '368.3 ms',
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
