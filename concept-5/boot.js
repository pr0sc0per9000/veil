/* Runs in <head>, before first paint: the drop time (and whether it has passed), the beat, the intro flag, the light version,
   the forest's framing. Needs config.js first. Classic script, works on file://. */
(function (h, C) {
  var beat = C.BEAT_MS || 830, q = null;
  try { q = new URLSearchParams(location.search); } catch (e) { q = { get: function () { return null; }, has: function () { return false; } }; }

  // THE DROP TIME. config.js dropAt, or for showing it: ?drop=+15 (15 seconds after the page opens) or ?drop=2026-12-04T18:00:00Z.
  var drop = C.dropAt ? new Date(C.dropAt) : null;
  if (q.has('drop')) {
    var dv = q.get('drop') || '', rel = dv.match(/^[+ ]?(\d+(\.\d+)?)$/);   // a "+" in a URL arrives as a space
    drop = rel ? new Date(Date.now() + parseFloat(rel[1]) * 1000) : (dv && dv !== 'null' && dv !== 'soon') ? new Date(dv) : null;
  }
  if (drop && isNaN(drop.getTime())) drop = null;
  window.VEIL_DROP = drop;
  // after the drop the page opens straight in its after state: "Shop now" in the hero, "Add to bag" on the button (no flash of the countdown)
  if (drop && drop.getTime() <= Date.now()) h.classList.add('dropped');

  try {
    var ss = window.sessionStorage, rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (q.has('beat')) beat = parseInt(q.get('beat'), 10);
    if (rm) h.classList.add('reduced', 'no-veil');
    else if (q.get('veil') === '0') h.classList.add('no-veil');                  // ?veil=0 skips the sword-light intro
    else if (q.get('intro') !== '0' && !ss.getItem('veil_intro_pick_creative')) {
      h.classList.add('intro'); ss.setItem('veil_intro_pick_creative', '1');    // the long first-visit intro plays once per tab
    }
  } catch (e) {}
  if (!(beat >= 200 && beat <= 2000)) beat = 830;
  h.classList.add('js');
  // THE LIGHT VERSION: touch screens (phones, tablets) get class "lite" (see pick.css, fog.js, turn.js). ?lite=1 forces it on, ?lite=0 off.
  try { var lq = q.get('lite'); if (lq === '1' || (lq !== '0' && matchMedia('(hover: none) and (pointer: coarse)').matches)) h.classList.add('lite'); } catch (e) {}
  h.style.setProperty('--beat', beat + 'ms');
  window.VEIL_BEAT = beat;
  // when the veil starts to open, in ms after this moment (0 = there is no veil). turn.js never starts the colour under the veil.
  window.VEIL_OPEN_MS = h.classList.contains('no-veil') ? 0 : beat * (h.classList.contains('intro') ? 2.5 : 1.4);

  // the fog: ?haze=0 (no still haze over the film), ?breath=0 (no haze at the film's loop point)
  try { var F = C.fog = C.fog || {}; if (q.get('haze') === '0') F.restHaze = false; if (q.get('breath') === '0') F.breath = false; } catch (e) {}

  // the forest's framing, before first paint (config.js scene)
  var S = C.scene || {}, st = h.style;
  function pc(a) { return (a[0] * 100) + '% ' + (a[1] * 100) + '%'; }
  if (S.pos) st.setProperty('--pos', S.pos);
  if (S.posP) st.setProperty('--pos-p', S.posP);
  if (S.o) st.setProperty('--o', pc(S.o));
  if (S.oP) st.setProperty('--o-p', pc(S.oP));
  if (S.zoom) st.setProperty('--z', S.zoom);
  if (S.zoomP) st.setProperty('--z-p', S.zoomP);
  if (S.shade != null) st.setProperty('--shade', S.shade);
  if (S.defocus != null) st.setProperty('--defocus', S.defocus + 'px');
  // how far the scene falls back behind the jeans: the black-and-white value to begin with; turn.js brings in the rest with the colour
  var fall = S.shade ? (S.shadeBW != null ? S.shadeBW : 0.12) / S.shade : 0;
  window.VEIL_FALL_BW = fall;
  st.setProperty('--fall', fall.toFixed(3));
})(document.documentElement, window.VEIL_CONFIG || {});
