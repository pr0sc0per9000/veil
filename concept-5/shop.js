/* VEIL, THE PICK, A: CREATIVE. The small behaviours: the drop clock and the switch at the drop, the glide down to the jeans, the size row
   and the button (pre-order before the drop), the bag. Classic script, no build step, works from file://.
   Nothing here animates the page and nothing here listens to the scroll. The only motion it starts is the glide (one press, it ends). */
(function () {
  'use strict';
  var C = window.VEIL_CONFIG || {};
  var d = document, h = d.documentElement;
  var VEIL = window.VEIL = window.VEIL || {};
  var Q; try { Q = new URLSearchParams(location.search); } catch (e) { Q = { get: function () { return null; } }; }
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return (C.currency || '$') + n; }
  function sizeLabel(s) { return String(s).replace('x', ' × '); }
  function pad(n) { return n < 10 ? '0' + n : String(n); }

  VEIL.dropAt = function () { return window.VEIL_DROP || null; };   // worked out once, in boot.js (waitlist.js reads it)
  function dropped() { return h.classList.contains('dropped'); }

  /* ------------------------------------------------------------------ THE DROP CLOCK (the approved hero's countdown).
     At zero it shows 00 00 00 00 for a moment, then the page switches on the spot: no reload, no other page. */
  function initClock() {
    var full = $$('[data-countdown]');
    if (!full.length) return;
    var t = VEIL.dropAt();
    if (!t) { full.forEach(function (el) { el.innerHTML = '<span class="cd-date">Wednesday<br>the 9th</span>'; el.setAttribute('aria-label', 'Dropping Wednesday the 9th'); }); return; }
    full.forEach(function (el) {
      el.innerHTML = ['Days', 'Hrs', 'Min', 'Sec'].map(function (l) { return '<span class="cd-u"><b>00</b><i>' + l + '</i></span>'; }).join('');
      el.setAttribute('role', 'timer');
    });
    if (dropped()) return;
    (function tick() {
      var ms = t.getTime() - Date.now();
      if (ms <= 0) {
        full.forEach(function (el) { var b = el.getElementsByTagName('b'); for (var i = 0; i < b.length; i++) b[i].textContent = '00'; });
        setTimeout(drop, 700);
        return;
      }
      // the figures are only written while the hero is on screen (nothing is redrawn for a clock nobody can see)
      if (!h.classList.contains('hero-off')) {
        var s = Math.ceil(ms / 1000);   // it reads 00 00 00 00 at the very moment of the drop, not a second early
        var v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60];
        full.forEach(function (el) {
          var b = el.getElementsByTagName('b');
          for (var i = 0; i < 4; i++) { var x = pad(v[i]); if (b[i].textContent !== x) b[i].textContent = x; }
          el.setAttribute('aria-label', v[0] + ' days ' + v[1] + ' hours ' + v[2] + ' minutes until the drop');
        });
      }
      setTimeout(tick, (ms % 1000 || 1000) + 5);   // the next whole second before the drop
    })();
  }
  // THE DROP, on this page: the hero's countdown and drop email give way to "Shop now" (pick.css html.dropped), the header link reads
  // "Shop", the button reads "Add to bag", the pre-order line goes, and the bag loses its Pre-order tags.
  function drop() {
    if (dropped()) return;
    h.classList.add('dropped');
    $$('[data-go-label]').forEach(function (el) { el.textContent = 'Shop'; });
    relabel();
    renderBag();
    say('The drop is here.');
  }

  /* ------------------------------------------------------------------ THE GLIDE: "Pre-order" / "Shop now" take you down to the jeans.
     One calm move on a clock; any wheel, touch or key stops it. It ends, so nothing keeps running. */
  var glide = 0;
  function stopGlide() { if (glide) { cancelAnimationFrame(glide); glide = 0; } }
  function glideTo(y) {
    stopGlide();
    var max = Math.max(0, d.documentElement.scrollHeight - window.innerHeight);
    y = Math.max(0, Math.min(max, Math.round(y)));
    var y0 = window.pageYOffset, dist = y - y0;
    if (reduced || Math.abs(dist) < 4) { window.scrollTo(0, y); return; }
    var ms = Math.min(1900, 700 + 700 * Math.abs(dist) / window.innerHeight), t0 = performance.now();
    (function step(now) {
      var x = Math.min(1, Math.max(0, (now - t0) / ms)), e = 0.5 - 0.5 * Math.cos(Math.PI * x);
      window.scrollTo(0, y0 + dist * e);
      glide = x < 1 ? requestAnimationFrame(step) : 0;
    })(t0);
  }
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, stopGlide, { passive: true }); });
  VEIL.glideToShop = function () { var p = $('[data-poster]'); if (p) glideTo(p.getBoundingClientRect().top + window.pageYOffset); };

  /* ------------------------------------------------------------------ THE STORE: one row of sizes, one button.
     No size yet: "Choose a size". Size chosen: "Pre-order" before the drop, "Add to bag" after. */
  VEIL.size = null;
  var addBtn = null, addLabel = null, sizesEl = null, msgEl = null, labelTimer = 0;
  function label() { return !VEIL.size ? 'Choose a size' : dropped() ? 'Add to bag' : 'Pre-order'; }
  function relabel(text, ms) {
    if (!addLabel) return;
    clearTimeout(labelTimer); addLabel.textContent = text || label();
    if (ms) labelTimer = setTimeout(function () { addLabel.textContent = label(); }, ms);
  }
  function say(text) { if (msgEl) { msgEl.textContent = ''; setTimeout(function () { msgEl.textContent = text; }, 30); } }
  function initStore() {
    sizesEl = $('[data-sizes]'); addBtn = $('[data-add]'); msgEl = $('[data-store-msg]');
    if (!sizesEl || !addBtn) return;
    addLabel = $('[data-add-label]', addBtn);
    var szBtns = $$('.sz', sizesEl);
    szBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        szBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        VEIL.size = b.getAttribute('data-size');
        sizesEl.classList.remove('need');
        relabel();
      });
    });
    addBtn.addEventListener('click', function () {
      if (!VEIL.size) {
        // no size chosen: the size row lights up and gives one short shake. No alert box.
        sizesEl.classList.add('need'); sizesEl.classList.remove('nudge'); void sizesEl.offsetWidth; sizesEl.classList.add('nudge');
        setTimeout(function () { sizesEl.classList.remove('nudge'); }, 520);
        say('Choose a size first.');
        return;
      }
      addToBag(VEIL.size);
    });
    relabel();
    if (Q.get('size')) { var pre = szBtns.filter(function (b) { return b.getAttribute('data-size') === Q.get('size'); })[0]; if (pre) pre.click(); }   // ?size=32x32 (for looking at it)
  }

  /* ------------------------------------------------------------------ THE BAG: a drawer from the right. One line per size, with quantity,
     Remove, the subtotal and Checkout. It is kept in this browser (config.js bagKey), so it survives a reload.
     CHECKOUT DOES NOTHING YET: no payment exists behind this page. It takes no money and pretends to take none. */
  var KEY = C.bagKey || 'veil_pick_creative_bag', MAX_QTY = 9;
  var bag = [], openEl = null, scrim = null, lastFocus = null;
  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || '[]'), ok = C.sizes || [];
      bag = (Array.isArray(raw) ? raw : []).filter(function (it) { return it && ok.indexOf(it.size) >= 0; })
        .map(function (it) { return { size: it.size, qty: Math.max(1, Math.min(MAX_QTY, parseInt(it.qty, 10) || 1)) }; });
    } catch (e) { bag = []; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch (e) {} }
  function bagCount() { return bag.reduce(function (n, it) { return n + it.qty; }, 0); }
  function renderBag() {
    var body = $('#bag .sheet-body'), foot = $('#bag .sheet-foot'), n = bagCount();
    $$('[data-bag-count]').forEach(function (el) { el.textContent = n; });
    if (!body) return;
    if (!n) { body.innerHTML = '<p class="bag-empty">Your bag is empty</p>'; foot.hidden = true; return; }
    var price = +C.price || 0, total = 0, pre = !dropped();
    body.innerHTML = '<ul class="bag-list">' + bag.map(function (it, i) {
      total += price * it.qty;
      return '<li class="bag-item">' +
        '<img src="media/p1-front-th.webp" alt="" width="200" height="250">' +
        '<div>' +
          '<p class="bag-name">' + esc(C.productName) + '</p>' +
          '<p class="bag-meta"><span>Size ' + esc(sizeLabel(it.size)) + '</span>' + (pre ? '<span class="bag-tag">Pre-order</span>' : '') + '</p>' +
          '<div class="bag-qty" role="group" aria-label="Quantity">' +
            '<button type="button" data-dec="' + i + '" aria-label="One fewer"' + (it.qty <= 1 ? ' disabled' : '') + '>&minus;</button>' +
            '<output aria-live="polite">' + it.qty + '</output>' +
            '<button type="button" data-inc="' + i + '" aria-label="One more"' + (it.qty >= MAX_QTY ? ' disabled' : '') + '>+</button>' +
          '</div>' +
        '</div>' +
        '<div class="bag-side"><p class="bag-price">' + esc(money(price * it.qty)) + '</p><button type="button" class="bag-rm" data-rm="' + i + '">Remove</button></div>' +
      '</li>';
    }).join('') + '</ul>';
    foot.hidden = false;
    $('[data-subtotal]', foot).textContent = money(total);
  }
  function addToBag(size) {
    var line = bag.filter(function (it) { return it.size === size; })[0];
    if (line) line.qty = Math.min(MAX_QTY, line.qty + 1); else bag.push({ size: size, qty: 1 });
    save(); renderBag();
    openSheet($('#bag'));
  }
  function openSheet(el) {
    if (!el || openEl === el) return;
    lastFocus = d.activeElement; openEl = el; el.hidden = false; scrim.hidden = false; void el.offsetWidth;
    el.classList.add('is-open'); h.classList.add('sheet-open');
    var note = $('[data-checkout-note]', el); if (note) note.textContent = '';
    setTimeout(function () { try { el.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  function closeSheet() {
    var el = openEl; if (!el) return; openEl = null;
    el.classList.remove('is-open'); h.classList.remove('sheet-open');
    setTimeout(function () { if (openEl !== el) el.hidden = true; if (!openEl) scrim.hidden = true; }, 470);
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  function initBag() {
    var w = d.createElement('div');
    w.innerHTML = '<div class="scrim" data-close hidden></div>' +
      '<aside class="sheet" id="bag" role="dialog" aria-modal="true" aria-labelledby="bag-t" tabindex="-1" hidden>' +
        '<div class="sheet-head"><span id="bag-t">Bag (<span data-bag-count>0</span>)</span><button type="button" data-close>Close</button></div>' +
        '<div class="sheet-body"></div>' +
        '<div class="sheet-foot" hidden>' +
          '<p class="bag-total"><span>Subtotal</span><b data-subtotal></b></p>' +
          /* CHECKOUT DOES NOTHING YET. No payment provider exists and no order can be placed. Wire it to the real checkout when one exists. */
          '<button type="button" class="btn" data-checkout>Checkout</button>' +
          '<p class="bag-note" role="status" aria-live="polite" data-checkout-note></p>' +
        '</div>' +
      '</aside>';
    while (w.firstChild) d.body.appendChild(w.firstChild);
    scrim = $('.scrim');
    load(); renderBag();
    d.addEventListener('click', function (e) {
      var t = e.target;
      if (!t.closest) return;
      var g = t.closest('[data-glide]');
      if (g) { e.preventDefault(); VEIL.glideToShop(); return; }
      if (t.closest('[data-bag-open]')) { e.preventDefault(); openSheet($('#bag')); return; }
      var rm = t.closest('[data-rm]'), inc = t.closest('[data-inc]'), dec = t.closest('[data-dec]');
      if (rm) { bag.splice(+rm.getAttribute('data-rm'), 1); save(); renderBag(); try { $('#bag').focus({ preventScroll: true }); } catch (x) {} return; }
      if (inc || dec) {
        var it = bag[+(inc || dec).getAttribute(inc ? 'data-inc' : 'data-dec')];
        if (it) { it.qty = Math.max(1, Math.min(MAX_QTY, it.qty + (inc ? 1 : -1))); save(); renderBag(); }
        return;
      }
      if (t.closest('[data-checkout]')) { var note = $('[data-checkout-note]'); if (note) note.textContent = C.checkoutNote || ''; return; }
      if (t.closest('[data-close]') && openEl) closeSheet();
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openEl) closeSheet(); });
    // the bag was changed in another tab of this site: follow it
    window.addEventListener('storage', function (e) { if (e.key === KEY) { load(); renderBag(); } });
  }

  function boot() {
    if (window.VEIL_renderWaitlists) window.VEIL_renderWaitlists();
    initBag(); initStore(); initClock();
    if (Q.get('bag') === 'open') setTimeout(function () { if (VEIL.size) addToBag(VEIL.size); else openSheet($('#bag')); }, 60);   // ?size=32x32&bag=open (for looking at it)
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})();
