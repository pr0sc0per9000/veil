/* VEIL, Version B: SIMPLE. THE ONE CREATIVE TOUCH: a short fog reveal over the home page, the first time the site opens in a tab.
   The fog is the approved one (concepts/simple-counter/stage.js, the shop page's recipe, line for line), cut down to an opener:
   it stands for a moment, parts outward from the words in the banner and thins to nothing (config.js intro: about 3 s in all).
   The forest in the banner comes up out of it. The bar, the header, the words, the button and the photos of the jeans are ordinary page
   content IN FRONT of the canvas, at full strength from the first frame: the fog is only ever behind them.
   When it has gone the canvas is hidden and removed, its WebGL context is given back, and nothing is drawn again.
   No scroll listener. VEIL.draws counts every picture drawn, so "nothing is drawing" can be checked. Raw WebGL, no libraries. */
(function () {
  'use strict';
  var C = window.VEIL_CONFIG || {}, I = C.intro || {};
  var d = document, h = d.documentElement;
  var VEIL = window.VEIL = window.VEIL || {};
  var canvas = d.querySelector('canvas.fog');
  VEIL.draws = 0; VEIL.fogDone = true;
  if (!canvas) return;
  if (!h.classList.contains('intro')) { canvas.parentNode.removeChild(canvas); return; }
  VEIL.fogDone = false;
  var LITE = h.classList.contains('lite');
  var HOLD = I.hold != null ? I.hold : 250, LIFT = I.lift || 2400, WAIT = 500;   // WAIT: the longest it waits for the forest photo
  // the sword-light veil goes first (boot.js): the fog stands still under it and starts to part only once it has opened
  function openAt() { return window.VEIL_OPEN_MS || 0; }
  var hero = d.querySelector('.hero'), anchor = d.querySelector('.hero-in'), heroImg = d.querySelector('.hero-media img');

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(a, b, x) { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }

  /* ------------------------------------------------------------------ the shader: the approved fog, and only that */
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
    ' vec2 p=uv*K;',
    ' vec2 warp=vec2(fbm2(p*0.9+vec2(t*0.021,0.0)),fbm2(p*0.9+vec2(5.2,-t*0.017)));',
    ' float F1=fbm(p*1.35+warp*1.3+vec2(t*0.013,t*0.004));',
    '#ifdef LITE',
    ' float f2=fbm2(p*3.2-warp*0.7+vec2(-t*0.026,t*0.011));',
    '#else',
    ' float f2=fbm(p*3.2-warp*0.7+vec2(-t*0.026,t*0.011));',
    '#endif',
    ' float FOG=clamp(F1*0.78+f2*0.34-0.06,0.0,1.0);',
    ' vec2 gk=vec2(ASP<1.0?ASP*1.1:0.9,1.0);',
    ' vec2 gq=(uv-vec2(0.5,1.08))*gk; float glow=exp(-dot(gq,gq)*3.2);',
    ' float mid=smoothstep(0.2,0.9,FOG);',
    ' vec3 lamp=vec3(0.17,0.18,0.185)*glow*(0.3+0.7*FOG);',
    ' vec3 night=(mix(vec3(0.055,0.06,0.066),vec3(0.38,0.405,0.42),mid)+lamp)*0.9;',
    ' vec2 gp=gl_FragCoord.xy*uGrainK+floor(t*18.0)*vec2(17.13,29.71);',
    ' float gr=(vnoise(mat2(0.866,0.5,-0.5,0.866)*gp)+vnoise(mat2(0.326,0.945,-0.945,0.326)*gp*0.57+7.7))*0.78-0.78;',
    ' vec2 q=(uv-uC)*vec2(ASP<1.0?ASP*1.25:1.0,1.0);',
    ' float th=1.45-uPart*2.7; float op=smoothstep(th-0.32,th,1.0-length(q)*1.5+(FOG-0.5)*0.8);',
    ' float al=mix(0.97,0.08+0.34*smoothstep(0.3,0.95,FOG),op);',
    ' al=clamp(al*(1.0-0.55*uLift),0.0,1.0);',
    ' al*=mix(1.0,smoothstep(0.0,0.18,uv.y),uBot);',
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
    if (/[?&]gl=0(&|$)/.test(location.search)) return false;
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

  /* ------------------------------------------------------------------ size: the first screen, at about one megapixel (a third of that on phones) */
  var W = 1, Hc = 1, cx = 0.5, cy = 0.55;
  function measure() {
    if (!gl) return;
    W = Math.max(1, canvas.clientWidth); Hc = Math.max(1, canvas.clientHeight);
    if (anchor) { var r = anchor.getBoundingClientRect(), cr = canvas.getBoundingClientRect(); cx = (r.left + r.width / 2 - cr.left) / W; cy = 1 - (r.top + r.height / 2 - cr.top) / Hc; }
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var k = Math.min(1, Math.sqrt((LITE ? 0.3e6 : W < Hc ? 0.9e6 : 1.05e6) / (W * Hc * dpr * dpr)));
    var cw = Math.max(2, Math.round(W * dpr * k)), ch = Math.max(2, Math.round(Hc * dpr * k));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; gl.viewport(0, 0, cw, ch); }
  }

  /* ------------------------------------------------------------------ the clock: hold, then part outward and thin to nothing */
  var T0 = performance.now(), liftAt = 0, raf = 0, waitT = 0, lastDraw = 0, IDLE_MS = 33;   // 30 pictures a second is plenty for fog
  // for looking at one moment of it: index.html?intro=1&fogat=0.25 holds the fog that far through its clock (0..1), and it stays
  var AT = parseFloat((location.search.match(/[?&]fogat=([0-9.]+)/) || [])[1]);
  var HELD = AT >= 0 && AT < 1;
  function lifted(now) {
    if (!liftAt || now < liftAt) return 0;
    var x = clamp((now - liftAt) / LIFT);
    if (HELD) x = Math.min(x, AT);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }
  VEIL.introAt = function () { return liftAt ? (performance.now() - liftAt) / LIFT : -1; };
  function draw(p, now) {
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, (now - T0) / 1000);
    gl.uniform1f(U.uPart, p); gl.uniform1f(U.uLift, p);
    gl.uniform1f(U.uBot, 0.5);
    gl.uniform1f(U.uHaze, 1 - smooth(0.5, 1, p));
    gl.uniform2f(U.uC, cx, cy);
    gl.uniform1f(U.uGrain, 1);
    gl.uniform1f(U.uGrainK, Math.max(LITE ? 0.9 : 0, 0.62 * canvas.width / (W * Math.min(window.devicePixelRatio || 1, 1.5))));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    VEIL.draws++;
  }
  function frame(now) {
    raf = 0;
    if (!gl || VEIL.fogDone) return;
    // under the closed veil nothing can be seen: no pictures until just before it opens
    var wake = openAt() - 60 - now;
    if (wake > 0) { if (!waitT) waitT = setTimeout(function () { waitT = 0; kick(); }, wake); return; }
    if (now - lastDraw >= IDLE_MS - 3) {
      lastDraw = now;
      var p = lifted(now);
      if (liftAt && now >= liftAt && !HELD && (p >= 0.9995 || now - liftAt > LIFT + 400)) { over(); return; }   // the fog has gone: that was the last picture
      draw(p, now);
    }
    if (!d.hidden) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && gl && !VEIL.fogDone) raf = requestAnimationFrame(frame); }

  /* ------------------------------------------------------------------ the end of the fog: hide the canvas, give the memory back, stop for good */
  function over() {
    if (VEIL.fogDone) return;
    VEIL.fogDone = true;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (waitT) { clearTimeout(waitT); waitT = 0; }
    d.removeEventListener('veil-skip', onSkip);
    if (gl) { var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); gl = null; }
    canvas.style.display = 'none';
    h.classList.add('fog-done');
    if (VEIL.introTimes) VEIL.introTimes.done = Math.round(performance.now());
    window.removeEventListener('resize', onResize);
    d.removeEventListener('visibilitychange', kick);
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
  }
  function onResize() { if (!VEIL.fogDone) { measure(); kick(); } }
  // a tap skipped the veil (boot.js): the fog parts now
  function onSkip() {
    if (VEIL.fogDone) return;
    if (waitT) { clearTimeout(waitT); waitT = 0; }
    if (liftAt) liftAt = Math.min(liftAt, performance.now() + HOLD);
    kick();
  }

  /* ------------------------------------------------------------------ boot */
  if (!initGL()) {
    // no WebGL: no intro at all, the store as it is
    gl = null; VEIL.fogDone = true;
    h.classList.remove('intro');
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    return;
  }
  measure();
  VEIL.introTimes = { firstDraw: Math.round(performance.now()) };   // for checking how long it takes (ms since the page started loading)
  draw(0, performance.now());          // the first picture is drawn before the page is first shown: the forest never flashes
  h.classList.add('fog-on');
  // the fog starts to part once the forest photo is ready to show (or after 0.5 s at the most), so it parts onto the picture, not onto black
  var started = false;
  function start() { if (started) return; started = true; liftAt = Math.max(performance.now(), openAt()) + HOLD; VEIL.introTimes.liftAt = Math.round(liftAt); kick(); }
  setTimeout(start, WAIT);
  if (heroImg) {
    if (heroImg.complete && heroImg.naturalWidth) start();
    else if (heroImg.decode) heroImg.decode().then(start, start);
    else heroImg.addEventListener('load', start);
  } else start();
  if (!HELD) setTimeout(function () { if (!VEIL.fogDone) over(); }, openAt() + WAIT + HOLD + LIFT + 1500);   // the safety net: it can never stay
  window.addEventListener('resize', onResize);
  d.addEventListener('veil-skip', onSkip);
  d.addEventListener('visibilitychange', kick);
  kick();
})();
