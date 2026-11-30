/* VEIL, Version B: SIMPLE. Writes every page from config.js, before first paint: the announcement bar, the header, the page itself,
   the footer, the menu drawer and the bag drawer. The four .html files are thin shells that differ only in <html data-page>.
   Classic script, no build step, works on file://. The behaviour (bag, sizes, gallery, countdown) is in store.js. */
(function () {
  'use strict';
  var C = window.VEIL_CONFIG || {}, d = document, h = d.documentElement;
  var page = h.getAttribute('data-page') || 'index';
  var NAME = C.productName || 'VEIL';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var PRICE = esc((C.currency || '$') + C.price);
  var PRE = esc(C.preorderLine || 'Pre-order: ships after the drop.');
  var SOC = C.social || {}, MAIL = esc(C.supportEmail || ''), PRIV = esc(C.privacyUrl || 'privacy.html');
  var PH = {};
  (C.photos || []).forEach(function (p) { PH[p.name] = p; });

  /* a photo in AVIF (phones and current browsers) with a WebP fallback, in a ladder of widths */
  function pic(name, sizes, alt, cls, eager) {
    var p = PH[name] || { name: name, w: [640, 960, 1280], ratio: 1.25 };
    var set = function (ext) { return p.w.map(function (x) { return 'media/' + p.name + '-' + x + '.' + ext + ' ' + x + 'w'; }).join(', '); };
    var W = p.w[p.w.length - 1], H = Math.round(W * p.ratio);
    return '<picture' + (cls ? ' class="' + cls + '"' : '') + '>' +
      '<source type="image/avif" srcset="' + set('avif') + '" sizes="' + sizes + '">' +
      '<img src="media/' + p.name + '-' + p.w[Math.min(1, p.w.length - 1)] + '.webp" srcset="' + set('webp') + '" sizes="' + sizes + '" width="' + W + '" height="' + H + '" alt="' + esc(alt == null ? p.alt : alt) + '"' +
      (eager ? ' fetchpriority="high" decoding="async"' : ' loading="lazy" decoding="async"') + ' draggable="false">' +
    '</picture>';
  }
  /* the dark forest (stock photo, a placeholder until VEIL has its own): landscape, or the portrait crop on phones */
  function forest(cls, eager) {
    var f = 'media/scene-dark';
    return '<picture class="' + cls + '">' +
      '<source media="(max-width: 749px)" type="image/avif" srcset="' + f + '-p-720.avif 720w, ' + f + '-p-1100.avif 1100w, ' + f + '-p.avif 1650w" sizes="100vw">' +
      '<source media="(max-width: 749px)" srcset="' + f + '-p-720.webp 720w, ' + f + '-p-1100.webp 1100w, ' + f + '-p.webp 1650w" sizes="100vw">' +
      '<source type="image/avif" srcset="' + f + '-1280.avif 1280w, ' + f + '-1920.avif 1920w, ' + f + '-2560.avif 2560w" sizes="100vw">' +
      '<img src="' + f + '-1920.webp" srcset="' + f + '-1280.webp 1280w, ' + f + '-1920.webp 1920w, ' + f + '-2560.webp 2560w" sizes="100vw" width="2560" height="1440" alt=""' +
        (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async" draggable="false">' +
    '</picture>';
  }
  var ICON = {
    menu: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M3 6.5h18M3 12h18M3 17.5h18" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    bag: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M5.2 8.2h13.6l-1 12.3H6.2z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M8.8 10.2V7a3.2 3.2 0 0 1 6.4 0v3.2" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    arrow: '<svg viewBox="0 0 16 10" width="14" height="10" aria-hidden="true"><path d="M0 5h14.5M10.5 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>'
  };

  /* ---------------------------------------------------------------- the countdown, written once here so it never pops in (store.js ticks it) */
  function cdText() {
    var t = window.VEIL_DROP;
    if (!t) return '';
    var s = Math.max(0, Math.ceil((t.getTime() - Date.now()) / 1000));
    var p = function (n) { return n < 10 ? '0' + n : String(n); };
    return Math.floor(s / 86400) + 'd ' + p(Math.floor(s % 86400 / 3600)) + 'h ' + p(Math.floor(s % 3600 / 60)) + 'm ' + p(s % 60) + 's';
  }

  /* ================================================================ the announcement bar and the header (every page) */
  var NAV = [['index.html', 'Home', 'index'], ['product.html', 'Shop', 'product'], ['about.html', 'About', 'about']];
  function navLinks(cls) {
    return NAV.map(function (n) { return '<a class="' + cls + '" href="' + n[0] + '"' + (n[2] === page ? ' aria-current="page"' : '') + '>' + n[1] + '</a>'; }).join('');
  }
  var bar =
    '<div class="bar">' +
      '<a class="bar-in" href="product.html">' +
        '<span class="pre-only">Pre-orders open' + (window.VEIL_DROP ? '<span class="bar-dot" aria-hidden="true"></span>Drops in <span class="bar-cd" data-countdown role="timer">' + cdText() + '</span>' : '') + '</span>' +
        '<span class="live-only">Out now</span>' +
      '</a>' +
    '</div>';
  var header =
    '<header class="hdr">' +
      '<div class="hdr-in wrap">' +
        '<div class="hdr-left">' +
          '<button type="button" class="hdr-btn hdr-menu" data-menu-open aria-label="Menu" aria-controls="menu" aria-expanded="false">' + ICON.menu + '</button>' +
          '<nav class="hdr-nav" aria-label="Main">' + navLinks('hdr-link') + '</nav>' +
        '</div>' +
        '<a class="hdr-logo" href="index.html"' + (page === 'index' ? ' aria-current="page"' : '') + '><img src="media/logo.png" alt="VEIL" width="845" height="483"></a>' +
        '<div class="hdr-right">' +
          '<button type="button" class="hdr-btn hdr-bag" data-bag-open aria-controls="bag" aria-label="Bag">' + ICON.bag + '<span class="hdr-count" data-bag-count hidden>0</span></button>' +
        '</div>' +
      '</div>' +
    '</header>';

  /* ================================================================ the product: gallery + buy box (home page's featured product, and product.html) */
  function product(opts) {
    var photos = C.photos || [];
    var slides = photos.map(function (p, i) {
      return '<div class="gal-slide' + (i === 0 ? ' is-on' : '') + '" data-fit="' + p.fit + '"' + (i ? ' aria-hidden="true"' : '') + '>' +
        pic(p.name, opts.mainSizes, p.alt, '', opts.eager && i === 0) + '</div>';
    }).join('');
    var thumbs = photos.map(function (p, i) {
      return '<li><button type="button" class="gal-thumb' + (i === 0 ? ' is-on' : '') + '" data-to="' + i + '" aria-label="Photo ' + (i + 1) + ' of ' + photos.length + ': ' + esc(p.alt) + '"' + (i === 0 ? ' aria-current="true"' : '') + '>' +
        '<picture><source type="image/avif" srcset="media/' + p.name + '-th.avif"><img src="media/' + p.name + '-th.webp" alt="" width="240" height="300" loading="lazy" decoding="async" draggable="false"></picture>' +
      '</button></li>';
    }).join('');
    var sizes = (C.sizes || []).map(function (s) {
      var q = String(s).split('x');
      return '<button type="button" class="sz" aria-pressed="false" data-size="' + esc(s) + '" aria-label="Waist ' + esc(q[0]) + ', length ' + esc(q[1]) + '">' + esc(q[0]) + '<span class="x">&times;</span>' + esc(q[1]) + '</button>';
    }).join('');
    var T = opts.h1 ? 'h1' : 'h2';
    return '<div class="pd" data-product>' +
      '<div class="pd-media">' +
        '<div class="gal" data-gallery>' +
          '<div class="gal-main" data-gal-main tabindex="0" role="group" aria-roledescription="gallery" aria-label="Photos of ' + esc(NAME) + '. Use the thumbnails, swipe, or the arrow keys.">' + slides + '</div>' +
          '<ul class="gal-thumbs">' + thumbs + '</ul>' +
        '</div>' +
      '</div>' +
      '<div class="pd-info">' +
        '<' + T + ' class="pd-title">' + esc(NAME) + '</' + T + '>' +
        '<p class="pd-price">' + PRICE + '</p>' +
        '<div class="pd-sizes" data-sizes>' +
          '<div class="pd-label"><span id="' + opts.id + '-sz">Size</span>' + (opts.guide ? '<a class="pd-guide" href="#size-guide" data-size-guide>Size guide</a>' : '') + '</div>' +
          '<div class="sz-row" role="group" aria-labelledby="' + opts.id + '-sz">' + sizes + '</div>' +
        '</div>' +
        '<button type="button" class="btn pd-add" data-add><span data-add-label>Choose a size</span></button>' +
        '<p class="pd-pre pre-only">' + PRE + '</p>' +
        '<p class="sr-only" role="status" aria-live="polite" data-add-msg></p>' +
        (opts.more ? '<a class="pd-more" href="product.html">View full details ' + ICON.arrow + '</a>' : '') +
        (opts.folds ? folds() : '') +
      '</div>' +
    '</div>';
  }
  /* the three fold-outs on product.html. PLACEHOLDER TEXT ONLY: nothing here claims a fabric, a weight, a fit, an origin or a shipping promise. */
  function fold(id, title, body) {
    return '<section class="fold" id="' + id + '">' +
      '<h2><button type="button" class="fold-h" aria-expanded="false" aria-controls="' + id + '-b"><span>' + title + '</span><i class="fold-ico" aria-hidden="true"></i></button></h2>' +
      '<div class="fold-b" id="' + id + '-b" role="region" aria-label="' + title + '"><div class="fold-in">' + body + '</div></div>' +
    '</section>';
  }
  function folds() {
    var list = (C.sizes || []).map(function (s) { return '<span>' + esc(String(s).replace('x', ' × ')) + '</span>'; }).join('');
    return '<div class="folds">' +
      fold('details', 'Details', '<p>Fabric, fit and care details will be listed here.</p>') +
      fold('size-guide', 'Size guide', '<p>Sizes are waist × length.</p><p class="fold-sizes">' + list + '</p><p>Measurements for each size will be listed here.</p>') +
      fold('shipping', 'Shipping and returns', '<p>Shipping and returns details will be listed here.</p><p>Questions: <a href="mailto:' + MAIL + '">' + MAIL + '</a></p>') +
    '</div>';
  }

  /* ================================================================ the pages */
  var main = '';
  if (page === 'index') {
    main =
    /* the hero banner: the dark forest, one short line, one button */
    '<section class="hero" aria-labelledby="hero-h">' +
      forest('hero-media', true) +
      '<i class="hero-shade" aria-hidden="true"></i>' +
      '<div class="hero-in">' +
        '<h1 class="hero-h" id="hero-h">' + esc(NAME) + '</h1>' +
        '<p class="hero-p"><span class="pre-only">Pre-orders are open.</span><span class="live-only">Out now.</span></p>' +
        '<a class="btn btn--hero" href="product.html"><span class="pre-only">Pre-order</span><span class="live-only">Shop now</span></a>' +
      '</div>' +
    '</section>' +
    /* the featured product: buyable right here */
    '<section class="featured" aria-label="' + esc(NAME) + '">' +
      '<div class="wrap">' + product({ id: 'fp', mainSizes: '(min-width: 990px) 620px, 100vw', more: true }) + '</div>' +
    '</section>' +
    /* image with text: the mission line and a worn photo */
    (C.mission ?
    '<section class="iwt" aria-label="Our mission">' +
      '<div class="wrap iwt-in">' +
        '<div class="iwt-media">' + pic(C.missionPhoto || 'p5-woods', '(min-width: 990px) 560px, 100vw', NAME + ', worn') + '</div>' +
        '<div class="iwt-text"><p class="iwt-line">' + esc(C.mission) + '</p><a class="btn btn--ghost" href="about.html">About VEIL</a></div>' +
      '</div>' +
    '</section>' : '') +
    /* the newsletter, on a calm band of the forest (heavily darkened where the words are) */
    '<section class="news" aria-labelledby="news-h">' +
      forest('news-media', false) +
      '<i class="news-shade" aria-hidden="true"></i>' +
      '<div class="news-in"><h2 class="news-h" id="news-h">Join the list</h2><div data-waitlist></div></div>' +
    '</section>';
  } else if (page === 'product') {
    main =
    '<section class="pdp">' +
      '<div class="wrap">' + product({ id: 'pp', h1: true, eager: true, guide: true, folds: true, mainSizes: '(min-width: 990px) 640px, 100vw' }) + '</div>' +
    '</section>';
  } else if (page === 'about') {
    var ap = C.aboutPhotos || [];
    main =
    '<section class="banner" aria-labelledby="about-h">' +
      forest('banner-media', true) +
      '<i class="banner-shade" aria-hidden="true"></i>' +
      '<h1 class="banner-h" id="about-h">About VEIL</h1>' +
    '</section>' +
    '<section class="about wrap">' +
      (C.mission ? '<p class="about-line">' + esc(C.mission) + '</p>' : '') +
      '<div class="about-photos">' + ap.map(function (n) { return '<div class="about-ph">' + pic(n, '(min-width: 750px) 560px, 100vw', null) + '</div>'; }).join('') + '</div>' +
      '<a class="btn about-btn" href="product.html">Shop the jeans</a>' +
    '</section>';
  } else if (page === 'privacy') {
    /* PLACEHOLDER PAGE: stand-in copy so the links have somewhere to go. NOT a real privacy policy. */
    main =
    '<section class="doc wrap">' +
      '<h1>Privacy</h1>' +
      '<h2>What we ask for</h2><p>Your email address, when you ask us to tell you about the drop.</p>' +
      '<h2>What we do with it</h2><p>We use it to email you about VEIL. The full policy will be published here before launch.</p>' +
      '<h2>Unsubscribe anytime</h2><p>Every email we send has an unsubscribe link. You can also write to <a href="mailto:' + MAIL + '">' + MAIL + '</a> and we will take you off the list.</p>' +
      '<h2>Your bag</h2><p>What you put in the bag is kept in this browser only, so it is still there when you come back.</p>' +
    '</section>';
  }

  /* ================================================================ the footer (every page): columns, then the copyright line */
  var footer =
    '<footer class="ftr">' +
      '<div class="wrap ftr-in">' +
        '<div class="ftr-brand"><a href="index.html" aria-label="VEIL, home"><img src="media/logo.png" alt="VEIL" width="845" height="483" loading="lazy"></a></div>' +
        '<div class="ftr-col"><h2>Shop</h2><ul><li><a href="product.html">' + esc(NAME) + '</a></li></ul></div>' +
        '<div class="ftr-col"><h2>Info</h2><ul><li><a href="about.html">About</a></li><li><a href="' + PRIV + '">Privacy</a></li></ul></div>' +
        '<div class="ftr-col ftr-contact"><h2>Contact</h2><ul>' +
          '<li><a href="mailto:' + MAIL + '">' + MAIL + '</a></li>' +
          '<li><a href="' + esc(SOC.instagram) + '" target="_blank" rel="noopener">Instagram</a></li>' +
          '<li><a href="' + esc(SOC.tiktok) + '" target="_blank" rel="noopener">TikTok</a></li>' +
        '</ul></div>' +
      '</div>' +
      '<div class="wrap ftr-bottom"><p>&copy; ' + new Date().getFullYear() + ' VEIL</p></div>' +
    '</footer>';

  /* ================================================================ the two drawers: the menu (phones) from the left, the bag from the right.
     The layer behind them only catches a press outside (which closes them). It is clear: nothing on the page is dimmed. */
  var drawers =
    '<div class="scrim" data-close hidden></div>' +
    '<div class="drawer drawer--left" id="menu" role="dialog" aria-modal="true" aria-label="Menu" tabindex="-1" hidden>' +
      '<div class="drawer-head"><span class="drawer-logo"><img src="media/logo.png" alt="VEIL" width="845" height="483"></span><button type="button" class="hdr-btn" data-close aria-label="Close menu">' + ICON.close + '</button></div>' +
      '<nav class="menu-nav" aria-label="Main">' + navLinks('menu-link') + '</nav>' +
      '<div class="menu-foot">' +
        '<a href="' + esc(SOC.instagram) + '" target="_blank" rel="noopener">Instagram</a>' +
        '<a href="' + esc(SOC.tiktok) + '" target="_blank" rel="noopener">TikTok</a>' +
        '<a href="mailto:' + MAIL + '">' + MAIL + '</a>' +
      '</div>' +
    '</div>' +
    '<aside class="drawer drawer--right" id="bag" role="dialog" aria-modal="true" aria-labelledby="bag-t" tabindex="-1" hidden>' +
      '<div class="drawer-head"><h2 class="drawer-t" id="bag-t">Your bag</h2><button type="button" class="hdr-btn" data-close aria-label="Close bag">' + ICON.close + '</button></div>' +
      '<div class="drawer-body" data-bag-body></div>' +
      '<div class="drawer-foot" data-bag-foot hidden>' +
        '<p class="bag-sub"><span>Subtotal</span><b data-bag-total></b></p>' +
        '<p class="bag-pre pre-only">' + PRE + '</p>' +
        /* CHECKOUT DOES NOTHING YET. No payment exists behind this concept. It never pretends to take money: a press only says so. */
        '<button type="button" class="btn" data-checkout>Checkout</button>' +
        '<p class="bag-note" data-checkout-msg role="status" aria-live="polite"></p>' +
      '</div>' +
    '</aside>';

  d.title = ({ product: NAME + ' – VEIL', about: 'About – VEIL', privacy: 'Privacy – VEIL' })[page] || 'VEIL';
  var fog = (page === 'index') ? '<canvas class="fog" aria-hidden="true"></canvas>' : '';
  // the sword-light veil (approved, the same one as concepts 1 to 5): the logo, a light along the sword, the veil opens. Home page only.
  var veil = (page === 'index') ? '<div class="veil cut" aria-hidden="true"><div class="cut-half cut-top"><img class="cut-logo" src="media/logo.png" alt=""></div><div class="cut-half cut-bot"><img class="cut-logo" src="media/logo.png" alt=""></div><i class="cut-blade"></i></div>' : '';
  d.body.insertAdjacentHTML('afterbegin', veil + fog + bar + header + '<main id="main">' + main + '</main>' + footer + drawers);
})();
