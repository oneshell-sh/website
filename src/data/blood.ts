export type BloodRivalId = 'rust' | 'bash' | 'dash';

export interface BloodCommand {
  readonly id: 'script' | 'brew' | 'source';
  readonly label: string;
  readonly cmd: string;
  readonly copyLabel: string;
}

export interface BloodRaceScene {
  readonly id: string;
  readonly label: string;
  readonly ratio: string;
  readonly bloodName: string;
  readonly rivalName: string;
  readonly bloodMs: number;
  readonly rivalMs: number;
}

export interface BloodRivalRaceData {
  readonly id: BloodRivalId;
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
  benchMeta: 'Blood v0.0.21 baseline, 7 rounds, identical stdout',
} as const;

export const BLOOD_COMMANDS: readonly BloodCommand[] = [
  {
    id: 'script',
    label: 'Script',
    cmd: 'curl -fsSL https://oneshell.sh/install.sh | bash -s -- --blood',
    copyLabel: 'Copy Blood install script command',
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

export const BLOOD_RIVAL_ORDER: readonly BloodRivalId[] = ['rust', 'bash', 'dash'];

function formatRatio(rivalMs: number, bloodMs: number): string {
  const ratio = bloodMs > 0 ? rivalMs / bloodMs : 1;
  return ratio >= 10 ? `${Math.round(ratio)}x` : `${ratio.toFixed(2)}x`;
}

export const BLOOD_RACE_DATA: Record<BloodRivalId, BloodRivalRaceData> = {
  rust: {
    id: 'rust',
    tabLabel: 'vs rust',
    scenes: [
      {
        id: 'glob-trim',
        label: 'Glob & trim (20k)',
        ratio: formatRatio(2.26, 1.18),
        bloodName: 'blood',
        rivalName: 'rust',
        bloodMs: 1.18,
        rivalMs: 2.26,
      },
      {
        id: 'calls-10k',
        label: 'Function calls (10k)',
        ratio: formatRatio(1.54, 0.89),
        bloodName: 'blood',
        rivalName: 'rust',
        bloodMs: 0.89,
        rivalMs: 1.54,
      },
      {
        id: 'startup-50x',
        label: 'Startup (50x)',
        ratio: formatRatio(47.01, 32.88),
        bloodName: 'blood',
        rivalName: 'rust',
        bloodMs: 32.88,
        rivalMs: 47.01,
      },
    ],
  },
  bash: {
    id: 'bash',
    tabLabel: 'vs bash',
    scenes: [
      {
        id: 'arith-200k',
        label: '200k arith loop',
        ratio: formatRatio(360.45, 1.64),
        bloodName: 'blood',
        rivalName: 'bash --posix',
        bloodMs: 1.64,
        rivalMs: 360.45,
      },
      {
        id: 'branch-50k',
        label: 'Branch loop (50k)',
        ratio: formatRatio(176.53, 1.52),
        bloodName: 'blood',
        rivalName: 'bash --posix',
        bloodMs: 1.52,
        rivalMs: 176.53,
      },
      {
        id: 'glob-trim',
        label: 'Glob & trim (20k)',
        ratio: formatRatio(65.46, 1.18),
        bloodName: 'blood',
        rivalName: 'bash --posix',
        bloodMs: 1.18,
        rivalMs: 65.46,
      },
    ],
  },
  dash: {
    id: 'dash',
    tabLabel: 'vs dash',
    scenes: [
      {
        id: 'arith-200k',
        label: '200k arith loop',
        ratio: formatRatio(139.38, 1.64),
        bloodName: 'blood',
        rivalName: 'dash',
        bloodMs: 1.64,
        rivalMs: 139.38,
      },
      {
        id: 'branch-50k',
        label: 'Branch loop (50k)',
        ratio: formatRatio(76.24, 1.52),
        bloodName: 'blood',
        rivalName: 'dash',
        bloodMs: 1.52,
        rivalMs: 76.24,
      },
      {
        id: 'glob-trim',
        label: 'Glob & trim (20k)',
        ratio: formatRatio(24.66, 1.18),
        bloodName: 'blood',
        rivalName: 'dash',
        bloodMs: 1.18,
        rivalMs: 24.66,
      },
    ],
  },
};

export const BLOOD_PILLAR_BARS: readonly BloodPillarBar[] = [
  { label: 'Glob & trim (20k)', delta: '1.92x', bloodMs: 1.18, rivalMs: 2.26 },
  { label: 'Function calls (10k)', delta: '1.73x', bloodMs: 0.89, rivalMs: 1.54 },
  { label: "Startup (50x -c ':')", delta: '1.43x', bloodMs: 32.88, rivalMs: 47.01 },
];

export const BLOOD_SAFETY_ITEMS: readonly BloodSafetyItem[] = [
  {
    title: '8 built-in formal models',
    desc: 'All 7 Rust TLA+ specs plus JobTableLifecycle proved with pkg/verify and 23 mutants.',
  },
  {
    title: 'Two FFI boundaries',
    desc: 'Only osh.sys and osh.jit link C11; every other package uses typed effects with zero std.Unsafe.',
  },
  {
    title: 'Pure-Blood ZLE editor',
    desc: 'Inline ghost-text, Vi/Emacs keymaps, grouped menus, and 9.8 ms warm blood check.',
  },
];

export const BLOOD_CHIPS: readonly string[] = [
  'Zsh 5.9.3',
  'Bash 5.3',
  'POSIX sh',
  'osh.zle',
  'x86-64 OSR JIT',
  'ARM64 encoder',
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
