/* Runs in <head>, before first paint: beat, intro flag, phase, and which vibe this page is. Needs config.js first. */
(function (h, C) {
  var beat = C.BEAT_MS || 830, phase = C.phase === 'live' ? 'live' : 'countdown';
  try {
    var q = new URLSearchParams(location.search), ss = window.sessionStorage;
    if (q.has('beat')) beat = parseInt(q.get('beat'), 10);
    if (q.has('phase')) phase = q.get('phase') === 'live' ? 'live' : 'countdown';
    if (q.get('veil') === '0' || matchMedia('(prefers-reduced-motion: reduce)').matches) h.classList.add('no-veil');
    else if (h.getAttribute('data-page') === 'index' && q.get('intro') !== '0' && !ss.getItem('veil_intro_reveal')) {
      h.classList.add('intro'); ss.setItem('veil_intro_reveal', '1');   // the long first-visit intro plays once per tab
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) h.classList.add('reduced');
  } catch (e) {}
  if (!(beat >= 200 && beat <= 2000)) beat = 830;
  h.classList.add('js', 'phase-' + phase);
  // THE LIGHT VERSION: touch screens (phones, tablets) get class "lite" (see veil.css and stage.js). ?lite=1 forces it on, ?lite=0 off.
  try { var lq = new URLSearchParams(location.search).get('lite'); if (lq === '1' || (lq !== '0' && matchMedia('(hover: none) and (pointer: coarse)').matches)) h.classList.add('lite'); } catch (e) {}
  h.style.setProperty('--beat', beat + 'ms');
  window.VEIL_BEAT = beat;
  window.VEIL_PHASE = phase;

  // the vibe: <html data-vibe="forest | gothic | blend">. Tune the page to its scene before first paint.
  var vibes = C.vibes || {}, name = h.getAttribute('data-vibe') || 'forest';
  if (!Object.prototype.hasOwnProperty.call(vibes, name)) name = 'forest';
  var V = vibes[name] || {};
  // for tuning a scene without editing config.js: ?tune={"pos":"50% 10%","shade":0.5}  (any vibe setting; nothing links to this)
  try { var tn = new URLSearchParams(location.search).get('tune'); if (tn) { var o = JSON.parse(tn); for (var k in o) V[k] = o[k]; } } catch (e) {}
  window.VEIL_VIBE = name; window.VEIL_VIBE_CFG = V;
  window.VEIL_SHOP = (C.productPage || '#') + (V.from ? '?from=' + V.from : '');   // the product page, told which page to come back to
  h.classList.add('vibe-' + name, 'fog-' + (V.fog === 'below' ? 'below' : 'above'));
  var st = h.style;
  function pc(a) { return (a[0] * 100) + '% ' + (a[1] * 100) + '%'; }
  if (V.pos) st.setProperty('--pos', V.pos);
  if (V.posP) st.setProperty('--pos-p', V.posP);
  if (V.o) st.setProperty('--o', pc(V.o));
  if (V.oP) st.setProperty('--o-p', pc(V.oP));
  if (V.zoom) st.setProperty('--z', V.zoom[0]);
  if (V.shade != null) st.setProperty('--shade', V.shade);
  if (V.defocus != null) st.setProperty('--defocus', V.defocus + 'px');
})(document.documentElement, window.VEIL_CONFIG || {});
