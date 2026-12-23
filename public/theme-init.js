(function () {
  var pref = 'system';
  try {
    var stored = localStorage.getItem('osh-theme');
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      pref = stored;
    }
  } catch (err) {
    // Ignore storage access errors in private browsing or restricted contexts.
  }
  var dark =
    pref === 'dark' ||
    (pref === 'system' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  var resolved = dark ? 'dark' : 'light';
  var root = document.documentElement;
  root.dataset.themePref = pref;
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', dark ? '#09090B' : '#FBFBFB');
  }
})();
