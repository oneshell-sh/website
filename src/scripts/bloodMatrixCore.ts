export interface ViewTransitionHandle {
  readonly ready?: Promise<void>;
  readonly finished: Promise<void>;
  skipTransition: () => void;
}

export interface MatrixColumn {
  readonly x: number;
  readonly drawW: number;
  readonly centerX: number;
  readonly delayMs: number;
  readonly accel: number;
  readonly passEdgeMs: number;
  readonly trailChars: number;
  readonly seed: number;
  readonly glyphRateMs: number;
  readonly stainWidth: number;
  readonly lingerMs: number;
  readonly creepSpeedPx: number;
  readonly isVanguard: boolean;
}

export interface MatrixColumnOptions {
  readonly vw: number;
  readonly dist: number;
  readonly clickX: number;
  readonly safeClearMs: number;
  readonly delayCapMax: number;
  readonly delayCapRatio: number;
  readonly distWeight: number;
  readonly slantWeight: number;
  readonly waveWeight: number;
  readonly jitterWeight: number;
  readonly vanguardLeadMs: number;
  readonly vanguardDur: readonly [number, number];
  readonly slowDelayThreshold: number;
  readonly slowDur: readonly [number, number];
  readonly midDur: readonly [number, number];
  readonly minDur: number;
  readonly lingerBaseMs: number;
  readonly lingerRangeMs: number;
}

export type RevealPhase = 'vt' | 'trail' | 'done';

export interface RevealLifecycleOptions {
  readonly vt: ViewTransitionHandle;
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly vw: number;
  readonly vh: number;
  readonly startMs: number;
  readonly earlyAbortMs: number;
  readonly startEvent: string;
  readonly endEvent: string;
  readonly onEnterTrail: () => void;
  readonly onCleanup: () => void;
}

export interface RevealLifecycle {
  readonly getPhase: () => RevealPhase;
  readonly setRafId: (id: number) => void;
  readonly finishAll: () => void;
}

export interface RevealBootstrapOptions {
  readonly isArmed: () => boolean;
  readonly getStoredVT: () => ViewTransitionHandle | null;
  readonly readyEvent: string;
  readonly isActive: () => boolean;
  readonly run: (vt: ViewTransitionHandle) => void;
  readonly clearState: () => void;
}

const GLYPHS = '0123456789ABCDEF{}[]$|>:#/\\_~*+=-';

export function isViewTransitionHandle(value: unknown): value is ViewTransitionHandle {
  return (
    typeof value === 'object' &&
    value !== null &&
    'finished' in value &&
    'skipTransition' in value &&
    typeof value.skipTransition === 'function'
  );
}

export function skipSilently(vt: ViewTransitionHandle): void {
  if (typeof vt.ready?.catch === 'function') {
    vt.ready.catch(() => {});
  }
  if (typeof vt.finished?.catch === 'function') {
    vt.finished.catch(() => {});
  }
  vt.skipTransition();
}

export function computeBoundedDpr(
  vw: number,
  vh: number,
  maxDpr = 1.5,
  maxPixels = 2_200_000,
): number {
  const nativeDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const pixels = vw * vh;
  if (pixels <= 0) return 1;
  const capped = Math.sqrt(maxPixels / pixels);
  return Math.max(0.75, Math.min(nativeDpr, capped));
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickGlyph(seed: number, row: number, step: number): string {
  let h = (seed ^ Math.imul(row + 17, 0x45d9f3b) ^ Math.imul(step + 31, 0x27d4eb2d)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = (h ^ (h >>> 12)) >>> 0;
  return GLYPHS[h % GLYPHS.length];
}

export function buildMatrixColumns(opts: MatrixColumnOptions): MatrixColumn[] {
  const { vw, dist, clickX, safeClearMs } = opts;
  const colW = Math.max(13, Math.min(18, Math.round(vw / 84)));
  const count = Math.ceil(vw / colW);
  const clickU = vw > 0 ? Math.max(0.1, Math.min(0.9, clickX / vw)) : 0.5;
  const rand = mulberry32(Math.round(clickX) ^ 0x9e3779b9);

  const veinCenters: number[] = [clickU];
  const extraVeins = 2 + Math.floor(rand() * 2);
  for (let v = 0; v < extraVeins; v += 1) {
    veinCenters.push(0.1 + rand() * 0.8);
  }

  const columns: MatrixColumn[] = [];
  const travelDist = Math.max(120, dist);
  const delayCap = Math.min(opts.delayCapMax, Math.round(safeClearMs * opts.delayCapRatio));

  for (let i = 0; i < count; i += 1) {
    const u = count > 1 ? i / (count - 1) : 0.5;
    const x = i * colW;
    const centerX = x + colW * 0.5;

    const distFromClick = Math.abs(u - clickU);
    const slant = clickU < 0.5 ? u : 1 - u;

    const waveRaw =
      Math.sin(u * Math.PI * 2.7 + 0.3) * 0.55 +
      Math.sin(u * Math.PI * 6.3 + 1.8) * 0.3 +
      Math.cos(u * Math.PI * 13.5 + 0.7) * 0.15;
    const wave = Math.max(0, Math.min(1, waveRaw * 0.5 + 0.5));
    const jitter = rand();

    let minVeinDist = 1;
    for (let v = 0; v < veinCenters.length; v += 1) {
      const d = Math.abs(u - veinCenters[v]);
      if (d < minVeinDist) minVeinDist = d;
    }
    const isVanguard = minVeinDist < 0.028 || (minVeinDist < 0.05 && rand() < 0.45);

    const baseDelay =
      distFromClick * opts.distWeight +
      slant * opts.slantWeight +
      wave * opts.waveWeight +
      jitter * opts.jitterWeight;
    const rawDelay = isVanguard ? baseDelay - opts.vanguardLeadMs : baseDelay;
    const delayMs = Math.max(0, Math.min(delayCap, rawDelay));

    const durRange = isVanguard
      ? opts.vanguardDur
      : baseDelay > opts.slowDelayThreshold
        ? opts.slowDur
        : opts.midDur;
    const rawDurMs = durRange[0] + rand() * durRange[1];

    const maxAllowedDurMs = Math.max(opts.minDur, safeClearMs - delayMs);
    const durMs = Math.min(rawDurMs, maxAllowedDurMs);
    const durSec = durMs / 1000;
    const baseAccel = (2 * travelDist) / (durSec * durSec);
    const accel = isVanguard ? baseAccel * 1.18 : baseAccel;
    const passEdgeMs = delayMs + Math.sqrt((2 * travelDist) / accel) * 1000;

    const trailChars = 16 + Math.floor(rand() * 13);
    const stainWidth = Math.max(2, Math.round(colW * (0.18 + rand() * 0.24)));
    const lingerMs = opts.lingerBaseMs + Math.floor(rand() * opts.lingerRangeMs);
    const creepSpeedPx = 14 + rand() * 20;

    columns.push({
      x,
      drawW: colW,
      centerX,
      delayMs,
      accel,
      passEdgeMs,
      trailChars,
      seed: Math.floor(rand() * 0xffffffff),
      glyphRateMs: 80 + Math.floor(rand() * 50),
      stainWidth,
      lingerMs,
      creepSpeedPx,
      isVanguard,
    });
  }

  return columns;
}

export function startRevealLifecycle(opts: RevealLifecycleOptions): RevealLifecycle {
  const { vt, canvas, ctx, vw, vh, startMs, earlyAbortMs } = opts;
  const reducedMq =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  let phase: RevealPhase = 'vt';
  let rafId = 0;

  window.dispatchEvent(new CustomEvent(opts.startEvent));

  const detachListeners = () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointerdown', onPointerDown);
    if (reducedMq) {
      reducedMq.removeEventListener('change', onReducedChange);
    }
  };

  const finishAll = () => {
    if (phase === 'done') return;
    const wasVT = phase === 'vt';
    phase = 'done';
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    detachListeners();
    if (wasVT) {
      skipSilently(vt);
    }
    ctx.clearRect(0, 0, vw, vh);
    canvas.style.display = 'none';
    canvas.width = 0;
    canvas.height = 0;
    opts.onCleanup();
    window.dispatchEvent(new CustomEvent(opts.endEvent));
  };

  const enterTrailPhase = () => {
    if (phase !== 'vt') return;
    const elapsedMs = Math.round(performance.now() - startMs);
    if (elapsedMs < earlyAbortMs) {
      finishAll();
      return;
    }
    phase = 'trail';
    opts.onEnterTrail();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') finishAll();
  };
  const onPageHide = () => finishAll();
  const onResize = () => {
    if (Math.abs(window.innerWidth - vw) > 24 || Math.abs(window.innerHeight - vh) > 80) {
      finishAll();
    }
  };
  const onPointerDown = () => {
    if (performance.now() - startMs > 240) finishAll();
  };
  const onReducedChange = (event: MediaQueryListEvent) => {
    if (event.matches) finishAll();
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('resize', onResize);
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  if (reducedMq) {
    reducedMq.addEventListener('change', onReducedChange);
  }

  vt.finished.then(enterTrailPhase, enterTrailPhase);

  return {
    getPhase: () => phase,
    setRafId: (id: number) => {
      rafId = id;
    },
    finishAll,
  };
}

export function initRevealBootstrap(opts: RevealBootstrapOptions): void {
  if (!opts.isArmed()) return;

  const existing = opts.getStoredVT();
  if (existing) {
    opts.run(existing);
    return;
  }

  window.addEventListener(
    opts.readyEvent,
    () => {
      const vt = opts.getStoredVT();
      if (vt) opts.run(vt);
    },
    { once: true },
  );

  window.setTimeout(() => {
    if (!opts.isActive() && opts.isArmed()) {
      const pending = opts.getStoredVT();
      if (pending) skipSilently(pending);
      opts.clearState();
    }
  }, 600);
}
