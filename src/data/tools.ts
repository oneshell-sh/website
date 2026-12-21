export interface ShowcaseTool {
  id: string;
  anchor: string;
  prefix: string;
  name: string;
  railLabel: string;
  colorVar: string;
  description: string;
  replaces: readonly string[];
  commands: readonly string[];
  linkLabel: string;
  linkHref: string;
}

export interface BakedInGroup {
  id: string;
  heading: string;
  items: readonly { name: string; summary: string }[];
}

export const SHOWCASE_TOOLS: readonly ShowcaseTool[] = [
  {
    id: 'zsh',
    anchor: 'tool-zsh',
    prefix: 'osh',
    name: 'zsh',
    railLabel: 'osh zsh',
    colorVar: 'var(--block-coral)',
    description:
      'Runs Zsh 5.9.2 syntax, interactive ZLE, programmable completion, and 26 standard modules with zero missing builtins.',
    replaces: ['zsh 5.9.2', 'zprof', 'zcompile'],
    commands: [
      "osh zsh -fc 'print $ZSH_VERSION'",
      "osh zsh -fc 'zmodload zsh/zprof'",
      'osh install-shims ~/.local/libexec/osh',
    ],
    linkLabel: 'Compatibility docs',
    linkHref: '/docs#compatibility',
  },
  {
    id: 'bash',
    anchor: 'tool-bash',
    prefix: 'osh',
    name: 'bash',
    railLabel: 'osh bash',
    colorVar: 'var(--block-mint)',
    description:
      'Passes all 86 official GNU Bash 5.3 tests with 0 differing lines while compiling hot loops and skipping fork overhead.',
    replaces: ['bash 5.3', 'rbash'],
    commands: [
      "osh bash -c 'echo $BASH_VERSION'",
      "osh bash -c 'shopt -s gnu_errfmt'",
      "osh bash -c 'shopt -s checkjobs'",
    ],
    linkLabel: 'Bash 5.3 parity',
    linkHref: '/docs#compatibility',
  },
  {
    id: 'dash',
    anchor: 'tool-dash',
    prefix: 'osh',
    name: 'dash',
    railLabel: 'osh dash',
    colorVar: 'var(--block-sky)',
    description:
      'Dispatches strict POSIX sh scripts on the same HIR and JIT engine without Bash or Zsh extensions.',
    replaces: ['sh', 'dash', 'ksh'],
    commands: [
      "osh dash -c 'echo strict-posix'",
      "osh sh -c 'set -eu; echo ready'",
      "osh --no-jit dash -c 'echo tier-1'",
    ],
    linkLabel: 'Multicall dispatch',
    linkHref: '/docs#multicall',
  },
  {
    id: 'jit',
    anchor: 'tool-jit',
    prefix: 'osh',
    name: 'jit',
    railLabel: 'osh jit',
    colorVar: 'var(--block-gold)',
    description:
      'Compiles hot loops (>= 32 backedges) and functions (>= 16 calls) via pure-Rust Forge codegen with zero LLVM.',
    replaces: ['slow shell loops', 'LLVM runtime'],
    commands: [
      'osh zsh script.zsh      # JIT on',
      'osh --no-jit zsh script # VM only',
      'OSH_NO_JIT=1 bash -c .. # env off',
    ],
    linkLabel: 'Execution pipeline',
    linkHref: '/architecture#execution',
  },
  {
    id: 'cache',
    anchor: 'tool-cache',
    prefix: 'osh',
    name: 'cache',
    railLabel: 'osh cache',
    colorVar: 'var(--block-violet)',
    description:
      'Persists lazy rkyv 0.8 bytecode archives (bc-v1, OSHB v8) to speed up zsh-autosuggestions, zsh-syntax-highlighting, Powerlevel10k, Oh My Zsh, and bash-completion.',
    replaces: ['repeated rc parsing', 'cold plugin loads'],
    commands: [
      'osh zsh -ic exit                # warm',
      'OSH_NO_CACHE=1 osh zsh -ic exit # cold',
      'osh zsh -fc "zcompile foo.zsh"  # .zwc',
    ],
    linkLabel: 'Cache architecture',
    linkHref: '/architecture#execution',
  },
  {
    id: 'verify',
    anchor: 'tool-verify',
    prefix: 'osh',
    name: 'verify',
    railLabel: 'osh verify',
    colorVar: 'var(--block-lime)',
    description:
      'Confines unsafe Rust to osh-sys and osh-jit, checks 7 TLA+ models with 20 mutants, and passes Miri Tree Borrows.',
    replaces: ['unchecked C memory'],
    commands: [
      'bash scripts/check-structure.sh',
      'bash scripts/check-formal.sh --all',
      'bash scripts/check-ztst.sh --osh osh',
    ],
    linkLabel: 'Formal specs',
    linkHref: '/architecture#formal',
  },
];

export const BAKED_IN_GROUPS: readonly BakedInGroup[] = [
  {
    id: 'profiling',
    heading: 'Profiling and reflection',
    items: [
      { name: 'zsh/zprof', summary: 'Monotonic call profiler, call graph, and recursion labels.' },
      { name: 'zsh/mathfunc', summary: 'Floating-point math builtins for arithmetic expansion.' },
      { name: 'zsh/parameter', summary: 'Readonly $builtins, $options, and $commands hashes.' },
      { name: 'zsh/param/private', summary: 'Function-private parameters isolated from dynamic scope.' },
    ],
  },
  {
    id: 'ui',
    heading: 'Terminal and ZLE UI',
    items: [
      { name: 'zsh/zle', summary: 'Line editor, zle_highlight, region_highlight memo=, magic-space.' },
      { name: 'zsh/zleparameter', summary: 'Widget, keymap, and ZLE state reflection parameters.' },
      { name: 'zsh/curses', summary: 'zcurses window buffer, ANSI rendering, 6 readonly params.' },
      { name: 'zsh/nearcolor', summary: 'CIE Lab mapping from 24-bit hex colors to 256-color indices.' },
      { name: 'zsh/termcap', summary: 'Legacy termcap capability queries and $termcap hash.' },
      { name: 'zsh/terminfo', summary: 'Terminfo capability queries and $terminfo hash.' },
    ],
  },
  {
    id: 'system',
    heading: 'System and storage',
    items: [
      { name: 'zsh/db/gdbm', summary: 'ztie, zuntie, zgdbmpath over lossless OSHDBM01 storage.' },
      { name: 'zsh/attr', summary: 'zgetattr, zsetattr, zdelattr, zlistattr via OsWorld.' },
      { name: 'zsh/clone', summary: 'clone builtin opening target TTY before fork/setsid.' },
      { name: 'zsh/watch', summary: 'WATCH/watch colon-tied parameters and log builtin.' },
      { name: 'zsh/sched', summary: 'sched builtin and $zsh_scheduled_events due runner.' },
      { name: 'zsh/datetime', summary: 'strftime, EPOCHSECONDS, EPOCHREALTIME, pure-Rust TZif.' },
      { name: 'zsh/stat', summary: 'zstat metadata arrays and hashes.' },
      { name: 'zsh/system', summary: 'sysread, syswrite, sysopen, syserror, $sysparams.' },
      { name: 'zsh/zpty', summary: 'Pseudoterminal creation and interactive command driving.' },
      { name: 'zsh/zselect', summary: 'FD readiness polling builtin over OsWorld.' },
    ],
  },
  {
    id: 'network',
    heading: 'Networking and patterns',
    items: [
      { name: 'zsh/net/tcp', summary: 'ztcp client and listener operations over NetOps.' },
      { name: 'zsh/net/socket', summary: 'zsocket Unix domain socket wrapper.' },
      { name: 'zsh/zftp', summary: 'Passive RFC 959 FTP client with ZFTP_* session sync.' },
      { name: 'zsh/pcre', summary: 'PCRE matching via fancy-regex inside osh-pattern.' },
      { name: 'zsh/regex', summary: 'Extended regular expression matching facade.' },
      { name: 'zsh/zutil', summary: 'zstyle, zparseopts, zformat, and zregexparse utilities.' },
    ],
  },
];
