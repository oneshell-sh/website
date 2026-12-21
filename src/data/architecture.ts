export interface CrateNode {
  id: string;
  layer: number;
  unsafeBoundary: boolean;
  role: string;
  details: string;
  dependsOn: readonly string[];
  fr: string;
  col: number;
  row: number;
}

export interface FrMapping {
  id: string;
  requirement: string;
  owner: string;
  usedBy: readonly string[];
}

export const WORKSPACE_STATS = {
  crates: 11,
  forbidUnsafeCrates: 9,
  nonTestFiles: 505,
  nonTestLoc: '194,285',
  fileCap: 750,
  snapshotRef: 'PR-10 architecture snapshot',
} as const;

export const CRATES: readonly CrateNode[] = [
  {
    id: 'osh-core',
    layer: 0,
    unsafeBoundary: false,
    role: 'Foundation types and options',
    details: 'SmallBytes (24B), Symbol, Interner, NulFreeBytes, Fd, DialectId, ShellOptions (40B), and BashQuoter.',
    dependsOn: [],
    fr: 'FR1',
    col: 2,
    row: 0,
  },
  {
    id: 'osh-sys',
    layer: 1,
    unsafeBoundary: true,
    role: 'OS syscall boundary (#1)',
    details: '6-trait OsWorld, SysErrorKind, UnixWorld, MockWorld, SignalBridge, pure-Rust TZif/POSIX TZ, and per-session LoadedBuiltins.',
    dependsOn: ['osh-core'],
    fr: 'FR2',
    col: 1,
    row: 1,
  },
  {
    id: 'osh-hir',
    layer: 1,
    unsafeBoundary: false,
    role: 'Arena HIR and rkyv codec',
    details: 'Arena-backed HirUnit, WordExpr, ParamExpand, Redir, structural verifier, and lazy rkyv archive format.',
    dependsOn: ['osh-core'],
    fr: 'FR3',
    col: 3,
    row: 1,
  },
  {
    id: 'osh-pattern',
    layer: 2,
    unsafeBoundary: false,
    role: 'Glob, ERE, and PCRE owner',
    details: 'Unified glob compiler with (#b)/(#m) captures, FsOps pathname globbing, regex and fancy-regex facade, and RegexCache.',
    dependsOn: ['osh-core', 'osh-hir', 'osh-sys'],
    fr: 'FR4',
    col: 1,
    row: 2,
  },
  {
    id: 'osh-parse',
    layer: 2,
    unsafeBoundary: false,
    role: 'Multi-dialect lexer and parser',
    details: 'Shared Bourne-family lexer, grammar, conditions, aliases, and diagnostics with zsh/ and bash/ frontends.',
    dependsOn: ['osh-core', 'osh-hir'],
    fr: 'FR5',
    col: 3,
    row: 2,
  },
  {
    id: 'osh-state',
    layer: 3,
    unsafeBoundary: false,
    role: 'Lifecycle-split shell state',
    details: 'CoreState (CoW subshell state), SessionState (HistFileTracker, lazy ZleState/CompletionState), ScopeStack, and shared runtime ops.',
    dependsOn: ['osh-core', 'osh-hir', 'osh-pattern', 'osh-sys'],
    fr: 'FR6',
    col: 2,
    row: 3,
  },
  {
    id: 'osh-jit',
    layer: 4,
    unsafeBoundary: true,
    role: 'Tier-2 Forge JIT (#2)',
    details: 'HIR to compact SSA OSR analyzer, 6 optimization passes, Forge lowering, page-sealed CodeArena, and raw-pointer OsrBridge.',
    dependsOn: ['osh-core', 'osh-hir', 'osh-pattern', 'osh-state'],
    fr: 'FR7',
    col: 1,
    row: 4,
  },
  {
    id: 'osh-zle',
    layer: 4,
    unsafeBoundary: false,
    role: 'Interactive ZLE line editor',
    details: 'Widgets, keymaps, vi mode, FD watch multiplexing, highlighting, completion UI, and RAII-guarded engine loan (lazy on -i).',
    dependsOn: ['osh-core', 'osh-sys', 'osh-state'],
    fr: 'FR9',
    col: 3,
    row: 4,
  },
  {
    id: 'osh-vm',
    layer: 5,
    unsafeBoundary: false,
    role: 'Tier-1 bytecode compiler and VM',
    details: 'Statement-sized bytecode VM, VmScratch, expander, arithmetic, conditions, redirections, EvalHost seam, and OSR bridge glue.',
    dependsOn: ['osh-core', 'osh-sys', 'osh-hir', 'osh-pattern', 'osh-state', 'osh-jit'],
    fr: 'FR8',
    col: 2,
    row: 5,
  },
  {
    id: 'osh-builtins',
    layer: 6,
    unsafeBoundary: false,
    role: 'Builtins and zmodload modules',
    details: 'Zsh, POSIX, and Bash builtins plus lazy standard modules executing through EvalHost and osh-state.',
    dependsOn: ['osh-core', 'osh-sys', 'osh-hir', 'osh-pattern', 'osh-state', 'osh-vm'],
    fr: 'FR8',
    col: 2,
    row: 6,
  },
  {
    id: 'osh',
    layer: 7,
    unsafeBoundary: false,
    role: 'Multicall CLI and session host',
    details: 'Thin CLI entry point, startup sequence, ShellSession composition, bc-v1 and .zwc disk cache, and ZleHost wiring.',
    dependsOn: [
      'osh-core',
      'osh-sys',
      'osh-hir',
      'osh-jit',
      'osh-state',
      'osh-parse',
      'osh-vm',
      'osh-builtins',
      'osh-zle',
    ],
    fr: 'FR10',
    col: 2,
    row: 7,
  },
];

export const FR_MATRIX: readonly FrMapping[] = [
  { id: 'FR1', requirement: 'Binary-safe zero-copy strings, IDs, unified options', owner: 'osh-core', usedBy: [] },
  { id: 'FR2', requirement: 'Capability-split POSIX syscalls, signals, TZif, mock world', owner: 'osh-sys', usedBy: ['osh-core'] },
  { id: 'FR3', requirement: 'Arena semantic HIR and lazy rkyv body archives', owner: 'osh-hir', usedBy: ['osh-core'] },
  { id: 'FR4', requirement: 'Globs with (#b)/(#m) captures, ERE, PCRE, RegexCache', owner: 'osh-pattern', usedBy: ['osh-core', 'osh-sys', 'osh-hir'] },
  { id: 'FR5', requirement: 'Zsh, Bash, and POSIX parsing with parse diagnostics', owner: 'osh-parse', usedBy: ['osh-core', 'osh-hir'] },
  { id: 'FR6', requirement: 'Lifecycle-split state, scopes, HistFileTracker, runtime ops', owner: 'osh-state', usedBy: ['osh-core', 'osh-sys', 'osh-hir', 'osh-pattern'] },
  { id: 'FR7', requirement: 'OSR analysis, compact SSA opt, Forge JIT, page-sealed arena', owner: 'osh-jit', usedBy: ['osh-core', 'osh-hir', 'osh-pattern', 'osh-state'] },
  { id: 'FR8', requirement: 'Tier-1 bytecode VM, word expansion, builtins, zmodload', owner: 'osh-vm / osh-builtins', usedBy: ['osh-core', 'osh-sys', 'osh-hir', 'osh-pattern', 'osh-state', 'osh-jit'] },
  { id: 'FR9', requirement: 'Lazy interactive line editor and RAII widget callbacks', owner: 'osh-zle', usedBy: ['osh-core', 'osh-sys', 'osh-state'] },
  { id: 'FR10', requirement: 'Session composition, bc-v1/.zwc cache, thin CLI', owner: 'osh', usedBy: ['osh-core', 'osh-sys', 'osh-hir', 'osh-pattern', 'osh-parse', 'osh-state', 'osh-jit', 'osh-vm / osh-builtins', 'osh-zle'] },
];

export const PROCESS_STATICS = [
  { location: 'osh-parse (zsh & bash)', item: 'CMDSUBST_PARSE_DEPTH (2 thread_local!)', reason: 'Guards recursive command-substitution parse depth against debug stack overflow' },
  { location: 'osh-sys/src/signal.rs', item: 'PENDING_MASK, WAKE_WRITE_FD', reason: 'Async-signal-safe self-pipe wakeup' },
  { location: 'osh-sys/src/unix/dl.rs', item: 'STRMATCH_CB, KEEP_STRMATCH', reason: 'C ABI callback for dynamically loaded Bash .so plugins' },
  { location: 'osh-sys/src/unix/environ.rs', item: 'extern "C" { static environ }', reason: 'POSIX process environment block' },
  { location: 'osh-state / osh-vm', item: 'NEXT_FD_GEN, NEXT_PROC_SUB_ID, NEXT_CHUNK_ID', reason: 'Monotonic ID counters' },
  { location: 'Read-only caches', item: 'BASH_HIST_EXPANDER, TERM_CACHE', reason: 'Lazy read-only caches (osh-builtins, osh-state)' },
] as const;

export const KNOWN_SEAMS = [
  {
    name: 'EvalHost (10 methods)',
    detail: 'BuiltinHandler receives &mut dyn EvalHost<W> rather than a direct VM handle.',
  },
  {
    name: 'osh-builtins -> osh_vm:: imports (7)',
    detail: 'StoreAttr, store_text, element_text, expand_prompt_with_host, report_arith_error, run_trap_text, verify_bytecode_bundle_header.',
  },
] as const;
