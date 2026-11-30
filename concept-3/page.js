/* The whole homepage, written once. index.html (forest), gothic.html and blend.html are thin shells that differ only in <html data-vibe>;
   this script builds the body for whichever vibe boot.js picked. Classic script, runs before first paint, works on file://.
   The page is exactly two things: the drop (the countdown hero), then the jeans. The product page is separate (config.js productPage). */
(function () {
  'use strict';
  var C = window.VEIL_CONFIG || {}, V = window.VEIL_VIBE_CFG || {}, vibe = window.VEIL_VIBE || 'forest';
  var NAME = C.productName || 'VEIL';   // the jeans' name comes from config.js, nowhere else
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var shop = esc(window.VEIL_SHOP || '#');
  var ph = 'media/scene-' + esc(V.photo || 'forest');   // THE PHOTO SWITCH (config.js vibes[...].photo)

  var html =
  /* ---- the sword-light intro (approved): the logo, a light along the sword, the veil opens ---- */
  '<div class="veil cut" aria-hidden="true"><div class="cut-half cut-top"><img class="cut-logo" src="media/logo.png" alt=""></div><div class="cut-half cut-bot"><img class="cut-logo" src="media/logo.png" alt=""></div><i class="cut-blade"></i></div>' +

  '<header class="hdr">' +
    '<a class="hdr-shop caps" href="' + shop + '">Shop</a>' +
    '<a class="hdr-logo" href="#top" data-jump="top" aria-label="VEIL, back to the top"><img src="media/logo.png" alt="VEIL" width="845" height="483"></a>' +
    '<button type="button" class="hdr-bag caps" data-bag-open>Bag <span data-bag-count>0</span></button>' +
  '</header>' +

  /* ---- the world behind the page. Bottom to top: the scene (a real stock photo, razor sharp, full colour, the whole screen),
          the old film (video, inside the hero), then one canvas that draws the fog, the grain and the film turning to colour. ---- */
  '<div class="world" aria-hidden="true">' +
    (V.video
      /* THE VIDEO SWITCH (config.js vibes[...].video): one of their own videos is the scene. stage.js gives it its source and plays it. */
      ? '<video class="world-img world-vid" poster="media/vid-' + esc(V.video) + '.jpg" muted loop playsinline preload="auto" tabindex="-1"></video>'
      :
    '<picture>' +
      /* the picture ladder (after Spartan's): AVIF where the browser has it, WebP otherwise; widths cut to what the layout can ask for.
         A phone asks for 80% of its width in real pixels, so a 3x phone gets the 1100 file, not the 1650 one (a third of the memory). */
      '<source media="(max-aspect-ratio: 1/1)" type="image/avif" srcset="' + ph + '-p-720.avif 720w, ' + ph + '-p-1100.avif 1100w, ' + ph + '-p.avif 1650w" sizes="80vw">' +
      '<source media="(max-aspect-ratio: 1/1)" srcset="' + ph + '-p-720.webp 720w, ' + ph + '-p-1100.webp 1100w, ' + ph + '-p.webp 1650w" sizes="80vw">' +
      '<source type="image/avif" srcset="' + ph + '-1280.avif 1280w, ' + ph + '-1920.avif 1920w, ' + ph + '-2560.avif 2560w, ' + ph + '.avif 3840w" sizes="130vw">' +
      '<img class="world-img" srcset="' + ph + '-1280.webp 1280w, ' + ph + '-1920.webp 1920w, ' + ph + '-2560.webp 2560w, ' + ph + '.webp 3840w" sizes="130vw" src="' + ph + '-1920.webp" alt="" decoding="async">' +
    '</picture>') +
  '</div>' +
  '<canvas class="stage" aria-hidden="true"></canvas>' +
  '<i class="hdr-shade" aria-hidden="true"></i>' +
  '<div class="atmos" aria-hidden="true"><i class="fog fog--b"></i><i class="fog"></i><i class="vignette"></i></div>' +
  '<i class="grain" aria-hidden="true"></i>' +

  '<main id="top">' +
    /* ---- 1. THE DROP (the approved hero, unchanged): fog lifts off one long calm shot; logo, countdown, email form ---- */
    '<section class="hero" aria-label="VEIL" data-hero>' +
      '<div class="hero-media"><video class="hero-video" src="media/calm-bw.mp4" poster="media/calm-poster.jpg" autoplay muted loop playsinline preload="auto" aria-hidden="true" tabindex="-1"></video></div>' +
      '<div class="hero-shade"></div>' +
      '<div class="hero-back"></div>' +
      '<div class="hero-top"><h1 class="hero-logo"><img src="media/logo.png" alt="VEIL" width="845" height="483" fetchpriority="high"></h1></div>' +
      '<div class="hero-bottom">' +
        '<div class="cd" data-countdown></div>' +
        '<div data-waitlist="full"></div>' +
        '<a class="btn hero-live" href="' + shop + '">Shop the jeans</a>' +
      '</div>' +
      '<button type="button" class="cue" data-jump="jeans" aria-label="Scroll down to the jeans"><span>Scroll</span><i></i></button>' +
    '</section>' +

    /* ---- 2. THE JEANS: a tall, empty stretch of page with one screen pinned inside it. While it scrolls by, stage.js plays the whole
            move on that screen: the grey fog has closed, the jeans rise out of it in full colour and settle in the centre of the screen,
            the fog parts around them, the old film lightens, colour creeps outward, sharpness arrives last, and the finished scene is
            held, edge to edge, with nothing on it but the jeans. No words here.
            The jeans are a real photo (assets/4k/jeans-front-flat.png) lifted off its black background. ---- */
    '<div class="run" data-run><div class="pin" data-pin>' +
    '<section class="arrive" id="jeans" aria-label="' + esc(NAME) + '">' +
      '<a class="jeans" href="' + shop + '" data-jeans aria-label="View ' + esc(NAME) + '">' +
        '<i class="jeans-back" aria-hidden="true"></i>' +
        '<picture>' +
          '<source type="image/avif" srcset="media/jeans-600.avif 600w, media/jeans-900.avif 900w, media/jeans.avif 1158w" sizes="(max-aspect-ratio: 1/1) 76vw, 44vh">' +
          '<img class="jeans-img" src="media/jeans-900.webp" srcset="media/jeans-600.webp 600w, media/jeans-900.webp 900w, media/jeans.webp 1158w" sizes="(max-aspect-ratio: 1/1) 76vw, 44vh" width="1158" height="2000" alt="' + esc(NAME) + ', front" decoding="sync" draggable="false">' +
        '</picture>' +
      '</a>' +
    '</section>' +
    '</div></div>' +

    /* ---- 3. a separate, plain dark section in the hero's own interface: the name, the date, the countdown again, the drop email,
            one plain link to the product page; then the footer ---- */
    '<section class="tail" id="notify" aria-label="Get the drop email" data-tail>' +
      '<div class="gate"><div class="gate-in">' +
        '<h2 class="title">' + esc(NAME) + '</h2>' +
        '<p class="drop">' + esc(C.dropLabel) + '</p>' +
        '<div class="cd cd--sm" data-countdown></div>' +
        '<div data-waitlist="full"></div>' +
        '<a class="btn btn--more" href="' + shop + '">Shop the jeans</a>' +
        '<a class="lnk more" href="' + shop + '">View the jeans</a>' +
      '</div></div>' +
      '<footer class="ftr">' +
        '<img class="ftr-logo" src="media/logo.png" alt="VEIL" width="845" height="483" loading="lazy">' +
        '<nav class="ftr-nav" aria-label="Contact">' +
          '<a href="' + esc((C.social || {}).instagram) + '" target="_blank" rel="noopener">Instagram</a>' +
          '<a href="' + esc((C.social || {}).tiktok) + '" target="_blank" rel="noopener">TikTok</a>' +
          '<a class="ftr-mail" href="mailto:' + esc(C.supportEmail) + '">' + esc(C.supportEmail) + '</a>' +
          '<a href="' + esc(C.privacyUrl || 'privacy.html') + '?from=' + esc(vibe) + '">Privacy</a>' +
        '</nav>' +
        '<p class="ftr-c">&copy; ' + new Date().getFullYear() + ' VEIL</p>' +
      '</footer>' +
    '</section>' +
  '</main>';

  document.body.insertAdjacentHTML('afterbegin', html);
})();
