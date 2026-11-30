/* VEIL, reveal homepage: drop clock, email forms, slow in-page jumps, the (empty) bag.
   Classic script, no build step, works from file://. Loads after config.js, boot.js, page.js, waitlist.js, stage.js. */
(function () {
  'use strict';
  var C = window.VEIL_CONFIG || {};
  var d = document, h = d.documentElement;
  var Q = new URLSearchParams(location.search);
  var VEIL = window.VEIL = window.VEIL || {};
  var LIVE = window.VEIL_PHASE === 'live';
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }

  /* ------------------------------------------------------------------ drop clock (the same countdown as the approved hero) */
  VEIL.dropAt = function () {
    if (Q.has('drop')) { var p = Q.get('drop'); sset('veil_drop', !p || p === 'null' || p === 'soon' ? 'null' : p); }
    var s = sget('veil_drop');
    var raw = s !== null ? (s === 'null' ? null : s) : C.dropAt;
    if (!raw) return null;
    var t = new Date(raw);
    return isNaN(t.getTime()) ? null : t;
  };
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function initClock() {
    var full = $$('[data-countdown]');
    if (!full.length || LIVE) return;
    var t = VEIL.dropAt();
    if (!t) { full.forEach(function (el) { el.innerHTML = '<span class="cd-date">Wednesday<br>the 9th</span>'; el.setAttribute('aria-label', 'Dropping Wednesday the 9th'); }); return; }
    full.forEach(function (el) {
      el.innerHTML = ['Days', 'Hrs', 'Min', 'Sec'].map(function (l) { return '<span class="cd-u"><b>00</b><i>' + l + '</i></span>'; }).join('');
      el.setAttribute('role', 'timer');
    });
    (function tick() {
      var ms = t.getTime() - Date.now();
      if (ms <= 0) { full.forEach(function (el) { el.innerHTML = '<span class="cd-date">Live now</span>'; }); return; }
      var s = Math.floor(ms / 1000);
      var v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60];
      full.forEach(function (el) {
        var b = el.getElementsByTagName('b');
        for (var i = 0; i < 4; i++) { var x = pad(v[i]); if (b[i].textContent !== x) b[i].textContent = x; }
        el.setAttribute('aria-label', v[0] + ' days ' + v[1] + ' hours ' + v[2] + ' minutes until the drop');
      });
      setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    })();
  }

  /* ------------------------------------------------------------------ in-page jumps: slow and controlled, never a snap */
  function initJumps() {
    d.addEventListener('click', function (e) {
      var j = e.target.closest && e.target.closest('[data-jump]');
      if (!j) return;
      e.preventDefault();
      VEIL.scrollTo(j.getAttribute('data-jump') === 'top' ? 0 : VEIL.jeansY());
    });
  }

  /* ------------------------------------------------------------------ bag: nothing to buy on the homepage yet, so it is an honest empty sheet */
  var openEl = null, scrim = null, lastFocus = null;
  function openSheet(el) {
    if (!el || openEl === el) return;
    lastFocus = d.activeElement; openEl = el; el.hidden = false; scrim.hidden = false; void el.offsetWidth;
    el.classList.add('is-open'); scrim.classList.add('is-open'); h.classList.add('sheet-open');
    setTimeout(function () { try { el.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  function closeSheet() {
    var el = openEl; if (!el) return; openEl = null;
    el.classList.remove('is-open'); scrim.classList.remove('is-open'); h.classList.remove('sheet-open');
    setTimeout(function () { if (openEl !== el) el.hidden = true; if (!openEl) scrim.hidden = true; }, 420);
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  function initBag() {
    var w = d.createElement('div');
    w.innerHTML = '<div class="scrim" data-close hidden></div>' +
      '<aside class="sheet" id="bag" role="dialog" aria-modal="true" aria-labelledby="bag-t" tabindex="-1" hidden>' +
        '<div class="sheet-head"><span id="bag-t">Bag (<span data-bag-count>0</span>)</span><button type="button" data-close>Close</button></div>' +
        '<div class="sheet-body"><p class="bag-empty">Your bag is empty<br><a class="lnk" href="' + esc(window.VEIL_SHOP || '#') + '">View the jeans</a></p></div>' +
      '</aside>';
    while (w.firstChild) d.body.appendChild(w.firstChild);
    scrim = $('.scrim');
    d.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('[data-bag-open]')) { e.preventDefault(); openSheet($('#bag')); return; }
      if (t.closest('[data-close]') && openEl) closeSheet();
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openEl) closeSheet(); });
  }

  function boot() {
    if (window.VEIL_renderWaitlists) window.VEIL_renderWaitlists();
    initClock();
    initJumps();
    initBag();
    if (Q.get('bag') === 'open') setTimeout(function () { openSheet($('#bag')); }, 60);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})();
