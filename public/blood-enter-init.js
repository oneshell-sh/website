(function () {
  var root = document.documentElement;
  var watchdogTimer = 0;

  function clearWipe() {
    if (watchdogTimer) {
      window.clearTimeout(watchdogTimer);
      watchdogTimer = 0;
    }
    delete root.dataset.bloodWipe;
    delete root.dataset.bloodClickX;
    delete root.dataset.bloodOriginY;
    root.style.removeProperty('--blood-old-clip');
    delete window.__oshBloodVT;
    delete window.__oshBloodVTStart;
    delete window.__oshBloodRainActive;
  }

  function skipSilently(vt) {
    if (!vt) return;
    if (vt.ready && typeof vt.ready.catch === 'function') {
      vt.ready.catch(function () {});
    }
    if (vt.finished && typeof vt.finished.catch === 'function') {
      vt.finished.catch(function () {});
    }
    if (typeof vt.skipTransition === 'function') {
      vt.skipTransition();
    }
  }

  function getNavType() {
    var nav = window['navigation'];
    if (nav && nav.activation && typeof nav.activation.navigationType === 'string') {
      return nav.activation.navigationType;
    }
    return '';
  }

  function isTraverseNavigation() {
    return getNavType() === 'traverse';
  }

  var raw = null;
  try {
    raw = sessionStorage.getItem('osh-blood-enter');
    if (raw !== null) {
      sessionStorage.removeItem('osh-blood-enter');
    }
  } catch (err) {
    // Ignore storage access errors in private browsing or restricted contexts.
  }

  var reduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasReveal = 'onpagereveal' in window;
  var traverse = isTraverseNavigation();
  var payload = null;
  var payloadAgeMs = null;

  if (raw) {
    try {
      payload = JSON.parse(raw);
    } catch (err) {
      payload = null;
    }
    if (payload && typeof payload.ts === 'number') {
      payloadAgeMs = Date.now() - payload.ts;
    }
  }

  if (raw && !reduced && !traverse && hasReveal && payload && payloadAgeMs !== null && payloadAgeMs < 4000) {
    var clickX = typeof payload.clickX === 'number' ? payload.clickX : 0;
    var originY = typeof payload.originY === 'number' ? payload.originY : 0;
    root.dataset.bloodWipe = 'in';
    root.dataset.bloodClickX = String(clickX);
    root.dataset.bloodOriginY = String(originY);
    root.style.setProperty('--blood-old-clip', 'inset(0 0 0 0)');
    if (document.head) {
      var expectLink = document.createElement('link');
      expectLink.rel = 'expect';
      expectLink.href = '#race';
      expectLink.setAttribute('blocking', 'render');
      document.head.appendChild(expectLink);
    }
  }

  window.addEventListener('osh:blood-rain-start', function () {
    if (watchdogTimer) {
      window.clearTimeout(watchdogTimer);
      watchdogTimer = 0;
    }
  });

  window.addEventListener('pagereveal', function (event) {
    var vt = event && event.viewTransition ? event.viewTransition : null;
    var revealStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
    var navType = getNavType();

    if (navType === 'traverse') {
      skipSilently(vt);
      clearWipe();
      return;
    }
    if (root.dataset.bloodWipe === 'in' && vt) {
      if (vt.types && typeof vt.types.add === 'function') {
        vt.types.add('blood-in');
      }
      window.__oshBloodVT = vt;
      window.__oshBloodVTStart = revealStart;
      window.dispatchEvent(new CustomEvent('osh:blood-vt-ready'));
      watchdogTimer = window.setTimeout(function () {
        watchdogTimer = 0;
        if (!window.__oshBloodRainActive) {
          skipSilently(vt);
          clearWipe();
        }
      }, 1100);
      return;
    }
    skipSilently(vt);
    if (root.dataset.bloodWipe) {
      clearWipe();
    }
  });

  window.addEventListener('pageswap', function (event) {
    var vt = event && event.viewTransition ? event.viewTransition : null;
    var armed = Boolean(window['__oshBloodExitArmed']);
    window['__oshBloodExitArmed'] = false;
    if (armed) {
      var act = event && event.activation ? event.activation : null;
      var navType = act && typeof act.navigationType === 'string' ? act.navigationType : '';
      var isHome = true;
      if (act && act.entry && typeof act.entry.url === 'string' && act.entry.url.length > 0) {
        try {
          var targetUrl = new URL(act.entry.url, window.location.href);
          var pathname = targetUrl.pathname.replace(/\/$/, '') || '/';
          isHome = pathname === '/';
        } catch (err) {
          isHome = false;
        }
      }
      if (navType !== 'traverse' && isHome) {
        return;
      }
    }
    skipSilently(vt);
  });

  window.addEventListener('pagehide', function () {
    clearWipe();
  });
})();
