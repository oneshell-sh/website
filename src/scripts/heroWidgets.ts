import { copyText } from './clipboard';

const DEFAULT_DIALECT_RING: readonly string[] = ['zsh', 'bash', 'dash', 'sh'];
const DEFAULT_BAR_ANIM_MS = 520;

export interface DialectRoller {
  readonly syncTo: (dialect: string) => void;
  readonly stop: () => void;
  readonly start: () => void;
}

export function initDialectRoller(
  slotSelector: string,
  reducedMq: MediaQueryList,
  ring: readonly string[] = DEFAULT_DIALECT_RING,
): DialectRoller {
  const slot = document.querySelector<HTMLElement>(slotSelector);
  const chip = slot?.closest<HTMLElement>('.sub-try') ?? null;
  let cycleIndex = 0;
  let cycleTimer: number | undefined;
  let swapTimer: number | undefined;
  let hoverPaused = false;

  const stop = () => {
    if (cycleTimer !== undefined) {
      window.clearInterval(cycleTimer);
      cycleTimer = undefined;
    }
    if (swapTimer !== undefined) {
      window.clearTimeout(swapTimer);
      swapTimer = undefined;
    }
    slot?.classList.remove('is-swapping');
  };

  const swapText = (next: string) => {
    if (!slot || slot.textContent === next) return;
    if (swapTimer !== undefined) {
      window.clearTimeout(swapTimer);
      swapTimer = undefined;
    }
    if (reducedMq.matches) {
      slot.textContent = next;
      return;
    }
    slot.classList.add('is-swapping');
    swapTimer = window.setTimeout(() => {
      slot.textContent = next;
      slot.classList.remove('is-swapping');
      swapTimer = undefined;
    }, 150);
  };

  const start = () => {
    if (hoverPaused || reducedMq.matches || !slot || cycleTimer !== undefined) return;
    cycleTimer = window.setInterval(() => {
      cycleIndex = (cycleIndex + 1) % ring.length;
      swapText(ring[cycleIndex]);
    }, 2000);
  };

  const syncTo = (dialect: string) => {
    const idx = ring.indexOf(dialect);
    if (idx >= 0) cycleIndex = idx;
    swapText(dialect);
  };

  chip?.addEventListener('mouseenter', () => {
    hoverPaused = true;
    stop();
  });
  chip?.addEventListener('mouseleave', () => {
    hoverPaused = false;
    start();
  });
  chip?.addEventListener('focusin', () => {
    hoverPaused = true;
    stop();
  });
  chip?.addEventListener('focusout', () => {
    hoverPaused = false;
    start();
  });

  start();
  return { syncTo, stop, start };
}

export interface BarAnimator {
  readonly setScale: (progress: number) => void;
  readonly cancel: () => void;
  readonly animate: () => void;
}

export function createBarAnimator(
  fills: readonly (HTMLElement | null)[],
  reducedMq: MediaQueryList,
  durationMs = DEFAULT_BAR_ANIM_MS,
): BarAnimator {
  let rafId = 0;

  const setScale = (progress: number) => {
    const clamped = Math.max(0, Math.min(1, progress));
    const transform = `scaleX(${clamped.toFixed(4)})`;
    for (const fill of fills) {
      if (fill) fill.style.transform = transform;
    }
  };

  const cancel = () => {
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  };

  const animate = () => {
    cancel();
    if (reducedMq.matches) {
      setScale(1);
      return;
    }
    const startMs = performance.now();
    setScale(0);
    const tick = (now: number) => {
      const raw = Math.min(1, (now - startMs) / durationMs);
      setScale(1 - Math.pow(1 - raw, 3));
      rafId = raw < 1 ? window.requestAnimationFrame(tick) : 0;
    };
    rafId = window.requestAnimationFrame(tick);
  };

  return { setScale, cancel, animate };
}

export interface CommandBarOptions {
  readonly barSelector: string;
  readonly cmdSelector: string;
  readonly copyBtnSelector: string;
  readonly copyLabelSelector: string;
  readonly statusSelector: string;
  readonly tabSelector: string;
  readonly getCmd: (tab: HTMLButtonElement) => string | undefined;
  readonly getCopyLabel: (tab: HTMLButtonElement) => string | undefined;
  readonly getCopiedStatus?: (tab: HTMLButtonElement) => string | undefined;
  readonly mirrorDataCopied?: boolean;
}

export function initCommandBar(opts: CommandBarOptions): void {
  const bar = document.querySelector<HTMLElement>(opts.barSelector);
  if (!bar) return;
  const cmdEl = bar.querySelector<HTMLElement>(opts.cmdSelector);
  const copyBtn = bar.querySelector<HTMLButtonElement>(opts.copyBtnSelector);
  const copyLabel = bar.querySelector<HTMLElement>(opts.copyLabelSelector);
  const statusEl = bar.querySelector<HTMLElement>(opts.statusSelector);
  const tabs = document.querySelectorAll<HTMLButtonElement>(opts.tabSelector);
  let copiedStatus = 'Command copied.';
  let resetTimer: number | undefined;
  let copySeq = 0;

  const resetCopy = () => {
    if (resetTimer !== undefined) {
      window.clearTimeout(resetTimer);
      resetTimer = undefined;
    }
    if (copyBtn) {
      copyBtn.dataset.copyState = 'idle';
      if (opts.mirrorDataCopied) copyBtn.dataset.copied = 'false';
    }
    if (copyLabel) copyLabel.textContent = 'Copy';
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const nextCmd = opts.getCmd(tab);
      if (!nextCmd || !cmdEl) return;
      copySeq += 1;
      tabs.forEach((other) => {
        other.setAttribute('aria-pressed', String(other === tab));
      });
      cmdEl.textContent = nextCmd;
      cmdEl.scrollLeft = 0;
      const nextLabel = opts.getCopyLabel(tab);
      if (copyBtn && nextLabel) copyBtn.setAttribute('aria-label', nextLabel);
      copiedStatus = opts.getCopiedStatus?.(tab) ?? 'Command copied.';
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
    if (opts.mirrorDataCopied) copyBtn.dataset.copied = ok ? 'true' : 'false';
    if (copyLabel) copyLabel.textContent = ok ? 'Copied' : 'Failed';
    if (statusEl) {
      statusEl.textContent = '';
      window.setTimeout(() => {
        statusEl.textContent = ok
          ? copiedStatus
          : 'Copy failed. Select the command and press Ctrl+C or Cmd+C.';
      }, 20);
    }
    if (!ok && cmdEl) {
      try {
        const range = document.createRange();
        range.selectNodeContents(cmdEl);
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
      } catch {
        // Ignore selection errors.
      }
    }
    if (resetTimer !== undefined) window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(resetCopy, ok ? 1500 : 2500);
  });
}
