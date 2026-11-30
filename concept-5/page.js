/* VEIL, THE PICK, A: CREATIVE. Writes the one page from config.js, before first paint. Classic script, works on file://.
   Top to bottom:
     1. THE HERO (approved, from simple-counter/index.html): sword-light veil, fog lifting off the black-and-white film, logo,
        countdown, email. Its header: "Pre-order" (glides down to the jeans) and the bag. After the drop: "Shop now".
     2. THE PRODUCT SCREEN (simple-poster/shop.html's first screen): the dark forest full screen, the jeans dead centre, the name
        left and the price right under them, one row of sizes, the full-width button. Black-and-white (the jeans in colour) until
        you scroll to it; then it turns to colour once (turn.js).
     3. The three stills, the mission line, the footer (as simple-poster/shop.html).
   Names, price, sizes and wording come from config.js, nowhere else. */
(function () {
  'use strict';
  var C = window.VEIL_CONFIG || {}, S = C.scene || {};
  var NAME = C.productName || 'VEIL';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var PRICE = esc((C.currency || '$') + (C.price != null ? C.price : ''));
  var ph = 'media/scene-' + esc(S.photo || 'dark');
  var privacy = esc(C.privacyUrl || 'privacy.html');

  /* ---- the sword-light intro (approved): the logo, a light along the sword, the veil opens ---- */
  var veil = '<div class="veil cut" aria-hidden="true"><div class="cut-half cut-top"><img class="cut-logo" src="media/logo.png" alt=""></div><div class="cut-half cut-bot"><img class="cut-logo" src="media/logo.png" alt=""></div><i class="cut-blade"></i></div>';

  /* ================================================================ 1. THE HERO (approved). Everything of it sits in this one block and
     scrolls away with it. The film never shows below it: it is drawn only inside the hero's first screen, which ends in solid black. */
  var hero =
  '<section class="hero lift" aria-label="VEIL" data-hero>' +
    '<div class="hero-media"><video class="hero-video" src="media/calm-bw.mp4" poster="media/calm-poster.jpg" autoplay muted loop playsinline preload="auto" aria-hidden="true" tabindex="-1"></video></div>' +
    '<div class="hero-shade"></div><i class="hero-film" aria-hidden="true"></i>' +
    '<canvas class="fog-stage" aria-hidden="true"></canvas>' +
    '<img class="haze haze--rest" alt="" aria-hidden="true" hidden><img class="haze haze--breath" alt="" aria-hidden="true" hidden>' +
    '<div class="hero-back"></div>' +
    '<i class="hero-topshade" aria-hidden="true"></i>' +
    '<div class="atmos" aria-hidden="true"><i class="fog fog--b"></i><i class="fog"></i><i class="vignette"></i></div>' +
    '<div class="hero-screen">' +
      '<header class="hero-hdr">' +
        '<a class="hero-go caps" href="#shop" data-glide><span data-go-label>' + (document.documentElement.classList.contains('dropped') ? 'Shop' : 'Pre-order') + '</span></a>' +
        '<span></span>' +
        '<button type="button" class="hdr-bag caps" data-bag-open>Bag <span data-bag-count>0</span></button>' +
      '</header>' +
      '<div class="hero-top"><h1 class="hero-logo"><img src="media/logo.png" alt="VEIL" width="845" height="483" fetchpriority="high"></h1></div>' +
      '<div class="hero-bottom">' +
        // before the drop: the countdown and the drop email (approved)
        '<div class="hero-pre">' +
          '<div class="cd" data-countdown></div>' +
          '<div data-waitlist="full"></div>' +
        '</div>' +
        // after the drop, in the same place: a plain way to shop
        '<div class="hero-post">' +
          '<p class="hero-out">Out now</p>' +
          '<a class="btn" href="#shop" data-glide>Shop now</a>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<i class="grain" aria-hidden="true"></i>' +
  '</section>';

  /* ================================================================ 2. THE PRODUCT SCREEN. Bottom to top: the forest (colour photo under the
     black-and-white still), [the turn's canvas, made by turn.js only when it is needed], the film's vignette and grain (while
     black-and-white), the photo's own dark top and foot, the jeans (always colour, never dimmed), the words. */
  // the forest in black-and-white: one soft still, the same photo in the same frame (simple-poster/_tools/build_bw.py)
  var bw = '<picture><source media="(max-aspect-ratio: 1/1)" srcset="' + ph + '-bw-p.webp">' +
    '<img class="world-img world-bw" src="' + ph + '-bw-l.webp" alt="" decoding="async"></picture>';
  // the forest in colour, sharp: AVIF where the browser has it, WebP otherwise; a phone asks for 80% of its width in real pixels
  var colour = '<picture>' +
    '<source media="(max-aspect-ratio: 1/1)" type="image/avif" srcset="' + ph + '-p-720.avif 720w, ' + ph + '-p-1100.avif 1100w, ' + ph + '-p.avif 1650w" sizes="80vw">' +
    '<source media="(max-aspect-ratio: 1/1)" srcset="' + ph + '-p-720.webp 720w, ' + ph + '-p-1100.webp 1100w, ' + ph + '-p.webp 1650w" sizes="80vw">' +
    '<source type="image/avif" srcset="' + ph + '-1280.avif 1280w, ' + ph + '-1920.avif 1920w, ' + ph + '-2560.avif 2560w, ' + ph + '.avif 3840w" sizes="112vw">' +
    '<img class="world-img world-colour" srcset="' + ph + '-1280.webp 1280w, ' + ph + '-1920.webp 1920w, ' + ph + '-2560.webp 2560w, ' + ph + '.webp 3840w" sizes="112vw" src="' + ph + '-1920.webp" alt="" decoding="async" fetchpriority="low">' +
    '</picture>';
  var jeans =
    '<div class="jeans-box"><div class="jeans" data-jeans>' +
      '<i class="jeans-back" aria-hidden="true"></i>' +
      '<picture>' +
        '<source type="image/avif" srcset="media/jeans-600.avif 600w, media/jeans-900.avif 900w, media/jeans.avif 1158w" sizes="(max-aspect-ratio: 1/1) 76vw, 42vh">' +
        '<img class="jeans-img" src="media/jeans-900.webp" srcset="media/jeans-600.webp 600w, media/jeans-900.webp 900w, media/jeans.webp 1158w" sizes="(max-aspect-ratio: 1/1) 76vw, 42vh" width="1158" height="2000" alt="' + esc(NAME) + ', front" decoding="async" draggable="false">' +
      '</picture>' +
    '</div></div>';
  var sizes = (C.sizes || []).map(function (s) {
    var p = String(s).split('x');
    return '<button type="button" class="sz" aria-pressed="false" data-size="' + esc(s) + '" aria-label="Waist ' + esc(p[0]) + ', length ' + esc(p[1]) + '">' +
      esc(p[0]) + '<span class="x">×</span>' + esc(p[1]) + '</button>';
  }).join('');
  var buy =
    '<div class="buy">' +
      '<div class="buy-head">' +
        '<h2 class="p-name">' + esc(NAME) + '</h2>' +
        '<p class="p-price">' + PRICE + '</p>' +            // placeholder price: see config.js
      '</div>' +
      '<div class="sz-row" data-sizes role="group" aria-label="Size">' + sizes + '</div>' +
      '<button type="button" class="btn" data-add><span data-add-label>Choose a size</span></button>' +
      '<p class="pre-line" data-pre-line>' + esc(C.preorderLine || '') + '</p>' +   // placeholder wording: see config.js
      '<p class="sr-only" role="status" aria-live="polite" data-store-msg></p>' +
    '</div>';
  var product =
  '<section class="poster" id="shop" data-poster aria-label="' + esc(NAME) + '">' +
    '<div class="world" aria-hidden="true">' + colour + bw + '</div>' +
    '<i class="film-vig" aria-hidden="true"></i><i class="film-grain" aria-hidden="true"></i>' +
    '<i class="poster-top" aria-hidden="true"></i>' +
    '<i class="poster-foot" aria-hidden="true"></i>' +
    '<header class="hdr">' +
      '<span></span>' +
      '<p class="hdr-logo"><img src="media/logo.png" alt="VEIL" width="845" height="483" decoding="async"></p>' +
      '<button type="button" class="hdr-bag caps" data-bag-open>Bag <span data-bag-count>0</span></button>' +
    '</header>' +
    jeans +
    buy +
  '</section>';

  /* ================================================================ 3. THE STILLS (front, back, worn), THE MISSION LINE, THE FOOTER.
     Plain still pictures on one dark section. Nothing here moves, fades or tints a photo. */
  function look(stem, alt, wide) {
    var sz = '(min-width: 900px) 30vw, ' + (wide ? '100vw' : '50vw');
    var set = function (ext, ws) { return ws.map(function (w) { return 'media/' + stem + '-' + w + '.' + ext + ' ' + w + 'w'; }).join(', '); };
    return '<figure class="look' + (wide ? ' look--worn' : '') + '"><picture>' +
      '<source type="image/avif" srcset="' + set('avif', [640, 960, 1440]) + '" sizes="' + sz + '">' +
      '<img src="media/' + stem + '-960.webp" srcset="' + set('webp', [640, 960, 1440]) + '" sizes="' + sz + '" width="1440" height="1800" alt="' + esc(alt) + '" loading="lazy" decoding="async" draggable="false">' +
      '</picture></figure>';
  }
  var looks =
  '<section class="looks" aria-label="Photos of ' + esc(NAME) + '">' +
    '<div class="looks-row">' +
      look('p1-front', NAME + ', front, laid flat') +
      look('p2-back', NAME + ', back, with the arch-stitched pockets') +
      look('p6-walk', NAME + ', worn', true) +
    '</div>' +
  '</section>';
  var creed = C.mission ? '<section class="creed" aria-label="Our mission"><p class="line">' + esc(C.mission) + '</p></section>' : '';
  var footer =
  '<footer class="ftr">' +
    '<img class="ftr-logo" src="media/logo.png" alt="VEIL" width="845" height="483" loading="lazy">' +
    '<nav class="ftr-nav" aria-label="Contact">' +
      '<a href="' + esc((C.social || {}).instagram) + '" target="_blank" rel="noopener">Instagram</a>' +
      '<a href="' + esc((C.social || {}).tiktok) + '" target="_blank" rel="noopener">TikTok</a>' +
      '<a class="ftr-mail" href="mailto:' + esc(C.supportEmail) + '">' + esc(C.supportEmail) + '</a>' +
      '<a href="' + privacy + '">Privacy</a>' +
    '</nav>' +
    '<p class="ftr-c">&copy; ' + new Date().getFullYear() + ' VEIL</p>' +
  '</footer>';

  document.body.insertAdjacentHTML('afterbegin', veil + '<main id="top">' + hero + product + looks + creed + footer + '</main>');
})();
