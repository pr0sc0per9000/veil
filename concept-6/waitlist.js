/* VEIL email signup. Classic script. The same demo flow as the approved hero (concepts/simple-counter/waitlist.js):
   it saves in THIS BROWSER ONLY. Everything that would talk to an email service goes through submitWaitlist(email). */

function veilConsentText() {
  // the exact words the person ticked. Before the drop: the approved hero's line. After the drop there is nothing to wait for.
  var live = document.documentElement.classList.contains('is-live');
  return (live ? 'Email me news from VEIL.' : 'Email me when VEIL drops.') + ' Unsubscribe anytime.';
}

/** Add an email to the list. Resolves { ok: true, status: 'pending_confirmation' } or { ok: false, error }. */
async function submitWaitlist(email, meta) {
  meta = meta || {};
  var record = {
    email: String(email).trim().toLowerCase(),
    consent: veilConsentText(),          // exact wording the person agreed to
    consentAt: new Date().toISOString(),
    source: 'pick-simple:' + (location.pathname.split('/').pop() || 'index.html'),
    dropAt: meta.dropAt || null
  };

  /* ------------------------------------------------------------------------------------------
     TODO(email-service): the real API call goes HERE, replacing the demo block below.
     The provider isn't chosen yet. Whatever it is: double opt-in on; send record.consent + record.consentAt + record.source;
     never ship a secret API key to the browser (call a small serverless function); rate-limit that function.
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
  var privacy = ((window.VEIL_CONFIG || {}).privacyUrl) || 'privacy.html';

  function markup() {
    var id = 'wl' + (++n);
    return '<form class="wl-form" novalidate>' +
        '<div class="wl-line">' +
          '<div class="wl-row">' +
            '<label class="sr-only" for="' + id + '-e">Email address</label>' +
            '<input id="' + id + '-e" type="email" name="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="Your email" required>' +
          '</div>' +
          '<button type="submit" class="btn wl-btn"><span class="pre-only">Notify me</span><span class="live-only">Sign up</span></button>' +
        '</div>' +
        // the consent line: "Unsubscribe anytime" is the one link to the privacy page
        '<div class="wl-consent">' +
          '<input id="' + id + '-c" type="checkbox" name="consent" required>' +
          '<span><label for="' + id + '-c"><span class="pre-only">Email me when VEIL drops.</span><span class="live-only">Email me news from VEIL.</span></label> <a class="wl-unsub" href="' + privacy + '">Unsubscribe anytime</a>.</span>' +
        '</div>' +
        // honeypot: invisible to people, irresistible to bots
        '<div class="wl-hp" aria-hidden="true"><label>Company<input type="text" name="company" tabindex="-1" autocomplete="off"></label></div>' +
        '<p class="wl-msg" role="status" aria-live="polite"></p>' +
      '</form>' +
      '<div class="wl-done" hidden><p>Check your inbox to confirm</p></div>';
  }

  function done(el) {
    el.querySelector('.wl-form').hidden = true;
    el.querySelector('.wl-done').hidden = false;
  }

  function wire(el) {
    var form = el.querySelector('.wl-form'), msg = el.querySelector('.wl-msg'), btn = el.querySelector('.wl-btn');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (form.dataset.busy) return;
      var email = form.email.value.trim();
      msg.className = 'wl-msg'; msg.textContent = '';
      if (!EMAIL_RE.test(email)) { msg.textContent = 'Enter a valid email address.'; msg.classList.add('err'); form.email.focus(); return; }
      if (!form.consent.checked) {
        msg.textContent = 'Tick the box so we can email you.'; msg.classList.add('err');
        var c = el.querySelector('.wl-consent'); c.classList.add('nudge'); setTimeout(function () { c.classList.remove('nudge'); }, 500); return;
      }
      if (form.company.value) { done(el); return; } // bot: pretend success, store nothing
      form.dataset.busy = '1'; btn.classList.add('is-busy');
      var res;
      try { res = await submitWaitlist(email, { dropAt: window.VEIL_DROP ? window.VEIL_DROP.toISOString() : null }); }
      catch (err) { res = { ok: false, error: 'Something went wrong. Try again.' }; }
      delete form.dataset.busy; btn.classList.remove('is-busy');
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
      if (/[?&]wl=done\b/.test(location.search)) done(el); // for looking at it: the confirmed state
    });
  };
  // written straight away (this script runs right after site.js), so the form never pops in
  window.VEIL_renderWaitlists();
})();
