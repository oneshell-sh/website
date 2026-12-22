import type { RaceScene, ShellId, ShellInstrumentData } from '../data/instrument';

export function initHeroInstrument() {
  const dataEl = document.getElementById('osh-shell-data');
  const root = document.querySelector<HTMLElement>('[data-instrument]');

  if (dataEl?.textContent && root) {
    const shellData = JSON.parse(dataEl.textContent) as Record<ShellId, ShellInstrumentData>;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const shellTitle = root.querySelector<HTMLElement>('[data-shell-title]');
    const sceneTabs = root.querySelector<HTMLElement>('[data-scene-tabs]');
    const cmdText = root.querySelector<HTMLElement>('[data-cmd-text]');
    const leftName = root.querySelector<HTMLElement>('[data-left-name]');
    const rightName = root.querySelector<HTMLElement>('[data-right-name]');
    const leftStatus = root.querySelector<HTMLElement>('[data-left-status]');
    const rightStatus = root.querySelector<HTMLElement>('[data-right-status]');
    const leftTime = root.querySelector<HTMLElement>('[data-left-time]');
    const rightTime = root.querySelector<HTMLElement>('[data-right-time]');
    const leftFill = root.querySelector<HTMLElement>('[data-left-fill]');
    const rightFill = root.querySelector<HTMLElement>('[data-right-fill]');
    const ratioNum = root.querySelector<HTMLElement>('[data-ratio-num]');
    const ratioSub = root.querySelector<HTMLElement>('[data-ratio-sub]');
    const stageStats = root.querySelector<HTMLElement>('[data-stage-stats]');
    const replayBtn = root.querySelector<HTMLButtonElement>('[data-replay-btn]');

    let activeShell: ShellId = 'zsh';
    let activeSceneId = shellData.zsh.defaultScene;
    let rafId = 0;

    function formatMs(val: number): string {
      return val < 10 ? `${val.toFixed(2)} ms` : `${val.toFixed(1)} ms`;
    }

    function escapeHtml(s: string): string {
      return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function colorizeTyping(text: string, chars: number): string {
      return escapeHtml(text.slice(0, chars)).replace(/^git\b|"[^"]*"?|--amend/g, (tok) => {
        if (tok === 'git') return `<span class="term-hi-kw">${tok}</span>`;
        if (tok === '--amend') return `<span class="term-hi-flag">${tok}</span>`;
        return `<span class="term-hi-str">${tok}</span>`;
      });
    }

    function renderStaticCmd(text: string): string {
      const idx = text.indexOf('  # ');
      if (idx === -1) return escapeHtml(text);
      return `${escapeHtml(text.slice(0, idx))}<span class="term-comment">${escapeHtml(text.slice(idx))}</span>`;
    }

    function renderFrame(scene: RaceScene, elapsedMs: number) {
      const lMs = scene.leftMs || 1;
      const rMs = scene.rightMs || 1;
      const lRatio = Math.min(1, elapsedMs / lMs);
      const rRatio = Math.min(1, elapsedMs / rMs);
      const rTargetPct = Math.max(2.5, (rMs / lMs) * 100);

      if (leftFill) leftFill.style.width = `${(lRatio * 100).toFixed(2)}%`;
      if (rightFill) rightFill.style.width = `${(rRatio * rTargetPct).toFixed(2)}%`;
      if (leftTime) leftTime.textContent = formatMs(Math.min(elapsedMs, lMs));
      if (rightTime) rightTime.textContent = formatMs(Math.min(elapsedMs, rMs));

      if (rightStatus) {
        rightStatus.textContent = rRatio >= 1 ? `done · ${scene.output}` : 'running...';
        rightStatus.classList.toggle('is-done', rRatio >= 1);
      }
      if (leftStatus) {
        leftStatus.textContent = lRatio >= 1 ? `done · ${scene.output}` : 'running...';
      }

      if (cmdText) {
        if (scene.typing) {
          const chars = Math.floor(scene.cmd.length * rRatio);
          const cursor = rRatio < 1 ? '<span class="term-cursor">_</span>' : '';
          cmdText.innerHTML = `${colorizeTyping(scene.cmd, chars)}${cursor}`;
        } else {
          cmdText.innerHTML = renderStaticCmd(scene.cmd);
        }
      }
    }

    function runScene(sceneId: string) {
      cancelAnimationFrame(rafId);
      const data = shellData[activeShell];
      const scene = data.scenes.find((s) => s.id === sceneId) ?? data.scenes[0];
      activeSceneId = scene.id;

      sceneTabs?.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
        btn.setAttribute('aria-selected', String(btn.dataset.scene === scene.id));
      });
      if (leftName) leftName.textContent = scene.leftName;
      if (rightName) rightName.textContent = scene.rightName;
      if (ratioNum) ratioNum.textContent = scene.ratio;
      if (ratioSub) ratioSub.textContent = scene.delta;

      const targetMs = scene.leftMs || 1;
      if (reduced) {
        renderFrame(scene, targetMs);
        return;
      }
      const start = performance.now();
      const targetRealMs = Math.max(targetMs * 4, 1300);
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
        btn.setAttribute('aria-selected', String(btn.dataset.shellBtn === id));
      });
      if (shellTitle) shellTitle.textContent = data.shellLabel;

      if (stageStats) {
        stageStats.innerHTML = data.stageStats
          .map(
            (s) =>
              `<div class="stat-item"><strong class="mono tabular">${escapeHtml(s.val)}</strong><span>${escapeHtml(s.label)}</span></div>`
          )
          .join('');
      }

      if (sceneTabs) {
        sceneTabs.innerHTML = data.scenes
          .map((s) => `<button role="tab" type="button" data-scene="${s.id}" aria-selected="false">${escapeHtml(s.label)}</button>`)
          .join('');
        sceneTabs.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
          btn.addEventListener('click', () => runScene(btn.dataset.scene ?? data.defaultScene));
        });
      }

      runScene(data.defaultScene);
    }

    root.querySelectorAll<HTMLButtonElement>('[data-shell-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.shellBtn as ShellId | undefined;
        if (id && id in shellData) applyShell(id);
      });
    });

    replayBtn?.addEventListener('click', () => runScene(activeSceneId));
    applyShell('zsh');
  }

  const installBar = document.querySelector<HTMLElement>('[data-install-bar]');
  if (installBar) {
    const cmd = installBar.querySelector<HTMLElement>('[data-install-cmd]');
    const btn = installBar.querySelector<HTMLButtonElement>('[data-install-copy]');
    const status = installBar.querySelector<HTMLElement>('[data-install-status]');

    btn?.addEventListener('click', async () => {
      const text = cmd?.textContent?.trim() ?? '';
      if (!text) return;
      let ok = false;
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(text);
          ok = true;
        } catch {
          // fallback below
        }
      }
      if (!ok) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          const legacy = document as unknown as { execCommand?: (name: string) => boolean };
          ok = legacy.execCommand?.('copy') ?? false;
        } finally {
          ta.remove();
        }
      }
      btn.textContent = ok ? 'Copied' : 'Failed';
      if (status) status.textContent = ok ? 'Command copied.' : 'Copy failed.';
      window.setTimeout(() => {
        btn.textContent = 'Copy';
      }, 1500);
    });
  }
}
