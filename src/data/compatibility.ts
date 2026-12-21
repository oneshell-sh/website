export interface SuiteMetric {
  suite: string;
  result: string;
  detail: string;
}

export interface ZshModuleItem {
  name: string;
  provides: string;
  group: 'profiling' | 'system' | 'network' | 'pattern' | 'ui';
}

export interface BashParityItem {
  capability: string;
  scope: string;
  detail: string;
}

export const SUITE_METRICS: readonly SuiteMetric[] = [
  {
    suite: 'Zsh 5.9.2 upstream .ztst differential',
    result: '1,443 / 1,443',
    detail: '100.0% pass rate with 0 timeouts.',
  },
  {
    suite: 'Upstream Test/ztst.zsh harness',
    result: '59 pass, 1 skip',
    detail: 'Across 65 files; P01privileged.ztst requires root. Includes V11db_gdbm.ztst (29/29) and X04zlehighlight.ztst.',
  },
  {
    suite: 'Live /usr/bin/zsh parity',
    result: '0 diffs',
    detail: 'Zero missing $builtins, zero $options differences, and exact zmodload -Ld dependency table.',
  },
  {
    suite: 'GNU Bash 5.3 official suite',
    result: '86 / 86',
    detail: '0 differing lines across the tracked Bash 5.3 test suite.',
  },
];

export const ZSH_MODULES: readonly ZshModuleItem[] = [
  { name: 'zsh/zprof', provides: 'Monotonic function profiler, call graph, recursion labels', group: 'profiling' },
  { name: 'zsh/watch', provides: 'WATCH/watch colon-tied parameters and log builtin', group: 'system' },
  { name: 'zsh/attr', provides: 'zgetattr, zsetattr, zdelattr, zlistattr over OsWorld', group: 'system' },
  { name: 'zsh/clone', provides: 'clone builtin opening target TTY before fork/setsid', group: 'system' },
  { name: 'zsh/net/tcp', provides: 'ztcp client and listener operations over NetOps', group: 'network' },
  { name: 'zsh/net/socket', provides: 'zsocket Unix domain socket wrapper', group: 'network' },
  { name: 'zsh/zftp', provides: 'Passive RFC 959 FTP client with ZFTP_* session sync', group: 'network' },
  { name: 'zsh/curses', provides: 'zcurses window buffer, ANSI rendering, 6 readonly params', group: 'ui' },
  { name: 'zsh/db/gdbm', provides: 'ztie, zuntie, zgdbmpath backed by OSHDBM01 storage', group: 'system' },
  { name: 'zsh/sched', provides: 'sched builtin and $zsh_scheduled_events due runner', group: 'system' },
  { name: 'zsh/pcre', provides: 'PCRE matching via fancy-regex in osh-pattern', group: 'pattern' },
  { name: 'zsh/regex', provides: 'Extended regular expression matching facade', group: 'pattern' },
  { name: 'zsh/datetime', provides: 'strftime, EPOCHSECONDS, EPOCHREALTIME, TZif rules', group: 'system' },
  { name: 'zsh/stat', provides: 'zstat builtin returning file metadata arrays and hashes', group: 'system' },
  { name: 'zsh/system', provides: 'sysread, syswrite, sysopen, syserror, $sysparams', group: 'system' },
  { name: 'zsh/zpty', provides: 'Pseudoterminal creation and interactive command driving', group: 'system' },
  { name: 'zsh/zselect', provides: 'FD readiness polling builtin over OsWorld', group: 'system' },
  { name: 'zsh/zutil', provides: 'zstyle, zparseopts, zformat, zregexparse utilities', group: 'pattern' },
  { name: 'zsh/mathfunc', provides: 'Floating-point math functions for arithmetic expansion', group: 'profiling' },
  { name: 'zsh/parameter', provides: 'Readonly reflection hashes ($builtins, $options, $commands)', group: 'profiling' },
  { name: 'zsh/param/private', provides: 'Function-private parameters isolated from dynamic scope', group: 'profiling' },
  { name: 'zsh/termcap', provides: 'Legacy termcap capability queries and $termcap hash', group: 'ui' },
  { name: 'zsh/terminfo', provides: 'Terminfo capability queries and $terminfo hash', group: 'ui' },
  { name: 'zsh/nearcolor', provides: 'CIE Lab mapping from 24-bit hex colors to 256-color indices', group: 'ui' },
  { name: 'zsh/zleparameter', provides: 'Widget, keymap, and ZLE state reflection parameters', group: 'ui' },
  { name: 'zsh/zle', provides: 'Line editor, zle_highlight, region_highlight memo=, magic-space', group: 'ui' },
];

export const BASH_PARITY: readonly BashParityItem[] = [
  { capability: 'PROMPT_COMMAND', scope: 'Interactive', detail: 'String and array forms evaluated before prompt rendering.' },
  { capability: 'checkjobs', scope: 'Job control', detail: 'Warns before exit when background or stopped jobs remain.' },
  { capability: 'huponexit', scope: 'Job control', detail: 'Delivers SIGHUP to active jobs on login shell exit (PTY tested).' },
  { capability: 'checkwinsize', scope: 'Terminal', detail: 'Updates LINES and COLUMNS after foreground commands return.' },
  { capability: 'progcomp & progcomp_alias', scope: 'Completion', detail: 'Programmable completion and alias expansion support.' },
  { capability: 'no_empty_cmd_completion', scope: 'Completion', detail: 'Skips PATH scan when pressing tab on an empty line.' },
  { capability: 'globasciiranges', scope: 'Pattern', detail: 'Controls ASCII vs locale collation through CollateLocale.' },
  { capability: 'BASH_MONOSECONDS', scope: 'Parameter', detail: 'Monotonic integer seconds parameter from OsWorld clock.' },
  { capability: 'BASH_LOADABLES_PATH', scope: 'Modules', detail: 'Search path used when resolving loadable Bash .so builtins.' },
  { capability: 'gnu_errfmt', scope: 'Diagnostics', detail: 'Formats diagnostic messages in standard GNU error layout.' },
  { capability: 'Dynamic unset & ${!prefix*}', scope: 'Variables', detail: 'Tracks dynamic-scope unset and matches compgen -v output.' },
];

export const ZSH_PRECOMMAND_PARITY =
  'bye, where, pushln, getln, r, ttyctl, log, logout, suspend, noglob, -, whence -w -, and compcall';
