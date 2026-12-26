import {
  buildMatrixColumns,
  computeBoundedDpr,
  initRevealBootstrap,
  isViewTransitionHandle,
  pickGlyph,
  skipSilently,
  startRevealLifecycle,
  type ViewTransitionHandle,
} from './bloodMatrixCore';

declare global {
  interface Window {
    __oshBloodVT?: unknown;
    __oshBloodVTStart?: number;
    __oshBloodRainActive?: boolean;
  }
}

const VT_SAFE_CLEAR_MS = 1410;
const HARD_TRAIL_CAP_MS = 2950;
const EARLY_ABORT_MS = 400;

let activeFinish: (() => void) | null = null;

function getStoredVT(): ViewTransitionHandle | null {
  const candidate = window.__oshBloodVT;
  return isViewTransitionHandle(candidate) ? candidate : null;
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

  const startMs = performance.now();
  const lagMs =
    typeof window.__oshBloodVTStart === 'number'
      ? Math.max(0, startMs - window.__oshBloodVTStart)
      : 0;
  const safeClearMs = VT_SAFE_CLEAR_MS - lagMs;
  if (safeClearMs < 320) {
    skipSilently(vt);
    clearRootWipeState();
    return;
  }

  const dpr = computeBoundedDpr(vw, vh);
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
  const columns = buildMatrixColumns({
    vw,
    dist: vh - originY + 8,
    clickX,
    safeClearMs,
    delayCapMax: 620,
    delayCapRatio: 0.44,
    distWeight: 360,
    slantWeight: 170,
    waveWeight: 180,
    jitterWeight: 70,
    vanguardLeadMs: 110,
    vanguardDur: [520, 160],
    slowDelayThreshold: 380,
    slowDur: [820, 200],
    midDur: [720, 240],
    minDur: 260,
    lingerBaseMs: 1150,
    lingerRangeMs: 400,
  });
  const frontY = new Float64Array(columns.length);
  const fontSpec = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;

  window.__oshBloodRainActive = true;
  const lifecycle = startRevealLifecycle({
    vt,
    canvas,
    ctx,
    vw,
    vh,
    startMs,
    earlyAbortMs: EARLY_ABORT_MS,
    startEvent: 'osh:blood-rain-start',
    endEvent: 'osh:blood-rain-end',
    onEnterTrail: () => {
      root.dataset.bloodWipe = 'trail';
      root.style.removeProperty('--blood-old-clip');
      delete window.__oshBloodVT;
    },
    onCleanup: () => {
      activeFinish = null;
      clearRootWipeState();
    },
  });
  activeFinish = lifecycle.finishAll;

  const frame = (now: number) => {
    const phase = lifecycle.getPhase();
    if (phase === 'done') return;
    const elapsed = now - startMs;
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

      const overMs = Math.max(0, elapsed - col.passEdgeMs);
      const fadeT = Math.min(1, overMs / col.lingerMs);
      const stainAlpha = overMs <= 0 ? 1 : Math.pow(1 - fadeT, 1.8);
      if (stainAlpha <= 0.005) continue;
      anyStainVisible = true;

      const creepPx = (overMs / 1000) * col.creepSpeedPx;
      const headY = rawHeadY > vh ? vh + (rawHeadY - vh) * 0.42 : rawHeadY;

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
        if (k === 1) {
          ctx.fillStyle = `rgba(255, 61, 87, ${(0.94 * stainAlpha).toFixed(3)})`;
        } else if (k <= 3) {
          const baseAlpha = 0.84 - (k - 2) * 0.1;
          ctx.fillStyle = `rgba(220, 31, 58, ${(baseAlpha * stainAlpha).toFixed(3)})`;
        } else {
          const t = (k - 3) / Math.max(1, col.trailChars - 3);
          const baseAlpha = Math.max(0.08, 0.58 * Math.pow(1 - t, 1.15));
          ctx.fillStyle = `rgba(139, 14, 32, ${(baseAlpha * stainAlpha).toFixed(3)})`;
        }
        ctx.fillText(g, col.centerX, gy);
      }
    }

    if (elapsed >= HARD_TRAIL_CAP_MS || (!anyStainVisible && phase === 'trail')) {
      lifecycle.finishAll();
      return;
    }

    lifecycle.setRafId(window.requestAnimationFrame(frame));
  };

  lifecycle.setRafId(window.requestAnimationFrame(frame));
}

export function initBloodRainReveal(): void {
  const root = document.documentElement;
  initRevealBootstrap({
    isArmed: () => root.dataset.bloodWipe === 'in',
    getStoredVT,
    readyEvent: 'osh:blood-vt-ready',
    isActive: () => activeFinish !== null,
    run: runRainReveal,
    clearState: clearRootWipeState,
  });
}
