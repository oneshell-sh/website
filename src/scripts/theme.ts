export type ThemePref = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'osh-theme';
const CYCLE_ORDER: readonly ThemePref[] = ['system', 'light', 'dark'];
const THEME_LABELS: Record<ThemePref, string> = {
  system: 'Theme: system (click to switch to light)',
  light: 'Theme: light (click to switch to dark)',
  dark: 'Theme: dark (click to switch to system)',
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
  document.querySelectorAll<HTMLButtonElement>('[data-theme-option]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.themeOption === pref));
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
  root.dataset.themePref = pref;
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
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

  document.querySelectorAll<HTMLButtonElement>('[data-theme-option]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const option = btn.dataset.themeOption;
      if (isThemePref(option)) {
        applyTheme(option, true);
      }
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
