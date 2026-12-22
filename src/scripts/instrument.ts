import type { RaceScene, ShellId, ShellInstrumentData } from '../data/instrument';

export function initHeroInstrument() {
  const dataEl = document.getElementById('osh-shell-data');
  const root = document.querySelector<HTMLElement>('[data-instrument]');

  if (dataEl?.textContent && root) {
    const shellData = JSON.parse(dataEl.textContent) as Record<ShellId, ShellInstrumentData>;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const sceneTabs = root.querySelector<HTMLElement>('[data-scene-tabs]');
    const deckControls = root.querySelector<HTMLElement>('[data-deck-controls]');
    const raceGrid = root.querySelector<HTMLElement>('[data-race-grid]');
    const mobileCmd = root.querySelector<HTMLElement>('[data-mobile-cmd]');
    const diffView = root.querySelector<HTMLElement>('[data-diff-view]');
    const leftName = root.querySelector<HTMLElement>('[data-left-name]');
    const rightName = root.querySelector<HTMLElement>('[data-right-name]');
    const leftTime = root.querySelector<HTMLElement>('[data-left-time]');
    const rightTime = root.querySelector<HTMLElement>('[data-right-time]');
    const leftFill = root.querySelector<HTMLElement>('[data-left-fill]');
    const rightFill = root.querySelector<HTMLElement>('[data-right-fill]');
    const leftTerm = root.querySelector<HTMLElement>('[data-left-term]');
    const rightTerm = root.querySelector<HTMLElement>('[data-right-term]');
    const diffFile = root.querySelector<HTMLElement>('[data-diff-file]');
    const diffCode = root.querySelector<HTMLElement>('[data-diff-code]');
    const diffDesc = root.querySelector<HTMLElement>('[data-diff-desc]');
    const diffLink = root.querySelector<HTMLElement>('[data-diff-link]');
    const deckCaption = root.querySelector<HTMLElement>('[data-deck-caption]');
    const ratioNum = root.querySelector<HTMLElement>('[data-ratio-num]');
    const ratioDelta = root.querySelector<HTMLElement>('[data-ratio-delta]');
    const zeroFile = root.querySelector<HTMLElement>('[data-zero-file]');
    const zeroParity = root.querySelector<HTMLElement>('[data-zero-parity]');
    const replayBtn = root.querySelector<HTMLButtonElement>('[data-replay-btn]');
    const openDiffBtn = root.querySelector<HTMLButtonElement>('[data-open-diff]');

    let activeShell: ShellId = 'zsh';
    let activeSceneId = shellData.zsh.defaultScene;
    let speed = 0.2;
    let rafId = 0;

    function formatMs(val: number): string {
      return val < 10 ? `${val.toFixed(2)} ms` : `${val.toFixed(1)} ms`;
    }

    function escapeHtml(s: string): string {
      return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function colorize(text: string, chars: number): string {
      return escapeHtml(text.slice(0, chars))
        .replace(/^git\b/, '<span class="term-hi-kw">git</span>')
        .replace(/"[^"]*"?/, (m) => `<span class="term-hi-str">${m}</span>`)
        .replace(/--amend/, '<span class="term-hi-flag">--amend</span>');
    }

    function renderFrame(scene: RaceScene, elapsedMs: number) {
      const lMs = scene.leftMs ?? 1;
      const rMs = scene.rightMs ?? 1;
      const lRatio = Math.min(1, elapsedMs / lMs);
      const rRatio = Math.min(1, elapsedMs / rMs);
      if (leftFill) leftFill.style.width = `${(lRatio * 100).toFixed(2)}%`;
      if (rightFill) rightFill.style.width = `${(rRatio * 100).toFixed(2)}%`;
      if (leftTime) leftTime.textContent = formatMs(Math.min(elapsedMs, lMs));
      if (rightTime) rightTime.textContent = formatMs(Math.min(elapsedMs, rMs));

      if (scene.typing && scene.cmdText) {
        const lChars = Math.floor(scene.cmdText.length * lRatio);
        const rChars = Math.floor(scene.cmdText.length * rRatio);
        if (leftTerm) {
          leftTerm.innerHTML = `$ ${colorize(scene.cmdText, lChars)}${
            lRatio >= 1 ? `\n<span class="term-done">done</span> ${escapeHtml(scene.output ?? '')}` : '_'
          }`;
        }
        if (rightTerm) {
          rightTerm.innerHTML = `$ ${colorize(scene.cmdText, rChars)}${
            rRatio >= 1 ? `\n<span class="term-orange">done</span> ${escapeHtml(scene.output ?? '')}` : '_'
          }`;
        }
        if (mobileCmd) {
          mobileCmd.innerHTML = `$ ${colorize(scene.cmdText, scene.cmdText.length)}`;
        }
      } else {
        const cmdText = scene.cmd ?? '';
        const cmdHtml = `<span class="term-cmd">${escapeHtml(cmdText)}</span>\n`;
        if (leftTerm) {
          leftTerm.innerHTML = `${cmdHtml}${
            lRatio >= 1 ? `<span class="term-done">done</span> ${escapeHtml(scene.output ?? '')}` : 'running...'
          }`;
        }
        if (rightTerm) {
          rightTerm.innerHTML = `${cmdHtml}${
            rRatio >= 1 ? `<span class="term-orange">done</span> ${escapeHtml(scene.output ?? '')}` : 'running...'
          }`;
        }
        if (mobileCmd) {
          mobileCmd.textContent = cmdText;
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
      if (deckCaption) deckCaption.textContent = scene.caption;
      if (ratioNum) ratioNum.textContent = scene.ratio;
      if (ratioDelta) {
        const suffix = scene.delta.startsWith(scene.ratio)
          ? scene.delta.slice(scene.ratio.length).trim()
          : scene.delta;
        ratioDelta.textContent = suffix;
      }

      if (scene.isDiff) {
        raceGrid?.classList.add('hidden');
        mobileCmd?.classList.remove('visible');
        diffView?.classList.add('active');
        if (deckControls) deckControls.style.visibility = 'hidden';
        if (diffFile) diffFile.textContent = scene.diffFile ?? data.rcFile;
        if (diffLink) diffLink.textContent = scene.diffLink ?? data.symlink;
        if (diffDesc) diffDesc.textContent = scene.diffDesc ?? '';
        if (diffCode) {
          diffCode.innerHTML = (scene.diffLines ?? [])
            .map((line, i) => `<span class="diff-ln">${String(i + 1).padStart(2, ' ')}</span>${escapeHtml(line)}`)
            .join('\n');
        }
        return;
      }

      raceGrid?.classList.remove('hidden');
      mobileCmd?.classList.add('visible');
      diffView?.classList.remove('active');
      if (deckControls) deckControls.style.visibility = 'visible';
      if (leftName) leftName.textContent = scene.leftName ?? '';
      if (rightName) rightName.textContent = scene.rightName ?? '';

      const targetMs = scene.leftMs ?? 1;
      if (reduced) {
        renderFrame(scene, targetMs);
        return;
      }
      const start = performance.now();
      const targetRealMs = Math.max(targetMs / speed, speed < 1 ? 1300 : targetMs);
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

    function applyShell(id: ShellId, broadcast: boolean) {
      activeShell = id;
      const data = shellData[id];

      root?.querySelectorAll<HTMLButtonElement>('[data-shell-btn]').forEach((btn) => {
        btn.setAttribute('aria-selected', String(btn.dataset.shellBtn === id));
      });
      root?.querySelectorAll<SVGPathElement>('[data-trace]').forEach((path) => {
        path.classList.toggle('active', path.dataset.trace === id);
      });
      if (zeroFile) zeroFile.textContent = data.rcFile;
      if (zeroParity) zeroParity.textContent = data.parityShort;

      if (sceneTabs) {
        sceneTabs.innerHTML = data.scenes
          .map((s) => `<button role="tab" type="button" data-scene="${s.id}" aria-selected="false">${s.label}</button>`)
          .join('');
        sceneTabs.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
          btn.addEventListener('click', () => runScene(btn.dataset.scene ?? data.defaultScene));
        });
      }

      runScene(data.defaultScene);
      if (broadcast) {
        window.dispatchEvent(new CustomEvent<ShellId>('osh:shell-change', { detail: id }));
      }
    }

    root.querySelectorAll<HTMLButtonElement>('[data-shell-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.shellBtn as ShellId | undefined;
        if (id && id in shellData) applyShell(id, true);
      });
    });

    root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        speed = Number(btn.dataset.speed ?? '0.2');
        root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((b) => {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        runScene(activeSceneId);
      });
    });

    replayBtn?.addEventListener('click', () => runScene(activeSceneId));
    openDiffBtn?.addEventListener('click', () => runScene('diff'));

    window.addEventListener('osh:shell-change', (ev) => {
      const id = (ev as CustomEvent<ShellId>).detail;
      if (id && id in shellData && id !== activeShell) {
        applyShell(id, false);
      }
    });

    applyShell('zsh', false);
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
