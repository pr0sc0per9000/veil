/* VEIL, reveal: THE STAGE. One canvas, one camera move, scrubbed by scroll in both directions.

   What you see, top to bottom of the page (about three screens of scroll; see buildTL):
     hero      old black-and-white film under lifting fog (the approved hero; fog shader ported from concepts/store/fog.js)
     fog       the grey fog closes over the film. It has depth: far banks that barely move, the approved fog in the middle,
               and near wisps that grow and slide past the lens as you scroll.
               Which way it arrives is one switch per page (config.js vibes[...].fog):
                 'above'  it closes in from above and around, the camera walking forward into it (the original)
                 'below'  a bank rises from the bottom of the screen and swallows the film from the bottom up: the page descends into it
     jeans     the jeans rise out of the fog in full colour and full sharpness, and settle in the centre of the screen
     the turn  the fog rolls back from the jeans and the grainy black-and-white picture behind it turns out to be the scene.
               Four fronts travel outward from the jeans, one after another: the fog parts, the film lightens,
               colour creeps in (through the bright parts first), and sharpness arrives last
     held      the finished scene fills the whole screen, edge to edge, with nothing on it but the jeans; the camera keeps pushing in
     after     the pinned screen lets go and a plain dark section scrolls up: name, date, countdown, email form

   How: the canvas is transparent WebGL over two DOM layers (the hero <video>, later the scene <img>).
   It draws the fog, the grain and an "old film" copy of the scene photo (a small data: URI, because a shader
   on file:// can only sample data: images). Where the picture has developed, the canvas goes clear and the sharp
   <img> underneath shows through, registered to the pixel. So the last thing to arrive is true sharpness.
   The jeans are ordinary page content ABOVE the canvas: they are never fogged, faded or dimmed, only moved.
   Nothing is timed. Every value below is a function of the scroll position, so it plays the same forwards and backwards.
   Raw WebGL, no libraries, no build step. */
(function () {
  'use strict';
  var V = window.VEIL_VIBE_CFG || {};
  var d = document, h = d.documentElement, st = h.style;
  var VEIL = window.VEIL = window.VEIL || {};
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BELOW = V.fog === 'below';   // THE FOG DIRECTION SWITCH (config.js)
  var VID = V.video || null;       // THE VIDEO SWITCH (config.js): the scene is one of their own videos instead of a photo
  /* THE LIGHT VERSION (phones and tablets). boot.js puts class "lite" on <html> for touch screens (?lite=1 forces it, ?lite=0 turns it off).
     Joe, 30 Nov, on his phone: "pretty performance heavy... We need this to be much more light weight."
     On those screens the fog is drawn at about a third of the pixels and with a cheaper recipe (fewer layers of noise), and veil.css drops
     the effects a phone pays most for. Same page, same timeline, same look: a phone screen cannot show the difference, only feel the cost. */
  var LITE = h.classList.contains('lite');
  var hero = d.querySelector('[data-hero]');
  if (!hero) return;
  var video = hero.querySelector('video'), media = hero.querySelector('.hero-media');
  var world = d.querySelector('.world'), wimg = d.querySelector('.world-img'), canvas = d.querySelector('.stage');
  var run = d.querySelector('[data-run]'), pin = d.querySelector('[data-pin]');
  var jeans = d.querySelector('[data-jeans]'), arrive = d.querySelector('.arrive'), tail = d.querySelector('[data-tail]'), hdr = d.querySelector('.hdr');
  var portraitMQ = matchMedia('(max-aspect-ratio: 1/1)');

  /* THE TIMELINE, in screen-heights of scroll (0 = hero at rest, 1 = hero gone). Edit the numbers here.
     Desktop comes to about 2.9 screens from the hero to the end of the held scene; a phone to about 2.7
     (K_PHONE: a thumb travels further per swipe than a wheel does per notch, so the turn is a touch shorter there).
     The fog and the turn to colour keep the pace of the page this came from (concepts/clearing-contrast); the title cards that sat between them are gone. */
  var K_PHONE = 0.9;
  var TL = VEIL.TL = {};
  function buildTL() {
    var k = portraitMQ.matches ? K_PHONE : 1, T = TL;
    // THE FOG LENGTH. Joe, 30 Nov: "make the fog part slightly longer" (all three pages). It was closeB 0.62, riseA 0.72.
    // FOG_LEN stretches the closing; FOG_SHUT is how long it stays shut before the jeans start to rise. 1 and 0.10 give the old timing.
    // Joe, 30 Nov, later: "only a slight bit longer and make it not come jump up like that when im scrolling it needs to stay in place
    // and let ME come down to it." So fog from below is now FIXED IN THE PAGE: it lies under the hero and moves exactly as far as you scroll
    // (see FOG_R0 in apply). Scrolling one full screen is what it takes to be inside it, so its closing is one screen long.
    var FOG_LEN = BELOW ? 1.644 : 1.35, FOG_SHUT = BELOW ? 0.10 : 0.16;
    T.closeA = 0.03; T.closeB = 0.03 + 0.59 * FOG_LEN;          // the fog closes over the film
    T.fogK = T.closeB / 0.62;                                   // how much longer the closing is than the original (scales the fog's own depth cues)
    T.riseA = T.closeB + FOG_SHUT;  T.riseB = T.riseA + 0.95 * k;   // the jeans rise out of the fog and settle in the centre
    T.fogA  = T.riseA + 0.14 * k; T.fogB  = T.fogA  + 0.80 * k; // 1. the fog parts around them: black-and-white film behind it
    T.toneA = T.riseA + 0.50 * k; T.toneB = T.toneA + 0.65 * k; // 2. the film lightens
    T.colA  = T.riseA + 0.66 * k; T.colB  = T.colA  + 0.96 * k; // 3. colour creeps outward: the slowest of the four
    T.shpA  = T.riseA + 0.92 * k; T.shpB  = T.shpA  + 0.88 * k; // 4. sharpness arrives last
    T.done  = T.shpB;                                           // the canvas is clear: only the real photo is left, the whole screen
    T.end   = T.done + 0.40 * k;                                // the finished scene is held to here, then the page scrolls on
    T.hdrA  = T.shpA + 0.45 * (T.shpB - T.shpA); T.hdrB = T.shpB;   // the header slides back in as the picture comes sharp
    T.zoomA = T.fogA; T.zoomB = T.end + 0.75;                   // the scene pushes in, slowly, all the way through the hold
    if (reduced) { T.hdrA = 0.985; T.hdrB = 1; }
    return T;
  }
  buildTL();
  /* the four fronts (fog, tone, colour, sharpness): how wide each soft edge is, in screen heights, and how much the edge is shaped by
     the drifting fog (big tongues, fine fingers) and by the picture itself (colour comes through the bright parts first: config.js lead) */
  var BAND = [0.62, 0.44, 0.38, 0.34], NZ = [1.5, 0.55, V.lead != null ? V.lead : 0.95];
  /* how far past the jeans (M0) and past the far corner (M1) each front's travel is padded, in edge-widths: just enough that nothing
     shows before its ramp starts and nothing is left when it ends, so none of the scroll is spent on a front that is off screen */
  var M0 = [0.98, 0.5, 0.55, 0.72], M1 = [0.98, 0.3, 0.05 + 0.3 * Math.max(0, NZ[2] - 0.95), 0.72];

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(a, b, x) { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function easeIO(x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function creep(x) { return 0.7 * x + 0.3 * x * x * (3 - 2 * x); }   // a front: starts gently, travels steadily, settles
  function pair(str, fb) { var m = String(str || '').match(/(-?[\d.]+)%\s+(-?[\d.]+)%/); return m ? [parseFloat(m[1]) / 100, parseFloat(m[2]) / 100] : fb; }

  /* ------------------------------------------------------------------ hero: fog lifts on load, exactly as approved */
  var beat = window.VEIL_BEAT || 830;
  var openAt = (reduced || h.classList.contains('no-veil')) ? 0 : beat * (h.classList.contains('intro') ? 2.5 : 1.4);
  setTimeout(function () { if (video && !reduced) { try { video.currentTime = 0; } catch (e) {} } hero.classList.add('lifted'); }, reduced ? 0 : openAt + 150);
  setTimeout(function () { hero.classList.add('shown'); }, reduced ? 0 : openAt + 1200);
  if (h.classList.contains('intro')) { // a tap skips the long first-visit intro
    var skip = function () { h.classList.remove('intro'); h.classList.add('no-veil'); };
    d.addEventListener('pointerdown', skip, { once: true });
    setTimeout(function () { d.removeEventListener('pointerdown', skip); }, beat * 3);
  }
  if (video) {
    video.muted = true; video.defaultMuted = true; video.playsInline = true;
    var lastT = 0;
    // the fog breathes back in over the last second of the shot, so the loop point is never seen
    video.addEventListener('timeupdate', function () {
      var t = video.currentTime, dur = video.duration || 0;
      if (dur && t > dur - 0.95) hero.classList.add('breath');
      if (t < lastT - 1) setTimeout(function () { hero.classList.remove('breath'); }, 120);
      lastT = t;
    });
  }

  /* ------------------------------------------------------------------ shaders */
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
    'uniform float uPart,uLift,uCy,uBot,uShut;',          // hero fog (approved)
    'uniform float uWalk,uDepth,uDark;',                   // how far we have gone in (screens); far banks + near wisps join in; the closed fog settles a little darker
    'uniform float uBelow,uRise,uLamp,uDrop;',             // fog from below: 1 = on, how high the bank has risen, the light moving down to it, the field drifting up
    'uniform float uPhase;',                               // 0 = film (video) underneath, 1 = the scene underneath
    'uniform vec4 uF,uBand; uniform vec3 uNz;',            // the four fronts travelling out from the jeans: fog, tone, colour, sharpness
    'uniform float uDay,uShove,uCap;',
    'uniform vec2 uO,uZo;',                                // uO: where the colour opens from (the jeans). uZo: the point the camera pushes toward
    'uniform vec3 uMist;',                                 // the daylight the fog catches
    'uniform sampler2D uTex; uniform vec2 uTexel; uniform vec4 uMap; uniform float uZoom,uHasTex;',
    'uniform float uGrain,uGrainK,uFlick;',
    'void main(){',
    ' float ASP=uRes.x/uRes.y; vec2 uv=vUv; float t=uTime;',
    ' vec2 sv=vec2(uv.x,1.0-uv.y);',
    ' vec2 o=vec2(uZo.x,1.0-uZo.y);',
    ' vec2 K=vec2(ASP,1.0)*(ASP<1.0?1.0:1.6/ASP);',
    // how far this pixel is from the jeans: a tall capsule around them, in screen heights, so every front hugs their outline
    ' vec2 dj=sv-uO; dj.x*=ASP; dj.y=sign(dj.y)*max(abs(dj.y)-uCap,0.0);',
    ' float dist=length(dj); vec2 dn=dj/max(dist,0.0005);',
    // PARTING WITH WEIGHT: the opening shoves the fog ahead of it, so the banks roll outward instead of fading where they stand
    ' float sx=(dist-uF.x-0.08)/0.32; float shove=uShove*exp(-sx*sx);',
    ' vec2 um=uv-vec2(dn.x/ASP,-dn.y)*shove;',
    ' um.y-=uDrop;',                                       // (fog from below) the whole field drifts up the screen as the page goes down
    // THE MIDDLE FOG (as approved): a slow domain warp under two octave bands moving at different speeds.
    // The whole field is scaled away from the vanishing point as we go in.
    ' vec2 p=(o+(um-o)/(1.0+uWalk*0.5))*K;',
    ' vec2 warp=vec2(fbm2(p*0.9+vec2(t*0.021,0.0)),fbm2(p*0.9+vec2(5.2,-t*0.017)));',
    ' float F1=fbm(p*1.35+warp*1.3+vec2(t*0.013,t*0.004));',
    '#ifdef LITE',
    ' float f2=fbm2(p*3.2-warp*0.7+vec2(-t*0.026,t*0.011));',
    '#else',
    ' float f2=fbm(p*3.2-warp*0.7+vec2(-t*0.026,t*0.011));',
    '#endif',
    ' float FOG=clamp(F1*0.78+f2*0.34-0.06,0.0,1.0);',
    // DEPTH. Far banks: big, dim, and they barely move.
    '#ifdef LITE',
    ' float FAR=0.5;',
    '#else',
    ' float FAR=fbm2((o+(um-o)/(1.0+uWalk*0.14))*K*0.8+vec2(11.3+t*0.005,4.1));',
    '#endif',
    // Near wisps: two generations. Each is born small and far, grows as it comes to the lens, and thins out as it passes.
    ' float c0=uWalk*0.85, c1=c0+0.5; float ph0=fract(c0), ph1=fract(c1), g0=floor(c0), g1=floor(c1);',
    ' vec2 wq=(warp-0.5)*0.2;',
    ' vec2 q0=(o+(um-o)/exp2(2.8*ph0-0.6))*K+wq, q1=(o+(um-o)/exp2(2.8*ph1-0.6))*K-wq.yx;',
    ' float w0=fbm2(q0*vec2(1.3,2.9)+vec2(g0*7.31,g0*3.17)+vec2(t*0.02,-t*0.008));',
    ' float w1=fbm2(q1*vec2(1.3,2.9)+vec2(g1*5.11+13.7,g1*2.63)+vec2(t*0.02,-t*0.008));',
    ' float NEAR=clamp(smoothstep(0.36,0.96,w0)*smoothstep(0.0,0.3,ph0)*(1.0-smoothstep(0.6,1.0,ph0))',
    '   +smoothstep(0.36,0.96,w1)*smoothstep(0.0,0.3,ph1)*(1.0-smoothstep(0.6,1.0,ph1)),0.0,1.0)*uDepth;',
    // mostly dark; soft light falls into the densest fog: from above (approved), or from below when the fog rises from there
    ' vec2 gk=vec2(ASP<1.0?ASP*1.1:0.9,1.0);',
    ' vec2 gq=(uv-vec2(0.5,1.08))*gk; float glow=exp(-dot(gq,gq)*3.2);',
    ' vec2 gb=(uv-vec2(0.5,-0.08))*gk; glow=mix(glow,exp(-dot(gb,gb)*3.2),uLamp);',
    ' float mid=smoothstep(0.2,0.9,FOG);',
    ' vec3 lamp=vec3(0.17,0.18,0.185)*glow*(0.3+0.7*FOG);',
    ' vec3 night=(mix(vec3(0.055,0.06,0.066),vec3(0.38,0.405,0.42),mid)+lamp)*0.9;',                          // the approved hero fog
    ' vec3 farC=vec3(0.066,0.072,0.078)+vec3(0.16,0.172,0.18)*smoothstep(0.28,0.82,FAR)*(0.55+0.9*glow);',
    ' vec3 deep=(mix(farC,vec3(0.37,0.395,0.41),mid*0.9)+lamp)*0.9;',                                         // the gaps open onto the far banks, not onto black
    ' night=mix(night,deep,uDepth);',
    ' night=mix(night,vec3(0.52,0.55,0.57)*(0.5+0.5*sqrt(glow)),NEAR*0.7);',                                  // near wisps cross in front, catching more light
    // once it has closed the fog settles a little darker and calmer, so the first colour (the jeans) has something to come out of
    ' night=mix(night,night*0.86+0.004,uDark);',
    ' night*=1.0+uFlick*0.45*uDark;',
    ' float FOGD=clamp(FOG+NEAR*0.25,0.0,1.0);',
    ' vec2 gp=gl_FragCoord.xy*uGrainK+floor(t*18.0)*vec2(17.13,29.71);',
    ' float gr=(vnoise(mat2(0.866,0.5,-0.5,0.866)*gp)+vnoise(mat2(0.326,0.945,-0.945,0.326)*gp*0.57+7.7))*0.78-0.78;',   // two turned layers: grain, not a weave

    ' if(uPhase<0.5){',
    // HERO: an opening grows from the subject outward, its edge shaped by the fog itself (approved). Scrolling closes it again.
    '  vec2 q=(uv-vec2(0.5,uCy))*vec2(ASP<1.0?ASP*1.25:1.0,1.0);',
    '  float th=1.45-uPart*2.7; float op=smoothstep(th-0.32,th,1.0-length(q)*1.5+(FOG-0.5)*0.8);',
    '  float al=mix(0.97,0.08+0.34*smoothstep(0.3,0.95,FOG),op);',
    '  al=clamp(al*(1.0-0.55*uLift),0.0,1.0);',
    '  al*=mix(1.0,smoothstep(0.0,0.18,uv.y),uBot);',     // at rest the foot of the hero stays clean for the words
    // FOG FROM BELOW: a bank rises from the foot of the screen and swallows the film from the bottom up. Its top edge is the fog's own
    // shape (big billows, fine fingers), and the near wisps lick up just ahead of it instead of crossing the whole screen.
    '  float edge=uRise+(FOG-0.5)*0.46+(warp.x-0.5)*0.3;',
    '  float bank=(1.0-smoothstep(edge-0.36,edge,uv.y))*uBelow;',
    '  float ahead=mix(1.0,1.0-smoothstep(edge-0.1,edge+0.3,uv.y),uBelow);',
    '  al=max(al,NEAR*0.62*ahead);',                      // near wisps cross in front of the film
    '  al=max(al,bank);',
    '  al=mix(al,1.0,uShut);',
    '  vec3 c=night+gr*uGrain*0.05;',
    '  gl_FragColor=vec4(c*al,al); return;',
    ' }',

    // THE SCENE. Four fronts leave the jeans one after another. Each has a wide, soft, living edge: big slow tongues and fine
    // fingers that drift with the fog; thin fog goes before thick; colour comes through the bright parts before the shadows.
    ' float lobe=(warp.x-0.5)*uNz.x+(f2-0.5)*uNz.y;',
    ' float rA=(uF.x-dist)/uBand.x+lobe*0.6+(0.5-FOGD)*1.15;',   // 1. the fog parts
    ' float rB=(uF.y-dist)/uBand.y+lobe;',                       // 2. the film lightens
    ' float rD=(uF.w-dist)/uBand.w+lobe;',                       // 4. sharpness
    // the old-film copy of the scene, same framing and zoom as the sharp <img> underneath
    ' vec2 zp=uZo+(sv-uZo)/uZoom;',
    ' vec2 iuv=vec2(uMap.x+zp.x*uMap.z,uMap.y+zp.y*uMap.w);',
    ' float soft=1.0-smoothstep(0.0,0.8,rD);',           // low-res and soft, focusing last
    ' float bias=soft*1.8; vec2 r=uTexel*exp2(bias)*0.9;',
    ' iuv+=vec2(sin(t*1.9),cos(t*1.3))*0.00035*soft;',    // the faintest gate weave: slow, a third of a pixel
    ' vec3 col=(texture2D(uTex,iuv,bias).rgb*2.0+texture2D(uTex,iuv+r*vec2(1.0,0.35),bias).rgb+texture2D(uTex,iuv+r*vec2(-0.35,1.0),bias).rgb',
    '   +texture2D(uTex,iuv+r*vec2(-1.0,-0.35),bias).rgb+texture2D(uTex,iuv+r*vec2(0.35,-1.0),bias).rgb)/6.0;',
    ' col*=uHasTex;',
    ' float L=dot(col,vec3(0.299,0.587,0.114));',
    ' float rC=(uF.z-dist)/uBand.z+lobe+(L-0.34)*uNz.z;',        // 3. colour
    ' float hand=smoothstep(0.5,1.0,rD);',                // hand over to the razor-sharp photo underneath
    ' float lit=max(smoothstep(0.0,1.0,rB),hand);',
    ' float sat=max(smoothstep(0.0,1.0,rC),hand);',
    ' float Lf=pow(L,0.84)*0.64+0.05;',                  // old film: dim, flat, blacks lifted
    ' float Lt=mix(Lf,L,lit);',
    ' vec3 toned=col*(Lt/max(L,0.004));',
    ' vec3 film=mix(vec3(Lt)*vec3(0.985,1.0,1.02),toned,sat);',
    ' float vg=1.0-0.34*smoothstep(0.35,1.05,length((sv-0.5)*vec2(1.0,0.9))*1.35)*(1.0-lit);',
    ' film*=vg;',
    ' float bx2=(rC-0.45)/0.55; float bloom=exp(-bx2*bx2)*(1.0-hand);',     // light arrives with the colour
    ' film+=film*bloom*0.15+uMist*bloom*0.03;',
    ' film+=gr*uGrain*0.085*(1.0-0.45*sat)*(1.0-smoothstep(0.05,0.8,rD));',
    ' film*=1.0+uFlick*(1.0-lit);',
    // the fog over it: night fog far from the opening, catching the daylight near it
    ' float fa=1.0-smoothstep(0.0,1.0,rA);',
    ' float day=smoothstep(-1.05,0.35,rA)*uDay;',
    ' float mL=dot(uMist,vec3(0.299,0.587,0.114));',
    ' vec3 mist=mix(vec3(mL),uMist,0.35+0.65*sat)*(0.30+0.70*FOGD);',
    ' vec3 fogc=mix(night,night*1.58+mist*0.13,day)+gr*uGrain*0.05;',   // lit from behind: the banks keep their shape, the thin places glow
    ' vec3 scene=mix(film,fogc,fa);',
    ' float A=1.0-hand;',
    ' gl_FragColor=vec4(scene*A,A);',
    '}'
  ].join('\n');

  var gl = null, isGL2 = false, U = {}, tex = null, texAi = 1.7778, hasTex = 0, texel = [1 / 1280, 1 / 720], texKey = null;
  function sh(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('[veil stage]', gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  function initGL() {
    if (reduced || !canvas || /[?&]gl=0(&|$)/.test(location.search)) return false;
    var opts = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };
    try { gl = canvas.getContext('webgl2', opts); isGL2 = !!gl; if (!gl) gl = canvas.getContext('webgl', opts); } catch (e) { gl = null; }
    if (!gl) return false;
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('[veil stage]', gl.getProgramInfoLog(pr)); return false; }
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uRes', 'uTime', 'uPart', 'uLift', 'uCy', 'uBot', 'uShut', 'uWalk', 'uDepth', 'uDark', 'uBelow', 'uRise', 'uLamp', 'uDrop', 'uPhase', 'uF', 'uBand', 'uNz', 'uDay', 'uShove', 'uCap', 'uO', 'uZo', 'uMist',
      'uTex', 'uTexel', 'uMap', 'uZoom', 'uHasTex', 'uGrain', 'uGrainK', 'uFlick'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    gl.clearColor(0, 0, 0, 0);
    // a 1x1 stand-in until the film copy arrives
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 22, 22, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.uniform1i(U.uTex, 0);
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; fallback(); });
    return true;
  }
  /* A VIDEO SCENE (config.js vibes[...].video). The sharp layer underneath is a <video> instead of an <img>, and the "old film" copy is
     that same video, one frame at a time: every frame it shows is handed to the shader, so the black-and-white film and the colour video
     under it are the same moving picture. The clip arrives as text inside media/vid-NAME.js (a page opened from a file cannot give a video
     FILE to a shader) and is turned back into a video here. It plays, silent and looping, only while the scene is on screen. */
  var vidReady = false, vidT = -1, vidBad = false, vcan = null;
  function playVid(on) {
    if (!VID || !wimg || !wimg.play || !vidReady) return;
    if (on) { var pp = wimg.play(); if (pp && pp.catch) pp.catch(function () {}); } else wimg.pause();
  }
  function loadVid() {
    if (texKey === 'v' || !wimg) return;
    texKey = 'v';
    var s = d.createElement('script');
    s.src = 'media/vid-' + VID + '.js';
    s.onload = function () {
      var T = window.VEIL_VID; window.VEIL_VID = null;
      if (!T) return;
      var url = T.src;
      try {
        var bin = atob(T.src.slice(T.src.indexOf(',') + 1)), n = bin.length, u8 = new Uint8Array(n);
        for (var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
        url = URL.createObjectURL(new Blob([u8], { type: 'video/mp4' }));
      } catch (e) {}
      wimg.muted = true; wimg.defaultMuted = true; wimg.loop = true; wimg.playsInline = true;
      if (V.rate) wimg.defaultPlaybackRate = wimg.playbackRate = V.rate;
      wimg.addEventListener('loadeddata', function () {
        texAi = wimg.videoWidth / wimg.videoHeight; texel = [1 / wimg.videoWidth, 1 / wimg.videoHeight];
        vidReady = true; measure(); playVid(!!state.scene); kick();
      });
      wimg.src = url;
    };
    d.head.appendChild(s);
  }
  // the frame the video is showing right now becomes the film copy (only when it has moved on to a new frame)
  function vidFrame() {
    if (!gl || !vidReady || vidBad || wimg.readyState < 2 || wimg.currentTime === vidT) return;
    vidT = wimg.currentTime;
    try {
      var src = wimg;
      if (!isGL2) { // WebGL1 only mipmaps power-of-two textures
        if (!vcan) { vcan = d.createElement('canvas'); vcan.width = vcan.height = 1024; }
        vcan.getContext('2d').drawImage(wimg, 0, 0, 1024, 1024); src = vcan; texel = [1 / 1024, 1 / 1024];
      }
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (!hasTex) {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        hasTex = 1;
      }
    } catch (e) { vidBad = true; console.warn('[veil stage] video frame', e && e.message); }
  }

  // The film copy: media/tex-PHOTO-l.js (landscape) or tex-PHOTO-p.js (phone crop) sets window.VEIL_TEX to a data: URI.
  function loadTex() {
    if (VID) { loadVid(); return; }
    if (!gl) return;
    var key = portraitMQ.matches ? 'p' : 'l';
    if (key === texKey) return;
    texKey = key;
    var s = d.createElement('script');
    s.src = 'media/tex-' + (V.photo || 'forest') + '-' + key + '.js';
    s.onload = function () {
      var T = window.VEIL_TEX; window.VEIL_TEX = null;
      if (!T || key !== texKey || !gl) return;
      var im = new Image();
      im.onload = function () {
        if (key !== texKey || !gl) return;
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

  /* ------------------------------------------------------------------ no WebGL: a plain fog fade, same timeline */
  function fallback() {
    h.classList.add('no-gl');
    if (canvas) canvas.style.display = 'none';
    if (!d.querySelector('.fogfall')) { var f = d.createElement('div'); f.className = 'fogfall'; f.setAttribute('aria-hidden', 'true'); d.body.insertBefore(f, canvas ? canvas.nextSibling : null); }
  }

  /* ------------------------------------------------------------------ geometry shared by the shader and the <img> */
  var W = 1, Hc = 1, heroH = 1, pinH = 1, runTop = 1, geo = null, Z = [1, 1.2];
  function measure() {
    buildTL();
    heroH = Math.max(1, hero.offsetHeight);
    pinH = pin ? Math.max(1, pin.offsetHeight) : heroH;
    // the run is exactly as tall as the timeline needs: the pinned screen lets go at TL.end
    if (run && !reduced) run.style.height = Math.round((TL.end - 1) * heroH + pinH) + 'px';
    runTop = run ? Math.round(run.getBoundingClientRect().top + (window.pageYOffset || 0)) : heroH;
    var box = (gl && canvas.clientWidth) ? canvas : world;
    W = Math.max(1, box.clientWidth); Hc = Math.max(1, box.clientHeight);
    var port = portraitMQ.matches;
    var zo = (port ? V.oP : V.o) || [0.5, 0.5];
    var pos = pair(port ? V.posP : V.pos, [0.5, 0.5]);
    Z = (port ? V.zoomP : V.zoom) || [1, 1.2];
    var asp = W / Hc, ai = (hasTex || vidReady) ? texAi : (VID ? 0.5625 : port ? 0.5622 : 1.7778);
    // object-fit: cover + object-position, as numbers:  image u = map.x + x * map.z,  v = map.y + y * map.w
    var map = asp > ai ? [0, pos[1] * (1 - ai / asp), 1, ai / asp] : [pos[0] * (1 - asp / ai), 0, asp / ai, 1];
    geo = { zo: zo, asp: asp, map: map, ox: 0.5, oy: 0.5, cap: 0.28, f0: [0, 0, 0, 0], f1: [2, 2, 2, 2], band: BAND };
    if (jeans && arrive) {
      // where the jeans come to rest on the pinned screen (layout numbers, so the rise transform does not disturb them),
      // nudged by this vibe's bloom offset: that is the point the colour opens from
      var jw = jeans.offsetWidth, jh = jeans.offsetHeight, bl = (port ? V.bloomP : V.bloom) || [0, 0];
      var ox = (jeans.offsetLeft + jw / 2) / W + bl[0] / asp, oy = (jeans.offsetTop + jh / 2) / Hc + bl[1];
      var hw = jw / 2 / Hc, cap = jh / 2 / Hc * 0.74, far = 0;
      // how far each front has to travel to fill the screen from there
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (c) { far = Math.max(far, Math.hypot((c[0] - ox) * asp, Math.max(Math.abs(c[1] - oy) - cap, 0))); });
      var bk = port ? 0.74 : 1;   // a phone is narrow: tighter edges, or the whole turn would read as one soft fade
      geo.ox = ox; geo.oy = oy; geo.cap = cap; geo.band = BAND.map(function (b) { return b * bk; });
      geo.f0 = geo.band.map(function (b, i) { return hw * 0.55 - b * M0[i]; });
      geo.f1 = geo.band.map(function (b, i) { return far + b * (1 + M1[i]) + 0.02; });
    }
    if (gl) {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);            // DPR capped at 1.5, and about one megapixel: fog and film are soft
      var k = Math.min(1, Math.sqrt((LITE ? 0.3e6 : port ? 0.9e6 : 1.05e6) / (W * Hc * dpr * dpr)));   // the light version: about a third of that
      var cw = Math.max(2, Math.round(W * dpr * k)), ch = Math.max(2, Math.round(Hc * dpr * k));
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; gl.viewport(0, 0, cw, ch); }
    }
  }

  /* ------------------------------------------------------------------ one frame: scroll position in, everything out */
  var sm = -1, raf = 0, last = 0, T0 = performance.now(), state = {}, flick = 0, flickAt = 0;
  var lastDraw = 0, IDLE_MS = 33;   // while nothing is scrolling the fog only drifts, slowly: 30 pictures a second is plenty (half the work)
  function set(k, v) { if (state[k] !== v) { state[k] = v; return true; } return false; }
  function front(i, s, a, b) { return geo.f0[i] + (geo.f1[i] - geo.f0[i]) * creep(clamp((s - a) / (b - a))); }
  function apply(s, now) {
    var close = easeIO(clamp((s - TL.closeA) / (TL.closeB - TL.closeA)));
    var scene = s >= TL.closeB;
    var done = s >= TL.done;
    var zx = clamp((s - TL.zoomA) / (TL.zoomB - TL.zoomA));
    var z = +(Z[0] + (Z[1] - Z[0]) * zx * zx * (3 - 2 * zx)).toFixed(5);
    var y = window.pageYOffset || 0;

    // DOM side
    if (set('close', close.toFixed(3))) { hero.style.setProperty('--close', state.close); hero.style.setProperty('--shut', smooth(0.8, 1, close).toFixed(3)); }
    if (set('scene', scene)) {
      h.classList.toggle('in-scene', scene);         // veil.css: the dark floor under the hero (fog from below) lets go here
      world.style.opacity = scene ? '1' : '0.001';   // kept painted (and decoded) under the film, so it is there the instant the fog shuts
      media.style.visibility = scene ? 'hidden' : 'visible';
      if (video) { if (scene) video.pause(); else { var pp = video.play(); if (pp && pp.catch) pp.catch(function () {}); } }
      playVid(scene);                                // a video scene plays only while it is the picture on screen
    }
    if (set('z', z)) st.setProperty('--z', String(z));
    // the film grain lies over the hero and the closing fog, and is gone before the jeans come into view: nothing sits on top of them, ever
    if (set('grain', (1 - smooth(TL.riseA - 0.06, TL.riseA + 0.07, s)).toFixed(3))) st.setProperty('--grain', state.grain);
    if (set('atmos', (1 - smooth(0.3 * TL.fogK, 0.64 * TL.fogK, s)).toFixed(3))) st.setProperty('--atmos', state.atmos);
    if (set('cue', (1 - clamp(s * 6)).toFixed(3))) st.setProperty('--cue', state.cue);
    if (set('scrolled', s > 1)) h.classList.toggle('scrolled', state.scrolled);

    // THE JEANS RISE: they come up from below the screen and settle, with weight, in its centre.
    // `off` is how far below their resting place they are right now. The pinned screen itself is still on its way up the page
    // until the hero has gone (s < 1), so its own position is taken out: the jeans follow one smooth curve the whole way.
    var rise = clamp((s - TL.riseA) / (TL.riseB - TL.riseA));
    var off = reduced ? 0 : Math.pow(1 - rise, 1.35) * (pinH + 2);
    var ty = off - Math.max(0, runTop - y);
    if (arrive && !reduced && set('ty', ty.toFixed(1))) arrive.style.transform = 'translate3d(0,' + state.ty + 'px,0)';
    // the scene falls back behind them: a trace in the fog (it lifts them off it), the rest as the picture comes sharp
    if (set('fall', (0.12 + 0.88 * smooth(TL.colA + 0.2, TL.done, s)).toFixed(3))) st.setProperty('--fall', state.fall);

    // header: it leaves with the hero (so nothing ever slides underneath its words), stays away through the fog and the turn,
    // and slides back down, small logo and all, as the picture comes sharp. All scrubbed.
    // Over the scene it has at most a faint shade behind its words (config.js hdrShade); over the closing dark section it is plain black.
    var shade, hx = smooth(TL.hdrA, TL.hdrB, s);
    if (y <= 240 && hx <= 0) {
      shade = 0.55 * (1 - smooth(0, 200, y));
      if (set('hmode', 'ride')) { hdr.style.transition = 'none'; h.classList.remove('hdr-off'); }
      hdr.style.transform = 'translate3d(0,' + (-y) + 'px,0)';
      hdr.style.opacity = y < 140 ? '' : String(1 - smooth(140, 220, y));
    } else if (hx <= 0) {
      shade = 0;
      if (set('hmode', 'off')) { hdr.style.transition = 'none'; hdr.style.transform = 'translate3d(0,-110%,0)'; hdr.style.opacity = '0'; h.classList.add('hdr-off'); }
    } else {
      shade = (V.hdrShade != null ? V.hdrShade : 0.2) * hx;
      if (set('hmode', 'fixed')) { hdr.style.transition = 'none'; hdr.style.opacity = ''; h.classList.remove('hdr-off'); }
      if (set('hy', ((1 - hx) * -110).toFixed(1))) hdr.style.transform = hx >= 1 ? '' : 'translate3d(0,' + state.hy + '%,0)';
    }
    if (set('hdr', shade.toFixed(3))) st.setProperty('--hdr-now', state.hdr);
    if (tail) {   // the dark closing section reaches the header: the header goes plain black with it
      var hh = hdr ? hdr.offsetHeight : 64;
      if (set('solid', (reduced || s > TL.riseB) && tail.getBoundingClientRect().top <= hh)) h.classList.toggle('hdr-solid', state.solid);
    }
    if (!gl) { // fallback fog
      if (set('ff', (close * (1 - smooth(TL.fogA, TL.fogB, s))).toFixed(3))) st.setProperty('--fogfall', state.ff);
      if (set('dev', smooth(TL.toneA, TL.shpB, s).toFixed(3))) st.setProperty('--dev', state.dev);
      return;
    }
    if (set('cv', !done)) canvas.style.visibility = done ? 'hidden' : 'visible';
    if (done) return;

    // GL side
    if (VID && scene) vidFrame();
    var t = (now - T0) / 1000, p = 1;
    if (!scene) { p = parseFloat(getComputedStyle(hero).getPropertyValue('--p')); if (isNaN(p)) p = 1; }
    // fog from above: the opening around the subject closes in. Fog from below: the opening stays as it is and a bank rises over it.
    var part = BELOW ? p : p * (1 - close);
    if (now - flickAt > 70) { flickAt = now; flick = (Math.random() - 0.5) * 0.07; }
    var fogx = clamp((s - TL.fogA) / (TL.fogB - TL.fogA));
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, t);
    gl.uniform1f(U.uPart, part); gl.uniform1f(U.uLift, part); gl.uniform1f(U.uCy, 0.45);
    gl.uniform1f(U.uBot, 1 - smooth(0, 0.2, s));
    /* FOG FROM BELOW IS FIXED IN THE PAGE. It does not rise to meet you: you scroll down into it. Its top edge and its whole pattern move
       up the screen by exactly the distance scrolled (1 screen of scroll = 1 screen of travel), and nothing else about it moves while it closes:
       no camera push, no easing. FOG_R0 is where its top edge sits when the page is at rest, as a height on the screen (0 = the bottom edge),
       so the bank starts just under the hero. The film left above the bank thickens into fog over the last stretch (uShut).
       After it has shut, the page is pinned and the fog goes back to the slow drift and the push it always had. */
    var FOG_R0 = -0.09, lin = clamp((s - TL.closeA) / (TL.closeB - TL.closeA)), past = Math.max(0, s - TL.closeB);
    gl.uniform1f(U.uShut, BELOW ? smooth(0.6, 1, lin) : smooth(0.78, 1, close));
    gl.uniform1f(U.uWalk, BELOW ? past : s);
    gl.uniform1f(U.uDepth, smooth(0, 0.34 * TL.fogK, s));
    gl.uniform1f(U.uDark, smooth(0.26 * TL.fogK, 0.64 * TL.fogK, s) * (1 - smooth(TL.riseA + 0.08, TL.fogA + 0.32, s)));
    gl.uniform1f(U.uBelow, BELOW ? smooth(0, 0.14, s) : 0);      // nothing of the bank shows on the hero at rest (the approved hero is untouched)
    gl.uniform1f(U.uRise, FOG_R0 + Math.min(s, TL.closeB));      // the top of the bank, as a height on the screen (0 = bottom, 1 = top): scroll in, same distance out
    gl.uniform1f(U.uLamp, BELOW ? smooth(0.02, 0.5, lin) : 0);   // the light goes down to where the fog is
    // the pattern travels with the page too; once shut it eases, without a jolt, into the half-speed drift it has during the turn
    gl.uniform1f(U.uDrop, BELOW ? (s <= TL.closeB ? s : TL.closeB + 0.5 * past + 0.06 * (1 - Math.exp(-past / 0.12))) : 0);
    gl.uniform1f(U.uPhase, scene ? 1 : 0);
    gl.uniform4f(U.uF, front(0, s, TL.fogA, TL.fogB), front(1, s, TL.toneA, TL.toneB), front(2, s, TL.colA, TL.colB), front(3, s, TL.shpA, TL.shpB));
    gl.uniform4f(U.uBand, geo.band[0], geo.band[1], geo.band[2], geo.band[3]);
    gl.uniform3f(U.uNz, NZ[0], NZ[1], NZ[2]);
    gl.uniform1f(U.uDay, smooth(-0.12, 0.3, fogx + (s < TL.fogA ? (s - TL.fogA) : 0)));
    gl.uniform1f(U.uShove, 0.085 * smooth(0, 0.18, fogx));
    gl.uniform1f(U.uCap, geo.cap);
    // the fronts open from wherever the jeans are right now
    gl.uniform2f(U.uO, geo.ox, geo.oy + off / Hc); gl.uniform2f(U.uZo, geo.zo[0], geo.zo[1]);
    var m = V.mist || [0.85, 0.86, 0.86]; gl.uniform3f(U.uMist, m[0], m[1], m[2]);   // neutral: the only colour is the photograph
    gl.uniform2f(U.uTexel, texel[0], texel[1]);
    gl.uniform4f(U.uMap, geo.map[0], geo.map[1], geo.map[2], geo.map[3]);
    gl.uniform1f(U.uZoom, z); gl.uniform1f(U.uHasTex, hasTex);
    gl.uniform1f(U.uGrain, 1); gl.uniform1f(U.uGrainK, Math.max(LITE ? 0.9 : 0, 0.62 * canvas.width / (W * Math.min(window.devicePixelRatio || 1, 1.5))));   // on the small canvas the grain stays as fine as it can be
    gl.uniform1f(U.uFlick, flick);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function frame(now) {
    raf = 0;
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    var target = (window.pageYOffset || 0) / heroH;
    // a touch of ease so wheel steps read as one slow, controlled move
    var moving = sm !== target;
    if (sm < 0 || reduced) sm = target; else { sm += (target - sm) * (1 - Math.exp(-dt * 11)); if (Math.abs(target - sm) < 0.0004) sm = target; }
    if (moving || now - lastDraw >= IDLE_MS - 3) { lastDraw = now; apply(sm, now); }
    // keep drawing while the fog is on screen (it drifts on its own); afterwards only when the scroll moves
    if ((gl && sm < TL.done && !d.hidden) || sm !== target) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  VEIL.kick = kick;

  /* ------------------------------------------------------------------ slow, controlled jumps (the Scroll cue, the header logo) */
  var jump = 0;
  function stopJump() { if (jump) { cancelAnimationFrame(jump); jump = 0; } }
  VEIL.scrollTo = function (y, done) {
    stopJump();
    var max = Math.max(0, d.documentElement.scrollHeight - window.innerHeight);
    y = Math.max(0, Math.min(max, Math.round(y)));
    var y0 = window.pageYOffset, dist = y - y0, n = Math.abs(dist) / window.innerHeight;
    if (reduced || Math.abs(dist) < 4) { window.scrollTo(0, y); if (done) done(); return; }
    // down: the whole move plays like a film. Up: back to the top without the wait.
    var ms = dist > 0 ? Math.min(14000, 800 + 3100 * n) : Math.min(3800, 700 + 900 * n), t0 = performance.now();
    (function step(now) {
      var x = clamp((now - t0) / ms), e = dist > 0 ? 0.5 - 0.5 * Math.cos(Math.PI * x) : (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      window.scrollTo(0, y0 + dist * e);
      if (x < 1) jump = requestAnimationFrame(step); else { jump = 0; if (done) done(); }
    })(t0);
  };
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, stopJump, { passive: true }); });
  // where the finished scene is held (the jeans in the centre, in full colour)
  VEIL.jeansY = function () { measure(); return reduced ? (arrive.getBoundingClientRect().top + window.pageYOffset) : Math.round((TL.done + 0.5 * (TL.end - TL.done)) * heroH); };
  VEIL.yOf = function (s) { return Math.round(s * heroH); };   // scroll position (px) of a timeline position (screens)

  /* ------------------------------------------------------------------ boot */
  if (!initGL()) { gl = null; if (!reduced) fallback(); }
  measure();
  loadTex();
  if (wimg && wimg.decode) wimg.decode().catch(function () {});
  var jimg = jeans && jeans.querySelector('img');
  if (jimg && jimg.decode) jimg.decode().catch(function () {});
  window.addEventListener('load', function () { measure(); kick(); });
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', function () { measure(); loadTex(); kick(); });
  var onMQ = function () { measure(); loadTex(); kick(); };
  if (portraitMQ.addEventListener) portraitMQ.addEventListener('change', onMQ); else if (portraitMQ.addListener) portraitMQ.addListener(onMQ);
  d.addEventListener('visibilitychange', kick);
  kick();
})();
