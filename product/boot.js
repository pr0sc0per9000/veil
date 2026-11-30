/* Runs in <head>, before first paint: the product name, the phase and which homepage "Back" returns to. Needs config.js first. */
(function (h, C) {
  var phase = C.phase === 'live' ? 'live' : 'countdown';
  var homes = C.homes || {};
  var from = C.defaultHome || 'gothic';
  try {
    var q = new URLSearchParams(location.search);
    if (q.has('phase')) phase = q.get('phase') === 'live' ? 'live' : 'countdown';
    var f = (q.get('from') || '').toLowerCase();
    if (Object.prototype.hasOwnProperty.call(homes, f)) from = f;      // only the three known homepages, nothing else
  } catch (e) {}
  h.classList.remove('phase-countdown', 'phase-live');
  h.classList.add('js', 'phase-' + phase);
  window.VEIL_PHASE = phase;
  window.VEIL_FROM = from;
  window.VEIL_HOME = homes[from] || '../index.html';
  // carried between this page and privacy.html so "Back" keeps pointing at the right homepage
  window.VEIL_QUERY = '?from=' + from + (phase === 'live' ? '&phase=live' : '');

  // the product name comes from config.js (productName) and nowhere else
  var name = String(C.productName || 'VEIL');
  window.VEIL_NAME = name;
  if (h.getAttribute('data-page') === 'product') document.title = name;
  // writes the name into every [data-product-name] parsed so far (called inline, right after the heading, so it never pops in)
  window.VEIL_fillName = function () {
    var els = document.querySelectorAll('[data-product-name]');
    for (var i = 0; i < els.length; i++) if (els[i].textContent !== name) els[i].textContent = name;
  };
})(document.documentElement, window.VEIL_CONFIG || {});
