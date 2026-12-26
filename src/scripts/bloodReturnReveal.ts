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
    __oshReturnVT?: unknown;
    __oshReturnVTStart?: number;
    __oshReturnActive?: boolean;
  }
}

const VT_SAFE_CLEAR_MS = 1290;
const HARD_TRAIL_CAP_MS = 2350;
const EARLY_ABORT_MS = 400;

let activeFinish: (() => void) | null = null;

function getStoredVT(): ViewTransitionHandle | null {
  const candidate = window.__oshReturnVT;
  return isViewTransitionHandle(candidate) ? candidate : null;
}

function clearRootReturnState(): void {
  const root = document.documentElement;
  delete root.dataset.bloodReturn;
  delete root.dataset.bloodReturnClickX;
  root.style.removeProperty('--blood-return-clip');
  delete window.__oshReturnVT;
  delete window.__oshReturnVTStart;
  delete window.__oshReturnActive;
}

function runReturnReveal(vt: ViewTransitionHandle): void {
  if (activeFinish) return;

  const root = document.documentElement;
  const canvas = document.querySelector<HTMLCanvasElement>('[data-blood-return-overlay]');
  if (!canvas) {
    skipSilently(vt);
    clearRootReturnState();
    return;
  }

  const ctx = canvas.getContext('2d');
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (!ctx || vw <= 0 || vh <= 0) {
    skipSilently(vt);
    clearRootReturnState();
    return;
  }

  const startMs = performance.now();
  const lagMs =
    typeof window.__oshReturnVTStart === 'number'
      ? Math.max(0, startMs - window.__oshReturnVTStart)
      : 0;
  const safeClearMs = VT_SAFE_CLEAR_MS - lagMs;
  if (safeClearMs < 320) {
    skipSilently(vt);
    clearRootReturnState();
    return;
  }

  const dpr = computeBoundedDpr(vw, vh);
  canvas.style.display = 'block';
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const rawClickX = Number(root.dataset.bloodReturnClickX);
  const clickX = Number.isFinite(rawClickX) && rawClickX > 0 ? rawClickX : vw * 0.5;

  const fontSize = Math.max(12, Math.min(15, Math.round(vw / 96)));
  const rowH = Math.round(fontSize * 1.18);
  const columns = buildMatrixColumns({
    vw,
    dist: vh + 8,
    clickX,
    safeClearMs,
    delayCapMax: 540,
    delayCapRatio: 0.42,
    distWeight: 340,
    slantWeight: 150,
    waveWeight: 165,
    jitterWeight: 65,
    vanguardLeadMs: 100,
    vanguardDur: [460, 140],
    slowDelayThreshold: 340,
    slowDur: [720, 180],
    midDur: [620, 210],
    minDur: 240,
    lingerBaseMs: 920,
    lingerRangeMs: 340,
  });
  const frontY = new Float64Array(columns.length);
  const fontSpec = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  const isDark = root.dataset.theme === 'dark';

  window.__oshReturnActive = true;
  const lifecycle = startRevealLifecycle({
    vt,
    canvas,
    ctx,
    vw,
    vh,
    startMs,
    earlyAbortMs: EARLY_ABORT_MS,
    startEvent: 'osh:blood-return-start',
    endEvent: 'osh:blood-return-end',
    onEnterTrail: () => {
      root.dataset.bloodReturn = 'trail';
      root.style.removeProperty('--blood-return-clip');
      delete window.__oshReturnVT;
    },
    onCleanup: () => {
      activeFinish = null;
      clearRootReturnState();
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
        frontY[i] = vh;
      } else {
        const dtSec = (elapsed - col.delayMs) / 1000;
        frontY[i] = vh - 0.5 * col.accel * dtSec * dtSec;
      }
    }

    if (phase === 'vt') {
      const pts: string[] = ['0px 0px', `${vw}px 0px`];
      for (let i = columns.length - 1; i >= 0; i -= 1) {
        const col = columns[i];
        const xLeft = col.x;
        const xRight = Math.min(vw, col.x + col.drawW);
        const cy = Math.max(0, Math.min(vh, Math.round(frontY[i])));
        pts.push(`${xRight}px ${cy}px`, `${xLeft}px ${cy}px`);
      }
      root.style.setProperty('--blood-return-clip', `polygon(${pts.join(', ')})`);
    }

    ctx.clearRect(0, 0, vw, vh);
    ctx.font = fontSpec;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    for (let i = 0; i < columns.length; i += 1) {
      const col = columns[i];
      const rawHeadY = frontY[i];
      if (rawHeadY >= vh) {
        anyStainVisible = true;
        continue;
      }

      const overMs = Math.max(0, elapsed - col.passEdgeMs);
      const fadeT = Math.min(1, overMs / col.lingerMs);
      const stainAlpha = overMs <= 0 ? 1 : Math.pow(1 - fadeT, 1.8);
      if (stainAlpha <= 0.005) continue;
      anyStainVisible = true;

      const creepPx = (overMs / 1000) * col.creepSpeedPx;
      const headY = rawHeadY < 0 ? rawHeadY * 0.42 : rawHeadY;

      const rimBottom = Math.min(vh, rawHeadY);
      const rimTop = Math.max(0, rimBottom - 36);
      if (rimBottom > rimTop && rawHeadY > 0) {
        const rimGrad = ctx.createLinearGradient(0, rimTop, 0, rimBottom);
        rimGrad.addColorStop(0, 'rgba(220, 31, 58, 0)');
        rimGrad.addColorStop(1, `rgba(220, 31, 58, ${(0.24 * stainAlpha).toFixed(3)})`);
        ctx.fillStyle = rimGrad;
        ctx.fillRect(col.x, rimTop, col.drawW + 1, rimBottom - rimTop);
      }

      const washSpan = vh * (col.isVanguard ? 0.92 : 0.78);
      const washTop = Math.max(0, rawHeadY);
      const washBottom = Math.min(vh, Math.max(0, washTop + washSpan - creepPx * 1.4));
      if (washBottom > washTop) {
        const washGrad = ctx.createLinearGradient(0, washTop, 0, washBottom);
        if (isDark) {
          washGrad.addColorStop(0, `rgba(244, 244, 245, ${(0.18 * stainAlpha).toFixed(3)})`);
          washGrad.addColorStop(0.42, `rgba(113, 113, 122, ${(0.08 * stainAlpha).toFixed(3)})`);
          washGrad.addColorStop(1, 'rgba(113, 113, 122, 0)');
        } else {
          washGrad.addColorStop(0, `rgba(24, 24, 27, ${(0.22 * stainAlpha).toFixed(3)})`);
          washGrad.addColorStop(0.42, `rgba(63, 63, 70, ${(0.08 * stainAlpha).toFixed(3)})`);
          washGrad.addColorStop(1, 'rgba(63, 63, 70, 0)');
        }
        ctx.fillStyle = washGrad;
        ctx.fillRect(col.x, washTop, col.drawW + 1, washBottom - washTop);
      }

      const veinTop = Math.max(0, washTop - creepPx * 0.6);
      const veinBottom = Math.min(vh, washBottom + vh * 0.08 - creepPx * 0.8);
      if (veinBottom > veinTop) {
        const veinGrad = ctx.createLinearGradient(0, veinTop, 0, veinBottom);
        if (isDark) {
          veinGrad.addColorStop(0, `rgba(220, 31, 58, ${(0.24 * stainAlpha).toFixed(3)})`);
          veinGrad.addColorStop(0.45, `rgba(161, 161, 170, ${(0.14 * stainAlpha).toFixed(3)})`);
          veinGrad.addColorStop(1, 'rgba(161, 161, 170, 0)');
        } else {
          veinGrad.addColorStop(0, `rgba(190, 22, 46, ${(0.24 * stainAlpha).toFixed(3)})`);
          veinGrad.addColorStop(0.45, `rgba(82, 82, 91, ${(0.14 * stainAlpha).toFixed(3)})`);
          veinGrad.addColorStop(1, 'rgba(82, 82, 91, 0)');
        }
        ctx.fillStyle = veinGrad;
        const vx = Math.round(col.centerX - col.stainWidth * 0.5);
        ctx.fillRect(vx, veinTop, col.stainWidth, veinBottom - veinTop);
      }

      const step = Math.floor(elapsed / col.glyphRateMs);
      const headRow = Math.floor(headY / rowH);

      if (headY >= -rowH && headY <= vh) {
        const headGlyph = pickGlyph(col.seed, headRow, step);
        ctx.fillStyle = `rgba(220, 31, 58, ${(0.5 * stainAlpha).toFixed(3)})`;
        ctx.fillText(headGlyph, col.centerX, headY - 1);
        ctx.fillStyle = isDark
          ? `rgba(250, 250, 250, ${stainAlpha.toFixed(3)})`
          : `rgba(24, 24, 27, ${stainAlpha.toFixed(3)})`;
        ctx.fillText(headGlyph, col.centerX, headY);
      }

      for (let k = 1; k <= col.trailChars; k += 1) {
        const gy = headY + k * rowH;
        if (gy > vh) break;
        if (gy < -rowH) continue;
        const g = pickGlyph(col.seed, headRow + k, step - k);
        if (isDark) {
          if (k === 1) {
            ctx.fillStyle = `rgba(228, 228, 231, ${(0.94 * stainAlpha).toFixed(3)})`;
          } else if (k <= 3) {
            const baseAlpha = 0.82 - (k - 2) * 0.1;
            ctx.fillStyle = `rgba(161, 161, 170, ${(baseAlpha * stainAlpha).toFixed(3)})`;
          } else {
            const t = (k - 3) / Math.max(1, col.trailChars - 3);
            const baseAlpha = Math.max(0.08, 0.58 * Math.pow(1 - t, 1.15));
            ctx.fillStyle = `rgba(113, 113, 122, ${(baseAlpha * stainAlpha).toFixed(3)})`;
          }
        } else if (k === 1) {
          ctx.fillStyle = `rgba(74, 28, 36, ${(0.92 * stainAlpha).toFixed(3)})`;
        } else if (k <= 3) {
          const baseAlpha = 0.8 - (k - 2) * 0.1;
          ctx.fillStyle = `rgba(39, 39, 42, ${(baseAlpha * stainAlpha).toFixed(3)})`;
        } else {
          const t = (k - 3) / Math.max(1, col.trailChars - 3);
          const baseAlpha = Math.max(0.08, 0.56 * Math.pow(1 - t, 1.15));
          ctx.fillStyle = `rgba(82, 82, 91, ${(baseAlpha * stainAlpha).toFixed(3)})`;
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

export function initBloodReturnReveal(): void {
  const root = document.documentElement;
  initRevealBootstrap({
    isArmed: () => root.dataset.bloodReturn === 'out',
    getStoredVT,
    readyEvent: 'osh:blood-return-ready',
    isActive: () => activeFinish !== null,
    run: runReturnReveal,
    clearState: clearRootReturnState,
  });
}
