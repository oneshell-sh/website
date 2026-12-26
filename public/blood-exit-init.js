(function () {
  var root = document.documentElement;
  var watchdogTimer = 0;

  function clearReturn() {
    if (watchdogTimer) {
      window.clearTimeout(watchdogTimer);
      watchdogTimer = 0;
    }
    delete root.dataset.bloodReturn;
    delete root.dataset.bloodReturnClickX;
    root.style.removeProperty('--blood-return-clip');
    delete window.__oshReturnVT;
    delete window.__oshReturnVTStart;
    delete window.__oshReturnActive;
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
    raw = sessionStorage.getItem('osh-blood-exit');
    if (raw !== null) {
      sessionStorage.removeItem('osh-blood-exit');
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
    root.dataset.bloodReturn = 'out';
    root.dataset.bloodReturnClickX = String(clickX);
    root.style.setProperty('--blood-return-clip', 'inset(0 0 0 0)');
    if (document.head) {
      var expectLink = document.createElement('link');
      expectLink.rel = 'expect';
      expectLink.href = '#install';
      expectLink.setAttribute('blocking', 'render');
      document.head.appendChild(expectLink);
    }
  }

  window.addEventListener('osh:blood-return-start', function () {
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
      clearReturn();
      return;
    }
    if (root.dataset.bloodReturn === 'out' && vt) {
      if (vt.types && typeof vt.types.add === 'function') {
        vt.types.add('blood-out');
      }
      window.__oshReturnVT = vt;
      window.__oshReturnVTStart = revealStart;
      window.dispatchEvent(new CustomEvent('osh:blood-return-ready'));
      watchdogTimer = window.setTimeout(function () {
        watchdogTimer = 0;
        if (!window.__oshReturnActive) {
          skipSilently(vt);
          clearReturn();
        }
      }, 1100);
      return;
    }
    skipSilently(vt);
    if (root.dataset.bloodReturn) {
      clearReturn();
    }
  });

  window.addEventListener('pagehide', function () {
    clearReturn();
  });
})();
