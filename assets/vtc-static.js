/* Green VTC — scripts communs du site statique (remplacent ceux de Shopify).
   1. Compatibilité thème (window.Shopify vide)
   2. Google Analytics 4 + Google Ads, avec consentement (Consent Mode v2)
   3. Origine du visiteur ajoutée à chaque formulaire (page d'arrivée, source, utm)
   4. Formulaire de contact envoyé à Formspree sans quitter la page */
(function () {
  window.Shopify = window.Shopify || {};

  /* ---------- 2. Google Analytics + consentement ---------- */
  var GA_IDS = ['G-TJNEPEPMX5', 'AW-675149604'];
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  var saved = null;
  try { saved = localStorage.getItem('vtc_consent'); } catch (e) {}
  gtag('consent', 'default', {
    ad_storage: saved === 'yes' ? 'granted' : 'denied',
    ad_user_data: saved === 'yes' ? 'granted' : 'denied',
    ad_personalization: saved === 'yes' ? 'granted' : 'denied',
    analytics_storage: saved === 'yes' ? 'granted' : 'denied'
  });
  gtag('js', new Date());
  GA_IDS.forEach(function (id) { gtag('config', id); });
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_IDS[0];
  document.head.appendChild(s);

  function setConsent(ok) {
    try { localStorage.setItem('vtc_consent', ok ? 'yes' : 'no'); } catch (e) {}
    var v = ok ? 'granted' : 'denied';
    gtag('consent', 'update', { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v });
  }

  function showBanner() {
    if (saved) return;
    var b = document.createElement('div');
    b.className = 'vtc-consent';
    b.setAttribute('role', 'dialog');
    b.setAttribute('aria-label', 'Cookies');
    b.innerHTML = '<p>Nous utilisons des cookies de mesure d’audience et de publicité (Google) pour améliorer le site et mesurer nos annonces. ' +
      '<a href="/policies/privacy-policy">En savoir plus</a></p>' +
      '<div class="vtc-consent__btns"><button type="button" data-c="no">Refuser</button>' +
      '<button type="button" data-c="yes" class="vtc-consent__ok">Accepter</button></div>';
    b.addEventListener('click', function (ev) {
      var c = ev.target.getAttribute('data-c');
      if (!c) return;
      setConsent(c === 'yes');
      b.remove();
    });
    var st = document.createElement('style');
    st.textContent = '.vtc-consent{position:fixed;left:1.6rem;right:1.6rem;bottom:1.6rem;z-index:9999;max-width:56rem;margin:0 auto;' +
      'background:#fbfaf7;color:#1c1c1a;border:1px solid #e4dfd3;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.12);' +
      'padding:1.6rem 2rem;font-size:1.4rem;line-height:1.5;display:flex;gap:1.6rem;align-items:center;flex-wrap:wrap}' +
      '.vtc-consent p{margin:0;flex:1 1 26rem}.vtc-consent a{color:#0f3d2e}' +
      '.vtc-consent__btns{display:flex;gap:.8rem}.vtc-consent button{font:inherit;font-weight:700;cursor:pointer;' +
      'border:1px solid #0f3d2e;border-radius:6px;padding:.8rem 1.6rem;background:transparent;color:#0f3d2e}' +
      '.vtc-consent .vtc-consent__ok{background:#0f3d2e;color:#fff}';
    document.head.appendChild(st);
    document.body.appendChild(b);
  }

  /* ---------- 3. Origine du visiteur ---------- */
  var origin = null;
  var q = new URLSearchParams(location.search);
  try { origin = JSON.parse(sessionStorage.getItem('vtc_origin') || 'null'); } catch (e) {}
  // une nouvelle arrivée par une campagne (utm / clic Google Ads) remplace l'origine
  if (!origin || q.get('utm_source') || q.get('gclid')) {
    var ref = document.referrer || '';
    if (ref && ref.indexOf(location.host) > -1) ref = '';
    origin = {
      page_arrivee: location.pathname + location.search,
      source_referrer: ref || '(direct)',
      utm_source: q.get('utm_source') || (q.get('gclid') ? 'google-ads' : ''),
      utm_medium: q.get('utm_medium') || '',
      utm_campaign: q.get('utm_campaign') || ''
    };
    try { sessionStorage.setItem('vtc_origin', JSON.stringify(origin)); } catch (e) {}
  }

  function addOrigin(form) {
    if (form.dataset.vtcOrigin) return;
    form.dataset.vtcOrigin = '1';
    var fields = Object.assign({ page_envoi: location.pathname }, origin);
    Object.keys(fields).forEach(function (k) {
      var i = document.createElement('input');
      i.type = 'hidden';
      i.name = k;
      i.value = fields[k] || '';
      form.appendChild(i);
    });
  }

  /* ---------- 4. Formulaire de contact (Formspree) ---------- */
  function ajaxForm(form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = form.querySelector('[type=submit]');
      if (btn) btn.disabled = true;
      var data = new FormData(form);
      data.append('_subject', 'Nouveau message de contact Green VTC');
      fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (r) {
          if (!r.ok) throw new Error('http');
          if (typeof gtag === 'function') gtag('event', 'contact_submit');
          form.innerHTML = '<p class="form__message" role="status">Merci, votre message a bien été envoyé. ' +
            'Nous vous répondons rapidement. Pour une course urgente : <a href="tel:+33624761518">06 24 76 15 18</a>.</p>';
        })
        .catch(function () {
          if (btn) btn.disabled = false;
          alert('Erreur lors de l’envoi. Merci de nous appeler au 06 24 76 15 18.');
        });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('form').forEach(function (f) {
      if (f.classList.contains('vtc-simulator__form')) return;
      addOrigin(f);
      if (f.dataset.vtcAjax) ajaxForm(f);
    });
    showBanner();
  });
})();
