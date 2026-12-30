export type BloodDialectId = 'zsh' | 'bash' | 'dash';

export interface BloodCommand {
  readonly id: 'script' | 'brew' | 'source';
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

export const BLOOD_VERSION = '0.1.0-alpha.7';
const BLOOD_TAG = `v${BLOOD_VERSION}`;
const BLOOD_MEASURED_TAG = 'v0.1.0-alpha.7';

export const BLOOD_META = {
  toolchain: 'Blood v0.0.27',
  versionLabel: BLOOD_MEASURED_TAG,
  binarySize: '8.48 MiB',
  bloodLangUrl: 'https://blood-lang.org',
  oshRepoUrl: 'https://github.com/oneshell-sh/osh-blood',
  releaseUrl: `https://github.com/oneshell-sh/osh-blood/releases/tag/${BLOOD_TAG}`,
  benchScriptUrl: 'https://github.com/oneshell-sh/osh-blood/blob/main/scripts/bench-vs-rust.py',
  tlaUrl: 'https://github.com/oneshell-sh/osh-blood/tree/main/docs/tla',
  benchMeta:
    `osh-blood ${BLOOD_MEASURED_TAG} (Blood v0.0.27) vs Rust osh 0.1.7 · Linux x86-64, performance governor, median of 9 runs`,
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
    cmd: 'git clone https://github.com/oneshell-sh/osh-blood.git && cd osh-blood && blood build --release --lto full osh_cli.main -o ./osh',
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
      makeScene('calls-50k', '50k function calls', 'zsh 5.9.3', 1.501, 2.087, 169.441),
      makeScene('syntax-hl', 'Syntax highlighting load', 'zsh 5.9.3', 6.305, 6.579, 5.462),
      makeScene('omz', 'Oh My Zsh startup', 'zsh 5.9.3', 116.608, 112.0, 33.559),
    ],
  },
  bash: {
    id: 'bash',
    tabLabel: 'bash',
    scenes: [
      makeScene('arith-200k', '200k arithmetic loop', 'bash 5.3', 1.463, 2.055, 198.503),
      makeScene('calls-50k', '50k function calls', 'bash 5.3', 1.354, 2.137, 76.439),
      makeScene('bcomp', 'bash-completion', 'bash 5.3', 7.116, 8.394, 5.728),
    ],
  },
  dash: {
    id: 'dash',
    tabLabel: 'dash',
    scenes: [
      makeScene('arith-100k', '100k arithmetic loop', 'dash', 1.366, 2.002, 76.43),
      makeScene('calls-50k', '50k function calls', 'dash', 1.192, 2.036, 38.48),
      makeScene('glob-trim', 'Glob & trim (20k)', 'dash', 1.183, 2.259, 25.592),
    ],
  },
};

const dashCallsScene = BLOOD_RACE_DATA.dash.scenes[1];
const dashGlobScene = BLOOD_RACE_DATA.dash.scenes[2];

export const BLOOD_PEAK_VS_RUST = dashGlobScene.vsRustRatio;

export const BLOOD_PILLAR_BARS: readonly BloodPillarBar[] = [
  {
    label: dashGlobScene.label,
    delta: dashGlobScene.vsRustRatio,
    bloodMs: dashGlobScene.bloodMs,
    rivalMs: dashGlobScene.rustMs,
  },
  {
    label: 'Dash function calls (50k)',
    delta: dashCallsScene.vsRustRatio,
    bloodMs: dashCallsScene.bloodMs,
    rivalMs: dashCallsScene.rustMs,
  },
  {
    label: "Startup (50x -c ':')",
    delta: formatRatio(45.666, 31.577),
    bloodMs: 31.577,
    rivalMs: 45.666,
  },
];

export const BLOOD_SAFETY_ITEMS: readonly BloodSafetyItem[] = [
  {
    title: 'TLA+ state models',
    desc: '5 specs check parser, job control, signals, JIT, and shims.',
  },
  {
    title: 'Conformance suites',
    desc: 'Runtime contract suites check shell semantics across dialects.',
  },
  {
    title: 'Minimal C boundary',
    desc: 'Only osh.sys and osh.jit call C11. All other packages avoid std.Unsafe.',
  },
];

export const MIN_BLOOD_BAR_PCT = 2;

export function bloodBarWidthPct(valueMs: number, maxMs: number): number {
  if (maxMs <= 0) return 100;
  return Math.min(100, Math.max(MIN_BLOOD_BAR_PCT, Number(((valueMs / maxMs) * 100).toFixed(2))));
}

export function bloodTripleBarPcts(
  bloodMs: number,
  rustMs: number,
  nativeMs: number,
): { bloodPct: number; rustPct: number; nativePct: number } {
  const maxMs = Math.max(bloodMs, rustMs, nativeMs, 0.01);
  const rawBlood = (bloodMs / maxMs) * 100;
  const rawRust = (rustMs / maxMs) * 100;
  const nativePct = Math.min(100, Math.max(MIN_BLOOD_BAR_PCT, Number(((nativeMs / maxMs) * 100).toFixed(2))));
  if (rawBlood < MIN_BLOOD_BAR_PCT && bloodMs > 0 && rustMs >= bloodMs) {
    const bloodPct = MIN_BLOOD_BAR_PCT;
    const rustPct = Math.min(
      nativePct,
      Math.max(Number((bloodPct * (rustMs / bloodMs)).toFixed(2)), Number(rawRust.toFixed(2))),
    );
    return { bloodPct, rustPct, nativePct };
  }
  return {
    bloodPct: bloodBarWidthPct(bloodMs, maxMs),
    rustPct: bloodBarWidthPct(rustMs, maxMs),
    nativePct,
  };
}

export function formatBloodMs(val: number): string {
  return val < 10 ? `${val.toFixed(2)} ms` : `${val.toFixed(1)} ms`;
}
