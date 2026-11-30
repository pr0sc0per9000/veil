/* VEIL, Version B: SIMPLE. Everything a press does: the countdown and the drop switch, the gallery, the sizes and the buy button,
   the bag (kept in this browser), the two drawers, the fold-outs, the soft fade between pages.
   Classic script, no build step, works from file://. Loads after config.js, boot.js, site.js, waitlist.js.
   Nothing here runs a loop. The only timer that repeats is the countdown, once a second, until the drop. No scroll listeners. */
(function () {
  'use strict';
  var C = window.VEIL_CONFIG || {}, d = document, h = d.documentElement;
  var VEIL = window.VEIL = window.VEIL || {};
  var reduced = h.classList.contains('reduced');
  var Q; try { Q = new URLSearchParams(location.search); } catch (e) { Q = { get: function () { return null; } }; }
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return (C.currency || '$') + n; }
  function sizeLabel(s) { return String(s).replace('x', ' × '); }
  function live() { return h.classList.contains('is-live'); }

  /* ================================================================ THE DROP: the countdown in the bar, and the switch at zero (no reload) */
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function initDrop() {
    var t = window.VEIL_DROP;
    if (!t || live()) return;
    var els = $$('[data-countdown]');
    (function tick() {
      var ms = t.getTime() - Date.now();
      if (ms <= 0) { goLive(); return; }
      var s = Math.ceil(ms / 1000);
      var txt = Math.floor(s / 86400) + 'd ' + pad(Math.floor(s % 86400 / 3600)) + 'h ' + pad(Math.floor(s % 3600 / 60)) + 'm ' + pad(s % 60) + 's';
      els.forEach(function (el) { if (el.textContent !== txt) el.textContent = txt; });
      setTimeout(tick, (ms % 1000 || 1000) + 5);   // the next whole second
    })();
  }
  function goLive() {
    h.classList.add('is-live');
    $$('[data-product]').forEach(function (p) { if (p._relabel) p._relabel(); });
    renderBag();
  }

  /* ================================================================ THE GALLERY: thumbnails, swipe, arrow keys. A plain crossfade:
     the new photo fades in OVER the one showing (which stays at full strength underneath), so nothing ever dips or darkens. */
  function initGallery(root) {
    var main = $('[data-gal-main]', root), slides = $$('.gal-slide', root), thumbs = $$('.gal-thumb', root);
    if (!main || !slides.length) return;
    var idx = 0, n = slides.length;
    function go(i) {
      i = (i + n) % n;
      if (i === idx) return;
      var prev = slides[idx], next = slides[i];
      slides.forEach(function (s) { s.classList.remove('is-prev'); });
      prev.classList.remove('is-on'); prev.classList.add('is-prev'); prev.setAttribute('aria-hidden', 'true');
      next.classList.add('is-on'); next.removeAttribute('aria-hidden');
      var clear = function () { prev.classList.remove('is-prev'); };
      if (reduced) clear(); else setTimeout(function () { if (!prev.classList.contains('is-on')) clear(); }, 420);
      thumbs.forEach(function (t, k) { t.classList.toggle('is-on', k === i); if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
      idx = i;
    }
    root._go = go;
    // once the page has loaded, fetch the other photos too, so a press on a thumbnail never fades in onto an empty box
    var warm = function () { $$('.gal-slide img', root).forEach(function (im) { im.loading = 'eager'; }); };
    if (d.readyState === 'complete') warm(); else window.addEventListener('load', warm);
    thumbs.forEach(function (t) { t.addEventListener('click', function () { go(parseInt(t.getAttribute('data-to'), 10)); }); });
    main.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); } else if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
    });
    // a sideways swipe on the big photo (a finger only: the page still scrolls up and down as normal)
    var x0 = null, y0 = 0;
    main.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { x0 = e.clientX; y0 = e.clientY; } });
    main.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) go(idx + (dx < 0 ? 1 : -1));
    });
    main.addEventListener('pointercancel', function () { x0 = null; });
  }

  /* ================================================================ SIZES AND THE BUY BUTTON
     No size yet: the button reads "Choose a size" (and a press gives the sizes a small shake). Size picked: "Pre-order" before the
     drop, "Add to bag" after it. */
  function initProduct(root) {
    var sizes = $('[data-sizes]', root), row = $('.sz-row', root), btn = $('[data-add]', root), lab = $('[data-add-label]', root), msg = $('[data-add-msg]', root);
    if (!sizes || !btn) return;
    var szs = $$('.sz', root), size = null, t1 = 0;
    function relabel() { lab.textContent = !size ? 'Choose a size' : live() ? 'Add to bag' : 'Pre-order'; }
    root._relabel = relabel;
    szs.forEach(function (b) {
      b.addEventListener('click', function () {
        szs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        size = b.getAttribute('data-size');
        sizes.classList.remove('need');
        relabel();
      });
    });
    btn.addEventListener('click', function () {
      if (!size) {
        sizes.classList.add('need'); row.classList.remove('nudge'); void row.offsetWidth; row.classList.add('nudge');
        clearTimeout(t1); t1 = setTimeout(function () { row.classList.remove('nudge'); }, 520);
        if (msg) msg.textContent = 'Choose a size';
        return;
      }
      addToBag(size);
      if (msg) msg.textContent = 'Added to bag';
    });
    relabel();
    // for looking at it: ?size=32x32 picks a size as the page opens
    var pre = Q.get('size');
    if (pre) szs.forEach(function (b) { if (b.getAttribute('data-size') === pre) b.click(); });
  }

  /* ================================================================ THE BAG: a drawer from the right. Kept in this browser (localStorage). */
  var KEY = C.bagKey || 'veil_pick_simple_bag', bag = [];
  function load() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || '[]');
      bag = Array.isArray(a) ? a.filter(function (l) { return l && (C.sizes || []).indexOf(l.size) >= 0 && l.qty > 0; }).map(function (l) { return { size: l.size, qty: Math.min(9, Math.floor(l.qty)) }; }) : [];
    } catch (e) { bag = []; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch (e) {} }
  function addToBag(size) {
    var line = null;
    bag.forEach(function (l) { if (l.size === size) line = l; });
    if (line) line.qty = Math.min(9, line.qty + 1); else bag.push({ size: size, qty: 1 });
    save(); renderBag(); open($('#bag'));
  }
  function renderBag() {
    var n = 0, total = 0, price = +C.price || 0;
    bag.forEach(function (l) { n += l.qty; total += l.qty * price; });
    $$('[data-bag-count]').forEach(function (el) { el.textContent = n; el.hidden = !n; });
    $$('[data-bag-open]').forEach(function (el) { el.setAttribute('aria-label', 'Bag, ' + n + (n === 1 ? ' item' : ' items')); });
    var body = $('[data-bag-body]'), foot = $('[data-bag-foot]');
    if (!body) return;
    var m = $('[data-checkout-msg]'); if (m) m.textContent = '';
    if (!n) {
      body.innerHTML = '<div class="bag-empty"><p>Your bag is empty</p><a class="btn btn--ghost" href="product.html">Shop the jeans</a></div>';
      foot.hidden = true; return;
    }
    var tag = live() ? '' : '<span class="bag-tag">Pre-order</span>';
    body.innerHTML = '<ul class="bag-list">' + bag.map(function (l, i) {
      return '<li class="bag-item">' +
        '<a class="bag-th" href="product.html" tabindex="-1" aria-hidden="true"><picture><source type="image/avif" srcset="media/flat-front-th.avif"><img src="media/flat-front-th.webp" alt="" width="240" height="300"></picture></a>' +
        '<div class="bag-info">' +
          '<p class="bag-name">' + esc(C.productName) + '</p>' +
          '<p class="bag-meta">Size ' + esc(sizeLabel(l.size)) + tag + '</p>' +
          '<div class="bag-ctl">' +
            '<div class="qty" role="group" aria-label="Quantity">' +
              '<button type="button" data-dec="' + i + '" aria-label="One fewer"' + (l.qty <= 1 ? ' disabled' : '') + '>&minus;</button>' +
              '<span aria-live="polite">' + l.qty + '</span>' +
              '<button type="button" data-inc="' + i + '" aria-label="One more"' + (l.qty >= 9 ? ' disabled' : '') + '>+</button>' +
            '</div>' +
            '<button type="button" class="bag-rm" data-rm="' + i + '">Remove</button>' +
          '</div>' +
        '</div>' +
        '<p class="bag-price">' + esc(money(l.qty * price)) + '</p>' +
      '</li>';
    }).join('') + '</ul>';
    $('[data-bag-total]').textContent = money(total);
    foot.hidden = false;
  }

  /* ================================================================ THE DRAWERS (bag from the right, menu from the left) */
  var openEl = null, scrim = null, lastFocus = null;
  function open(el) {
    if (!el) return;
    if (openEl && openEl !== el) close(true);
    if (openEl === el) return;
    lastFocus = d.activeElement; openEl = el; el.hidden = false; scrim.hidden = false; void el.offsetWidth;
    el.classList.add('is-open'); h.classList.add('drawer-open');
    if (el.id === 'menu') $$('[data-menu-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    setTimeout(function () { try { el.focus({ preventScroll: true }); } catch (e) {} }, 40);
  }
  function close(instant) {
    var el = openEl; if (!el) return; openEl = null;
    el.classList.remove('is-open'); h.classList.remove('drawer-open');
    if (el.id === 'menu') $$('[data-menu-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    var hide = function () { if (openEl !== el) el.hidden = true; if (!openEl) scrim.hidden = true; };
    if (instant || reduced) hide(); else setTimeout(hide, 420);
    if (!instant && lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  function initDrawers() {
    scrim = $('.scrim');
    d.addEventListener('click', function (e) {
      var t = e.target; if (!t.closest) return;
      if (t.closest('[data-bag-open]')) { e.preventDefault(); open($('#bag')); return; }
      if (t.closest('[data-menu-open]')) { e.preventDefault(); open($('#menu')); return; }
      var b;
      if ((b = t.closest('[data-inc]'))) { var li = bag[+b.getAttribute('data-inc')]; if (li) { li.qty = Math.min(9, li.qty + 1); save(); renderBag(); focusSame('data-inc', b); } return; }
      if ((b = t.closest('[data-dec]'))) { var ld = bag[+b.getAttribute('data-dec')]; if (ld && ld.qty > 1) { ld.qty -= 1; save(); renderBag(); focusSame('data-dec', b); } return; }
      if ((b = t.closest('[data-rm]'))) { bag.splice(+b.getAttribute('data-rm'), 1); save(); renderBag(); try { $('#bag').focus({ preventScroll: true }); } catch (x) {} return; }
      if (t.closest('[data-checkout]')) { var m = $('[data-checkout-msg]'); if (m) m.textContent = 'Checkout is not open yet.'; return; }
      if (t.closest('[data-close]') && openEl) { close(); return; }
    });
    d.addEventListener('keydown', function (e) {
      if (!openEl) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') {   // keep the keyboard inside the open drawer
        var f = $$('a[href], button:not([disabled]), input, [tabindex="0"]', openEl).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        if (e.shiftKey && (d.activeElement === f[0] || d.activeElement === openEl)) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && d.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    // the bag changed in another tab: show the same bag here
    window.addEventListener('storage', function (e) { if (e.key === KEY) { load(); renderBag(); } });
    // the menu is for phones: if the window grows past it while it is open, put it away
    if (window.matchMedia) { var mq = matchMedia('(min-width: 990px)'), f2 = function () { if (mq.matches && openEl && openEl.id === 'menu') close(true); }; if (mq.addEventListener) mq.addEventListener('change', f2); }
  }
  function focusSame(attr, b) { var x = $('[' + attr + '="' + b.getAttribute(attr) + '"]'); if (x && !x.disabled) try { x.focus({ preventScroll: true }); } catch (e) {} }

  /* ================================================================ FOLD-OUTS (product.html), and "Size guide" opens its fold-out */
  function setFold(f, on) { f.classList.toggle('is-open', on); $('.fold-h', f).setAttribute('aria-expanded', on ? 'true' : 'false'); }
  function initFolds() {
    $$('.fold').forEach(function (f) { $('.fold-h', f).addEventListener('click', function () { setFold(f, !f.classList.contains('is-open')); }); });
    var g = $('[data-size-guide]'), sg = $('#size-guide');
    if (g && sg) g.addEventListener('click', function (e) {
      e.preventDefault(); setFold(sg, true);
      setTimeout(function () { sg.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }); }, reduced ? 0 : 380);
    });
    if (Q.get('fold') === 'all') $$('.fold').forEach(function (f) { setFold(f, true); });   // for looking at them
  }

  /* ================================================================ THE SOFT FADE BETWEEN PAGES: a link to another page of this site fades
     the page out (0.18 s), and the next page fades in (0.26 s, boot.js + site.css). Never on the first page of a visit. */
  function initFade() {
    if (reduced) return;
    d.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target || a.hasAttribute('download')) return;
      var href = a.getAttribute('href');
      if (!/^[a-z-]+\.html(\?[^#]*)?$/i.test(href)) return;   // only this site's own pages
      e.preventDefault();
      try { sessionStorage.setItem('veil_ps_nav', '1'); } catch (x) {}
      if (openEl) close(true);
      h.classList.add('leave');
      setTimeout(function () { location.href = href; }, 180);
    });
    // brought back by the Back button: show the page again
    window.addEventListener('pageshow', function (e) { if (e.persisted) h.classList.remove('leave', 'arrive'); });
    // the fade-in is over: take the class off, so nothing is left running on the page
    if (h.classList.contains('arrive')) {
      d.body.addEventListener('animationend', function f(e) { if (e.target === d.body) { h.classList.remove('arrive'); d.body.removeEventListener('animationend', f); } });
      setTimeout(function () { h.classList.remove('arrive'); }, 900);
    }
  }

  function boot() {
    load();
    initDrawers();
    renderBag();
    $$('[data-product]').forEach(function (p) { initGallery(p); initProduct(p); });
    initFolds();
    initFade();
    initDrop();
    // for looking at them: ?bag=open  ?menu=open
    if (Q.get('bag') === 'open') open($('#bag'));
    if (Q.get('menu') === 'open') open($('#menu'));
    VEIL.addToBag = addToBag; VEIL.openDrawer = function (id) { open($('#' + id)); }; VEIL.closeDrawer = close;
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})();
