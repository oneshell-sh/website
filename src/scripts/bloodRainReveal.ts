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
  readonly trailChars: number;
  readonly seed: number;
  readonly glyphRateMs: number;
}

declare global {
  interface Window {
    __oshBloodVT?: unknown;
  }
}

const GLYPHS = '0123456789ABCDEF{}[]$|>:#/\\_~*+=-';
const TARGET_CLEAR_MS = 860;
const HARD_CAP_MS = 920;

let revealStarted = false;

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
  rowH: number,
): RainColumn[] {
  const colW = Math.max(13, Math.min(18, Math.round(vw / 84)));
  const count = Math.ceil(vw / colW);
  const rand = mulberry32(Math.round(clickX) ^ 0x9e3779b9);
  const columns: RainColumn[] = [];

  for (let i = 0; i < count; i += 1) {
    const u = count > 1 ? i / (count - 1) : 0.5;
    const x = i * colW;
    const centerX = x + colW * 0.5;

    const waveA = Math.sin(u * Math.PI * 4.4 + 0.4) * 0.5 + 0.5;
    const waveB = Math.sin(u * Math.PI * 11.2 + 2.0) * 0.5 + 0.5;
    const waveC = Math.cos(u * Math.PI * 23.0 + 1.1) * 0.5 + 0.5;
    const wave = waveA * 0.52 + waveB * 0.3 + waveC * 0.18;
    const jitter = rand();

    const distRatio = vw > 0 ? Math.min(1, Math.abs(centerX - clickX) / vw) : 0;
    const delayMs = Math.min(210, Math.max(0, wave * 110 + jitter * 40 + distRatio * 60));

    const trailChars = 6 + Math.floor(rand() * 6);
    const trailPx = trailChars * rowH;
    const totalTravel = Math.max(160, vh - originY + trailPx + rowH);
    const fallDurationMs = Math.max(420, TARGET_CLEAR_MS - delayMs - jitter * 60);
    const fallSec = fallDurationMs / 1000;
    const accel = (2 * totalTravel) / (fallSec * fallSec);

    columns.push({
      x,
      drawW: colW,
      centerX,
      delayMs,
      accel,
      trailChars,
      seed: Math.floor(rand() * 0xffffffff),
      glyphRateMs: 45 + Math.floor(rand() * 30),
    });
  }

  return columns;
}

function cleanupOverlay(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, vw: number, vh: number): void {
  const root = document.documentElement;
  root.style.setProperty('--blood-clip', 'polygon(0 0, 100% 0, 100% 100%, 0 100%)');
  ctx.clearRect(0, 0, vw, vh);
  delete root.dataset.bloodWipe;
  delete root.dataset.bloodClickX;
  delete root.dataset.bloodOriginY;
  root.style.removeProperty('--blood-clip');
  delete window.__oshBloodVT;
  canvas.style.display = 'none';
}

function runRainReveal(vt: ViewTransitionHandle): void {
  if (revealStarted) return;
  revealStarted = true;

  const root = document.documentElement;
  const canvas = document.querySelector<HTMLCanvasElement>('[data-blood-rain-overlay]');
  if (!canvas) {
    vt.skipTransition();
    delete root.dataset.bloodWipe;
    delete root.dataset.bloodClickX;
    delete root.dataset.bloodOriginY;
    root.style.removeProperty('--blood-clip');
    delete window.__oshBloodVT;
    return;
  }

  const ctx = canvas.getContext('2d');
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (!ctx || vw <= 0 || vh <= 0) {
    vt.skipTransition();
    delete root.dataset.bloodWipe;
    delete root.dataset.bloodClickX;
    delete root.dataset.bloodOriginY;
    root.style.removeProperty('--blood-clip');
    delete window.__oshBloodVT;
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
  const columns = buildColumns(vw, vh, originY, clickX, rowH);
  const mistHeight = rowH * 4.5;
  const fontSpec = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  const startMs = performance.now();
  let cleaned = false;

  const finish = () => {
    if (cleaned) return;
    cleaned = true;
    cleanupOverlay(canvas, ctx, vw, vh);
    window.dispatchEvent(new CustomEvent('osh:blood-pulse'));
  };

  vt.finished.then(finish, finish);

  const frame = (now: number) => {
    if (cleaned) return;
    const elapsed = now - startMs;
    const frontY: number[] = new Array(columns.length);
    let allCleared = true;

    for (let i = 0; i < columns.length; i += 1) {
      const col = columns[i];
      if (elapsed <= col.delayMs) {
        frontY[i] = originY;
        allCleared = false;
      } else {
        const dtSec = (elapsed - col.delayMs) / 1000;
        const y = originY + 0.5 * col.accel * dtSec * dtSec;
        frontY[i] = y;
        if (y - col.trailChars * rowH < vh + rowH) {
          allCleared = false;
        }
      }
    }

    const pts: string[] = ['0px 0px', `${vw}px 0px`];
    for (let i = columns.length - 1; i >= 0; i -= 1) {
      const col = columns[i];
      const xRight = Math.min(vw, col.x + col.drawW);
      const xLeft = col.x;
      const cy = Math.max(0, Math.min(vh, Math.round(frontY[i])));
      pts.push(`${xRight}px ${cy}px`, `${xLeft}px ${cy}px`);
    }
    root.style.setProperty('--blood-clip', `polygon(${pts.join(', ')})`);

    ctx.clearRect(0, 0, vw, vh);
    ctx.font = fontSpec;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    for (let i = 0; i < columns.length; i += 1) {
      const col = columns[i];
      const hy = frontY[i];
      const trailPx = col.trailChars * rowH;
      if (hy <= originY || hy - trailPx >= vh + rowH) continue;

      const mistTop = Math.max(0, hy - mistHeight);
      const mistBottom = Math.min(vh, hy);
      if (mistBottom > mistTop) {
        const mistGrad = ctx.createLinearGradient(0, mistTop, 0, mistBottom);
        mistGrad.addColorStop(0, 'rgba(10, 10, 10, 0)');
        mistGrad.addColorStop(0.55, 'rgba(126, 11, 30, 0.14)');
        mistGrad.addColorStop(1, 'rgba(220, 31, 58, 0.34)');
        ctx.fillStyle = mistGrad;
        ctx.fillRect(col.x, mistTop, col.drawW + 1, mistBottom - mistTop);

        const spineGrad = ctx.createLinearGradient(0, mistTop, 0, mistBottom);
        spineGrad.addColorStop(0, 'rgba(255, 66, 88, 0)');
        spineGrad.addColorStop(1, 'rgba(255, 66, 88, 0.48)');
        ctx.fillStyle = spineGrad;
        ctx.fillRect(Math.round(col.centerX), mistTop, 1, mistBottom - mistTop);
      }

      const step = Math.floor(elapsed / col.glyphRateMs);
      const headRow = Math.floor(hy / rowH);

      if (hy >= 0 && hy <= vh + rowH) {
        const headGlyph = pickGlyph(col.seed, headRow, step);
        ctx.fillStyle = 'rgba(255, 42, 71, 0.55)';
        ctx.fillText(headGlyph, col.centerX, hy + 1);
        ctx.fillStyle = '#ffe8ec';
        ctx.fillText(headGlyph, col.centerX, hy);
      }

      for (let k = 1; k <= col.trailChars; k += 1) {
        const gy = hy - k * rowH;
        if (gy < 0) break;
        if (gy > vh + rowH) continue;
        const g = pickGlyph(col.seed, headRow - k, step - k);
        if (k === 1) {
          ctx.fillStyle = 'rgba(255, 61, 87, 0.94)';
        } else if (k === 2) {
          ctx.fillStyle = 'rgba(220, 31, 58, 0.78)';
        } else if (k === 3) {
          ctx.fillStyle = 'rgba(220, 31, 58, 0.56)';
        } else {
          const t = (k - 3) / Math.max(1, col.trailChars - 3);
          const alpha = Math.max(0.06, 0.42 * (1 - t));
          ctx.fillStyle = `rgba(139, 14, 32, ${alpha.toFixed(3)})`;
        }
        ctx.fillText(g, col.centerX, gy);
      }
    }

    if (allCleared || elapsed >= HARD_CAP_MS) {
      finish();
      return;
    }

    window.requestAnimationFrame(frame);
  };

  window.requestAnimationFrame(frame);
}

export function initBloodRainReveal(): void {
  const root = document.documentElement;
  if (root.dataset.bloodWipe !== 'in') return;

  const existing = getStoredVT();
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
    if (!revealStarted && root.dataset.bloodWipe === 'in') {
      delete root.dataset.bloodWipe;
      delete root.dataset.bloodClickX;
      delete root.dataset.bloodOriginY;
      root.style.removeProperty('--blood-clip');
    }
  }, 600);
}
