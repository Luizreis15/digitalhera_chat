/* ============================================================
   HeraChat — Funil: UTMs, cookies Meta, Pixel e encaminhamento de lead
   Carregado no <head>, logo após js/config.js.
   ============================================================ */
(function () {
  'use strict';

  var PIXEL_ID = window.HERA_META_PIXEL_ID || '';
  var LEAD_URL = window.HERA_LEAD_ENDPOINT || '';
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
  var LS_FIRST = 'hera_utm_first';
  var LS_LAST = 'hera_utm_last';

  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* modo privado */ } }

  /* ---------- UTMs: first touch + last touch ---------- */
  var params = new URLSearchParams(window.location.search);
  var current = {};
  var hasAny = false;
  UTM_KEYS.forEach(function (k) {
    var v = params.get(k);
    if (v) { current[k] = v.slice(0, 255); hasAny = true; }
  });
  if (hasAny) {
    current.landing = window.location.href.split('#')[0];
    current.referrer = document.referrer || '';
    current.ts = new Date().toISOString();
    if (!lsGet(LS_FIRST)) lsSet(LS_FIRST, current);
    lsSet(LS_LAST, current);
  }

  function getCookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }

  /* _fbc: cookie do Pixel ou, na falta, montado a partir do fbclid (formato fb.1.<ts>.<fbclid>) */
  function getFbc() {
    var c = getCookie('_fbc');
    if (c) return c;
    var last = lsGet(LS_LAST) || {};
    var fbclid = params.get('fbclid') || last.fbclid;
    if (!fbclid) return '';
    var ts = last.ts ? Date.parse(last.ts) : Date.now();
    return 'fb.1.' + (isNaN(ts) ? Date.now() : ts) + '.' + fbclid;
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }

  /* ---------- Meta Pixel (no-op quando META_PIXEL_ID vazio) ---------- */
  if (PIXEL_ID) {
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');
  }

  function track(event, data, eventId) {
    if (!PIXEL_ID || typeof window.fbq !== 'function') return;
    if (eventId) window.fbq('track', event, data || {}, { eventID: eventId });
    else window.fbq('track', event, data || {});
  }

  /* ---------- Contact: cliques em links de WhatsApp ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (/wa\.me\/|api\.whatsapp\.com|web\.whatsapp\.com/i.test(href)) {
      track('Contact', { content_name: 'HeraChat WhatsApp' });
    }
  }, true);

  /* ---------- Dados de atribuição para o formulário ---------- */
  function attribution() {
    var first = lsGet(LS_FIRST) || {};
    var last = lsGet(LS_LAST) || {};
    var out = {};
    UTM_KEYS.forEach(function (k) { out[k] = last[k] || first[k] || ''; });
    out.utm_first = first;
    out.utm_last = last;
    out.fbp = getCookie('_fbp');
    out.fbc = getFbc();
    out.pagina = window.location.href.split('#')[0];
    out.referrer = document.referrer || '';
    return out;
  }

  /* ---------- Encaminhamento fire-and-forget ao endpoint central ---------- */
  function forwardLead(lead) {
    if (!LEAD_URL) return;
    var a = lead.attr;
    var payload = {
      produto: 'herachat',
      nome: lead.nome,
      whatsapp: lead.whatsapp,
      email: lead.email,
      empresa: lead.empresa,
      cargo: '',
      campos_extras: {
        segmento: lead.segmento,
        atendentes: lead.atendentes,
        dificuldade: lead.dificuldade
      },
      utm_source: a.utm_source,
      utm_medium: a.utm_medium,
      utm_campaign: a.utm_campaign,
      utm_content: a.utm_content,
      utm_term: a.utm_term,
      pagina: a.pagina,
      fbp: a.fbp,
      fbc: a.fbc,
      consentimento_lgpd: true,
      event_id: lead.event_id
    };
    try {
      fetch(LEAD_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(function () { /* fire-and-forget */ });
    } catch (e) { /* fire-and-forget */ }
  }

  window.HeraFunil = {
    uuid: uuid,
    track: track,
    attribution: attribution,
    forwardLead: forwardLead
  };
})();
