export interface SuiteMetric {
  suite: string;
  result: string;
  detail: string;
}

export interface ZshModuleItem {
  name: string;
  provides: string;
  group: 'profiling' | 'system' | 'network' | 'pattern' | 'language' | 'ui';
}

export interface BashParityItem {
  capability: string;
  scope: string;
  detail: string;
}

export const SUITE_METRICS: readonly SuiteMetric[] = [
  {
    suite: 'Zsh 5.9.3 differential suite',
    result: '1,454 / 1,454 executed',
    detail: '100.0% pass rate on executed cases in v0.1.1 (384 environment skips across 1,838 parsed cases, 0 timeouts).',
  },
  {
    suite: 'Upstream Test/ztst.zsh runner',
    result: '59 pass, 1 skip, 1 gap, 4 xpass',
    detail: 'Across 65 files: 1 root-only skip (P01privileged), 1 known gap (A05execution), and 4 xpass_only files where osh passes upstream XFail cases.',
  },
  {
    suite: 'Live /usr/bin/zsh parity',
    result: '0 diffs',
    detail: 'Zero missing builtins, zero option differences, matching module dependencies.',
  },
  {
    suite: 'GNU Bash 5.3 official suite',
    result: '86 / 86',
    detail: '0 differing lines across the Bash 5.3 test suite.',
  },
];

export const ZSH_MODULES: readonly ZshModuleItem[] = [
  { name: 'zsh/zprof', provides: 'Function profiler, call graph, and recursion labels', group: 'profiling' },
  { name: 'zsh/watch', provides: 'Login watch parameters and log builtin', group: 'system' },
  { name: 'zsh/attr', provides: 'Extended file attribute builtins (zgetattr, zsetattr, zdelattr, zlistattr)', group: 'system' },
  { name: 'zsh/clone', provides: 'Clone current shell onto a target terminal', group: 'system' },
  { name: 'zsh/net/tcp', provides: 'TCP client and listener builtins (ztcp)', group: 'network' },
  { name: 'zsh/net/socket', provides: 'Unix domain socket builtin (zsocket)', group: 'network' },
  { name: 'zsh/zftp', provides: 'Passive FTP client with session state sync', group: 'network' },
  { name: 'zsh/curses', provides: 'Terminal window buffer and rendering (zcurses)', group: 'ui' },
  { name: 'zsh/db/gdbm', provides: 'Key-value database tying (ztie, zuntie, zgdbmpath)', group: 'system' },
  { name: 'zsh/sched', provides: 'Scheduled event builtin and prompt-time runner', group: 'system' },
  { name: 'zsh/pcre', provides: 'Perl-compatible regular expression matching', group: 'pattern' },
  { name: 'zsh/regex', provides: 'Extended regular expression matching', group: 'pattern' },
  { name: 'zsh/datetime', provides: 'strftime, EPOCHSECONDS, EPOCHREALTIME, and timezones', group: 'system' },
  { name: 'zsh/stat', provides: 'File metadata inspection (zstat)', group: 'system' },
  { name: 'zsh/system', provides: 'Low-level I/O builtins (sysread, syswrite, sysopen, syserror)', group: 'system' },
  { name: 'zsh/zpty', provides: 'Pseudoterminal creation and command driving', group: 'system' },
  { name: 'zsh/zselect', provides: 'File descriptor readiness polling', group: 'system' },
  { name: 'zsh/zutil', provides: 'zstyle, zparseopts, zformat, and zregexparse utilities', group: 'pattern' },
  { name: 'zsh/mathfunc', provides: 'Floating-point math functions for arithmetic expansion', group: 'language' },
  { name: 'zsh/parameter', provides: 'Readonly reflection maps ($builtins, $options, $commands)', group: 'language' },
  { name: 'zsh/param/private', provides: 'Function-private parameters isolated from dynamic scope', group: 'language' },
  { name: 'zsh/termcap', provides: 'Termcap capability queries', group: 'ui' },
  { name: 'zsh/terminfo', provides: 'Terminfo capability queries', group: 'ui' },
  { name: 'zsh/nearcolor', provides: '24-bit hex color mapping to 256-color terminals', group: 'ui' },
  { name: 'zsh/zleparameter', provides: 'Widget, keymap, and editor state reflection', group: 'ui' },
  { name: 'zsh/zle', provides: 'Interactive line editor, highlighting, and completion UI', group: 'ui' },
];

export const BASH_PARITY: readonly BashParityItem[] = [
  { capability: 'PROMPT_COMMAND', scope: 'Interactive', detail: 'String and array forms evaluated before prompt rendering.' },
  { capability: 'checkjobs', scope: 'Job control', detail: 'Warns before exit when background or stopped jobs remain.' },
  { capability: 'huponexit', scope: 'Job control', detail: 'Delivers SIGHUP to active jobs on login shell exit.' },
  { capability: 'checkwinsize', scope: 'Terminal', detail: 'Updates LINES and COLUMNS after foreground commands return.' },
  { capability: 'progcomp & progcomp_alias', scope: 'Completion', detail: 'Programmable completion and alias expansion support.' },
  { capability: 'no_empty_cmd_completion', scope: 'Completion', detail: 'Skips PATH scan when pressing tab on an empty line.' },
  { capability: 'globasciiranges', scope: 'Pattern', detail: 'Controls ASCII vs locale collation ranges.' },
  { capability: 'BASH_MONOSECONDS', scope: 'Parameter', detail: 'Monotonic integer seconds parameter.' },
  { capability: 'BASH_LOADABLES_PATH', scope: 'Modules', detail: 'Search path for loadable Bash builtins.' },
  { capability: 'gnu_errfmt', scope: 'Diagnostics', detail: 'Formats error messages in standard GNU layout.' },
  { capability: 'Dynamic unset & ${!prefix*}', scope: 'Variables', detail: 'Tracks dynamic-scope unset and matches compgen -v output.' },
];

export const ZSH_PRECOMMAND_PARITY =
  'bye, where, pushln, getln, r, ttyctl, log, logout, suspend, noglob, -, whence -w -, and compcall';
