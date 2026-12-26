import { barWidthPct, formatMs } from '../data/benchmarks';
import type { RaceScene, ShellId, ShellInstrumentData } from '../data/instrument';
import { copyText } from './clipboard';

declare global {
  interface Window {
    __oshReturnActive?: boolean;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isShellId(value: string | undefined): value is ShellId {
  return value === 'zsh' || value === 'bash' || value === 'dash';
}

function isRaceScene(value: unknown): value is RaceScene {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.label === 'string' &&
    typeof value.ratio === 'string' &&
    typeof value.leftName === 'string' &&
    typeof value.rightName === 'string' &&
    typeof value.leftMs === 'number' &&
    typeof value.rightMs === 'number'
  );
}

function isShellData(value: unknown): value is ShellInstrumentData {
  return (
    isObject(value) &&
    (value.id === 'zsh' || value.id === 'bash' || value.id === 'dash') &&
    Array.isArray(value.scenes) &&
    value.scenes.length > 0 &&
    value.scenes.every(isRaceScene)
  );
}

function readShellData(): Partial<Record<ShellId, ShellInstrumentData>> {
  const dataEl = document.getElementById('osh-shell-data');
  if (!dataEl?.textContent) return {};
  try {
    const parsed: unknown = JSON.parse(dataEl.textContent);
    if (!isObject(parsed)) return {};
    const out: Partial<Record<ShellId, ShellInstrumentData>> = {};
    for (const id of ['zsh', 'bash', 'dash'] as const) {
      const candidate = parsed[id];
      if (isShellData(candidate)) out[id] = candidate;
    }
    return out;
  } catch {
    return {};
  }
}

const BAR_ANIM_MS = 520;

export function initHeroInstrument(): void {
  const shellData = readShellData();
  const root = document.querySelector<HTMLElement>('[data-instrument]');
  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (root) {
    const sceneTabs = root.querySelector<HTMLElement>('[data-scene-tabs]');
    const leftName = root.querySelector<HTMLElement>('[data-left-name]');
    const rightName = root.querySelector<HTMLElement>('[data-right-name]');
    const leftTime = root.querySelector<HTMLElement>('[data-left-time]');
    const rightTime = root.querySelector<HTMLElement>('[data-right-time]');
    const leftFill = root.querySelector<HTMLElement>('[data-left-fill]');
    const rightFill = root.querySelector<HTMLElement>('[data-right-fill]');
    const ratioNum = root.querySelector<HTMLElement>('[data-ratio-num]');
    const ratioSr = root.querySelector<HTMLElement>('[data-ratio-sr]');
    const replayNote = root.querySelector<HTMLElement>('[data-replay-note]');
    const statusEl = root.querySelector<HTMLElement>('[data-bench-status]');

    let activeShell: ShellId = 'zsh';
    let currentScene: RaceScene | null = null;
    let rafId = 0;

    const applyBarScale = (progress: number) => {
      const clamped = Math.max(0, Math.min(1, progress));
      const t = `scaleX(${clamped.toFixed(4)})`;
      if (leftFill) leftFill.style.transform = t;
      if (rightFill) rightFill.style.transform = t;
    };

    const setFinalValues = (scene: RaceScene) => {
      const lMs = Math.max(scene.leftMs, 0.01);
      const rMs = Math.max(scene.rightMs, 0.01);
      if (leftName) leftName.textContent = scene.leftName;
      if (rightName) rightName.textContent = scene.rightName;
      if (leftTime) leftTime.textContent = formatMs(scene.leftMs);
      if (rightTime) rightTime.textContent = formatMs(scene.rightMs);
      if (leftFill) leftFill.style.width = '100%';
      if (rightFill) rightFill.style.width = `${barWidthPct(rMs, lMs).toFixed(2)}%`;
      if (ratioNum) ratioNum.textContent = scene.ratio;
      if (ratioSr) ratioSr.textContent = `than ${scene.leftName}`;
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
      const data = shellData[activeShell];
      if (!data) return;
      const scene = data.scenes.find((s) => s.id === sceneId) ?? data.scenes[0];
      currentScene = scene;

      sceneTabs?.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.scene === scene.id));
      });
      setFinalValues(scene);

      if (announce && statusEl) {
        statusEl.textContent = `${scene.label}: ${scene.rightName} ${formatMs(scene.rightMs)}, ${scene.leftName} ${formatMs(scene.leftMs)}, ${scene.ratio} faster.`;
      }

      if (deferAnim) {
        applyBarScale(1);
        return;
      }
      animateBars();
    };

    const applyShell = (id: ShellId, announce: boolean, deferAnim = false) => {
      const data = shellData[id];
      if (!data) return;
      activeShell = id;

      root.querySelectorAll<HTMLButtonElement>('[data-shell-btn]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.shellBtn === id));
      });

      if (sceneTabs) {
        const buttons = data.scenes.map((scene) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.dataset.scene = scene.id;
          btn.setAttribute('aria-pressed', 'false');
          btn.textContent = scene.label;
          btn.addEventListener('click', () => runScene(scene.id, true));
          return btn;
        });
        sceneTabs.replaceChildren(...buttons);
      }

      runScene(data.scenes[0].id, announce, deferAnim);
    };

    const DIALECT_RING: readonly string[] = ['zsh', 'bash', 'dash', 'sh'];
    const dialectCycle = document.querySelector<HTMLElement>('[data-dialect-cycle]');
    const dialectChip = dialectCycle?.closest<HTMLElement>('.sub-try') ?? null;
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
      dialectCycle?.classList.remove('is-swapping');
    };

    const swapDialectText = (next: string) => {
      if (!dialectCycle || dialectCycle.textContent === next) return;
      if (swapTimer !== undefined) {
        window.clearTimeout(swapTimer);
        swapTimer = undefined;
      }
      if (reducedMq.matches) {
        dialectCycle.textContent = next;
        return;
      }
      dialectCycle.classList.add('is-swapping');
      swapTimer = window.setTimeout(() => {
        dialectCycle.textContent = next;
        dialectCycle.classList.remove('is-swapping');
        swapTimer = undefined;
      }, 150);
    };

    const startDialectCycle = () => {
      if (hoverPaused || reducedMq.matches || !dialectCycle || cycleTimer !== undefined) return;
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

    root.querySelectorAll<HTMLButtonElement>('[data-shell-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.shellBtn;
        if (isShellId(id) && id in shellData) {
          const idx = DIALECT_RING.indexOf(id);
          if (idx >= 0) cycleIndex = idx;
          swapDialectText(id);
          applyShell(id, true);
        }
      });
    });

    const returnActive =
      document.documentElement.dataset.bloodReturn === 'out' || Boolean(window.__oshReturnActive);
    applyShell('zsh', false, returnActive);
    if (returnActive) {
      window.addEventListener('osh:blood-return-end', () => animateBars(), { once: true });
    }
  }

  const installBar = document.querySelector<HTMLElement>('[data-install-bar]');
  if (installBar) {
    const cmd = installBar.querySelector<HTMLElement>('[data-install-cmd]');
    const btn = installBar.querySelector<HTMLButtonElement>('[data-install-copy]');
    const btnLabel = installBar.querySelector<HTMLElement>('[data-install-copy-label]');
    const status = installBar.querySelector<HTMLElement>('[data-install-status]');
    const methodTabs = document.querySelectorAll<HTMLButtonElement>('[data-install-method]');
    let copiedStatus = 'Command copied.';
    let copyTimer: number | undefined;
    let copySeq = 0;

    const resetCopyState = () => {
      if (copyTimer !== undefined) {
        window.clearTimeout(copyTimer);
        copyTimer = undefined;
      }
      if (btn) {
        btn.dataset.copied = 'false';
        btn.dataset.copyState = 'idle';
      }
      if (btnLabel) btnLabel.textContent = 'Copy';
    };

    methodTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const nextCmd = tab.dataset.installCmdVal;
        if (!nextCmd || !cmd) return;
        copySeq += 1;
        methodTabs.forEach((item) => {
          item.setAttribute('aria-pressed', String(item === tab));
        });
        cmd.textContent = nextCmd;
        cmd.scrollLeft = 0;
        if (btn && tab.dataset.installCopyLabel) {
          btn.setAttribute('aria-label', tab.dataset.installCopyLabel);
        }
        copiedStatus = tab.dataset.installCopiedStatus ?? 'Command copied.';
        resetCopyState();
      });
    });

    btn?.addEventListener('click', async () => {
      const text = cmd?.textContent?.trim() ?? '';
      if (!text) return;
      const seq = ++copySeq;
      const ok = await copyText(text);
      if (seq !== copySeq) return;
      btn.dataset.copied = ok ? 'true' : 'false';
      btn.dataset.copyState = ok ? 'copied' : 'error';
      if (btnLabel) btnLabel.textContent = ok ? 'Copied' : 'Failed';
      if (status) status.textContent = ok ? copiedStatus : 'Copy failed.';
      if (copyTimer !== undefined) window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(resetCopyState, 1500);
    });
  }
}
