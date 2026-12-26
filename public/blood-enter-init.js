(function () {
  var root = document.documentElement;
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

  if (raw && !reduced && 'onpagereveal' in window) {
    var payload = null;
    try {
      payload = JSON.parse(raw);
    } catch (err) {
      payload = null;
    }
    if (
      payload &&
      typeof payload.ts === 'number' &&
      Date.now() - payload.ts < 4000
    ) {
      var clickX = typeof payload.clickX === 'number' ? payload.clickX : 0;
      var originY = typeof payload.originY === 'number' ? payload.originY : 0;
      root.dataset.bloodWipe = 'in';
      root.dataset.bloodClickX = String(clickX);
      root.dataset.bloodOriginY = String(originY);
      root.style.setProperty('--blood-clip', 'polygon(0 0, 100% 0, 100% 0%, 0 0%)');
    }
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

  window.addEventListener('pagereveal', function (event) {
    var vt = event && event.viewTransition ? event.viewTransition : null;
    if (root.dataset.bloodWipe === 'in' && vt) {
      window.__oshBloodVT = vt;
      window.dispatchEvent(new CustomEvent('osh:blood-vt-ready'));
      return;
    }
    skipSilently(vt);
    if (root.dataset.bloodWipe) {
      delete root.dataset.bloodWipe;
      delete root.dataset.bloodClickX;
      delete root.dataset.bloodOriginY;
      root.style.removeProperty('--blood-clip');
    }
  });

  window.addEventListener('pageswap', function (event) {
    var vt = event && event.viewTransition ? event.viewTransition : null;
    skipSilently(vt);
  });
})();
