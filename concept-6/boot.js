/* Runs in <head>, before first paint: the drop time, whether the intro plays, the light version, the soft page fade. Needs config.js first. */
(function (h, C) {
  var page = h.getAttribute('data-page') || 'index', q = null, ss = null;
  try { q = new URLSearchParams(location.search); } catch (e) { q = { get: function () { return null; }, has: function () { return false; } }; }
  try { ss = window.sessionStorage; ss.getItem('x'); } catch (e) { ss = null; }
  var reduced = false;
  try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* THE DROP TIME. config.js dropAt. For showing the switch: ?drop=+15 (15 seconds from now) or ?drop=2026-12-04T18:00:00Z.
     A demo time is kept for the rest of this tab (sessionStorage), so the other pages agree with it. */
  var drop = C.dropAt ? new Date(C.dropAt) : null;
  if (q.has('drop')) {
    var dv = q.get('drop') || '', rel = dv.match(/^[+ ]?(\d+(\.\d+)?)$/);   // a "+" in a URL arrives as a space
    drop = rel ? new Date(Date.now() + parseFloat(rel[1]) * 1000) : (dv && dv !== 'null') ? new Date(dv) : null;
    if (drop && !isNaN(drop.getTime()) && ss) try { ss.setItem('veil_ps_drop', String(drop.getTime())); } catch (e) {}
  } else if (ss) {
    var kept = parseInt(ss.getItem('veil_ps_drop'), 10);
    if (kept > 0) drop = new Date(kept);
  }
  if (drop && isNaN(drop.getTime())) drop = null;
  window.VEIL_DROP = drop;
  if (drop && drop.getTime() <= Date.now()) h.classList.add('is-live');

  /* THE INTRO: home page only, the first time the site opens in this tab (any page counts as the site opening).
     ?intro=0 never, ?intro=1 always. Reduced motion: never. */
  var seen = ss ? ss.getItem('veil_ps_seen') : '1';
  var iq = q.get('intro');
  if (page === 'index' && !reduced && iq !== '0' && (iq === '1' || !seen)) h.classList.add('intro');
  if (ss) try { ss.setItem('veil_ps_seen', '1'); } catch (e) {}

  // the soft fade between pages: only when this page was reached from a link on this site (store.js sets the flag as it leaves)
  if (ss && ss.getItem('veil_ps_nav') === '1') {
    try { ss.removeItem('veil_ps_nav'); } catch (e) {}
    if (!reduced && !h.classList.contains('intro')) { h.classList.add('arrive'); window.VEIL_ARRIVE = true; }
  }

  // THE LIGHT VERSION: touch screens (phones, tablets) get class "lite": the intro fog is drawn at about a third of the pixels.
  // ?lite=1 forces it on, ?lite=0 off.
  try { var lq = q.get('lite'); if (lq === '1' || (lq !== '0' && matchMedia('(hover: none) and (pointer: coarse)').matches)) h.classList.add('lite'); } catch (e) {}
  if (reduced) h.classList.add('reduced');
  h.classList.add('js');

  /* THE VEIL (the sword-light opener of concepts 1 to 5), home page only, every time it opens: the long version with the intro above,
     the short one after. ?veil=0 none, ?beat=600 a faster beat. Reduced motion: none. A tap during the long version skips it. */
  var beat = C.BEAT_MS || 830;
  if (q.has('beat')) beat = parseInt(q.get('beat'), 10);
  if (!(beat >= 200 && beat <= 2000)) beat = 830;
  h.style.setProperty('--beat', beat + 'ms');
  window.VEIL_BEAT = beat;
  if (page !== 'index' || reduced || q.get('veil') === '0') h.classList.add('no-veil');
  // when the veil starts to open, in ms after the page started loading (0 = no veil). intro.js holds the fog until then.
  window.VEIL_OPEN_MS = h.classList.contains('no-veil') ? 0 : beat * (h.classList.contains('intro') ? 2.5 : 1.4);
  if (h.classList.contains('intro') && !h.classList.contains('no-veil')) {
    var skip = function () { h.classList.add('no-veil'); window.VEIL_OPEN_MS = 0; document.dispatchEvent(new Event('veil-skip')); };
    document.addEventListener('pointerdown', skip, { once: true });
    setTimeout(function () { document.removeEventListener('pointerdown', skip); }, beat * 3);
  }
})(document.documentElement, window.VEIL_CONFIG || {});
