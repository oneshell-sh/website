export interface StartupMeasurement {
  id: string;
  label: string;
  p50Ms: number;
  note: string;
  isPrimary?: boolean;
  isReference?: boolean;
}

export interface PipelineStage {
  id: string;
  label: string;
  crate: string;
  trigger: string;
  summary: string;
  details: readonly string[];
}

export interface TlaSpec {
  id: string;
  name: string;
  file: string;
  target: string;
  mutantsCount: number;
  mutants: readonly string[];
  invariant: string;
}

export interface BenchBar {
  label: string;
  sublabel: string;
  ms: number;
  display: string;
  tone: 'primary' | 'secondary' | 'muted' | 'dark';
  callout?: string;
}

export interface HeadToHeadBench {
  id: string;
  tabLabel: string;
  title: string;
  subtitle: string;
  headlineRatio: string;
  headlineNote: string;
  bars: readonly BenchBar[];
  methodology: string;
  reproduceCmd: string;
}

export interface BashMatrixRow {
  workload: string;
  oshMs: string;
  bashMs: string;
  ratio: string;
}

export const HOST_BENCH_METHOD =
  'Linux x86-64, 16 cores. osh 0.1.0 release vs /usr/bin/zsh 5.9.3, /usr/bin/bash 5.3.20, /usr/bin/dash. Median of 9 interleaved runs after 2 warmups; identical stdout verified.';

export const HERO_BENCHMARKS: readonly HeadToHeadBench[] = [
  {
    id: 'hot-loop',
    tabLabel: 'Hot loop',
    title: 'Arithmetic loop (200k iterations)',
    subtitle: 'Integer xor/shift loop, lower is better',
    headlineRatio: '118x faster',
    headlineNote: 'osh bash (JIT) vs Bash 5.3',
    bars: [
      { label: 'osh bash', sublabel: 'Tier-2 Forge JIT', ms: 1.94, display: '1.94 ms', tone: 'primary', callout: '118x' },
      { label: 'osh zsh', sublabel: 'Tier-2 Forge JIT', ms: 2.41, display: '2.41 ms', tone: 'secondary', callout: '45x' },
      { label: 'osh --no-jit', sublabel: 'Tier-1 bytecode VM', ms: 91.95, display: '91.95 ms', tone: 'muted' },
      { label: 'zsh', sublabel: '5.9.3', ms: 108.11, display: '108.11 ms', tone: 'dark' },
      { label: 'bash', sublabel: '5.3.20', ms: 229.29, display: '229.29 ms', tone: 'dark' },
    ],
    methodology: `${HOST_BENCH_METHOD} Scaling check: N=200k (1.62 ms), N=2M (2.25 ms), N=5M (3.57 ms).`,
    reproduceCmd:
      's=0; i=0; while (( i < 200000 )); do (( s += (i * 3) ^ (i >> 1) )); (( i++ )); done; echo $s',
  },
  {
    id: 'subshells',
    tabLabel: 'Subshells',
    title: 'Command substitution (2,000 calls)',
    subtitle: 'In-process $(echo) fast path, lower is better',
    headlineRatio: '44x faster',
    headlineNote: 'osh bash vs Bash 5.3 (39x vs Zsh)',
    bars: [
      { label: 'osh zsh', sublabel: 'in-process subshell', ms: 13.55, display: '13.55 ms', tone: 'primary', callout: '39x' },
      { label: 'osh bash', sublabel: 'in-process subshell', ms: 14.40, display: '14.40 ms', tone: 'secondary', callout: '44x' },
      { label: 'zsh', sublabel: '5.9.3 (fork + pipe)', ms: 533.92, display: '533.92 ms', tone: 'dark' },
      { label: 'bash', sublabel: '5.3.20 (fork + pipe)', ms: 635.82, display: '635.82 ms', tone: 'dark' },
    ],
    methodology: HOST_BENCH_METHOD,
    reproduceCmd:
      'i=0; n=0; while (( i < 2000 )); do x=$(echo "item-$i"); (( n += ${#x} )); (( i++ )); done; echo $n',
  },
  {
    id: 'functions',
    tabLabel: 'Functions',
    title: 'Shell function calls (50k calls)',
    subtitle: '3-argument arithmetic helper, lower is better',
    headlineRatio: '76x faster',
    headlineNote: 'osh zsh (JIT) vs Zsh 5.9.3',
    bars: [
      { label: 'osh bash', sublabel: 'Tier-2 Forge JIT', ms: 2.12, display: '2.12 ms', tone: 'primary', callout: '65x' },
      { label: 'osh zsh', sublabel: 'Tier-2 Forge JIT', ms: 2.60, display: '2.60 ms', tone: 'secondary', callout: '76x' },
      { label: 'osh --no-jit', sublabel: 'Tier-1 bytecode VM', ms: 76.08, display: '76.08 ms', tone: 'muted' },
      { label: 'bash', sublabel: '5.3.20', ms: 137.33, display: '137.33 ms', tone: 'dark' },
      { label: 'zsh', sublabel: '5.9.3', ms: 198.17, display: '198.17 ms', tone: 'dark' },
    ],
    methodology: HOST_BENCH_METHOD,
    reproduceCmd:
      'add3() { (( r = $1 + $2 + $3 )); }; s=0; i=0; while (( i < 50000 )); do add3 $i 7 13; (( s += r )); (( i++ )); done; echo $s',
  },
  {
    id: 'glob-match',
    tabLabel: 'Glob match',
    title: 'Pattern matching [[ == ]] (50k checks)',
    subtitle: 'Varying-string glob match, lower is better',
    headlineRatio: '17x faster',
    headlineNote: 'osh zsh vs Bash 5.3 (7.6x vs Zsh)',
    bars: [
      { label: 'osh zsh', sublabel: 'osh-pattern + JIT', ms: 6.94, display: '6.94 ms', tone: 'primary', callout: '7.6x' },
      { label: 'osh bash', sublabel: 'osh-pattern + JIT', ms: 7.25, display: '7.25 ms', tone: 'secondary', callout: '17x' },
      { label: 'zsh', sublabel: '5.9.3', ms: 52.63, display: '52.63 ms', tone: 'dark' },
      { label: 'osh --no-jit', sublabel: 'Tier-1 bytecode VM', ms: 100.24, display: '100.24 ms', tone: 'muted' },
      { label: 'bash', sublabel: '5.3.20', ms: 120.05, display: '120.05 ms', tone: 'dark' },
    ],
    methodology: HOST_BENCH_METHOD,
    reproduceCmd:
      'i=0; c=0; while (( i < 50000 )); do s="crates/osh-$i/src/emit.rs"; [[ $s == crates/osh-*/*.rs ]] && (( c++ )); (( i++ )); done; echo $c',
  },
  {
    id: 'startup',
    tabLabel: 'Startup',
    title: 'Interactive ~/.zshrc startup',
    subtitle: 'Real config p50 with warm rkyv cache, lower is better',
    headlineRatio: '11.3 ms saved',
    headlineNote: 'warm rkyv cache vs uncached osh',
    bars: [
      { label: 'osh warm cache', sublabel: 'bc-v1 (OSHB v8, 34 files)', ms: 89.447, display: '89.4 ms', tone: 'primary' },
      { label: 'osh no cache', sublabel: 'OSH_NO_CACHE=1', ms: 100.764, display: '100.8 ms', tone: 'muted' },
      { label: '/usr/bin/zsh', sublabel: '-ic exit (max 694.3 ms)', ms: 103.943, display: '103.9 ms', tone: 'dark' },
      { label: 'osh cold cache', sublabel: 'fresh XDG_CACHE_HOME', ms: 110.529, display: '110.5 ms', tone: 'muted' },
    ],
    methodology:
      'Measured on target/forge/release/osh (12,006,408 bytes) loading real ~/.zshrc, 2 warmups plus 15 runs p50.',
    reproduceCmd: 'hyperfine "osh zsh -ic exit" "OSH_NO_CACHE=1 osh zsh -ic exit" "/usr/bin/zsh -ic exit"',
  },
];

export const POSIX_LOOP_BENCH: readonly BenchBar[] = [
  { label: 'osh sh', sublabel: 'JIT', ms: 1.83, display: '1.83 ms', tone: 'primary', callout: '45x' },
  { label: 'osh dash', sublabel: 'JIT', ms: 2.50, display: '2.50 ms', tone: 'secondary', callout: '33x' },
  { label: 'dash', sublabel: 'system', ms: 81.62, display: '81.6 ms', tone: 'dark' },
  { label: 'zsh', sublabel: '5.9.3', ms: 160.43, display: '160.4 ms', tone: 'dark' },
  { label: 'bash', sublabel: '5.3.20', ms: 221.56, display: '221.6 ms', tone: 'dark' },
];

export const BASH_MATRIX_ROWS: readonly BashMatrixRow[] = [
  { workload: '200k integer loop', oshMs: '1.94 ms', bashMs: '229.3 ms', ratio: '118x' },
  { workload: '50k function calls', oshMs: '2.12 ms', bashMs: '137.3 ms', ratio: '65x' },
  { workload: '2,000 $(echo) calls', oshMs: '14.4 ms', bashMs: '635.8 ms', ratio: '44x' },
  { workload: '50k [[ == ]] globs', oshMs: '7.25 ms', bashMs: '120.1 ms', ratio: '17x' },
];

export const JIT_VS_INTERPRETER_ROWS: readonly {
  workload: string;
  jitMs: number;
  vmMs: number;
  jitLabel: string;
  vmLabel: string;
  ratio: string;
}[] = [
  { workload: '200k integer loop', jitMs: 2.41, vmMs: 91.95, jitLabel: '2.41 ms', vmLabel: '92.0 ms', ratio: '38x' },
  { workload: '50k function calls', jitMs: 2.60, vmMs: 76.08, jitLabel: '2.60 ms', vmLabel: '76.1 ms', ratio: '29x' },
  { workload: '50k [[ == ]] globs', jitMs: 6.94, vmMs: 100.24, jitLabel: '6.94 ms', vmLabel: '100.2 ms', ratio: '14x' },
];

export const BENCHMARK_METHOD =
  'Measured on target/forge/release/osh (12,006,408 bytes) loading real ~/.zshrc, 2 warmups plus 15 runs p50. Host reference is /usr/bin/zsh -ic exit.';

export const STARTUP_MEASUREMENTS: readonly StartupMeasurement[] = [
  {
    id: 'warm-cache',
    label: 'osh warm rkyv cache',
    p50Ms: 89.447,
    note: 'bc-v1 (OSHB v8), 34 cached files, 2.06 MB. 11.317 ms faster than uncached.',
    isPrimary: true,
  },
  {
    id: 'no-cache',
    label: 'osh without cache',
    p50Ms: 100.764,
    note: 'OSH_NO_CACHE=1, pure osh-parse plus Tier-1 compile.',
  },
  {
    id: 'host-zsh',
    label: '/usr/bin/zsh -ic exit',
    p50Ms: 103.943,
    note: 'Host reference binary (observed max 694.297 ms).',
    isReference: true,
  },
  {
    id: 'cold-cache',
    label: 'osh cold rkyv cache',
    p50Ms: 110.529,
    note: 'Fresh XDG_CACHE_HOME run paying parse plus atomic cache write.',
  },
];

export const PIPELINE_STAGES: readonly PipelineStage[] = [
  {
    id: 'parse',
    label: 'Parse & HIR',
    crate: 'osh-parse -> osh-hir',
    trigger: 'Every script and command',
    summary:
      'Unified Bourne-family lexer and dialect frontends lower Zsh, Bash, and POSIX syntax into one typed arena HirUnit.',
    details: [
      'No Fish parser or stub variants exist in the workspace.',
      'OSH_PARSER_SCHEMA_HASH isolates parser edits from VM cache invalidation.',
      'rkyv 0.8 lazy archives cache file-backed scripts >= 2,048 bytes and 2-hit eval batches.',
    ],
  },
  {
    id: 'tier1',
    label: 'Tier-1 bytecode VM',
    crate: 'osh-vm',
    trigger: 'Cold code (default)',
    summary:
      'Statement-sized bytecode executes immediately over heap CallFrames without building SSA for cold shell scripts.',
    details: [
      'Compiles directly from HirUnit to bytecode verified against BYTECODE_SCHEMA_HASH.',
      'Tracks loop backedge counts and function call counts with minimal overhead.',
      'Delegates regex and (#b)/(#m) globs exclusively to osh-pattern.',
    ],
  },
  {
    id: 'opt',
    label: 'Compact SSA optimizer',
    crate: 'osh-jit',
    trigger: '>= 32 backedges or >= 16 calls',
    summary:
      'Hot loops and functions enter an isolated compact SSA IR and run six shell-specific optimization passes.',
    details: [
      'Constant folding, dead code elimination, and epoch guard hoisting.',
      'Dominator fact propagation, global value numbering, and pure LICM.',
      'Deoptimization writes back only unconditionally assigned or dirty conditional slots.',
    ],
  },
  {
    id: 'forge',
    label: 'Forge codegen',
    crate: 'osh-forge-* v0.2.2',
    trigger: 'Zero LLVM dependency',
    summary:
      'Lowers compact SSA directly into forge-ir without linking forge-opt, emitting native x86-64 or AArch64 machine code.',
    details: [
      'Targets x86-64 and AArch64 through osh-forge-x86_64 and osh-forge-aarch64.',
      'Publishes code pages into a page-sealed CodeArena on Linux.',
      'Page 0 (GOT and helper veneers) stays permanently PROT_READ | PROT_EXEC.',
    ],
  },
  {
    id: 'arena',
    label: 'Page-sealed arena',
    crate: 'osh-jit CodeArena',
    trigger: 'PROT_NONE -> RW -> RX',
    summary:
      'Every published function aligns entry_off to the OS page boundary and transitions only fresh untouched tail pages.',
    details: [
      'Never remaps a page holding published code back to writable.',
      'Active stack frames hold Arc<CodeChunk> so flush unmaps only when activeFrames == 0.',
      'OsrBridge derives raw slot pointers once so sibling FastSlice pointers pass Tree Borrows.',
    ],
  },
];

export const TLA_SPECS: readonly TlaSpec[] = [
  {
    id: 'jit-arena',
    name: 'JitCodeArenaLifecycle',
    file: 'docs/tla/JitCodeArenaLifecycle.tla',
    target: 'osh-jit CodeArena and SharedJitRuntime',
    mutantsCount: 2,
    mutants: ['AllowWXOverlap', 'UnmapActiveFrame'],
    invariant:
      'No page is simultaneously writable and executable, and chunks remain mapped while activeFrames > 0.',
  },
  {
    id: 'osr-deopt',
    name: 'OsrDeoptBridge',
    file: 'docs/tla/OsrDeoptBridge.tla',
    target: 'osh-vm/src/osr.rs and state_bridge.rs',
    mutantsCount: 2,
    mutants: ['WritebackOnEntryDeopt', 'WritebackUnwrittenConditional'],
    invariant:
      'Entry deoptimization performs zero writes; conditional slots write back only when dirtyFlag is set.',
  },
  {
    id: 'fd-table',
    name: 'FdTableLifecycle',
    file: 'docs/tla/FdTableLifecycle.tla',
    target: 'PrivateFdTable and SavedFdFrame',
    mutantsCount: 5,
    mutants: [
      'AllowPrivateInPending',
      'AllowPrivateInReserved',
      'DropOrigCloexecOnRestore',
      'IgnoreGetCloexecErr',
      'SkipPrivateVisibilityGuard',
    ],
    invariant:
      'Restore targets stay disjoint from live private FDs so rollback is EMFILE-safe and preserves FD_CLOEXEC.',
  },
  {
    id: 'fg-job',
    name: 'FgJobControl',
    file: 'docs/tla/FgJobControl.tla',
    target: 'FgJobControl and RawModeGuard',
    mutantsCount: 3,
    mutants: ['DropRawModeWithoutRestore', 'SkipStopRegistration', 'SkipTtyReclaimOnStop'],
    invariant:
      'Stopping a foreground job reclaims TTY ownership, registers the job, and restores terminal raw mode via RAII.',
  },
  {
    id: 'hist-file',
    name: 'HistFileSync',
    file: 'docs/tla/HistFileSync.tla',
    target: 'osh/src/histfile.rs HistFileTracker',
    mutantsCount: 3,
    mutants: [
      'AllowAdvanceCursorOnFailedSync',
      'AllowOverwriteAfterStartupFailure',
      'AllowOverwriteUnreadable',
    ],
    invariant:
      'Concurrent sessions never clobber unreadable history files or advance persistence cursors past failed writes.',
  },
  {
    id: 'pipe-stdio',
    name: 'PipeAboveStdio',
    file: 'docs/tla/PipeAboveStdio.tla',
    target: 'osh-vm/src/vm/fd_ops.rs pipe_above_stdio',
    mutantsCount: 2,
    mutants: ['AllowStdioFd', 'LeakReadFdOnDupError'],
    invariant:
      'Internal pipe descriptors are lifted above stdio (fd >= 3) with FD_CLOEXEC and rolled back completely on error.',
  },
  {
    id: 'zle-fd',
    name: 'ZleFdWatchFairness',
    file: 'docs/tla/ZleFdWatchFairness.tla',
    target: 'osh-zle/src/fd_watch.rs and editor.rs',
    mutantsCount: 3,
    mutants: ['EvictHealthyHandler', 'FdStarveStdin', 'SkipErrorEviction'],
    invariant:
      'Fd::STDIN preempts bursty zle -F handlers, failing handlers evict after MaxErrors, and user signals stay preserved.',
  },
];

export const SAFETY_GUARDS = [
  { label: 'Unsafe isolation', value: '9 of 11 crates forbid unsafe', detail: 'Only osh-sys and osh-jit contain unsafe blocks, each with undocumented_unsafe_blocks = "deny".' },
  { label: 'Miri Tree Borrows', value: '0 UB', detail: 'Verified across osh-core, osh-hir, osh-zle, and osh-jit.' },
  { label: 'TLA+ and mutants', value: '7 / 7 specs, 20 / 20 mutants', detail: 'Checked with everystate plus live Rust trace conformance (everystate conform).' },
  { label: 'Structure gate', value: '<= 750 LOC, 0 .unwrap()', detail: 'Enforced in CI via scripts/check-structure.sh across non-test production code.' },
] as const;
