/* VEIL waitlist (from the approved hero). Classic script.
   Everything that talks to the email service goes through submitWaitlist(email). */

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
    source: meta.source || 'product',
    size: meta.size || null,             // the size picked on the product page, if any
    dropAt: meta.dropAt || null
  };

  /* ------------------------------------------------------------------------------------------
     TODO(email-service): the real API call goes HERE, replacing the demo block below.
     The provider isn't chosen yet. Whatever it is:
       - turn ON double opt-in at the provider: it sends the "confirm your email" message,
         and only confirmed addresses get the drop email;
       - send record.consent + record.consentAt + record.source so consent is on file;
       - if the provider needs a secret API key, call a small serverless function
         (e.g. POST /api/waitlist) instead of the provider directly; never ship the key to the browser;
       - rate-limit that function (the site will take TikTok-scale traffic).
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
