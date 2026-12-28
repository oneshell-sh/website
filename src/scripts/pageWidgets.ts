import { copyText } from './clipboard';

export interface ScrollSpyOptions {
  readonly maxThresholdPx?: number;
  readonly viewportRatio?: number;
}

export function initScrollSpy(
  linkSelector: string,
  getTargetId: (link: HTMLAnchorElement) => string | undefined,
  opts: ScrollSpyOptions = {},
): void {
  const maxThresholdPx = opts.maxThresholdPx ?? 260;
  const viewportRatio = opts.viewportRatio ?? 0.3;
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(linkSelector));
  const sections = links
    .map((link) => {
      const id = getTargetId(link);
      return id ? document.getElementById(id) : null;
    })
    .filter((el): el is HTMLElement => el !== null);

  if (sections.length === 0) return;

  const setActive = (id: string) => {
    for (const link of links) {
      const isCurrent = getTargetId(link) === id;
      link.classList.toggle('is-active', isCurrent);
      if (isCurrent) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };

  const sync = () => {
    const atBottom =
      window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    if (atBottom) {
      setActive(sections[sections.length - 1].id);
      return;
    }
    const threshold = Math.min(maxThresholdPx, Math.round(window.innerHeight * viewportRatio));
    let activeId = sections[0].id;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= threshold) {
        activeId = section.id;
      }
    }
    setActive(activeId);
  };

  let ticking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        sync();
        ticking = false;
      });
    },
    { passive: true },
  );
  sync();
}

export interface TargetCopyOptions {
  readonly statusSelector?: string;
  readonly resetMs?: number;
}

export function initTargetCopyButtons(
  btnSelector: string,
  opts: TargetCopyOptions = {},
): void {
  const statusEl = opts.statusSelector
    ? document.querySelector<HTMLElement>(opts.statusSelector)
    : null;
  const resetMs = opts.resetMs ?? 1500;

  document.querySelectorAll<HTMLButtonElement>(btnSelector).forEach((btn) => {
    let timer: number | undefined;
    btn.addEventListener('click', async () => {
      const targetId = btn.dataset.copyTarget;
      const target = targetId ? document.getElementById(targetId) : null;
      const ok = target ? await copyText(target.textContent ?? '') : false;
      btn.dataset.copied = ok ? 'true' : 'false';
      btn.textContent = ok ? 'Copied' : 'Failed';
      if (statusEl) {
        statusEl.textContent = '';
        window.setTimeout(() => {
          statusEl.textContent = ok
            ? 'Command copied.'
            : 'Copy failed. Select the command and press Ctrl+C or Cmd+C.';
        }, 20);
      }
      if (!ok && target) {
        try {
          const range = document.createRange();
          range.selectNodeContents(target);
          const sel = window.getSelection();
          if (sel) {
            sel.removeAllRanges();
            sel.addRange(range);
          }
        } catch {
          // Ignore selection errors.
        }
      }
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        btn.dataset.copied = 'false';
        btn.textContent = 'Copy';
      }, ok ? resetMs : Math.max(resetMs, 2500));
    });
  });
}
