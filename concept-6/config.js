/* VEIL, THE PICK, Version B: SIMPLE. A plain, familiar store (four pages) with one creative touch: a short fog reveal over the home page
   the first time the site opens in a tab. Classic script, works on file://. Every setting is here; edit here, nowhere else. */
window.VEIL_CONFIG = {
  /* THE DROP. Wed 9 Dec 2026, 10:00 AM Pacific (PST = UTC-8). Same clock as the approved hero and Version A.
     Before it every buy button reads "Pre-order" (once a size is picked) and a short pre-order line sits under it.
     At that moment, with no reload, the buttons read "Add to bag", the pre-order lines and tags go, the bar says "Out now".
     To watch the switch:  index.html?drop=+15   (the drop is 15 seconds after the page opens; the other pages keep that time
     for the rest of the tab, so you can click around while it counts down). */
  dropAt: '2026-12-09T18:00:00Z',

  // THE JEANS. Name not final. PLACEHOLDER PRICE ($98 is the figure in Myles' draft). PLACEHOLDER SIZE RUN (waist x length).
  productName: 'VEIL Bootcut Jeans',
  price: 98,
  currency: '$',
  sizes: ['28x30', '29x32', '30x32', '31x32', '32x32', '33x32', '34x32'],

  // PLACEHOLDER WORDING for Joe and Myles to confirm: the one line under every buy button before the drop. No ship date on purpose.
  preorderLine: 'Pre-order: ships after the drop.',

  /* THE PHOTOS of the jeans, in gallery order (media/NAME-W.avif/.webp, and NAME-th for the thumbnail).
     fit 'contain' = a flat shot on the page black (shown whole); 'cover' = a worn photo (fills its box). */
  photos: [
    { name: 'flat-front', w: [480, 720, 1080, 1440], ratio: 2057 / 1440, fit: 'contain', alt: 'Front, laid flat' },
    { name: 'flat-back',  w: [480, 720, 1080, 1440], ratio: 2057 / 1440, fit: 'contain', alt: 'Back, laid flat' },
    { name: 'p4-fit',     w: [640, 960, 1280], ratio: 1.25, fit: 'cover', alt: 'Worn, from behind' },
    { name: 'p5-woods',   w: [640, 960, 1280], ratio: 1.25, fit: 'cover', alt: 'Worn, walking in the woods' },
    { name: 'p6-walk',    w: [640, 960, 1280], ratio: 1.25, fit: 'cover', alt: 'Worn, on the river trail' }
  ],

  // THE MISSION LINE. Joe wrote and approved this exact line; there is no other mission copy. '' removes it.
  mission: 'Our mission is to bring back masculine style.',
  missionPhoto: 'p5-woods',   // the worn photo next to it on the home page
  aboutPhotos: ['p6-walk', 'p4-fit'],

  privacyUrl: 'privacy.html',
  supportEmail: 'veil.clothing.support@gmail.com',   // from Myles' draft
  social: { instagram: 'https://www.instagram.com/veil.denim/', tiktok: 'https://www.tiktok.com/@veil.denim' },

  /* THE INTRO: the approved fog (concepts/simple-counter, line for line), over the home page, the first time the site opens in a tab.
     The forest in the banner comes up out of it; the words, the buttons and the photos of the jeans are in front of it the whole time.
       hold   ms the fog stands still before it starts to part
       lift   ms it takes to part outward and thin to nothing
     Then the canvas is hidden and its WebGL context given back.  index.html?intro=0 = no intro,  ?intro=1 = play it anyway. */
  intro: { hold: 250, lift: 2400 },

  // THE VEIL's beat (the sword-light opener, the same as concepts 1 to 5), in ms. The fog above waits for the veil to open.
  BEAT_MS: 830,

  // The bag is kept in this browser (localStorage) under this key, so it survives a reload.
  bagKey: 'veil_pick_simple_bag'
};
