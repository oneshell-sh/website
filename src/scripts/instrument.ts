import { barWidthPct, formatMs } from '../data/benchmarks';
import type { RaceScene, ShellId, ShellInstrumentData } from '../data/instrument';
import { copyText } from './clipboard';

export function initHeroInstrument() {
  const dataEl = document.getElementById('osh-shell-data');
  const root = document.querySelector<HTMLElement>('[data-instrument]');

  if (dataEl?.textContent && root) {
    const shellData = JSON.parse(dataEl.textContent) as Record<ShellId, ShellInstrumentData>;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

    let activeShell: ShellId = 'zsh';
    let rafId = 0;

    function renderFrame(scene: RaceScene, elapsedMs: number) {
      const lMs = scene.leftMs || 1;
      const rMs = scene.rightMs || 1;
      const lRatio = Math.min(1, elapsedMs / lMs);
      const rRatio = Math.min(1, elapsedMs / rMs);
      const rTargetPct = barWidthPct(rMs, lMs);

      if (leftFill) leftFill.style.width = `${(lRatio * 100).toFixed(2)}%`;
      if (rightFill) rightFill.style.width = `${(rRatio * rTargetPct).toFixed(2)}%`;
      if (leftTime) leftTime.textContent = formatMs(Math.min(elapsedMs, lMs));
      if (rightTime) rightTime.textContent = formatMs(Math.min(elapsedMs, rMs));
    }

    function runScene(sceneId: string) {
      cancelAnimationFrame(rafId);
      const data = shellData[activeShell];
      const scene = data.scenes.find((s) => s.id === sceneId) ?? data.scenes[0];

      sceneTabs?.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.scene === scene.id));
      });
      if (leftName) leftName.textContent = scene.leftName;
      if (rightName) rightName.textContent = scene.rightName;
      if (ratioNum) ratioNum.textContent = scene.ratio;
      if (ratioSr) ratioSr.textContent = `than ${scene.leftName}`;

      const targetMs = scene.leftMs || 1;
      if (reduced) {
        if (replayNote) replayNote.textContent = 'Measured ratio';
        renderFrame(scene, targetMs);
        return;
      }
      const start = performance.now();
      const targetRealMs = Math.max(targetMs * 4, 1300);
      const slowFactor = Math.max(1, Math.round(targetRealMs / targetMs));
      if (replayNote) replayNote.textContent = `Replay slowed ${slowFactor}x`;
      const scale = targetMs / targetRealMs;

      const tick = (now: number) => {
        const elapsed = (now - start) * scale;
        renderFrame(scene, elapsed);
        if (elapsed < targetMs) {
          rafId = requestAnimationFrame(tick);
        }
      };
      rafId = requestAnimationFrame(tick);
    }

    function applyShell(id: ShellId) {
      activeShell = id;
      const data = shellData[id];

      root?.querySelectorAll<HTMLButtonElement>('[data-shell-btn]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.shellBtn === id));
      });

      if (sceneTabs) {
        const buttons = data.scenes.map((scene) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.dataset.scene = scene.id;
          btn.setAttribute('aria-pressed', 'false');
          btn.textContent = scene.label;
          btn.addEventListener('click', () => runScene(scene.id));
          return btn;
        });
        sceneTabs.replaceChildren(...buttons);
      }

      runScene(data.scenes[0].id);
    }

    const DIALECT_RING = ['zsh', 'bash', 'dash', 'sh'] as const;
    const dialectChip = document.querySelector<HTMLElement>('[data-dialect-chip]');
    const dialectToggle = document.querySelector<HTMLButtonElement>('[data-dialect-toggle]');
    const dialectCycle = document.querySelector<HTMLElement>('[data-dialect-cycle]');
    let cycleIndex = 0;
    let cycleInterval: number | undefined;
    let swapTimer: number | undefined;
    let pausedByUser = reduced;
    let hoverPaused = false;

    function stopDialectCycle() {
      if (cycleInterval !== undefined) {
        window.clearInterval(cycleInterval);
        cycleInterval = undefined;
      }
    }

    function swapDialectText(next: string) {
      if (!dialectCycle || dialectCycle.textContent === next) return;
      if (swapTimer !== undefined) {
        window.clearTimeout(swapTimer);
        swapTimer = undefined;
      }
      if (reduced) {
        dialectCycle.textContent = next;
        return;
      }
      dialectCycle.classList.add('is-swapping');
      swapTimer = window.setTimeout(() => {
        dialectCycle.textContent = next;
        dialectCycle.classList.remove('is-swapping');
        swapTimer = undefined;
      }, 150);
    }

    function startDialectCycle() {
      if (pausedByUser || hoverPaused || reduced || !dialectCycle || cycleInterval !== undefined) {
        return;
      }
      cycleInterval = window.setInterval(() => {
        cycleIndex = (cycleIndex + 1) % DIALECT_RING.length;
        swapDialectText(DIALECT_RING[cycleIndex]);
      }, 2000);
    }

    const toggleDialectPause = () => {
      pausedByUser = !pausedByUser;
      dialectToggle?.setAttribute('aria-pressed', String(pausedByUser));
      if (pausedByUser) stopDialectCycle();
      else startDialectCycle();
    };

    if (dialectToggle) {
      if (reduced) {
        dialectToggle.hidden = true;
        dialectToggle.disabled = true;
      } else {
        dialectToggle.addEventListener('click', toggleDialectPause);
        dialectToggle.addEventListener('mouseenter', () => {
          hoverPaused = true;
          stopDialectCycle();
        });
        dialectToggle.addEventListener('mouseleave', () => {
          hoverPaused = false;
          startDialectCycle();
        });
        dialectToggle.addEventListener('focus', () => {
          hoverPaused = true;
          stopDialectCycle();
        });
        dialectToggle.addEventListener('blur', () => {
          hoverPaused = false;
          startDialectCycle();
        });
      }
    }

    if (dialectChip && !reduced) {
      dialectChip.addEventListener('click', toggleDialectPause);
      dialectChip.addEventListener('mouseenter', () => {
        hoverPaused = true;
        stopDialectCycle();
      });
      dialectChip.addEventListener('mouseleave', () => {
        hoverPaused = false;
        startDialectCycle();
      });
    }

    startDialectCycle();

    root.querySelectorAll<HTMLButtonElement>('[data-shell-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.shellBtn as ShellId | undefined;
        if (id && id in shellData) {
          const idx = DIALECT_RING.indexOf(id);
          if (idx >= 0) cycleIndex = idx;
          swapDialectText(id);
          applyShell(id);
        }
      });
    });

    applyShell('zsh');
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
      const ok = await copyText(text);
      btn.dataset.copied = ok ? 'true' : 'false';
      btn.dataset.copyState = ok ? 'copied' : 'error';
      if (btnLabel) btnLabel.textContent = ok ? 'Copied' : 'Failed';
      if (status) status.textContent = ok ? copiedStatus : 'Copy failed.';
      if (copyTimer !== undefined) window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(resetCopyState, 1500);
    });
  }
}
