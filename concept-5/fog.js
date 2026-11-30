/* VEIL, THE PICK, A: CREATIVE. THE HERO'S FOG, as the page opens, and nothing after that.
   simple-counter/stage.js (the approved hero's fog, line for line), cut down to the hero only and renamed so it can live on one page
   with the colour turn (turn.js): its canvas is .fog-stage, its counter VEIL.fogDraws, its flag VEIL.fogDone.

   The fog lifts off the black-and-white film, exactly as approved. When it has lifted, the thin haze the approved hero rests under is
   kept as a STILL picture (two: see "breath"), the canvas is hidden, its WebGL context is given back and the loop never runs again.
   SCROLLING DOES NOTHING HERE: there is no scroll listener in this file. The film itself (a <video>) plays while the hero is on screen
   and is paused, with its flicker and grain, once it has scrolled away. Raw WebGL, no libraries, no build step. */
(function () {
  'use strict';
  var C = window.VEIL_CONFIG || {}, F = C.fog || {};
  var d = document, h = d.documentElement;
  var VEIL = window.VEIL = window.VEIL || {};
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LITE = h.classList.contains('lite');   // phones and tablets: about a third of the pixels and a cheaper recipe (boot.js)
  var host = d.querySelector('[data-hero]');
  VEIL.fogDraws = 0; VEIL.fogDone = false;
  if (!host) return;
  var canvas = host.querySelector('.fog-stage'), video = host.querySelector('video');
  var LIFT_MS = 4400;                  // how long the fog takes to lift (the --p transition in pick.css)

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  /* ------------------------------------------------------------------ the page opens: the fog lifts, exactly as approved */
  var beat = window.VEIL_BEAT || 830, liftAt = 0;
  var openAt = window.VEIL_OPEN_MS || 0;
  setTimeout(function () { if (video && !reduced) { try { video.currentTime = 0; } catch (e) {} } host.classList.add('lifted'); liftAt = performance.now(); kick(); }, reduced ? 0 : openAt + 150);
  setTimeout(function () { host.classList.add('shown'); }, reduced ? 0 : openAt + 1200);
  if (h.classList.contains('intro')) { // a tap skips the long first-visit intro
    var skip = function () { h.classList.remove('intro'); h.classList.add('no-veil'); d.dispatchEvent(new Event('veil-skip')); };
    d.addEventListener('pointerdown', skip, { once: true });
    setTimeout(function () { d.removeEventListener('pointerdown', skip); }, beat * 3);
  }
  if (video) {
    video.muted = true; video.defaultMuted = true; video.playsInline = true;
    var lastT = 0;
    // over the last second of the shot the film dims and softens a little, and (config.js fog.breath) the still haze thickens,
    // so the moment the shot starts again is not seen (pick.css .hero.breath)
    video.addEventListener('timeupdate', function () {
      var t = video.currentTime, dur = video.duration || 0;
      if (dur && t > dur - 0.95) host.classList.add('breath');
      if (t < lastT - 1) setTimeout(function () { host.classList.remove('breath'); }, 120);
      lastT = t;
    });
    // the film (and its flicker and grain) only run while the part of the hero that shows the film is on screen
    if (window.IntersectionObserver) new IntersectionObserver(function (es) {
      var on = es[es.length - 1].isIntersecting;
      h.classList.toggle('hero-off', !on);
      if (on) { var pp = video.play(); if (pp && pp.catch) pp.catch(function () {}); } else video.pause();
    }).observe(host.querySelector('.hero-film') || host);
  }

  /* ------------------------------------------------------------------ the shader: the approved hero fog, and only that */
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
    '#ifdef LITE', '#define OCT 3', '#else', '#define OCT 4', '#endif',
    'float fbm(vec2 p){float f=0.0,a=0.5;for(int i=0;i<OCT;i++){f+=a*snoise(p);p=ROT*p;a*=0.5;}return f*0.5+0.5;}',
    'float fbm2(vec2 p){float f=0.5*snoise(p);p=ROT*p;f+=0.25*snoise(p);return f*0.6667+0.5;}',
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
    'uniform float uPart,uLift,uBot,uHaze;',
    'uniform vec2 uC;',
    'uniform float uGrain,uGrainK;',
    'void main(){',
    ' float ASP=uRes.x/uRes.y; vec2 uv=vUv; float t=uTime;',
    ' vec2 K=vec2(ASP,1.0)*(ASP<1.0?1.0:1.6/ASP);',
    // THE FOG (as approved): a slow domain warp under two octave bands moving at different speeds
    ' vec2 p=uv*K;',
    ' vec2 warp=vec2(fbm2(p*0.9+vec2(t*0.021,0.0)),fbm2(p*0.9+vec2(5.2,-t*0.017)));',
    ' float F1=fbm(p*1.35+warp*1.3+vec2(t*0.013,t*0.004));',
    '#ifdef LITE',
    ' float f2=fbm2(p*3.2-warp*0.7+vec2(-t*0.026,t*0.011));',
    '#else',
    ' float f2=fbm(p*3.2-warp*0.7+vec2(-t*0.026,t*0.011));',
    '#endif',
    ' float FOG=clamp(F1*0.78+f2*0.34-0.06,0.0,1.0);',
    // mostly dark; soft light falls into the densest fog from above
    ' vec2 gk=vec2(ASP<1.0?ASP*1.1:0.9,1.0);',
    ' vec2 gq=(uv-vec2(0.5,1.08))*gk; float glow=exp(-dot(gq,gq)*3.2);',
    ' float mid=smoothstep(0.2,0.9,FOG);',
    ' vec3 lamp=vec3(0.17,0.18,0.185)*glow*(0.3+0.7*FOG);',
    ' vec3 night=(mix(vec3(0.055,0.06,0.066),vec3(0.38,0.405,0.42),mid)+lamp)*0.9;',
    ' vec2 gp=gl_FragCoord.xy*uGrainK+floor(t*18.0)*vec2(17.13,29.71);',
    ' float gr=(vnoise(mat2(0.866,0.5,-0.5,0.866)*gp)+vnoise(mat2(0.326,0.945,-0.945,0.326)*gp*0.57+7.7))*0.78-0.78;',
    // an opening grows from the man in the film outward, its edge shaped by the fog itself
    ' vec2 q=(uv-uC)*vec2(ASP<1.0?ASP*1.25:1.0,1.0);',
    ' float th=1.45-uPart*2.7; float op=smoothstep(th-0.32,th,1.0-length(q)*1.5+(FOG-0.5)*0.8);',
    ' float al=mix(0.97,0.08+0.34*smoothstep(0.3,0.95,FOG),op);',
    ' al=clamp(al*(1.0-0.55*uLift),0.0,1.0);',
    ' al*=mix(1.0,smoothstep(0.0,0.18,uv.y),uBot);',     // the foot of the screen stays clean
    ' al*=uHaze;',
    ' vec3 c=night+gr*uGrain*0.05;',
    ' gl_FragColor=vec4(c*al,al);',
    '}'
  ].join('\n');

  var gl = null, U = {};
  function sh(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('[veil fog]', gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  function initGL() {
    if (reduced || !canvas || /[?&]gl=0(&|$)/.test(location.search)) return false;
    var opts = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false };
    try { gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts); } catch (e) { gl = null; }
    if (!gl) return false;
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('[veil fog]', gl.getProgramInfoLog(pr)); return false; }
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uRes', 'uTime', 'uPart', 'uLift', 'uBot', 'uHaze', 'uC', 'uGrain', 'uGrainK'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    gl.clearColor(0, 0, 0, 0);
    // the context going away (a phone that needs the memory) just means no more fog: it is only an opener
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (!VEIL.fogDone) { gl = null; over(); } });
    return true;
  }

  /* ------------------------------------------------------------------ size */
  var W = 1, Hc = 1;
  function measure() {
    if (!gl) return;
    W = Math.max(1, canvas.clientWidth); Hc = Math.max(1, canvas.clientHeight);
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);            // DPR capped at 1.5, and about one megapixel: fog is soft
    var k = Math.min(1, Math.sqrt((LITE ? 0.3e6 : W < Hc ? 0.9e6 : 1.05e6) / (W * Hc * dpr * dpr)));   // the light version: about a third of that
    var cw = Math.max(2, Math.round(W * dpr * k)), ch = Math.max(2, Math.round(Hc * dpr * k));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; gl.viewport(0, 0, cw, ch); }
  }

  /* ------------------------------------------------------------------ one picture */
  var T0 = performance.now(), raf = 0, lastDraw = 0, IDLE_MS = 33;   // 30 pictures a second is plenty for fog
  // HOW FAR THE FOG HAS LIFTED, 0..1: the approved hero's own curve (--p in pick.css), because the film sharpens on the same number
  function lifted() {
    if (!liftAt) return 0;
    var p = parseFloat(getComputedStyle(host).getPropertyValue('--p')); return isNaN(p) ? 1 : p;
  }
  function draw(p, now) {
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, (now - T0) / 1000);
    gl.uniform1f(U.uPart, p); gl.uniform1f(U.uLift, p);
    gl.uniform1f(U.uBot, 1);
    gl.uniform1f(U.uHaze, 1);                 // the approved hero rests under a thin haze
    gl.uniform2f(U.uC, 0.5, 0.45);
    gl.uniform1f(U.uGrain, 1);
    gl.uniform1f(U.uGrainK, Math.max(LITE ? 0.9 : 0, 0.62 * canvas.width / (W * Math.min(window.devicePixelRatio || 1, 1.5))));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    VEIL.fogDraws++;
  }
  function frame(now) {
    raf = 0;
    if (!gl || VEIL.fogDone) return;
    if (now - lastDraw >= IDLE_MS - 3) {
      lastDraw = now;
      var p = lifted();
      // THE FOG HAS LIFTED: this was the last picture. (The clock is a safety net for browsers that cannot animate --p.)
      // The page was opened (or reloaded) scrolled past the hero: nobody can see the fog, so it ends at once.
      if (liftAt && (p >= 0.9995 || now - liftAt > LIFT_MS + 600 || host.getBoundingClientRect().bottom <= 0)) { finish(now); return; }
      draw(p, now);
    }
    if (!d.hidden) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && gl && !VEIL.fogDone) raf = requestAnimationFrame(frame); }

  /* ------------------------------------------------------------------ the end of the fog: hide the canvas, stop for good */
  function over() {
    VEIL.fogDone = true;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (canvas) canvas.style.display = 'none';
    if (gl) { var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); gl = null; }   // give the memory back
    h.classList.add('fog-done');
  }
  // a still picture of what the canvas shows right now
  function snap(img, cb) {
    var use = function (url) { img.onload = function () { cb(true); }; img.onerror = function () { cb(false); }; img.src = url; };
    try {
      if (canvas.toBlob) canvas.toBlob(function (b) { if (b) use(URL.createObjectURL(b)); else cb(false); }, 'image/png');
      else use(canvas.toDataURL('image/png'));
    } catch (e) { cb(false); }
  }
  function finish(now) {
    var rest = host.querySelector('.haze--rest'), br = host.querySelector('.haze--breath');
    if (F.restHaze === false || !rest) { gl.clear(gl.COLOR_BUFFER_BIT); over(); return; }
    /* the approved hero does not lift to nothing. Its resting haze becomes a still picture, and so does the slightly thicker haze
       that covers the film's loop point (the same fog at the same instant, so one can fade over the other).
       Until both pictures are ready the canvas simply keeps showing its last picture; nothing more is drawn. */
    VEIL.fogDone = true;
    var want = (br && F.breath !== false) ? 2 : 1, got = 0, ok = true;
    var done = function (good) {
      ok = ok && good;
      if (++got < want) return;
      if (!ok) { VEIL.fogDone = false; over(); return; }   // could not make the stills: no haze, but still no canvas and no loop
      rest.hidden = false; if (want === 2) { br.hidden = false; host.classList.add('has-breath'); }
      requestAnimationFrame(function () { requestAnimationFrame(over); });   // the stills are on screen: now the canvas can go
    };
    if (want === 2) { draw(0.72, now); snap(br, done); }
    draw(1, now); snap(rest, done);
  }

  /* ------------------------------------------------------------------ boot */
  if (initGL()) {
    measure();
    window.addEventListener('load', function () { measure(); kick(); });
    window.addEventListener('resize', function () { if (!VEIL.fogDone) { measure(); kick(); } });
    d.addEventListener('visibilitychange', kick);
    kick();
  } else {
    gl = null; VEIL.fogDone = true;
    if (canvas) canvas.style.display = 'none';
    h.classList.add('fog-done', 'no-fog');
  }
})();
