/* VEIL, THE PICK, A: CREATIVE. THE TURN TO COLOUR, on the product screen. Once.
   simple-poster/stage.js (the same turn, the same shader, the same timing), moved from "as the page opens" to "when you scroll to it",
   and renamed so it can live on one page with the hero's fog (fog.js): its canvas is .turn-stage, its counter VEIL.turnFrames.

   The product screen waits in black-and-white: a plain still picture of the forest, the jeans in front of it in full colour. Nothing draws.
     NEAR   when the screen is about to come into view, the canvas is made and the film copy of the forest is loaded (not before).
     TURN   when config.js turn.at of the screen is in view (70%), the clock starts. Three fronts travel outward from the jeans, one after
            another: the film lightens, colour creeps in (through the bright parts first), sharpness arrives last. About 2.75 s.
            It runs on the clock, never on the scroll: scrolling on, or back, does not hurry it, slow it or undo it.
     STILL  then the canvas is removed, its loop stopped, its WebGL context given back. The screen is a still colour photograph with the
            jeans and the store on it for the rest of the visit, and nothing is drawn again.
   The jeans and the words are ordinary page content ABOVE the canvas: never faded, fogged or dimmed.

   How: one transparent WebGL canvas over the sharp colour <img>. It draws an "old film" copy of the same photo (a small data: URI,
   because a shader on file:// can only sample data: images). Where the picture has developed the canvas goes clear and the sharp <img>
   underneath shows through, registered to the pixel. Raw WebGL, no libraries, no build step. */
(function () {
  'use strict';
  var C = window.VEIL_CONFIG || {}, S = C.scene || {}, TURN = C.turn || {};
  var d = document, h = d.documentElement, st = h.style;
  var VEIL = window.VEIL = window.VEIL || {};
  var Q; try { Q = new URLSearchParams(location.search); } catch (e) { Q = { get: function () { return null; }, has: function () { return false; } }; }
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LITE = h.classList.contains('lite');   // phones and tablets: well under half the pixels and a cheaper recipe for the edges (boot.js)
  var poster = d.querySelector('[data-poster]');
  VEIL.turnFrames = 0;                       // every picture the canvas has drawn (to check that it has stopped)
  var state = 'bw';                          // 'bw' waiting in black-and-white  ->  'turn'  ->  'still' for the rest of the visit
  var canvas = null;
  VEIL.turnState = function () { return state; };
  VEIL.turnCanvas = function () { return canvas ? 'on the page' : 'none'; };
  if (!poster) return;
  var wimg = poster.querySelector('.world-colour'), jeans = poster.querySelector('[data-jeans]');
  var portraitMQ = matchMedia('(max-aspect-ratio: 1/1)');

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(a, b, x) { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function creep(x) { return 0.7 * x + 0.3 * x * x * (3 - 2 * x); }   // a front: starts gently, travels steadily, settles
  function pair(str, fb) { var m = String(str || '').match(/(-?[\d.]+)%\s+(-?[\d.]+)%/); return m ? [parseFloat(m[1]) / 100, parseFloat(m[2]) / 100] : fb; }

  /* ------------------------------------------------------------------ the numbers (as simple-poster) */
  var DUR = Math.max(0.6, +TURN.seconds || 2.75), DELAY = Math.max(0, TURN.delay != null ? +TURN.delay : 0.25);
  var AT = Math.min(0.95, Math.max(0.3, +TURN.at || 0.7));
  var X_TONE = [0, 0.55], X_COL = [0.06, 1.06], X_SHP = [0.40, 1.30], X_END = 1.30;
  var BAND = [0.44, 0.38, 0.34], NZ = [1.5, 0.55, S.lead != null ? S.lead : 1];
  var M0 = [0.5, 0.55, 0.72], M1 = [0.3, 0.05 + 0.3 * Math.max(0, NZ[2] - 0.95), 0.72];
  var FALL0 = window.VEIL_FALL_BW || 0;     // how far the scene falls back behind the jeans while it is black-and-white (boot.js)

  /* ------------------------------------------------------------------ the turn is over: stop everything, for good */
  var raf = 0, gl = null, isGL2 = false, U = {}, tex = null, texAi = 1.7778, hasTex = 0, texel = [1 / 960, 1 / 540], texKey = null;
  var ioNear = null, ioAt = null;
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
  function endTurn() {
    if (state === 'still') return;
    state = 'still'; stop();
    st.setProperty('--fall', '1');
    poster.classList.add('turned'); poster.classList.remove('live', 'fading');   // pick.css: the black-and-white still is gone
    if (gl) {                                // nothing will be drawn again: give the texture and the context back
      try { if (tex) gl.deleteTexture(tex); var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); } catch (e) {}
      tex = null; gl = null;
    }
    if (canvas) { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); canvas = null; }   // the canvas leaves the page
    if (ioNear) { ioNear.disconnect(); ioNear = null; }
    if (ioAt) { ioAt.disconnect(); ioAt = null; }
    window.removeEventListener('resize', onSize);
  }
  VEIL.endTurn = endTurn;
  if (reduced) { endTurn(); return; }        // motion off: the screen is simply in colour

  /* ------------------------------------------------------------------ shader (simple-poster's, unchanged) */
  var NOISE = [
    'vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}',
    'vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}',
    'vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}',
    'float snoise(vec2 v){',
    ' const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);',
    ' vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);',
    ' vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);',
    ' vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod289(i);',
    ' vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));',
    ' vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0); m=m*m; m=m*m;',
    ' vec3 x=2.0*fract(p*C.www)-1.0; vec3 h=abs(x)-0.5; vec3 ox=floor(x+0.5); vec3 a0=x-ox;',
    ' m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);',
    ' vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw; return 130.0*dot(m,g);}',
    'const mat2 ROT=mat2(1.6,1.2,-1.2,1.6);',
    'float fbm2(vec2 p){float f=0.5*snoise(p);p=ROT*p;f+=0.25*snoise(p);return f*0.6667+0.5;}',
    'float fbm4(vec2 p){float f=0.0,a=0.5;for(int i=0;i<4;i++){f+=a*snoise(p);p=ROT*p;a*=0.5;}return f*0.5+0.5;}',
    'float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}',
    'float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}'
  ].join('\n');
  var VS = 'attribute vec2 a;varying vec2 vUv;void main(){vUv=a*0.5+0.5;gl_Position=vec4(a,0.0,1.0);}';
  var FS = [
    LITE ? '#define LITE' : '',
    '#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif',
    NOISE,
    'varying vec2 vUv;',
    'uniform vec2 uRes; uniform float uTime;',
    'uniform vec3 uF,uBand,uNz;',
    'uniform float uCap; uniform vec2 uO,uZo;',
    'uniform sampler2D uTex; uniform vec2 uTexel; uniform vec4 uMap; uniform float uZoom;',
    'uniform float uGrainK,uFlick;',
    'void main(){',
    ' float ASP=uRes.x/uRes.y; vec2 uv=vUv; float t=uTime;',
    ' vec2 sv=vec2(uv.x,1.0-uv.y);',
    ' vec2 dj=sv-uO; dj.x*=ASP; dj.y=sign(dj.y)*max(abs(dj.y)-uCap,0.0);',
    ' float dist=length(dj);',
    ' vec2 p=uv*vec2(ASP,1.0)*(ASP<1.0?1.0:1.6/ASP)*0.82;',
    ' vec2 warp=vec2(fbm2(p*0.9+vec2(t*0.021,0.0)),fbm2(p*0.9+vec2(5.2,-t*0.017)));',
    '#ifdef LITE',
    ' float f2=fbm2(p*3.2-warp*0.7+vec2(-t*0.026,t*0.011));',
    '#else',
    ' float f2=fbm4(p*3.2-warp*0.7+vec2(-t*0.026,t*0.011));',
    '#endif',
    ' float lobe=(warp.x-0.5)*uNz.x+(f2-0.5)*uNz.y;',
    ' float rB=(uF.x-dist)/uBand.x+lobe;',
    ' float rD=(uF.z-dist)/uBand.z+lobe;',
    ' vec2 zp=uZo+(sv-uZo)/uZoom;',
    ' vec2 iuv=vec2(uMap.x+zp.x*uMap.z,uMap.y+zp.y*uMap.w);',
    ' float soft=1.0-smoothstep(0.0,0.8,rD);',
    ' float bias=soft*0.6; vec2 r=uTexel*exp2(bias)*0.5;',
    ' iuv+=vec2(sin(t*1.9),cos(t*1.3))*0.00035*soft;',
    ' vec3 col=(texture2D(uTex,iuv,bias).rgb*2.0+texture2D(uTex,iuv+r*vec2(1.0,0.35),bias).rgb+texture2D(uTex,iuv+r*vec2(-0.35,1.0),bias).rgb',
    '   +texture2D(uTex,iuv+r*vec2(-1.0,-0.35),bias).rgb+texture2D(uTex,iuv+r*vec2(0.35,-1.0),bias).rgb)/6.0;',
    ' float L=dot(col,vec3(0.299,0.587,0.114));',
    ' float rC=(uF.y-dist)/uBand.y+lobe+(L-0.34)*uNz.z;',
    ' float hand=smoothstep(0.5,1.0,rD);',
    ' float lit=max(smoothstep(0.0,1.0,rB),hand);',
    ' float sat=max(smoothstep(0.0,1.0,rC),hand);',
    ' float Lf=pow(L,0.86)*0.84+0.02;',
    ' float Lt=mix(Lf,L,lit);',
    ' vec3 toned=col*(Lt/max(L,0.004));',
    ' vec3 film=mix(vec3(Lt)*vec3(0.985,1.0,1.02),toned,sat);',
    ' float vg=1.0-0.34*smoothstep(0.35,1.05,length((sv-0.5)*vec2(1.0,0.9))*1.35)*(1.0-lit);',
    ' film*=vg;',
    ' float bx2=(rC-0.45)/0.55; float bloom=exp(-bx2*bx2)*(1.0-hand);',
    ' film+=film*bloom*0.15+vec3(0.026)*bloom;',
    ' vec2 gp=gl_FragCoord.xy*uGrainK+floor(t*18.0)*vec2(17.13,29.71);',
    ' float gr=(vnoise(mat2(0.866,0.5,-0.5,0.866)*gp)+vnoise(mat2(0.326,0.945,-0.945,0.326)*gp*0.57+7.7))*0.78-0.78;',
    ' film+=gr*0.07*(1.0-0.45*sat)*(1.0-smoothstep(0.05,0.8,rD));',
    ' film*=1.0+uFlick*(1.0-lit);',
    ' float A=1.0-hand;',
    ' gl_FragColor=vec4(film*A,A);',
    '}'
  ].join('\n');

  function sh(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('[veil turn]', gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  function initGL() {
    if (!canvas || /[?&]gl=0(&|$)/.test(location.search)) return false;
    var opts = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };
    try { gl = canvas.getContext('webgl2', opts); isGL2 = !!gl; if (!gl) gl = canvas.getContext('webgl', opts); } catch (e) { gl = null; }
    if (!gl) return false;
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('[veil turn]', gl.getProgramInfoLog(pr)); return false; }
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uRes', 'uTime', 'uF', 'uBand', 'uNz', 'uCap', 'uO', 'uZo', 'uTex', 'uTexel', 'uMap', 'uZoom', 'uGrainK', 'uFlick'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    gl.clearColor(0, 0, 0, 0);
    tex = gl.createTexture();
    gl.uniform1i(U.uTex, 0);
    // the context was taken away mid-turn (a phone under pressure): fall back to the plain fade and finish
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (state === 'still') return; gl = null; tex = null; stop(); plainFade(); });
    return true;
  }
  // The film copy of the forest: media/tex-dark-l.js (landscape) or tex-dark-p.js (phone crop) sets window.VEIL_TEX to a data: URI.
  function loadTex() {
    if (!gl || state === 'still') return;
    var key = portraitMQ.matches ? 'p' : 'l';
    if (key === texKey) return;
    texKey = key; hasTex = 0;
    var s = d.createElement('script');
    s.src = 'media/tex-' + (S.photo || 'dark') + '-' + key + '.js';
    s.onload = function () {
      var T = window.VEIL_TEX; window.VEIL_TEX = null;
      if (!T || key !== texKey || !gl || state === 'still') return;
      var im = new Image();
      im.onload = function () {
        if (key !== texKey || !gl || !tex || state === 'still') return;
        var src = im, w = T.w, hh = T.h;
        if (!isGL2) { // WebGL1 only mipmaps power-of-two textures
          var c = d.createElement('canvas'); c.width = 1024; c.height = 1024; c.getContext('2d').drawImage(im, 0, 0, 1024, 1024); src = c; w = hh = 1024;
        }
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        texAi = T.w / T.h; texel = [1 / w, 1 / hh]; hasTex = 1;
        measure(); kick();
      };
      im.src = T.src;
    };
    d.head.appendChild(s);
  }

  /* ------------------------------------------------------------------ no WebGL (or it went away): the black-and-white still simply fades to the colour photo */
  function plainFade() {
    if (state === 'still' || poster.classList.contains('fading')) return;
    h.classList.add('no-gl'); poster.classList.remove('live');
    if (canvas) { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); canvas = null; }
    gl = null; stop();
    requestAnimationFrame(function () { poster.classList.add('fading'); });
    setTimeout(endTurn, DUR * 1000 + 150);
  }

  /* ------------------------------------------------------------------ geometry shared by the shader and the <img> (as simple-poster) */
  var W = 1, Hc = 1, geo = null, Z = 1;
  function measure() {
    var pr = poster.getBoundingClientRect();
    W = Math.max(1, pr.width); Hc = Math.max(1, pr.height);
    var port = portraitMQ.matches;
    var zo = (port ? S.oP : S.o) || [0.5, 0.5];
    var pos = pair(port ? S.posP : S.pos, [0.5, 0.5]);
    Z = +(port ? S.zoomP : S.zoom) || 1;
    var asp = W / Hc, ai = hasTex ? texAi : (port ? 0.5625 : 1.7778);
    var map = asp > ai ? [0, pos[1] * (1 - ai / asp), 1, ai / asp] : [pos[0] * (1 - asp / ai), 0, asp / ai, 1];
    geo = { zo: zo, map: map, ox: 0.5, oy: 0.45, cap: 0.28, f0: [0, 0, 0], f1: [2, 2, 2], band: BAND };
    if (jeans) {
      // where the jeans stand on the screen: that is the point every front opens from
      var jr = jeans.getBoundingClientRect(), jw = jr.width, jh = jr.height;
      var ox = (jr.left - pr.left + jw / 2) / W, oy = (jr.top - pr.top + jh / 2) / Hc;
      var hw = jw / 2 / Hc, cap = jh / 2 / Hc * 0.74, far = 0;
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (c) { far = Math.max(far, Math.hypot((c[0] - ox) * asp, Math.max(Math.abs(c[1] - oy) - cap, 0))); });
      var bk = port ? 0.74 : 1;   // a phone is narrow: tighter edges, or the whole turn would read as one soft fade
      geo.ox = ox; geo.oy = oy; geo.cap = cap; geo.band = BAND.map(function (b) { return b * bk; });
      geo.f0 = geo.band.map(function (b, i) { return hw * 0.55 - b * M0[i]; });
      geo.f1 = geo.band.map(function (b, i) { return far + b * (1 + M1[i]) + 0.02; });
    }
    if (gl && canvas) {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var k = Math.min(1, Math.sqrt((LITE ? 0.4e6 : port ? 0.9e6 : 1.05e6) / (W * Hc * dpr * dpr)));
      var cw = Math.max(2, Math.round(W * dpr * k)), ch = Math.max(2, Math.round(Hc * dpr * k));
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      gl.viewport(0, 0, cw, ch);
    }
  }

  /* ------------------------------------------------------------------ the clock */
  var T0 = performance.now(), trigAt = 0, turnT0 = 0, flick = 0, flickAt = 0, fallNow = null, holdAt = null;
  if (Q.has('hold')) { holdAt = parseFloat(Q.get('hold')); if (isNaN(holdAt)) holdAt = null; }   // ?hold=1.2 holds the turn 1.2 s in once it is triggered (for looking; nothing links to it)
  function front(i, x, ab) { return geo.f0[i] + (geo.f1[i] - geo.f0[i]) * creep(clamp((x - ab[0]) / (ab[1] - ab[0]))); }
  function ready() {
    var jimg = jeans && jeans.querySelector('img');
    return hasTex && (!wimg || (wimg.complete && wimg.naturalWidth > 0)) && (!jimg || jimg.complete);
  }
  function veilOpen(now) { return h.classList.contains('no-veil') || now >= (window.VEIL_OPEN_MS || 0); }
  function kick() { if (!raf && state === 'turn' && gl && !d.hidden) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    if (state !== 'turn' || !gl) return;
    // scrolled right past it while it turned: there is nothing to watch, so finish
    if (holdAt == null && poster.getBoundingClientRect().bottom <= 0) { endTurn(); return; }
    var t = 0;
    if (holdAt != null) { if (!hasTex) { raf = requestAnimationFrame(frame); return; } t = holdAt; }
    else if (!turnT0) {
      // never under the veil; wait for the pictures (a moment at most), then a held breath, then go
      if (veilOpen(now) && (ready() || now - trigAt > 2500)) {
        if (!hasTex) { plainFade(); return; }   // the film copy never came: the plain fade instead
        turnT0 = now + DELAY * 1000;
      }
      raf = requestAnimationFrame(frame); return;          // nothing is drawn while waiting: the still is on screen
    } else t = (now - turnT0) / 1000;
    var u = clamp(t / DUR);
    if (u >= 1 && holdAt == null) { endTurn(); return; }
    // ONE EASED RUN: it leaves gently, travels steadily and settles
    var x = X_END * (0.45 * u + 0.55 * u * u * (3 - 2 * u));
    // the scene falls back behind the jeans as the colour arrives: a trace on the film, all of it on the finished photograph
    var fall = (FALL0 + (1 - FALL0) * smooth(X_COL[0] + 0.2, X_END, x)).toFixed(3);
    if (fall !== fallNow) { fallNow = fall; st.setProperty('--fall', fall); }
    if (now - flickAt > 70) { flickAt = now; flick = (Math.random() - 0.5) * 0.07; }
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, (now - T0) / 1000);
    gl.uniform3f(U.uF, front(0, x, X_TONE), front(1, x, X_COL), front(2, x, X_SHP));
    gl.uniform3f(U.uBand, geo.band[0], geo.band[1], geo.band[2]);
    gl.uniform3f(U.uNz, NZ[0], NZ[1], NZ[2]);
    gl.uniform1f(U.uCap, geo.cap);
    gl.uniform2f(U.uO, geo.ox, geo.oy); gl.uniform2f(U.uZo, geo.zo[0], geo.zo[1]);
    gl.uniform2f(U.uTexel, texel[0], texel[1]);
    gl.uniform4f(U.uMap, geo.map[0], geo.map[1], geo.map[2], geo.map[3]);
    gl.uniform1f(U.uZoom, Z);
    gl.uniform1f(U.uGrainK, Math.max(LITE ? 0.9 : 0, 0.85 * canvas.width / (W * Math.min(window.devicePixelRatio || 1, 1.5))));
    gl.uniform1f(U.uFlick, flick);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    VEIL.turnFrames++;
    // the canvas now shows the film itself, so the black-and-white still under it can go (pick.css)
    if (!poster.classList.contains('live')) poster.classList.add('live');
    raf = requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ NEAR: make the canvas and load the film copy (only now) */
  var prepared = false;
  function prepare() {
    if (prepared || state === 'still') return;
    prepared = true;
    canvas = d.createElement('canvas'); canvas.className = 'turn-stage'; canvas.setAttribute('aria-hidden', 'true');
    poster.insertBefore(canvas, poster.querySelector('.film-vig'));
    if (!initGL()) { gl = null; if (canvas.parentNode) canvas.parentNode.removeChild(canvas); canvas = null; h.classList.add('no-gl'); return; }
    measure(); loadTex();
    if (wimg && wimg.decode) wimg.decode().catch(function () {});
  }
  /* ------------------------------------------------------------------ TURN: most of the screen is in view. Once. */
  function trigger() {
    if (state !== 'bw') return;
    prepare();
    state = 'turn'; trigAt = performance.now();
    if (ioAt) { ioAt.disconnect(); ioAt = null; }
    if (ioNear) { ioNear.disconnect(); ioNear = null; }
    if (!gl) {   // no WebGL: the plain fade, still never under the veil
      var wait = h.classList.contains('no-veil') ? 0 : Math.max(0, (window.VEIL_OPEN_MS || 0) - performance.now());
      setTimeout(function () { setTimeout(plainFade, DELAY * 1000); }, wait);
      return;
    }
    measure(); kick();
  }
  function onSize() { if (state === 'still' || !gl) return; measure(); loadTex(); kick(); }

  if (window.IntersectionObserver) {
    // NEAR = the first sliver of the product screen is on screen (on load it is still below the fold: nothing is made yet)
    ioNear = new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) prepare(); }, { threshold: 0 });
    ioNear.observe(poster);
    ioAt = new IntersectionObserver(function (es) {
      var e = es[es.length - 1];
      // "most of it in view": config.js turn.at, or as much of it as this window can ever show
      var need = Math.min(AT, 0.95 * window.innerHeight / Math.max(1, e.boundingClientRect.height));
      if (e.isIntersecting && e.intersectionRatio >= need - 0.001) trigger();
    }, { threshold: [0.2, 0.35, 0.5, AT, 0.8, 0.9] });
    ioAt.observe(poster);
  } else { endTurn(); }                       // a browser with no way to know: simply in colour

  window.addEventListener('resize', onSize);
  if (portraitMQ.addEventListener) portraitMQ.addEventListener('change', onSize); else if (portraitMQ.addListener) portraitMQ.addListener(onSize);
  d.addEventListener('visibilitychange', function () { if (d.hidden) stop(); else kick(); });
})();
