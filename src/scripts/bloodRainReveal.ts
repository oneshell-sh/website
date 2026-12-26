interface ViewTransitionHandle {
  readonly finished: Promise<void>;
  skipTransition: () => void;
}

interface RainColumn {
  readonly x: number;
  readonly drawW: number;
  readonly centerX: number;
  readonly delayMs: number;
  readonly accel: number;
  readonly passBottomMs: number;
  readonly trailChars: number;
  readonly seed: number;
  readonly glyphRateMs: number;
  readonly stainWidth: number;
  readonly lingerMs: number;
  readonly creepSpeedPx: number;
  readonly isVanguard: boolean;
}

type WipePhase = 'vt' | 'trail' | 'done';

declare global {
  interface Window {
    __oshBloodVT?: unknown;
    __oshBloodVTStart?: number;
    __oshBloodRainActive?: boolean;
  }
}

const GLYPHS = '0123456789ABCDEF{}[]$|>:#/\\_~*+=-';
const VT_SAFE_CLEAR_MS = 1410;
const HARD_TRAIL_CAP_MS = 2950;

let activeFinish: (() => void) | null = null;

function isViewTransitionHandle(value: unknown): value is ViewTransitionHandle {
  return (
    typeof value === 'object' &&
    value !== null &&
    'finished' in value &&
    'skipTransition' in value &&
    typeof value.skipTransition === 'function'
  );
}

function getStoredVT(): ViewTransitionHandle | null {
  const candidate = window.__oshBloodVT;
  return isViewTransitionHandle(candidate) ? candidate : null;
}

function skipSilently(vt: ViewTransitionHandle): void {
  if (typeof vt.finished?.catch === 'function') {
    vt.finished.catch(() => {});
  }
  vt.skipTransition();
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

function pickGlyph(seed: number, row: number, step: number): string {
  let h = (seed ^ Math.imul(row + 17, 0x45d9f3b) ^ Math.imul(step + 31, 0x27d4eb2d)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = (h ^ (h >>> 12)) >>> 0;
  return GLYPHS[h % GLYPHS.length];
}

function buildColumns(
  vw: number,
  vh: number,
  originY: number,
  clickX: number,
  safeClearMs: number,
): RainColumn[] {
  const colW = Math.max(13, Math.min(18, Math.round(vw / 84)));
  const count = Math.ceil(vw / colW);
  const clickU = vw > 0 ? Math.max(0.1, Math.min(0.9, clickX / vw)) : 0.5;
  const rand = mulberry32(Math.round(clickX) ^ 0x9e3779b9);

  const veinCenters: number[] = [clickU];
  const extraVeins = 2 + Math.floor(rand() * 2);
  for (let v = 0; v < extraVeins; v += 1) {
    veinCenters.push(0.1 + rand() * 0.8);
  }

  const columns: RainColumn[] = [];
  const dropDist = Math.max(120, vh - originY + 8);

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

    const delayCap = Math.min(620, Math.round(safeClearMs * 0.44));
    const baseDelay =
      distFromClick * 360 + slant * 170 + wave * 180 + jitter * 70;
    const rawDelay = isVanguard ? baseDelay - 110 : baseDelay;
    const delayMs = Math.max(0, Math.min(delayCap, rawDelay));

    const rawFallMs = isVanguard
      ? 520 + rand() * 160
      : baseDelay > 380
        ? 820 + rand() * 200
        : 720 + rand() * 240;

    const maxAllowedFallMs = Math.max(260, safeClearMs - delayMs);
    const fallMs = Math.min(rawFallMs, maxAllowedFallMs);
    const fallSec = fallMs / 1000;
    const baseAccel = (2 * dropDist) / (fallSec * fallSec);
    const accel = isVanguard ? Math.min(baseAccel * 1.18, baseAccel * 1.28) : baseAccel;
    const passBottomMs = delayMs + Math.sqrt((2 * dropDist) / accel) * 1000;

    const trailChars = 16 + Math.floor(rand() * 13);
    const stainWidth = Math.max(2, Math.round(colW * (0.18 + rand() * 0.24)));
    const lingerMs = 1150 + Math.floor(rand() * 400);
    const creepSpeedPx = 14 + rand() * 20;

    columns.push({
      x,
      drawW: colW,
      centerX,
      delayMs,
      accel,
      passBottomMs,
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

function clearRootWipeState(): void {
  const root = document.documentElement;
  delete root.dataset.bloodWipe;
  delete root.dataset.bloodClickX;
  delete root.dataset.bloodOriginY;
  root.style.removeProperty('--blood-old-clip');
  delete window.__oshBloodVT;
  delete window.__oshBloodVTStart;
  delete window.__oshBloodRainActive;
}

function runRainReveal(vt: ViewTransitionHandle): void {
  if (activeFinish) return;

  const root = document.documentElement;
  const canvas = document.querySelector<HTMLCanvasElement>('[data-blood-rain-overlay]');
  if (!canvas) {
    skipSilently(vt);
    clearRootWipeState();
    return;
  }

  const ctx = canvas.getContext('2d');
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (!ctx || vw <= 0 || vh <= 0) {
    skipSilently(vt);
    clearRootWipeState();
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.style.display = 'block';
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const rawClickX = Number(root.dataset.bloodClickX);
  const rawOriginY = Number(root.dataset.bloodOriginY);
  const clickX = Number.isFinite(rawClickX) && rawClickX > 0 ? rawClickX : vw * 0.5;
  const originY = Number.isFinite(rawOriginY) ? Math.max(0, Math.min(120, rawOriginY)) : 0;

  const fontSize = Math.max(12, Math.min(15, Math.round(vw / 96)));
  const rowH = Math.round(fontSize * 1.18);
  const startMs = performance.now();
  const lagMs =
    typeof window.__oshBloodVTStart === 'number'
      ? Math.max(0, Math.min(700, startMs - window.__oshBloodVTStart))
      : 0;
  const safeClearMs = Math.max(480, VT_SAFE_CLEAR_MS - lagMs);
  const columns = buildColumns(vw, vh, originY, clickX, safeClearMs);
  const fontSpec = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  const reducedMq =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  let phase: WipePhase = 'vt';
  let rafId = 0;

  window.__oshBloodRainActive = true;
  window.dispatchEvent(new CustomEvent('osh:blood-rain-start'));

  const enterTrailPhase = () => {
    if (phase !== 'vt') return;
    const elapsedMs = Math.round(performance.now() - startMs);
    if (elapsedMs < 400) {
      finishAll();
      return;
    }
    phase = 'trail';
    root.dataset.bloodWipe = 'trail';
    root.style.removeProperty('--blood-old-clip');
    delete window.__oshBloodVT;
    window.dispatchEvent(new CustomEvent('osh:blood-pulse'));
  };

  const detachListeners = () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('pagehide', onPageHide);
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
    activeFinish = null;
    clearRootWipeState();
    window.dispatchEvent(new CustomEvent('osh:blood-rain-end'));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') finishAll();
  };
  const onPageHide = () => finishAll();
  const onReducedChange = (event: MediaQueryListEvent) => {
    if (event.matches) finishAll();
  };

  activeFinish = () => finishAll();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('pagehide', onPageHide);
  if (reducedMq) {
    reducedMq.addEventListener('change', onReducedChange);
  }

  vt.finished.then(enterTrailPhase, enterTrailPhase);

  const frame = (now: number) => {
    if (phase === 'done') return;
    const elapsed = now - startMs;
    const frontY: number[] = new Array(columns.length);
    let anyStainVisible = false;

    for (let i = 0; i < columns.length; i += 1) {
      const col = columns[i];
      if (elapsed <= col.delayMs) {
        frontY[i] = originY;
      } else {
        const dtSec = (elapsed - col.delayMs) / 1000;
        frontY[i] = originY + 0.5 * col.accel * dtSec * dtSec;
      }
    }

    if (phase === 'vt') {
      const pts: string[] = [];
      for (let i = 0; i < columns.length; i += 1) {
        const col = columns[i];
        const xLeft = col.x;
        const xRight = Math.min(vw, col.x + col.drawW);
        const cy = Math.max(0, Math.min(vh, Math.round(frontY[i])));
        pts.push(`${xLeft}px ${cy}px`, `${xRight}px ${cy}px`);
      }
      pts.push(`${vw}px ${vh}px`, `0px ${vh}px`);
      root.style.setProperty('--blood-old-clip', `polygon(${pts.join(', ')})`);
    }

    ctx.clearRect(0, 0, vw, vh);
    ctx.font = fontSpec;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    for (let i = 0; i < columns.length; i += 1) {
      const col = columns[i];
      const rawHeadY = frontY[i];
      if (rawHeadY <= originY) {
        anyStainVisible = true;
        continue;
      }

      const overMs = Math.max(0, elapsed - col.passBottomMs);
      const fadeT = Math.min(1, overMs / col.lingerMs);
      const stainAlpha = overMs <= 0 ? 1 : Math.pow(1 - fadeT, 1.8);
      if (stainAlpha <= 0.005) continue;
      anyStainVisible = true;

      const creepPx = (overMs / 1000) * col.creepSpeedPx;
      const headY =
        rawHeadY > vh ? vh + (rawHeadY - vh) * 0.42 : rawHeadY;

      const washSpan = vh * (col.isVanguard ? 0.92 : 0.78);
      const washBottom = Math.min(vh, rawHeadY);
      const washTop = Math.max(originY, Math.min(vh, washBottom - washSpan + creepPx * 1.4));
      if (washBottom > washTop) {
        const washGrad = ctx.createLinearGradient(0, washTop, 0, washBottom);
        washGrad.addColorStop(0, 'rgba(10, 10, 10, 0)');
        washGrad.addColorStop(0.35, `rgba(74, 6, 17, ${(0.22 * stainAlpha).toFixed(3)})`);
        washGrad.addColorStop(0.76, `rgba(140, 12, 30, ${(0.34 * stainAlpha).toFixed(3)})`);
        washGrad.addColorStop(1, `rgba(220, 31, 58, ${(0.44 * stainAlpha).toFixed(3)})`);
        ctx.fillStyle = washGrad;
        ctx.fillRect(col.x, washTop, col.drawW + 1, washBottom - washTop);
      }

      const veinBottom = Math.min(vh, washBottom + creepPx * 0.6);
      const veinTop = Math.max(originY, washTop - vh * 0.08 + creepPx * 0.8);
      if (veinBottom > veinTop) {
        const veinGrad = ctx.createLinearGradient(0, veinTop, 0, veinBottom);
        veinGrad.addColorStop(0, `rgba(155, 14, 34, ${(0.04 * stainAlpha).toFixed(3)})`);
        veinGrad.addColorStop(0.45, `rgba(155, 14, 34, ${(0.18 * stainAlpha).toFixed(3)})`);
        veinGrad.addColorStop(1, `rgba(255, 58, 84, ${(0.36 * stainAlpha).toFixed(3)})`);
        ctx.fillStyle = veinGrad;
        const vx = Math.round(col.centerX - col.stainWidth * 0.5);
        ctx.fillRect(vx, veinTop, col.stainWidth, veinBottom - veinTop);
      }

      const step = Math.floor(elapsed / col.glyphRateMs);
      const headRow = Math.floor(headY / rowH);

      if (headY >= 0 && headY <= vh + rowH) {
        const headGlyph = pickGlyph(col.seed, headRow, step);
        ctx.fillStyle = `rgba(255, 42, 71, ${(0.58 * stainAlpha).toFixed(3)})`;
        ctx.fillText(headGlyph, col.centerX, headY + 1);
        ctx.fillStyle = `rgba(255, 232, 236, ${stainAlpha.toFixed(3)})`;
        ctx.fillText(headGlyph, col.centerX, headY);
      }

      for (let k = 1; k <= col.trailChars; k += 1) {
        const gy = headY - k * rowH;
        if (gy < 0) break;
        if (gy > vh + rowH) continue;
        const g = pickGlyph(col.seed, headRow - k, step - k);
        let baseAlpha = 0.94;
        if (k === 1) {
          ctx.fillStyle = `rgba(255, 61, 87, ${(0.94 * stainAlpha).toFixed(3)})`;
        } else if (k <= 3) {
          baseAlpha = 0.84 - (k - 2) * 0.1;
          ctx.fillStyle = `rgba(220, 31, 58, ${(baseAlpha * stainAlpha).toFixed(3)})`;
        } else {
          const t = (k - 3) / Math.max(1, col.trailChars - 3);
          baseAlpha = Math.max(0.08, 0.58 * Math.pow(1 - t, 1.15));
          ctx.fillStyle = `rgba(139, 14, 32, ${(baseAlpha * stainAlpha).toFixed(3)})`;
        }
        ctx.fillText(g, col.centerX, gy);
      }
    }

    if (elapsed >= HARD_TRAIL_CAP_MS || (!anyStainVisible && phase === 'trail')) {
      finishAll();
      return;
    }

    rafId = window.requestAnimationFrame(frame);
  };

  rafId = window.requestAnimationFrame(frame);
}

export function initBloodRainReveal(): void {
  const root = document.documentElement;
  const existing = getStoredVT();
  if (root.dataset.bloodWipe !== 'in') return;

  if (existing) {
    runRainReveal(existing);
    return;
  }

  window.addEventListener(
    'osh:blood-vt-ready',
    () => {
      const vt = getStoredVT();
      if (vt) runRainReveal(vt);
    },
    { once: true },
  );

  window.setTimeout(() => {
    if (!activeFinish && root.dataset.bloodWipe === 'in') {
      const pending = getStoredVT();
      if (pending) skipSilently(pending);
      clearRootWipeState();
    }
  }, 600);
}
