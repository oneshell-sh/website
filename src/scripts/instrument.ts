import { barWidthPct, formatMs } from '../data/benchmarks';
import type { RaceScene, ShellId, ShellInstrumentData } from '../data/instrument';
import { createBarAnimator, initCommandBar, initDialectRoller } from './heroWidgets';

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
    const bars = createBarAnimator([leftFill, rightFill], reducedMq, BAR_ANIM_MS);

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

    const runScene = (sceneId: string, announce: boolean, deferAnim = false) => {
      bars.cancel();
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
        bars.setScale(1);
        return;
      }
      bars.animate();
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

    const roller = initDialectRoller('[data-dialect-cycle]', reducedMq);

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

    root.querySelectorAll<HTMLButtonElement>('[data-shell-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.shellBtn;
        if (isShellId(id) && id in shellData) {
          roller.syncTo(id);
          applyShell(id, true);
        }
      });
    });

    const returnActive =
      document.documentElement.dataset.bloodReturn === 'out' || Boolean(window.__oshReturnActive);
    applyShell('zsh', false, returnActive);
    if (returnActive) {
      window.addEventListener('osh:blood-return-end', () => bars.animate(), { once: true });
    }
  }

  initCommandBar({
    barSelector: '[data-install-bar]',
    cmdSelector: '[data-install-cmd]',
    copyBtnSelector: '[data-install-copy]',
    copyLabelSelector: '[data-install-copy-label]',
    statusSelector: '[data-install-status]',
    tabSelector: '[data-install-method]',
    getCmd: (tab) => tab.dataset.installCmdVal,
    getCopyLabel: (tab) => tab.dataset.installCopyLabel,
    getCopiedStatus: (tab) => tab.dataset.installCopiedStatus,
    mirrorDataCopied: true,
  });
}
