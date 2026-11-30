/* VEIL, THE PICK, version A: CREATIVE. One page (index.html): the approved fog hero, then the forest-and-jeans screen that turns
   to colour once when you scroll to it, then the stills, the mission line and the footer. Pre-order before the drop.
   Classic script, works on file://. Every setting is here; edit here, nowhere else. */
window.VEIL_CONFIG = {
  // THE DROP. Wed 9 Dec 2026, 10:00 AM Pacific (PST = UTC-8). Same clock as the approved hero.
  // Before it: the hero counts down and the button reads "Pre-order". At it, on the same page (no reload, no other page):
  // the countdown gives way to "Shop now", the button reads "Add to bag", the pre-order line goes.
  // To watch that happen:  index.html?drop=+15   (the drop is 15 seconds after the page opens)
  //                   or:  index.html?drop=2026-12-04T18:00:00Z   (any date and time)
  dropAt: '2026-12-09T18:00:00Z',

  // One beat, in ms; the sword-light intro is timed on it (same as the approved hero).
  BEAT_MS: 830,

  // THE JEANS. Working name, not final.
  productName: 'VEIL Bootcut Jeans',
  // PLACEHOLDER PRICE. Joe has not confirmed it ($98 is the figure in Myles' own draft). One value, whole dollars.
  price: 98,
  currency: '$',
  // PLACEHOLDER SIZE RUN, waist x length (the same list as concepts/clearing-product, a placeholder there too: confirm with Myles).
  sizes: ['28x30', '29x32', '30x32', '31x32', '32x32', '33x32', '34x32'],

  // PLACEHOLDER WORDING: the one line under the button before the drop. No ship date, no promise beyond this. Joe and Myles to confirm.
  preorderLine: 'Pre-order: ships after the drop.',
  // PLACEHOLDER WORDING: what the bag says when Checkout is pressed. There is no payment behind this page: Checkout takes nothing.
  checkoutNote: 'Checkout is not open yet.',

  // THE MISSION LINE: one still line of italic serif near the foot. Joe wrote and approved it: do not add to it. '' leaves it out.
  mission: 'Our mission is to bring back masculine style.',

  privacyUrl: 'privacy.html',
  supportEmail: 'veil.clothing.support@gmail.com',   // from Myles' draft
  social: { instagram: 'https://www.instagram.com/veil.denim/', tiktok: 'https://www.tiktok.com/@veil.denim' },

  /* THE HERO'S FOG (approved, from simple-counter). It lifts off the film once, as the page opens; then the canvas is gone.
       restHaze   the thin haze the approved hero rests under stays as a STILL picture. false = the film with no haze at all.
       breath     once per 8.8 s loop of the film the haze thickens for a second, hiding the loop point. false = never.
     To look without editing:  index.html?haze=0   index.html?breath=0 */
  fog: { restHaze: true, breath: true },

  /* THE TURN TO COLOUR (the product screen, from simple-poster). It waits in black-and-white with the jeans already in colour.
     When `at` of that screen is in view (0.7 = 70%), the colour comes in ONCE, outward from the jeans, on a clock (not the scroll).
     Then the canvas is gone and the screen is a still colour photograph for the rest of the visit.
       seconds  how long the turn takes        delay  a held breath once it is triggered, before anything changes */
  turn: { seconds: 2.75, delay: 0.25, at: 0.7 },

  /* THE FOREST: the dark forest stock photo (a placeholder until Veil has its own; see assets/stock/SOURCES.md). Same framing as simple-poster.
       zoom/zoomP  how far it is pushed in (computer / phone)   o/oP  the point it is pushed toward   pos/posP  object-position
       lead        how far the bright parts turn to colour ahead of the dark parts
       shade       how far the scene falls back right behind the jeans once in colour; shadeBW the same while black-and-white
       defocus     how soft the colour scene goes right behind the jeans, in px (computers only; phones get none) */
  scene: { photo: 'dark', zoom: 1.08, zoomP: 1.04, o: [0.48, 0.42], oP: [0.50, 0.40], pos: '50% 50%', posP: '50% 50%',
           lead: 1.0, shade: 0.30, shadeBW: 0.12, defocus: 3 },

  // where the bag is kept in this browser (so it survives a reload). Its own name, so version B's bag never mixes with this one.
  bagKey: 'veil_pick_creative_bag'
};
