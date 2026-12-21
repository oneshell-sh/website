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
