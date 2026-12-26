import { initBloodReturnReveal } from './bloodReturnReveal';

const ENTER_STORAGE_KEY = 'osh-blood-enter';

let initialized = false;
let prefetched = false;
let bloodExitArmed = false;

interface ViewTransitionLike {
  skipTransition: () => void;
  ready?: Promise<unknown>;
  finished?: Promise<unknown>;
}

interface ActivationLike {
  navigationType?: string;
  entry?: {
    url?: string;
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isViewTransitionLike(value: unknown): value is ViewTransitionLike {
  return (
    isObject(value) &&
    'skipTransition' in value &&
    typeof value.skipTransition === 'function'
  );
}

function isActivationLike(value: unknown): value is ActivationLike {
  return isObject(value);
}

function isForwardBloodActivation(event: Event): boolean {
  if (!('activation' in event) || !isActivationLike(event.activation)) {
    return true;
  }
  const navType =
    typeof event.activation.navigationType === 'string'
      ? event.activation.navigationType
      : '';
  if (navType === 'traverse') {
    return false;
  }
  const entry = event.activation.entry;
  if (isObject(entry) && typeof entry.url === 'string' && entry.url.length > 0) {
    try {
      const targetUrl = new URL(entry.url, window.location.href);
      const pathname = targetUrl.pathname.replace(/\/$/, '') || '/';
      return pathname === '/blood';
    } catch {
      return false;
    }
  }
  return true;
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

function findBloodEnterLink(target: EventTarget | null): HTMLAnchorElement | null {
  if (!(target instanceof Element)) return null;
  const match = target.closest('a[data-blood-enter]');
  return match instanceof HTMLAnchorElement ? match : null;
}

function handlePrefetchTarget(target: EventTarget | null): void {
  if (prefetched) return;
  const link = findBloodEnterLink(target);
  const href = link?.getAttribute('href');
  if (href) {
    prefetchHref(href);
  }
}

export function initBloodTransition(): void {
  if (initialized) return;
  initialized = true;
  initBloodReturnReveal();

  window.addEventListener('pageshow', () => {
    bloodExitArmed = false;
  });

  window.addEventListener('pagehide', () => {
    bloodExitArmed = false;
  });

  window.addEventListener('pageswap', (event) => {
    const armed = bloodExitArmed;
    bloodExitArmed = false;
    if (armed && isForwardBloodActivation(event)) {
      return;
    }
    if ('viewTransition' in event && isViewTransitionLike(event.viewTransition)) {
      skipSilently(event.viewTransition);
    }
  });

  document.addEventListener(
    'pointerover',
    (event) => handlePrefetchTarget(event.target),
    { passive: true },
  );

  document.addEventListener(
    'focusin',
    (event) => handlePrefetchTarget(event.target),
    { passive: true },
  );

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

    const link = findBloodEnterLink(event.target);
    if (!link) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      return;
    }

    const originY = 0;
    const clickX = event.clientX > 0 ? event.clientX : window.innerWidth * 0.5;
    bloodExitArmed = true;
    storeEnterPayload(clickX, originY);
  });
}
