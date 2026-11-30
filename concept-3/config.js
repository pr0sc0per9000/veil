/* VEIL, the reveal HOMEPAGE: the drop, then the jeans. Classic script, works on file://. Edit here, nowhere else.
   Three pages share this file and all the code: index.html (forest), gothic.html, blend.html. <html data-vibe> picks one. */
window.VEIL_CONFIG = {
  // Wed 9 Dec 2026, 10:00 AM Pacific (PST = UTC-8). Same clock as the approved store hero.
  // Demo override: ?drop=2026-12-04T18:00:00Z (remembered for the tab).
  dropAt: '2026-12-09T18:00:00Z',

  // THE PHASE SWITCH.
  // 'countdown' (default): countdown + drop email, top and bottom.
  // 'live': every countdown and email form is hidden; the buttons read "Shop the jeans". Demo override: ?phase=live
  phase: 'countdown',

  // One beat, in ms; the sword-light intro is timed on it (same as the approved store).
  BEAT_MS: 830,

  // The one shared product page (built separately). Each vibe adds its own ?from= so "Back" there returns to the right page here.
  productPage: '../product/index.html',
  privacyUrl: 'privacy.html',
  supportEmail: 'veil.clothing.support@gmail.com',   // from Myles' draft
  social: { instagram: 'https://www.instagram.com/veil.denim/', tiktok: 'https://www.tiktok.com/@veil.denim' },   // both show in the footer

  // THE NAME OF THE JEANS, in this one place. It is not final: change it here and every page follows.
  productName: 'VEIL Bootcut Jeans',
  dropLabel: 'Drops Wednesday, Dec 9',

  /* THE THREE VIBES. Same code, same fog, same turn to colour. What changes is the scene the colour reveals, and how the reveal is tuned to it.
       photo       THE PHOTO SWITCH: which scene this page shows. One of the sets made by _tools/build_media.py (media/scene-NAME*.webp + media/tex-NAME-*.js):
                   'forest', 'gothic', 'blend' (and 'gothic-alt', 'blend-alt' once built: python -I _tools/build_media.py gothic-alt blend-alt)
       fog         THE FOG DIRECTION SWITCH: 'above' = the fog closes in from above and around as you scroll down (the original);
                   'below' = a fog bank rises from the bottom of the screen and swallows the hero from the bottom up
       from        the ?from= value the product page gets, so its "Back" returns here (concepts/clearing-product/config.js homes)
       zoom/zoomP  the slow camera push: scale of the scene when the fog first parts, and at the end of the hold. desktop / phone
       o / oP      the point the camera pushes toward, as a fraction of the screen (x, y)
       pos / posP  which part of the photo stays in frame when the screen's shape differs from the photo's (CSS object-position)
       bloom/bloomP  where the colour blooms from: an offset from the centre of the jeans, in screen heights (x, y). 0,0 = the jeans themselves
       lead        how far the bright parts of the picture turn to colour ahead of the dark parts (0 = an even ring, 1 = the original)
       shade       how far the scene falls back (darkens) right behind the jeans (0-1); it fades out well before the edges of the screen
       defocus     how soft the scene goes right behind the jeans, in px
       hdrShade    soft dark band behind the header words while they sit on the photo (0 = none) */
  vibes: {
    forest: { page: 'index.html',  from: 'reveal',        photo: 'forest', fog: 'below',   // was 'above'; Joe, 30 Nov: from below "is better like i thought it would be"
              zoom: [1, 1.2],  zoomP: [1, 1.18], o: [0.40, 0.52], oP: [0.36, 0.50], pos: '50% 50%', posP: '50% 50%',
              bloom: [0, 0], bloomP: [0, 0], lead: 0.95, shade: 0.34, defocus: 4, hdrShade: 0.16 },
    gothic: { page: 'index.html', from: 'reveal-gothic', photo: 'gothic', fog: 'below',
              zoom: [1.04, 1.26], zoomP: [1, 1.18], o: [0.372, 0.172], oP: [0.50, 0.20], pos: '48% 30%', posP: '23% 50%',
              bloom: [0, 0.06], bloomP: [0, 0.06], lead: 1.5, shade: 0.30, defocus: 3, hdrShade: 0.10 },
    blend:  { page: 'index.html',  from: 'reveal-blend',  photo: 'blend',  fog: 'below',
              zoom: [1.1, 1.36], zoomP: [1, 1.18], o: [0.556, 0.50], oP: [0.60, 0.50], pos: '50% 50%', posP: '50% 50%',
              bloom: [0, 0], bloomP: [0, 0], lead: 1.1, shade: 0.36, defocus: 4, hdrShade: 0.30 },
    // Joe, 30 Nov: "1 last 1 but it has dark forest sharper vibes". A dark, crisp fern trail; the camera pushes up the trail.
    dark:   { page: 'index.html',   from: 'reveal-dark',   photo: 'dark',   fog: 'below',
              zoom: [1.04, 1.26], zoomP: [1, 1.18], o: [0.46, 0.47], oP: [0.50, 0.46], pos: '50% 50%', posP: '50% 50%',
              bloom: [0, 0], bloomP: [0, 0], lead: 1.0, shade: 0.30, defocus: 3, hdrShade: 0.22 },

    /* THE TWO VIDEO VERSIONS (Joe, 30 Nov: "one of their videos in the background on the reveal"). Same page, but the scene is footage
       from one of VEIL's own videos, playing: it starts as the old black-and-white film and turns to colour like the photos do.
         video   THE VIDEO SWITCH: which clip (media/vid-NAME.js + vid-NAME.jpg, made by _tools/build_video.py). Use it instead of `photo`.
       The clips are the band of the frame ABOVE Myles (the forest; the fog and pines), not the whole tall video: he stands exactly where
       the jeans float, and with him behind them it looked like a joke. _tools/build_video.py says how they are cut.
       A phone shows a tall slice of the wide clip; posP's first number picks which part (0% = the left edge, 100% = the right). */
    trail:  { page: 'index.html',  from: 'reveal-trail',  video: 'trail',  fog: 'below',     // the autumn forest from their trail video (14 Nov)
              zoom: [1, 1.1], zoomP: [1, 1.08], o: [0.5, 0.5], oP: [0.5, 0.5], pos: '50% 50%', posP: '40% 50%',
              bloom: [0, 0], bloomP: [0, 0], lead: 1.0, shade: 0.32, defocus: 3, hdrShade: 0.24 },
    night:  { page: 'index.html',  from: 'reveal-night',  video: 'night',  fog: 'below',     // dark pines in the fog, from their fog-walk video (11 Nov)
              zoom: [1, 1.1], zoomP: [1, 1.08], o: [0.5, 0.5], oP: [0.5, 0.5], pos: '50% 50%', posP: '47% 50%',
              bloom: [0, 0], bloomP: [0, 0], lead: 1.2, shade: 0.26, defocus: 3, hdrShade: 0.16 }
  }
};
