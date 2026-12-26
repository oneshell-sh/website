export type BloodDialectId = 'zsh' | 'bash' | 'dash';

export interface BloodCommand {
  readonly id: 'isolated' | 'replace' | 'brew' | 'source';
  readonly label: string;
  readonly cmd: string;
  readonly copyLabel: string;
}

export interface BloodRaceScene {
  readonly id: string;
  readonly label: string;
  readonly bloodName: string;
  readonly rustName: string;
  readonly nativeName: string;
  readonly bloodMs: number;
  readonly rustMs: number;
  readonly nativeMs: number;
  readonly vsNativeRatio: string;
  readonly vsRustRatio: string;
}

export interface BloodDialectRaceData {
  readonly id: BloodDialectId;
  readonly tabLabel: string;
  readonly scenes: readonly BloodRaceScene[];
}

export interface BloodPillarBar {
  readonly label: string;
  readonly delta: string;
  readonly bloodMs: number;
  readonly rivalMs: number;
}

export interface BloodSafetyItem {
  readonly title: string;
  readonly desc: string;
}

export const BLOOD_META = {
  toolchain: 'Blood v0.0.23',
  versionLabel: 'v0.1.0-alpha.1',
  binarySize: '7.85 MiB',
  bloodLangUrl: 'https://blood-lang.org',
  oshRepoUrl: 'https://github.com/oneshell-sh/osh-blood',
  releaseUrl: 'https://github.com/oneshell-sh/osh-blood/releases/tag/v0.1.0-alpha.1',
  benchScriptUrl: 'https://github.com/oneshell-sh/osh-blood/blob/main/scripts/bench-vs-rust.py',
  tlaUrl: 'https://github.com/oneshell-sh/osh-blood/tree/main/docs/tla',
  benchMeta:
    'osh-blood 0.1.0-alpha.1 (Blood v0.0.23) vs Rust osh 0.1.2 · Linux x86-64 (performance), median of 9 interleaved runs, identical stdout',
} as const;

export const BLOOD_COMMANDS: readonly BloodCommand[] = [
  {
    id: 'isolated',
    label: 'Isolated',
    cmd: 'curl -fsSL https://oneshell.sh/install.sh | bash -s -- --blood --version v0.1.0-alpha.1 --dest "$HOME/.local/opt/osh-blood/bin" --no-shims',
    copyLabel: 'Copy isolated Blood trial command',
  },
  {
    id: 'replace',
    label: 'Replace',
    cmd: 'curl -fsSL https://oneshell.sh/install.sh | bash -s -- --blood --version v0.1.0-alpha.1',
    copyLabel: 'Copy in-place Blood install command',
  },
  {
    id: 'brew',
    label: 'Homebrew',
    cmd: 'brew tap oneshell-sh/tap && brew trust oneshell-sh/tap && brew install osh-blood',
    copyLabel: 'Copy Homebrew Blood install command',
  },
  {
    id: 'source',
    label: 'Source',
    cmd: 'blood build --release --lto full osh_cli.main -o ./osh && ./osh install-shims',
    copyLabel: 'Copy Blood source build command',
  },
];

export const BLOOD_DIALECT_ORDER: readonly BloodDialectId[] = ['zsh', 'bash', 'dash'];

function formatRatio(otherMs: number, bloodMs: number): string {
  const ratio = bloodMs > 0 ? otherMs / bloodMs : 1;
  return ratio >= 10 ? `${Math.round(ratio)}x` : `${ratio.toFixed(2)}x`;
}

function makeScene(
  id: string,
  label: string,
  nativeName: string,
  bloodMs: number,
  rustMs: number,
  nativeMs: number,
): BloodRaceScene {
  return {
    id,
    label,
    bloodName: 'osh blood',
    rustName: 'osh rust',
    nativeName,
    bloodMs,
    rustMs,
    nativeMs,
    vsNativeRatio: formatRatio(nativeMs, bloodMs),
    vsRustRatio: formatRatio(rustMs, bloodMs),
  };
}

export const BLOOD_RACE_DATA: Record<BloodDialectId, BloodDialectRaceData> = {
  zsh: {
    id: 'zsh',
    tabLabel: 'zsh',
    scenes: [
      makeScene('calls-50k', '50k function calls', 'zsh 5.9.3', 1.588, 2.167, 204.196),
      makeScene('syntax-hl', 'Syntax highlighting load', 'zsh 5.9.3', 3.032, 3.714, 5.355),
      makeScene('omz', 'Oh My Zsh startup', 'zsh 5.9.3', 18.516, 20.624, 24.693),
    ],
  },
  bash: {
    id: 'bash',
    tabLabel: 'bash',
    scenes: [
      makeScene('arith-200k', '200k arithmetic loop', 'bash 5.3', 1.647, 2.367, 242.352),
      makeScene('calls-50k', '50k function calls', 'bash 5.3', 1.614, 2.435, 142.853),
      makeScene('bcomp', 'bash-completion', 'bash 5.3', 2.553, 3.662, 5.453),
    ],
  },
  dash: {
    id: 'dash',
    tabLabel: 'dash',
    scenes: [
      makeScene('arith-100k', '100k arithmetic loop', 'dash', 1.239, 2.084, 81.215),
      makeScene('calls-50k', '50k function calls', 'dash', 1.115, 2.005, 56.201),
      makeScene('glob-trim', 'Glob & trim (20k)', 'dash', 1.128, 2.139, 24.649),
    ],
  },
};

export const BLOOD_PEAK_VS_RUST = BLOOD_RACE_DATA.dash.scenes[2].vsRustRatio;

export const BLOOD_PILLAR_BARS: readonly BloodPillarBar[] = [
  {
    label: 'Glob & trim (20k)',
    delta: formatRatio(2.139, 1.128),
    bloodMs: 1.128,
    rivalMs: 2.139,
  },
  {
    label: 'Dash function calls (50k)',
    delta: formatRatio(2.005, 1.115),
    bloodMs: 1.115,
    rivalMs: 2.005,
  },
  {
    label: "Startup (50x -c ':')",
    delta: formatRatio(46.659, 32.682),
    bloodMs: 32.682,
    rivalMs: 46.659,
  },
];

export const BLOOD_SAFETY_ITEMS: readonly BloodSafetyItem[] = [
  {
    title: '5 TLA+ specs & 8 conformance suites',
    desc: 'Five TLA+ models with 11 negative-control mutants via everystate, plus 8 pkg/verify Spec.conform suites and 23 mutants.',
  },
  {
    title: 'Two FFI boundaries',
    desc: 'Only osh.sys and osh.jit link C11; every other package uses typed effects with zero std.Unsafe.',
  },
  {
    title: 'Pure-Blood ZLE editor',
    desc: 'Inline ghost-text, Vi/Emacs keymaps, grouped menus, and Atuin inline protocol.',
  },
];

export const BLOOD_CHIPS: readonly string[] = [
  'Zsh 5.9.3',
  'Bash 5.3',
  'POSIX sh',
  'osh.zle',
  'x86-64 OSR JIT',
  'ARM64 VM fallback',
  'pkg/verify',
  'Typed effects',
  '7.85 MiB binary',
  'No LLVM',
];

export const MIN_BLOOD_BAR_PCT = 2;

export function bloodBarWidthPct(valueMs: number, maxMs: number): number {
  if (maxMs <= 0) return 100;
  return Math.min(100, Math.max(MIN_BLOOD_BAR_PCT, Number(((valueMs / maxMs) * 100).toFixed(2))));
}

export function formatBloodMs(val: number): string {
  return val < 10 ? `${val.toFixed(2)} ms` : `${val.toFixed(1)} ms`;
}
