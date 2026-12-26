import {
  bloodTripleBarPcts,
  formatBloodMs,
  type BloodDialectId,
  type BloodDialectRaceData,
  type BloodRaceScene,
} from '../data/blood';
import { initBloodRainReveal } from './bloodRainReveal';
import { initInkCanvas } from './bloodAmbientCanvas';
import { copyText } from './clipboard';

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

    mobileNav.addEventListener('focusout', (event) => {
      const next = event.relatedTarget;
      if (next instanceof Node && (mobileNav.contains(next) || toggle.contains(next))) {
        return;
      }
      if (!mobileNav.hidden) closeMenu();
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
    const bloodFill = root.querySelector<HTMLElement>('[data-blood-fill]');
    const rustFill = root.querySelector<HTMLElement>('[data-rust-fill]');
    const nativeFill = root.querySelector<HTMLElement>('[data-native-fill]');
    const vsRustEl = root.querySelector<HTMLElement>('[data-blood-vs-rust]');
    const ratioEl = root.querySelector<HTMLElement>('[data-blood-ratio]');
    const replayNote = root.querySelector<HTMLElement>('[data-blood-replay-note]');
    const statusEl = root.querySelector<HTMLElement>('[data-blood-bench-status]');

    let activeDialect: BloodDialectId = 'zsh';
    let currentScene: BloodRaceScene | null = null;
    let rafId = 0;
    const BAR_ANIM_MS = 520;

    const applyBarScale = (progress: number) => {
      const clamped = Math.max(0, Math.min(1, progress));
      const t = `scaleX(${clamped.toFixed(4)})`;
      if (bloodFill) bloodFill.style.transform = t;
      if (rustFill) rustFill.style.transform = t;
      if (nativeFill) nativeFill.style.transform = t;
    };

    const setFinalValues = (scene: BloodRaceScene) => {
      const pcts = bloodTripleBarPcts(scene.bloodMs, scene.rustMs, scene.nativeMs);
      if (bloodName) bloodName.textContent = scene.bloodName;
      if (rustName) rustName.textContent = scene.rustName;
      if (nativeName) nativeName.textContent = scene.nativeName;
      if (bloodTime) bloodTime.textContent = formatBloodMs(scene.bloodMs);
      if (rustTime) rustTime.textContent = formatBloodMs(scene.rustMs);
      if (nativeTime) nativeTime.textContent = formatBloodMs(scene.nativeMs);
      if (bloodFill) bloodFill.style.width = `${pcts.bloodPct.toFixed(2)}%`;
      if (rustFill) rustFill.style.width = `${pcts.rustPct.toFixed(2)}%`;
      if (nativeFill) nativeFill.style.width = `${pcts.nativePct.toFixed(2)}%`;
      if (vsRustEl) vsRustEl.textContent = scene.vsRustRatio;
      if (ratioEl) ratioEl.textContent = `${scene.vsNativeRatio} vs ${scene.nativeName}`;
      if (replayNote) replayNote.textContent = 'Measured ratio';
    };

    const animateBars = () => {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
      if (reducedMq.matches) {
        applyBarScale(1);
        return;
      }
      const start = performance.now();
      applyBarScale(0);
      const tick = (now: number) => {
        const raw = Math.min(1, (now - start) / BAR_ANIM_MS);
        const eased = 1 - Math.pow(1 - raw, 3);
        applyBarScale(eased);
        if (raw < 1) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          rafId = 0;
        }
      };
      rafId = window.requestAnimationFrame(tick);
    };

    const runScene = (sceneId: string, announce: boolean, deferAnim = false) => {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
      const data = raceData[activeDialect];
      if (!data) return;
      const scene = data.scenes.find((s) => s.id === sceneId) ?? data.scenes[0];
      currentScene = scene;

      sceneTabs?.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.bloodScene === scene.id));
      });
      setFinalValues(scene);

      if (announce && statusEl) {
        statusEl.textContent = `${scene.label}: ${scene.bloodName} ${formatBloodMs(scene.bloodMs)}, ${scene.rustName} ${formatBloodMs(scene.rustMs)}, ${scene.vsRustRatio} faster than rust, ${scene.vsNativeRatio} faster than ${scene.nativeName}.`;
      }

      if (deferAnim) {
        applyBarScale(1);
        return;
      }
      animateBars();
    };

    const DIALECT_RING: readonly string[] = ['zsh', 'bash', 'dash', 'sh'];
    const dialectSlot = document.querySelector<HTMLElement>('[data-blood-dialect-cycle]');
    const dialectChip = dialectSlot?.closest<HTMLElement>('.sub-try') ?? null;
    let cycleIndex = 0;
    let cycleTimer: number | undefined;
    let swapTimer: number | undefined;
    let hoverPaused = false;

    const stopDialectCycle = () => {
      if (cycleTimer !== undefined) {
        window.clearInterval(cycleTimer);
        cycleTimer = undefined;
      }
      if (swapTimer !== undefined) {
        window.clearTimeout(swapTimer);
        swapTimer = undefined;
      }
      dialectSlot?.classList.remove('is-swapping');
    };

    const swapDialectText = (next: string) => {
      if (!dialectSlot || dialectSlot.textContent === next) return;
      if (swapTimer !== undefined) {
        window.clearTimeout(swapTimer);
        swapTimer = undefined;
      }
      if (reducedMq.matches) {
        dialectSlot.textContent = next;
        return;
      }
      dialectSlot.classList.add('is-swapping');
      swapTimer = window.setTimeout(() => {
        dialectSlot.textContent = next;
        dialectSlot.classList.remove('is-swapping');
        swapTimer = undefined;
      }, 150);
    };

    const startDialectCycle = () => {
      if (hoverPaused || reducedMq.matches || !dialectSlot || cycleTimer !== undefined) return;
      cycleTimer = window.setInterval(() => {
        cycleIndex = (cycleIndex + 1) % DIALECT_RING.length;
        swapDialectText(DIALECT_RING[cycleIndex]);
      }, 2000);
    };

    dialectChip?.addEventListener('mouseenter', () => {
      hoverPaused = true;
      stopDialectCycle();
    });
    dialectChip?.addEventListener('mouseleave', () => {
      hoverPaused = false;
      startDialectCycle();
    });

    const applyDialect = (id: BloodDialectId, announce: boolean, deferAnim = false) => {
      const data = raceData[id];
      if (!data) return;
      activeDialect = id;

      root.querySelectorAll<HTMLButtonElement>('[data-blood-dialect-btn]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.bloodDialectBtn === id));
      });
      const idx = DIALECT_RING.indexOf(id);
      if (idx >= 0) cycleIndex = idx;
      swapDialectText(id);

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

      runScene(data.scenes[0].id, announce, deferAnim);
    };

    root.querySelectorAll<HTMLButtonElement>('[data-blood-dialect-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.bloodDialectBtn;
        if (isDialectId(id)) applyDialect(id, true);
      });
    });

    reducedMq.addEventListener('change', (event) => {
      if (event.matches) {
        stopDialectCycle();
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        if (currentScene) setFinalValues(currentScene);
        applyBarScale(1);
      } else {
        startDialectCycle();
      }
    });

    startDialectCycle();

    const rainActive =
      document.documentElement.dataset.bloodWipe === 'in' || Boolean(window.__oshBloodRainActive);
    applyDialect('zsh', false, rainActive);
    if (rainActive) {
      window.addEventListener('osh:blood-rain-end', () => animateBars(), { once: true });
    }
  }

  // Command bar tabs + copy (guarded against async tab-switch race)
  const cmdBar = document.querySelector<HTMLElement>('[data-blood-cmd-bar]');
  if (cmdBar) {
    const cmdEl = cmdBar.querySelector<HTMLElement>('[data-blood-cmd]');
    const copyBtn = cmdBar.querySelector<HTMLButtonElement>('[data-blood-copy]');
    const copyLabel = cmdBar.querySelector<HTMLElement>('[data-blood-copy-label]');
    const statusEl = cmdBar.querySelector<HTMLElement>('[data-blood-copy-status]');
    const tabs = document.querySelectorAll<HTMLButtonElement>('[data-blood-cmd-btn]');
    let resetTimer: number | undefined;
    let copySeq = 0;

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
        copySeq += 1;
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
      const seq = ++copySeq;
      const ok = await copyText(text);
      if (seq !== copySeq) return;
      copyBtn.dataset.copyState = ok ? 'copied' : 'error';
      if (copyLabel) copyLabel.textContent = ok ? 'Copied' : 'Failed';
      if (statusEl) statusEl.textContent = ok ? 'Command copied.' : 'Copy failed.';
      if (resetTimer !== undefined) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(resetCopy, 1500);
    });
  }
}

declare global {
  interface Window {
    __oshBloodExitArmed?: boolean;
  }
}

const EXIT_STORAGE_KEY = 'osh-blood-exit';
let exitPrefetched = false;

function findBloodExitLink(target: EventTarget | null): HTMLAnchorElement | null {
  if (!(target instanceof Element)) return null;
  const match = target.closest('a[data-blood-exit]');
  return match instanceof HTMLAnchorElement ? match : null;
}

function prefetchHome(target: EventTarget | null): void {
  if (exitPrefetched) return;
  const link = findBloodExitLink(target);
  const href = link?.getAttribute('href');
  if (!href) return;
  exitPrefetched = true;
  const pre = document.createElement('link');
  pre.rel = 'prefetch';
  pre.href = href;
  document.head.appendChild(pre);
}

function initBloodExit(): void {
  const clearArmed = () => {
    window.__oshBloodExitArmed = false;
  };
  window.addEventListener('pageshow', clearArmed);
  window.addEventListener('pagehide', clearArmed);
  document.addEventListener('pointerover', (event) => prefetchHome(event.target), { passive: true });
  document.addEventListener('focusin', (event) => prefetchHome(event.target), { passive: true });
  document.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    const link = findBloodExitLink(event.target);
    if (!link) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const clickX = event.clientX > 0 ? event.clientX : window.innerWidth * 0.5;
    try {
      sessionStorage.setItem(
        EXIT_STORAGE_KEY,
        JSON.stringify({ ts: Date.now(), clickX: Math.round(clickX) }),
      );
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
    window.__oshBloodExitArmed = true;
  });
}

export function initBloodPage(): void {
  initBloodHeader();
  initInkCanvas();
  initBloodInstrument();
  initBloodRainReveal();
  initBloodExit();
}
