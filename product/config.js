/* VEIL, the one shared product page (linked from the gothic, forest and contrast homepages).
   Classic script, works on file://. Edit here, nowhere else. */
window.VEIL_CONFIG = {
  // THE PRODUCT NAME. This is the only place it is written: the page heading, the browser tab and the link on the
  // privacy page all read it from here. The final name is not chosen yet; to swap it, change this one line.
  productName: 'VEIL Bootcut Jeans',

  // PHASE SWITCH.
  // 'countdown' (default): the button reads "Notify me" and opens the drop email field; "Drops Wednesday, Dec 9" sits under the price.
  // 'live': the button reads "Add to bag" and the drop line is hidden. Demo override: add ?phase=live to the URL.
  phase: 'countdown',

  // Where "Back" and the logo go. The homepage that linked here says which one it is: ?from=gothic | forest | contrast.
  homes: {
    hub: '../index.html',
    'reveal': '../concept-1/index.html',
    'reveal-gothic': '../concept-2/index.html',
    'reveal-blend': '../concept-3/index.html',
    'reveal-dark': '../concept-4/index.html'
  },
  defaultHome: 'hub',

  // Wed 9 Dec 2026, 10:00 AM Pacific. Same clock as the approved hero; the time is a placeholder until Myles confirms.
  dropAt: '2026-12-09T18:00:00Z'
};
