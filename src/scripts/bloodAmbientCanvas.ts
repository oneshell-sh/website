interface BleedStreak {
  u: number;
  phase: number;
  durationSec: number;
  startY: number;
  maxLen: number;
  width: number;
  wobbleAmp: number;
  wobbleFreq: number;
  wobblePhase: number;
  alpha: number;
  lingerCreep: number;
}

const AMBIENT_MIN_FRAME_MS = 42;

function easeOutCubic(t: number): number {
  const inv = 1 - Math.max(0, Math.min(1, t));
  return 1 - inv * inv * inv;
}

function createGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const tile = document.createElement('canvas');
  tile.width = 160;
  tile.height = 160;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 650; i += 1) {
    const x = Math.floor(nextRand() * tile.width);
    const y = Math.floor(nextRand() * tile.height);
    const crimson = nextRand() > 0.72;
    const alpha = crimson ? 0.03 + nextRand() * 0.04 : 0.02 + nextRand() * 0.03;
    tctx.fillStyle = crimson
      ? `rgba(220, 31, 58, ${alpha.toFixed(3)})`
      : `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
    tctx.fillRect(x, y, 1, 1);
  }
  return ctx.createPattern(tile, 'repeat');
}

export function initInkCanvas(): void {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-blood-canvas]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hero = canvas.closest('section');
  let reduced = reducedMq.matches;
  let width = 0;
  let height = 0;
  let rafId = 0;
  let lastDrawMs = 0;
  let isVisible = true;
  let rainPaused = Boolean(window.__oshBloodRainActive);
  let pointerX = 0.5;
  let pointerY = 0.34;
  let resizeRafId = 0;
  let backdropCanvas: HTMLCanvasElement | null = null;
  let grain: CanvasPattern | null = createGrainPattern(ctx);

  const renderBackdrop = (dpr: number) => {
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.round(width * dpr));
    off.height = Math.max(1, Math.round(height * dpr));
    const octx = off.getContext('2d');
    if (!octx) {
      backdropCanvas = null;
      return;
    }
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.fillStyle = '#0a0a0a';
    octx.fillRect(0, 0, width, height);

    const staticPlumes = [
      {
        x: width * 0.28,
        y: height * 0.22,
        r: Math.max(width * 0.3, 240),
        c0: 'rgba(145, 14, 34, 0.264)',
        c1: 'rgba(54, 6, 15, 0.04)',
      },
      {
        x: width * 0.72,
        y: height * 0.42,
        r: Math.max(width * 0.28, 220),
        c0: 'rgba(242, 54, 82, 0.168)',
        c1: 'rgba(90, 10, 22, 0.04)',
      },
    ];
    for (const p of staticPlumes) {
      const grad = octx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      grad.addColorStop(0, p.c0);
      grad.addColorStop(0.45, p.c1);
      grad.addColorStop(1, 'rgba(10, 10, 10, 0)');
      octx.fillStyle = grad;
      octx.fillRect(0, 0, width, height);
    }

    if (grain) {
      octx.fillStyle = grain;
      octx.fillRect(0, 0, width, height);
    }
    backdropCanvas = off;
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    grain = createGrainPattern(ctx);
    renderBackdrop(dpr);
  };

  let seed = 4242;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const bleedStreaks: BleedStreak[] = Array.from({ length: 26 }, (_, idx) => {
    let u = 0.02 + nextRand() * 0.22;
    let isCenter = false;
    if (idx >= 11 && idx < 22) {
      u = 0.76 + nextRand() * 0.22;
    } else if (idx >= 22) {
      u = 0.28 + nextRand() * 0.44;
      isCenter = true;
    }
    return {
      u,
      phase: nextRand(),
      durationSec: 11 + nextRand() * 11,
      startY: 0.04 + nextRand() * 0.14,
      maxLen: isCenter ? 0.22 + nextRand() * 0.24 : 0.24 + nextRand() * 0.38,
      width: isCenter ? 1 + nextRand() * 0.55 : 1 + nextRand() * 1.3,
      wobbleAmp: 0.6 + nextRand() * 1.6,
      wobbleFreq: 2 + nextRand() * 2.5,
      wobblePhase: nextRand() * Math.PI * 2,
      alpha: isCenter ? 0.05 + nextRand() * 0.03 : 0.12 + nextRand() * 0.16,
      lingerCreep: 4 + nextRand() * 6,
    };
  });

  const drawFrame = (timeMs: number) => {
    if (width <= 0 || height <= 0) return;
    const t = timeMs * 0.00028;
    const timeSec = timeMs * 0.001;

    if (backdropCanvas) {
      ctx.drawImage(backdropCanvas, 0, 0, width, height);
    } else {
      ctx.fillStyle = '#0a0a0a';
      ctx.fillRect(0, 0, width, height);
    }

    const px = width * (0.5 + Math.sin(t * 1.1) * 0.06 + (pointerX - 0.5) * 0.06);
    const py = height * (0.3 + Math.cos(t * 0.9) * 0.04 + (pointerY - 0.34) * 0.05);
    const pr = Math.max(width * 0.44, 340);
    const primaryGrad = ctx.createRadialGradient(px, py, 0, px, py, pr);
    primaryGrad.addColorStop(0, 'rgba(220, 31, 58, 0.28)');
    primaryGrad.addColorStop(0.45, 'rgba(109, 12, 28, 0.10)');
    primaryGrad.addColorStop(1, 'rgba(10, 10, 10, 0)');
    ctx.fillStyle = primaryGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.lineCap = 'round';
    for (let i = 0; i < bleedStreaks.length; i += 1) {
      const s = bleedStreaks[i];
      const p = (s.phase + timeSec / s.durationSec) % 1;
      const startPx = s.startY * height;
      const lenPx = s.maxLen * height;
      let tipY = startPx;
      let lifeAlpha = 1;

      if (p < 0.72) {
        const grow = easeOutCubic(p / 0.72);
        tipY = startPx + lenPx * grow;
        if (p < 0.08) lifeAlpha = p / 0.08;
      } else {
        const lingerT = (p - 0.72) / 0.28;
        tipY = startPx + lenPx + s.lingerCreep * lingerT;
        lifeAlpha = 1 - lingerT * lingerT;
      }

      const alpha = s.alpha * lifeAlpha;
      const spanY = tipY - startPx;
      if (alpha <= 0.004 || spanY < 6) continue;

      const baseX = s.u * width;
      const x1 = baseX + Math.sin(1 * s.wobbleFreq + s.wobblePhase) * s.wobbleAmp;
      const x2 = baseX + Math.sin(2 * s.wobbleFreq + s.wobblePhase) * s.wobbleAmp;
      const tipX = baseX + Math.sin(3 * s.wobbleFreq + s.wobblePhase) * s.wobbleAmp;

      const veinGrad = ctx.createLinearGradient(0, startPx, 0, tipY);
      veinGrad.addColorStop(0, 'rgba(74, 6, 16, 0)');
      veinGrad.addColorStop(0.55, `rgba(132, 12, 30, ${alpha.toFixed(3)})`);
      veinGrad.addColorStop(1, `rgba(204, 24, 50, ${(alpha * 1.35).toFixed(3)})`);

      ctx.strokeStyle = veinGrad;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(baseX, startPx);
      ctx.quadraticCurveTo(x1, startPx + spanY * 0.22, (baseX + x1) * 0.5, startPx + spanY * 0.34);
      ctx.quadraticCurveTo(x2, startPx + spanY * 0.56, (x1 + x2) * 0.5, startPx + spanY * 0.68);
      ctx.quadraticCurveTo(tipX, startPx + spanY * 0.86, tipX, tipY);
      ctx.stroke();

      const beadR = s.width * 0.95;
      ctx.fillStyle = `rgba(232, 36, 64, ${(alpha * 1.45).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(tipX, tipY, beadR * 0.72, beadR * 1.45, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 148, 164, ${(alpha * 0.65).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(tipX - beadR * 0.18, tipY - beadR * 0.42, Math.max(0.45, beadR * 0.24), 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const stopLoop = () => {
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const tick = (now: number) => {
    if (reduced || rainPaused || !isVisible || document.hidden) {
      rafId = 0;
      return;
    }
    if (lastDrawMs !== 0 && now - lastDrawMs < AMBIENT_MIN_FRAME_MS) {
      rafId = window.requestAnimationFrame(tick);
      return;
    }
    lastDrawMs = now;
    drawFrame(now);
    rafId = window.requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (reduced || rainPaused || !isVisible || document.hidden || rafId !== 0) return;
    lastDrawMs = 0;
    rafId = window.requestAnimationFrame(tick);
  };

  resize();
  if (reduced) {
    drawFrame(4000);
  } else {
    drawFrame(performance.now());
    startLoop();
  }

  window.addEventListener('resize', () => {
    if (resizeRafId !== 0) return;
    resizeRafId = window.requestAnimationFrame(() => {
      resizeRafId = 0;
      resize();
      if (reduced) drawFrame(4000);
      else if (rafId === 0) drawFrame(performance.now());
    });
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });

  window.addEventListener('osh:blood-rain-start', () => {
    rainPaused = true;
    stopLoop();
  });

  window.addEventListener('osh:blood-rain-end', () => {
    rainPaused = false;
    startLoop();
  });

  reducedMq.addEventListener('change', (event) => {
    reduced = event.matches;
    if (reduced) {
      stopLoop();
      drawFrame(4000);
    } else {
      startLoop();
    }
  });

  if (hero && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisible = entry.isIntersecting;
        if (isVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0 },
    );
    observer.observe(hero);
  }

  hero?.addEventListener('pointermove', (event) => {
    if (reduced) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerX = (event.clientX - rect.left) / rect.width;
    pointerY = (event.clientY - rect.top) / rect.height;
  });
}
