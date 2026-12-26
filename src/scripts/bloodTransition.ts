const ENTER_STORAGE_KEY = 'osh-blood-enter';
const MAX_ORIGIN_Y = 120;

let initialized = false;
let prefetched = false;
let bloodExitArmed = false;

interface ViewTransitionLike {
  skipTransition: () => void;
  ready?: Promise<unknown>;
  finished?: Promise<unknown>;
}

function isViewTransitionLike(value: unknown): value is ViewTransitionLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    'skipTransition' in value &&
    typeof value.skipTransition === 'function'
  );
}

function skipSilently(vt: ViewTransitionLike): void {
  if (vt.ready && typeof vt.ready.catch === 'function') {
    vt.ready.catch(() => {});
  }
  if (vt.finished && typeof vt.finished.catch === 'function') {
    vt.finished.catch(() => {});
  }
  vt.skipTransition();
}

function prefetchHref(href: string): void {
  if (prefetched) return;
  prefetched = true;
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = href;
  document.head.appendChild(link);
}

function storeEnterPayload(clickX: number, originY: number): void {
  try {
    sessionStorage.setItem(
      ENTER_STORAGE_KEY,
      JSON.stringify({
        ts: Date.now(),
        clickX: Math.round(clickX),
        originY: Math.round(originY),
      }),
    );
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

export function initBloodTransition(): void {
  if (initialized) return;
  initialized = true;

  const links = document.querySelectorAll<HTMLAnchorElement>('[data-blood-enter]');
  if (links.length === 0) return;

  window.addEventListener('pageshow', () => {
    bloodExitArmed = false;
  });

  window.addEventListener('pageswap', (event) => {
    if (bloodExitArmed) return;
    if ('viewTransition' in event && isViewTransitionLike(event.viewTransition)) {
      skipSilently(event.viewTransition);
    }
  });

  links.forEach((link) => {
    const href = link.getAttribute('href');
    if (href) {
      link.addEventListener('pointerenter', () => prefetchHref(href), { passive: true, once: true });
      link.addEventListener('focus', () => prefetchHref(href), { passive: true, once: true });
    }

    link.addEventListener('click', (event) => {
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
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }

      const ribbon = link.closest('.blood-ribbon');
      const rawOriginY = ribbon ? ribbon.getBoundingClientRect().bottom : 0;
      const originY = Math.max(0, Math.min(MAX_ORIGIN_Y, rawOriginY));
      const clickX = event.clientX > 0 ? event.clientX : window.innerWidth * 0.5;

      bloodExitArmed = true;
      storeEnterPayload(clickX, originY);
    });
  });
}
