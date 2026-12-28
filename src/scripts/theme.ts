export type ThemePref = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'osh-theme';
const CYCLE_ORDER: readonly ThemePref[] = ['system', 'light', 'dark'];
const THEME_LABELS: Record<ThemePref, string> = {
  system: 'Switch theme to light (currently system)',
  light: 'Switch theme to dark (currently light)',
  dark: 'Switch theme to system (currently dark)',
};

let initialized = false;

function isThemePref(val: string | null | undefined): val is ThemePref {
  return val === 'system' || val === 'light' || val === 'dark';
}

function readStoredPref(): ThemePref {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (isThemePref(raw)) return raw;
  } catch {
    // Storage may be unavailable.
  }
  const attr = document.documentElement.dataset.themePref;
  return isThemePref(attr) ? attr : 'system';
}

function syncControls(pref: ThemePref): void {
  document.querySelectorAll<HTMLButtonElement>('[data-theme-cycle]').forEach((btn) => {
    btn.dataset.themePref = pref;
    btn.setAttribute('aria-label', THEME_LABELS[pref]);
    btn.setAttribute('title', THEME_LABELS[pref]);
  });
}

export function applyTheme(pref: ThemePref, persist = true): void {
  if (persist) {
    try {
      window.localStorage.setItem(STORAGE_KEY, pref);
    } catch {
      // Storage may be unavailable.
    }
  }
  const dark =
    pref === 'dark' ||
    (pref === 'system' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  const resolved = dark ? 'dark' : 'light';
  const root = document.documentElement;
  const suppress = document.createElement('style');
  suppress.textContent = '*, *::before, *::after { transition: none !important; }';
  document.head.appendChild(suppress);
  root.dataset.themePref = pref;
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  void root.offsetHeight;
  window.requestAnimationFrame(() => suppress.remove());
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', dark ? '#09090B' : '#FBFBFB');
  }
  syncControls(pref);
}

export function initThemeControls(): void {
  syncControls(readStoredPref());
  if (initialized) return;
  initialized = true;

  document.querySelectorAll<HTMLButtonElement>('[data-theme-cycle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = readStoredPref();
      const idx = CYCLE_ORDER.indexOf(current);
      const next = CYCLE_ORDER[(idx + 1) % CYCLE_ORDER.length];
      applyTheme(next, true);
    });
  });

  if (typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', () => {
      if (readStoredPref() === 'system') {
        applyTheme('system', false);
      }
    });
  }

  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) {
      applyTheme(isThemePref(event.newValue) ? event.newValue : 'system', false);
    }
  });
}
