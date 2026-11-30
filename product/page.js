/* VEIL product page: the name, Back link, photo gallery, sizes, the one button, fold-outs. Classic script, no libraries. */
(function () {
  'use strict';
  var d = document;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var VEIL = window.VEIL = window.VEIL || {};
  var live = window.VEIL_PHASE === 'live';
  var calm = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  if (window.VEIL_fillName) VEIL_fillName();   // the product name, from config.js (already done inline; this is the safety net)

  /* ---------------------------------------------------------------- Back and the logo: the homepage this visit came from */
  if (window.VEIL_HOME) $$('a[data-home]').forEach(function (a) { a.setAttribute('href', window.VEIL_HOME); });
  // links between this page and privacy.html carry ?from (and ?phase) along
  if (window.VEIL_QUERY) $$('a[data-keep]').forEach(function (a) { a.setAttribute('href', a.getAttribute('href').split('?')[0] + window.VEIL_QUERY); });

  /* ---------------------------------------------------------------- photos: arrows, thumbnails, swipe, arrow keys
     The strip is a native horizontal scroller with snap points, so a finger swipe just works.
     Arrows and thumbnails scroll it; the thumbnail underline follows wherever it comes to rest. */
  (function gallery() {
    var root = $('[data-gallery]');
    if (!root) return;
    var track = $('[data-track]', root), slides = $$('.gal-slide', track), thumbs = $$('.gal-thumb', root);
    var prev = $('[data-prev]', root), next = $('[data-next]', root);
    var n = slides.length, idx = 0, lockUntil = 0, raf = 0;

    function paint(i) {
      idx = i;
      thumbs.forEach(function (t, k) {
        t.classList.toggle('is-on', k === i);
        if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      });
      prev.disabled = i === 0;
      next.disabled = i === n - 1;
    }
    function nearest() { return Math.max(0, Math.min(n - 1, Math.round(track.scrollLeft / (track.clientWidth || 1)))); }
    function go(i, instant) {
      i = Math.max(0, Math.min(n - 1, i));
      paint(i);
      lockUntil = Date.now() + 1200;            // while it glides there, don't let the positions in between move the underline
      track.scrollTo({ left: i * track.clientWidth, behavior: instant || !calm ? 'auto' : 'smooth' });
    }
    VEIL.showPhoto = go;

    prev.addEventListener('click', function () { go(idx - 1); });
    next.addEventListener('click', function () { go(idx + 1); });
    // a thumbnail next door slides across; one further away simply changes (no rushing through the photos in between)
    thumbs.forEach(function (t, k) { t.addEventListener('click', function () { go(k, Math.abs(k - idx) > 1); }); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
    });
    track.addEventListener('scroll', function () {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        if (Date.now() < lockUntil) return;
        var i = nearest();
        if (i !== idx) paint(i);
      });
    }, { passive: true });
    track.addEventListener('scrollend', function () { lockUntil = 0; var i = nearest(); if (i !== idx) paint(i); });
    // a finger or a trackpad takes over at once
    ['touchstart', 'wheel'].forEach(function (ev) { track.addEventListener(ev, function () { lockUntil = 0; }, { passive: true }); });
    // the window changed size: stay on the same photo
    var w0 = track.clientWidth;
    window.addEventListener('resize', function () {
      if (track.clientWidth === w0) return;
      w0 = track.clientWidth;
      track.scrollTo({ left: idx * w0, behavior: 'auto' });
    });
    paint(0);
  })();

  /* ---------------------------------------------------------------- sizes */
  var sizes = $('[data-sizes]'), szMsg = $('[data-size-msg]');
  var szBtns = sizes ? $$('.sz', sizes) : [];
  VEIL.size = null;
  szBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      szBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      VEIL.size = b.getAttribute('data-size');
      sizes.classList.remove('need');
      szMsg.textContent = '';
    });
  });

  /* ---------------------------------------------------------------- fold-outs */
  function setFold(f, open) {
    f.classList.toggle('is-open', open);
    $('.fold-h', f).setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  $$('.fold').forEach(function (f) {
    $('.fold-h', f).addEventListener('click', function () { setFold(f, !f.classList.contains('is-open')); });
  });
  // "Size guide" opens the fit fold-out and brings it into view
  var guide = $('[data-size-guide]'), fit = $('#fit');
  if (guide && fit) guide.addEventListener('click', function (e) {
    e.preventDefault();
    setFold(fit, true);
    setTimeout(function () { fit.scrollIntoView({ block: 'nearest', behavior: calm ? 'smooth' : 'auto' }); }, calm ? 380 : 0);
  });

  /* ---------------------------------------------------------------- the one button
     Countdown: first press opens the email field and puts the cursor in it; the next press sends it (waitlist.js).
     Live: adds the chosen size to the bag (the bag itself is a count for now; checkout is not part of this page). */
  var form = $('[data-cta]');
  if (!form) return;
  var btn = $('[data-cta-btn]', form), msg = $('[data-cta-msg]', form), done = $('[data-cta-done]');
  var notifyLabel = $('.when-countdown', btn), addLabel = $('[data-add-label]', btn);
  var consent = $('.wl-consent', form);
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var bag = 0, addTimer = 0;

  function addToBag() {
    if (!VEIL.size) { sizes.classList.add('need'); szMsg.textContent = 'Choose a size'; return; }
    bag += 1;
    $$('[data-bag-count]').forEach(function (el) { el.textContent = bag; });
    addLabel.textContent = 'Added';
    clearTimeout(addTimer);
    addTimer = setTimeout(function () { addLabel.textContent = 'Add to bag'; }, 1600);
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (live) { addToBag(); return; }
    if (!form.classList.contains('is-open')) {
      form.classList.add('is-open');
      form.email.focus({ preventScroll: true });
      // once it has opened, make sure the field, the button and the consent line are all on screen
      setTimeout(function () {
        var r = form.getBoundingClientRect();
        if (r.bottom > window.innerHeight - 12 || r.top < 0) form.scrollIntoView({ block: 'nearest', behavior: calm ? 'smooth' : 'auto' });
      }, calm ? 400 : 0);
      return;
    }
    if (form.dataset.busy) return;
    var email = form.email.value.trim();
    msg.textContent = '';
    if (!EMAIL_RE.test(email)) { msg.textContent = 'Enter a valid email address.'; form.email.focus(); return; }
    if (!form.consent.checked) {
      msg.textContent = 'Tick the box so we can email you.';
      consent.classList.add('nudge');
      setTimeout(function () { consent.classList.remove('nudge'); }, 1200);
      return;
    }
    if (form.company.value) { form.hidden = true; done.hidden = false; return; }   // a bot: pretend success, store nothing
    form.dataset.busy = '1';
    notifyLabel.textContent = '…';
    var res;
    try { res = await submitWaitlist(email, { size: VEIL.size, dropAt: (window.VEIL_CONFIG || {}).dropAt || null, source: 'product:' + (window.VEIL_FROM || '') }); }
    catch (err) { res = { ok: false, error: 'Something went wrong. Try again.' }; }
    delete form.dataset.busy;
    notifyLabel.textContent = 'Notify me';
    if (res && res.ok) { form.hidden = true; done.hidden = false; }
    else msg.textContent = (res && res.error) || 'Something went wrong. Try again.';
  });
})();
