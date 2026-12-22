import type { ShellId, ShellInstrumentData } from '../data/instrument';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function initHeroInstrument() {
  const dataEl = document.getElementById('osh-shell-data');
  const root = document.querySelector<HTMLElement>('[data-instrument]');

  if (dataEl?.textContent && root) {
    const shellData = JSON.parse(dataEl.textContent) as Record<ShellId, ShellInstrumentData>;
    const oshEl = root.querySelector<HTMLElement>('[data-deck-osh]');
    const natEl = root.querySelector<HTMLElement>('[data-deck-nat]');
    const rowsEl = root.querySelector<HTMLElement>('[data-deck-rows]');
    const configFileEl = root.querySelector<HTMLElement>('[data-config-file]');
    const configCodeEl = root.querySelector<HTMLElement>('[data-config-code]');
    const tryCmdEl = root.querySelector<HTMLElement>('[data-try-cmd]');

    let activeShell: ShellId = 'zsh';

    function applyShell(id: ShellId, broadcast: boolean) {
      activeShell = id;
      const data = shellData[id];

      root?.querySelectorAll<HTMLButtonElement>('[data-shell-btn]').forEach((btn) => {
        btn.setAttribute('aria-selected', String(btn.dataset.shellBtn === id));
      });
      root?.querySelectorAll<SVGPathElement>('[data-trace]').forEach((path) => {
        path.classList.toggle('active', path.dataset.trace === id);
      });

      if (oshEl) oshEl.textContent = data.oshName;
      if (natEl) natEl.textContent = data.nativeName;
      if (configFileEl) configFileEl.textContent = data.rcFile;
      if (tryCmdEl) tryCmdEl.textContent = data.tryCmd;

      if (rowsEl) {
        rowsEl.innerHTML = data.deckBars
          .map((row) => {
            const pct = Math.max(2.5, (row.oshMs / row.natMs) * 100).toFixed(2);
            return `<div class="deck-row">
              <div class="deck-row-top">
                <div class="deck-row-title">
                  <strong>${escapeHtml(row.label)}</strong>
                  <span>${escapeHtml(row.sub)}</span>
                </div>
                <span class="deck-delta mono tabular">${escapeHtml(row.delta)}</span>
              </div>
              <div class="deck-bars">
                <div class="deck-bar-line">
                  <div class="deck-track"><div class="deck-fill osh" style="width:${pct}%"></div></div>
                  <span class="deck-ms osh mono tabular">${escapeHtml(row.oshStr)}</span>
                </div>
                <div class="deck-bar-line">
                  <div class="deck-track"><div class="deck-fill nat" style="width:100%"></div></div>
                  <span class="deck-ms mono tabular">${escapeHtml(row.natStr)}</span>
                </div>
              </div>
            </div>`;
          })
          .join('');
      }

      if (configCodeEl) {
        configCodeEl.innerHTML = data.configLines
          .map(
            (line, i) =>
              `<span class="cfg-line"><span class="cfg-ln">${String(i + 1).padStart(2, ' ')}</span><span class="cfg-txt">${escapeHtml(line)}</span></span>`
          )
          .join('');
      }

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

    window.addEventListener('osh:shell-change', (ev) => {
      const id = (ev as CustomEvent<ShellId>).detail;
      if (id && id in shellData && id !== activeShell) {
        applyShell(id, false);
      }
    });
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
