import {
  bloodBarWidthPct,
  formatBloodMs,
  type BloodDialectId,
  type BloodDialectRaceData,
  type BloodRaceScene,
} from '../data/blood';
import { initBloodRainReveal } from './bloodRainReveal';
import { copyText } from './clipboard';

interface PulseWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

const AMBIENT_MIN_FRAME_MS = 35;
const AMBIENT_SETTLE_MS = 4500;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isDialectId(value: string | undefined): value is BloodDialectId {
  return value === 'zsh' || value === 'bash' || value === 'dash';
}

function isRaceScene(value: unknown): value is BloodRaceScene {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.label === 'string' &&
    typeof value.bloodName === 'string' &&
    typeof value.rustName === 'string' &&
    typeof value.nativeName === 'string' &&
    typeof value.bloodMs === 'number' &&
    typeof value.rustMs === 'number' &&
    typeof value.nativeMs === 'number' &&
    typeof value.vsNativeRatio === 'string' &&
    typeof value.vsRustRatio === 'string'
  );
}

function isDialectData(value: unknown): value is BloodDialectRaceData {
  return (
    isRecord(value) &&
    (value.id === 'zsh' || value.id === 'bash' || value.id === 'dash') &&
    typeof value.tabLabel === 'string' &&
    Array.isArray(value.scenes) &&
    value.scenes.length > 0 &&
    value.scenes.every(isRaceScene)
  );
}

function readRaceData(): Partial<Record<BloodDialectId, BloodDialectRaceData>> {
  const el = document.getElementById('osh-blood-race-data');
  if (!el?.textContent) return {};
  try {
    const parsed: unknown = JSON.parse(el.textContent);
    if (!isRecord(parsed)) return {};
    const out: Partial<Record<BloodDialectId, BloodDialectRaceData>> = {};
    for (const id of ['zsh', 'bash', 'dash'] as const) {
      const candidate = parsed[id];
      if (isDialectData(candidate)) out[id] = candidate;
    }
    return out;
  } catch {
    return {};
  }
}

function initBloodHeader(): void {
  const header = document.querySelector<HTMLElement>('[data-blood-header]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-blood-menu-toggle]');
  const mobileNav = document.querySelector<HTMLElement>('[data-blood-mobile-nav]');

  if (header) {
    const sync = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 18);
    };
    sync();
    window.addEventListener('scroll', sync, { passive: true });
  }

  if (toggle && mobileNav) {
    const closeMenu = () => {
      toggle.setAttribute('aria-expanded', 'false');
      mobileNav.hidden = true;
    };

    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      mobileNav.hidden = open;
    });

    mobileNav.querySelectorAll('[data-blood-mobile-link]').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !mobileNav.hidden) {
        closeMenu();
        toggle.focus();
      }
    });

    const desktopQuery = window.matchMedia('(min-width: 761px)');
    desktopQuery.addEventListener('change', (event) => {
      if (event.matches && !mobileNav.hidden) {
        closeMenu();
      }
    });
  }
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

function initInkCanvas(): void {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-blood-canvas]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pulseBtn = document.querySelector<HTMLButtonElement>('[data-blood-pulse]');
  const hero = canvas.closest('section');
  const pulses: PulseWave[] = [];
  let reduced = reducedMq.matches;
  let width = 0;
  let height = 0;
  let rafId = 0;
  let lastDrawMs = 0;
  let settleUntilMs = performance.now() + AMBIENT_SETTLE_MS;
  let isVisible = true;
  let rainPaused = Boolean(window.__oshBloodRainActive);
  let pointerX = 0.5;
  let pointerY = 0.34;
  let grain: CanvasPattern | null = createGrainPattern(ctx);

  const syncPulseButton = () => {
    if (!pulseBtn) return;
    pulseBtn.disabled = reduced;
    pulseBtn.tabIndex = reduced ? -1 : 0;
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
  };

  const drawFrame = (timeMs: number, dtSec: number) => {
    if (width <= 0 || height <= 0) return;
    const t = timeMs * 0.00028;

    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, width, height);

    const plumes = [
      {
        x: width * (0.5 + Math.sin(t * 1.1) * 0.06 + (pointerX - 0.5) * 0.06),
        y: height * (0.3 + Math.cos(t * 0.9) * 0.04 + (pointerY - 0.34) * 0.05),
        r: Math.max(width * 0.44, 340),
        c0: 'rgba(220, 31, 58, 0.25)',
        c1: 'rgba(109, 12, 28, 0.09)',
      },
      {
        x: width * (0.28 + Math.cos(t * 0.8) * 0.05),
        y: height * (0.22 + Math.sin(t * 1.2) * 0.04),
        r: Math.max(width * 0.3, 240),
        c0: 'rgba(145, 14, 34, 0.22)',
        c1: 'rgba(54, 6, 15, 0.04)',
      },
      {
        x: width * (0.72 + Math.sin(t * 0.7) * 0.05),
        y: height * (0.42 + Math.cos(t * 1.0) * 0.04),
        r: Math.max(width * 0.28, 220),
        c0: 'rgba(242, 54, 82, 0.14)',
        c1: 'rgba(90, 10, 22, 0.04)',
      },
    ];

    for (const p of plumes) {
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      grad.addColorStop(0, p.c0);
      grad.addColorStop(0.45, p.c1);
      grad.addColorStop(1, 'rgba(10, 10, 10, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    for (let i = pulses.length - 1; i >= 0; i -= 1) {
      const wave = pulses[i];
      wave.radius += 420 * dtSec;
      wave.alpha *= Math.pow(0.14, dtSec);
      if (wave.alpha < 0.015 || wave.radius > wave.maxRadius) {
        pulses.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 66, 88, ${wave.alpha.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(wave.x, wave.y, Math.max(4, wave.radius * 0.72), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(220, 31, 58, ${(wave.alpha * 0.45).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    if (grain) {
      ctx.fillStyle = grain;
      ctx.fillRect(0, 0, width, height);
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
    const dtSec = lastDrawMs === 0 ? 0.035 : Math.min(0.05, Math.max(0.001, (now - lastDrawMs) / 1000));
    lastDrawMs = now;
    drawFrame(now, dtSec);

    if (pulses.length > 0 || now < settleUntilMs) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  };

  const startLoop = () => {
    if (reduced || rainPaused || !isVisible || document.hidden || rafId !== 0) return;
    lastDrawMs = 0;
    rafId = window.requestAnimationFrame(tick);
  };

  syncPulseButton();
  resize();
  drawFrame(0, 0.035);
  startLoop();

  window.addEventListener('resize', () => {
    resize();
    if (reduced || rafId === 0) drawFrame(performance.now(), 0.035);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else if (pulses.length > 0 || performance.now() < settleUntilMs) startLoop();
  });

  window.addEventListener('osh:blood-rain-start', () => {
    rainPaused = true;
    stopLoop();
  });

  window.addEventListener('osh:blood-rain-end', () => {
    rainPaused = false;
    settleUntilMs = performance.now() + 1800;
    startLoop();
  });

  reducedMq.addEventListener('change', (event) => {
    reduced = event.matches;
    syncPulseButton();
    if (reduced) {
      pulses.length = 0;
      stopLoop();
      drawFrame(0, 0);
    } else {
      settleUntilMs = performance.now() + 1800;
      startLoop();
    }
  });

  if (hero && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisible = entry.isIntersecting;
        if (isVisible && (pulses.length > 0 || performance.now() < settleUntilMs)) startLoop();
        else if (!isVisible) stopLoop();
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

  const triggerPulse = () => {
    if (reduced || !pulseBtn) return;
    const btnRect = pulseBtn.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    if (canvasRect.width <= 0 || canvasRect.height <= 0) return;
    pulses.push({
      x: btnRect.left + btnRect.width / 2 - canvasRect.left,
      y: btnRect.top + btnRect.height / 2 - canvasRect.top,
      radius: 18,
      maxRadius: Math.max(width, height) * 0.62,
      alpha: 0.58,
    });
    settleUntilMs = performance.now() + 1600;
    startLoop();
  };

  pulseBtn?.addEventListener('click', triggerPulse);
  window.addEventListener('osh:blood-pulse', triggerPulse);
}

function initBloodInstrument(): void {
  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const raceData = readRaceData();
  const root = document.querySelector<HTMLElement>('[data-blood-instrument]');

  if (root) {
    const sceneTabs = root.querySelector<HTMLElement>('[data-blood-scene-tabs]');
    const bloodName = root.querySelector<HTMLElement>('[data-blood-name]');
    const rustName = root.querySelector<HTMLElement>('[data-rust-name]');
    const nativeName = root.querySelector<HTMLElement>('[data-native-name]');
    const bloodTime = root.querySelector<HTMLElement>('[data-blood-time]');
    const rustTime = root.querySelector<HTMLElement>('[data-rust-time]');
    const nativeTime = root.querySelector<HTMLElement>('[data-native-time]');
    const nativeSlower = root.querySelector<HTMLElement>('[data-native-slower]');
    const bloodFill = root.querySelector<HTMLElement>('[data-blood-fill]');
    const rustFill = root.querySelector<HTMLElement>('[data-rust-fill]');
    const vsRustEl = root.querySelector<HTMLElement>('[data-blood-vs-rust]');
    const ratioEl = root.querySelector<HTMLElement>('[data-blood-ratio]');
    const replayNote = root.querySelector<HTMLElement>('[data-blood-replay-note]');
    const statusEl = root.querySelector<HTMLElement>('[data-blood-bench-status]');

    let activeDialect: BloodDialectId = 'zsh';
    let rafId = 0;

    const renderFrame = (scene: BloodRaceScene, elapsedMs: number) => {
      const bMs = Math.max(scene.bloodMs, 0.01);
      const rMs = Math.max(scene.rustMs, 0.01);
      const maxPairMs = Math.max(bMs, rMs);

      const bProgress = Math.min(1, elapsedMs / bMs);
      const rProgress = Math.min(1, elapsedMs / rMs);

      if (bloodFill) {
        bloodFill.style.width = `${(bProgress * bloodBarWidthPct(bMs, maxPairMs)).toFixed(2)}%`;
      }
      if (rustFill) {
        rustFill.style.width = `${(rProgress * bloodBarWidthPct(rMs, maxPairMs)).toFixed(2)}%`;
      }
      if (bloodTime) bloodTime.textContent = formatBloodMs(Math.min(elapsedMs, scene.bloodMs));
      if (rustTime) rustTime.textContent = formatBloodMs(Math.min(elapsedMs, scene.rustMs));
    };

    const runScene = (sceneId: string, announce: boolean) => {
      window.cancelAnimationFrame(rafId);
      const data = raceData[activeDialect];
      if (!data) return;
      const scene = data.scenes.find((s) => s.id === sceneId) ?? data.scenes[0];

      sceneTabs?.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.bloodScene === scene.id));
      });
      if (bloodName) bloodName.textContent = scene.bloodName;
      if (rustName) rustName.textContent = scene.rustName;
      if (nativeName) nativeName.textContent = scene.nativeName;
      if (nativeTime) nativeTime.textContent = formatBloodMs(scene.nativeMs);
      if (nativeSlower) nativeSlower.textContent = `${scene.vsNativeRatio} slower`;
      if (vsRustEl) vsRustEl.textContent = scene.vsRustRatio;
      if (ratioEl) ratioEl.textContent = `${scene.vsNativeRatio} vs ${scene.nativeName}`;

      if (announce && statusEl) {
        statusEl.textContent = `${scene.label}: ${scene.bloodName} ${formatBloodMs(scene.bloodMs)}, ${scene.rustName} ${formatBloodMs(scene.rustMs)}, ${scene.vsRustRatio} faster than rust, ${scene.vsNativeRatio} faster than ${scene.nativeName}.`;
      }

      const targetMs = Math.max(scene.bloodMs, scene.rustMs, 0.01);
      if (reducedMq.matches) {
        if (replayNote) replayNote.textContent = 'Measured ratio';
        renderFrame(scene, targetMs);
        return;
      }

      const start = performance.now();
      const targetRealMs = Math.max(targetMs * 4, 950);
      const slowFactor = Math.max(1, Math.round(targetRealMs / targetMs));
      if (replayNote) replayNote.textContent = `Replay slowed ${slowFactor}x`;
      const scale = targetMs / targetRealMs;

      const tick = (now: number) => {
        const elapsed = (now - start) * scale;
        renderFrame(scene, elapsed);
        if (elapsed < targetMs) {
          rafId = window.requestAnimationFrame(tick);
        }
      };
      rafId = window.requestAnimationFrame(tick);
    };

    const applyDialect = (id: BloodDialectId, announce: boolean) => {
      const data = raceData[id];
      if (!data) return;
      activeDialect = id;

      root.querySelectorAll<HTMLButtonElement>('[data-blood-dialect-btn]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.bloodDialectBtn === id));
      });

      if (sceneTabs) {
        const buttons = data.scenes.map((scene) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.dataset.bloodScene = scene.id;
          btn.setAttribute('aria-pressed', 'false');
          btn.textContent = scene.label;
          btn.addEventListener('click', () => runScene(scene.id, true));
          return btn;
        });
        sceneTabs.replaceChildren(...buttons);
      }

      runScene(data.scenes[0].id, announce);
    };

    root.querySelectorAll<HTMLButtonElement>('[data-blood-dialect-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.bloodDialectBtn;
        if (isDialectId(id)) applyDialect(id, true);
      });
    });

    applyDialect('zsh', false);
  }

  // Accessible cycling dialect button (osh zsh/bash/dash/sh)
  const DIALECT_RING = ['zsh', 'bash', 'dash', 'sh'] as const;
  const chip = document.querySelector<HTMLButtonElement>('[data-blood-dialect-chip]');
  const slot = document.querySelector<HTMLElement>('[data-blood-dialect-cycle]');
  if (chip && slot) {
    let idx = 0;
    let paused = reducedMq.matches;
    let timer: number | undefined;
    let swapTimer: number | undefined;

    const syncChip = () => {
      chip.setAttribute('aria-pressed', String(paused));
      chip.setAttribute(
        'aria-label',
        paused ? 'Resume shell dialect cycle' : 'Pause shell dialect cycle',
      );
    };

    const stop = () => {
      if (timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
      if (swapTimer !== undefined) {
        window.clearTimeout(swapTimer);
        swapTimer = undefined;
      }
      slot.classList.remove('is-swapping');
    };

    const start = () => {
      if (paused || reducedMq.matches || timer !== undefined) return;
      timer = window.setInterval(() => {
        idx = (idx + 1) % DIALECT_RING.length;
        const next = DIALECT_RING[idx];
        slot.classList.add('is-swapping');
        swapTimer = window.setTimeout(() => {
          slot.textContent = next;
          slot.classList.remove('is-swapping');
        }, 150);
      }, 2200);
    };

    chip.addEventListener('click', () => {
      paused = !paused;
      syncChip();
      if (paused) stop();
      else start();
    });

    reducedMq.addEventListener('change', (event) => {
      if (event.matches) {
        paused = true;
        stop();
        syncChip();
      }
    });

    syncChip();
    if (!paused) start();
  }

  // Command bar tabs + copy
  const cmdBar = document.querySelector<HTMLElement>('[data-blood-cmd-bar]');
  if (cmdBar) {
    const cmdEl = cmdBar.querySelector<HTMLElement>('[data-blood-cmd]');
    const copyBtn = cmdBar.querySelector<HTMLButtonElement>('[data-blood-copy]');
    const copyLabel = cmdBar.querySelector<HTMLElement>('[data-blood-copy-label]');
    const statusEl = cmdBar.querySelector<HTMLElement>('[data-blood-copy-status]');
    const tabs = document.querySelectorAll<HTMLButtonElement>('[data-blood-cmd-btn]');
    let resetTimer: number | undefined;

    const resetCopy = () => {
      if (resetTimer !== undefined) {
        window.clearTimeout(resetTimer);
        resetTimer = undefined;
      }
      if (copyBtn) copyBtn.dataset.copyState = 'idle';
      if (copyLabel) copyLabel.textContent = 'Copy';
    };

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const nextCmd = tab.dataset.cmdVal;
        if (!nextCmd || !cmdEl) return;
        tabs.forEach((other) => {
          other.setAttribute('aria-pressed', String(other === tab));
        });
        cmdEl.textContent = nextCmd;
        cmdEl.scrollLeft = 0;
        if (copyBtn && tab.dataset.cmdCopyLabel) {
          copyBtn.setAttribute('aria-label', tab.dataset.cmdCopyLabel);
        }
        resetCopy();
      });
    });

    copyBtn?.addEventListener('click', async () => {
      const text = cmdEl?.textContent?.trim() ?? '';
      if (!text) return;
      const ok = await copyText(text);
      copyBtn.dataset.copyState = ok ? 'copied' : 'error';
      if (copyLabel) copyLabel.textContent = ok ? 'Copied' : 'Failed';
      if (statusEl) statusEl.textContent = ok ? 'Command copied.' : 'Copy failed.';
      if (resetTimer !== undefined) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(resetCopy, 1500);
    });
  }
}

export function initBloodPage(): void {
  initBloodHeader();
  initInkCanvas();
  initBloodInstrument();
  initBloodRainReveal();
}
