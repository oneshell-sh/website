import {
  bloodTripleBarPcts,
  formatBloodMs,
  type BloodDialectId,
  type BloodDialectRaceData,
  type BloodRaceScene,
} from '../data/blood';
import { initBloodRainReveal } from './bloodRainReveal';
import { initInkCanvas } from './bloodAmbientCanvas';
import { createBarAnimator, initCommandBar, initDialectRoller } from './heroWidgets';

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
    const bars = createBarAnimator([bloodFill, rustFill, nativeFill], reducedMq, 520);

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

    const runScene = (sceneId: string, announce: boolean, deferAnim = false) => {
      bars.cancel();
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
        bars.setScale(1);
        return;
      }
      bars.animate();
    };

    const roller = initDialectRoller('[data-blood-dialect-cycle]', reducedMq);

    const applyDialect = (id: BloodDialectId, announce: boolean, deferAnim = false) => {
      const data = raceData[id];
      if (!data) return;
      activeDialect = id;

      root.querySelectorAll<HTMLButtonElement>('[data-blood-dialect-btn]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.bloodDialectBtn === id));
      });
      roller.syncTo(id);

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
        roller.stop();
        bars.cancel();
        if (currentScene) setFinalValues(currentScene);
        bars.setScale(1);
      } else {
        roller.start();
      }
    });

    const rainActive =
      document.documentElement.dataset.bloodWipe === 'in' || Boolean(window.__oshBloodRainActive);
    applyDialect('zsh', false, rainActive);
    if (rainActive) {
      window.addEventListener('osh:blood-rain-end', () => bars.animate(), { once: true });
    }
  }

  initCommandBar({
    barSelector: '[data-blood-cmd-bar]',
    cmdSelector: '[data-blood-cmd]',
    copyBtnSelector: '[data-blood-copy]',
    copyLabelSelector: '[data-blood-copy-label]',
    statusSelector: '[data-blood-copy-status]',
    tabSelector: '[data-blood-cmd-btn]',
    getCmd: (tab) => tab.dataset.cmdVal,
    getCopyLabel: (tab) => tab.dataset.cmdCopyLabel,
  });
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
