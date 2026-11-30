/* VEIL waitlist (the hero's drop email). Classic script. Copied from simple-counter/waitlist.js: the approved hero's own flow.
   DEMO ONLY: it saves in this browser. Everything that talks to the email service goes through submitWaitlist(email). */

var VEIL_CONSENT_TEXT = 'Email me when VEIL drops. Unsubscribe anytime.';

/**
 * Add an email to the drop waitlist.
 * Resolves { ok: true, status: 'pending_confirmation' } or { ok: false, error }.
 */
async function submitWaitlist(email, meta) {
  meta = meta || {};
  var record = {
    email: String(email).trim().toLowerCase(),
    consent: VEIL_CONSENT_TEXT,          // exact wording the person agreed to
    consentAt: new Date().toISOString(),
    source: meta.source || location.pathname.split('/').pop() || 'index.html',
    size: meta.size || null,
    dropAt: meta.dropAt || null
  };

  /* ------------------------------------------------------------------------------------------
     TODO(email-service): the real API call goes HERE, replacing the demo block below.
     The provider isn't chosen yet. Whatever it is:
       - turn ON double opt-in at the provider;
       - send record.consent + record.consentAt + record.source so consent is on file;
       - never ship a secret API key to the browser: call a small serverless function instead;
       - rate-limit that function.
     ------------------------------------------------------------------------------------------ */

  // DEMO ONLY: keep it in this browser so the flow can be shown without a provider.
  try {
    var list = JSON.parse(localStorage.getItem('veil_waitlist') || '[]');
    if (!list.some(function (r) { return r.email === record.email; })) list.push(record);
    localStorage.setItem('veil_waitlist', JSON.stringify(list));
  } catch (e) { /* storage blocked: still show the confirm message */ }
  await new Promise(function (r) { setTimeout(r, 450); });
  return { ok: true, status: 'pending_confirmation' };
}

(function () {
  var n = 0;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function privacyHref() {
    return (window.VEIL_CONFIG && VEIL_CONFIG.privacyUrl) || 'privacy.html';
  }

  function markup() {
    var id = 'wl' + (++n);
    return '<form class="wl-form" novalidate>' +
        '<div class="wl-row">' +
          '<label class="sr-only" for="' + id + '-e">Email address</label>' +
          '<input id="' + id + '-e" type="email" name="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="Your email" required>' +
        '</div>' +
        '<button type="submit" class="btn wl-btn">Notify me</button>' +
        // the consent line: "Unsubscribe anytime" is the one link to the privacy page (no separate "Privacy policy" line)
        '<div class="wl-consent">' +
          '<input id="' + id + '-c" type="checkbox" name="consent" required aria-label="' + VEIL_CONSENT_TEXT + '">' +
          '<span><label for="' + id + '-c">Email me when VEIL drops.</label> <a class="wl-unsub" href="' + privacyHref() + '">Unsubscribe anytime</a>.</span>' +
        '</div>' +
        // honeypot: invisible to people, irresistible to bots
        '<div class="wl-hp" aria-hidden="true"><label>Company<input type="text" name="company" tabindex="-1" autocomplete="off"></label></div>' +
        '<p class="wl-msg" role="status" aria-live="polite"></p>' +
      '</form>' +
      '<div class="wl-done" hidden><span class="wl-done-mark"></span><p>Check your inbox to confirm</p></div>';
  }

  function done(el) {
    el.querySelector('.wl-form').hidden = true;
    el.querySelector('.wl-done').hidden = false;
    el.classList.add('is-done');
  }

  function wire(el) {
    var form = el.querySelector('.wl-form');
    var msg = el.querySelector('.wl-msg');
    var btn = el.querySelector('.wl-btn');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (form.dataset.busy) return;
      var email = form.email.value.trim();
      msg.className = 'wl-msg';
      msg.textContent = '';
      if (!EMAIL_RE.test(email)) { msg.textContent = 'Enter a valid email address.'; msg.classList.add('err'); form.email.focus(); return; }
      if (!form.consent.checked) {
        msg.textContent = 'Tick the box so we can email you.'; msg.classList.add('err');
        var c = el.querySelector('.wl-consent'); c.classList.add('nudge'); setTimeout(function () { c.classList.remove('nudge'); }, 500); return;
      }
      if (form.company.value) { done(el); return; } // bot: pretend success, store nothing
      form.dataset.busy = '1';
      btn.textContent = '…';
      var dropAt = window.VEIL && VEIL.dropAt ? VEIL.dropAt() : null;
      var res;
      try { res = await submitWaitlist(email, { dropAt: dropAt ? dropAt.toISOString() : null, size: (window.VEIL && VEIL.size) || null }); }
      catch (err) { res = { ok: false, error: 'Something went wrong. Try again.' }; }
      delete form.dataset.busy;
      btn.textContent = 'Notify me';
      if (res && res.ok) done(el);
      else { msg.textContent = (res && res.error) || 'Something went wrong. Try again.'; msg.classList.add('err'); }
    });
  }

  window.VEIL_renderWaitlists = function (root) {
    (root || document).querySelectorAll('[data-waitlist]:not([data-wl-ready])').forEach(function (el) {
      el.classList.add('wl');
      el.innerHTML = markup();
      el.setAttribute('data-wl-ready', '');
      wire(el);
      if (/[?&]wl=done\b/.test(location.search)) done(el); // debug: show the confirmed state
    });
  };
})();
