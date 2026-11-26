import { analyticsConfig } from '../data/site';

// Registro anónimo de eventos: no se guardan nombres, teléfonos ni IP.
// Cada visita lleva un identificador aleatorio de sesión para agrupar sus eventos.

const SESSION_KEY = 'bio_session_id';

function sessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return 'sin-sesion';
  }
}

function deviceType() {
  return window.matchMedia('(max-width: 767px)').matches ? 'celular' : window.matchMedia('(max-width: 1199px)').matches ? 'tablet' : 'escritorio';
}

// Origen de la visita (Google, Instagram, directo…), solo el dominio
function referrerHost() {
  try {
    const host = document.referrer ? new URL(document.referrer).hostname : '';
    return host && host !== window.location.hostname ? host : 'directo';
  } catch {
    return 'directo';
  }
}

let gaLoaded = false;

function loadGoogleAnalytics(id) {
  if (gaLoaded || !id) return;
  gaLoaded = true;
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.appendChild(script);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  // Las páginas vistas se envían a mano porque es una SPA
  window.gtag('config', id, { send_page_view: false, anonymize_ip: true });
}

function sendToSheets(payload) {
  const url = analyticsConfig.sheetsEndpoint;
  if (!url) return;
  const body = JSON.stringify(payload);
  // sendBeacon sobrevive aunque el clic abra WhatsApp o cambie de página
  if (navigator.sendBeacon && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }))) return;
  fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body, keepalive: true }).catch(() => {});
}

export function trackEvent(event, params = {}) {
  const payload = {
    fecha: new Date().toISOString(),
    evento: event,
    pagina: window.location.pathname,
    sesion: sessionId(),
    dispositivo: deviceType(),
    origen: referrerHost(),
    ...params,
  };

  if (import.meta.env.DEV) console.info('[registro]', payload);
  sendToSheets(payload);
  if (window.gtag && analyticsConfig.gaMeasurementId) {
    window.gtag('event', event, { page_path: payload.pagina, ...params });
  }
}

let lastView = { path: '', time: 0 };

export function trackPageView(path) {
  // La página de registros no se cuenta como visita
  if (path === analyticsConfig.logsPath) return;
  // Evita duplicados cuando React ejecuta el efecto dos veces seguidas (modo estricto en desarrollo)
  const now = Date.now();
  if (lastView.path === path && now - lastView.time < 1500) return;
  lastView = { path, time: now };
  trackEvent('visita', { titulo: document.title });
}

// Clasifica un enlace de contacto según su destino
function contactChannel(href) {
  if (href.startsWith('https://wa.me/')) return 'whatsapp';
  if (href.startsWith('tel:')) return 'telefono';
  if (href.startsWith('mailto:')) return 'correo';
  if (/instagram\.com|facebook\.com|tiktok\.com/.test(href)) return 'red_social';
  return null;
}

// Desde qué parte de la página se hizo clic
function clickLocation(el) {
  if (el.dataset.track) return el.dataset.track;
  if (el.closest('.bio_whatsapp_btn')) return 'boton_flotante';
  if (el.closest('header')) return 'encabezado';
  if (el.closest('footer')) return 'pie_de_pagina';
  if (el.closest('.cs_hero, .bio_soon')) return 'portada';
  if (el.closest('.cs_cta, .s2_cta, .s3_cta')) return 'banner';
  if (el.closest('.cs_half_bg')) return 'tarjeta_final';
  if (el.closest('.cs_card')) return 'tarjeta';
  return 'contenido';
}

function handleClick(e) {
  const link = e.target.closest('a[href]');
  if (!link) return;
  const href = link.getAttribute('href');
  const channel = contactChannel(href);
  if (!channel) return;
  trackEvent('clic_contacto', {
    canal: channel,
    ubicacion: clickLocation(link),
    texto: (link.textContent || link.getAttribute('aria-label') || '').trim().slice(0, 60),
  });
}

let started = false;

// Se llama una vez al iniciar la app
export function initAnalytics() {
  if (started) return;
  started = true;
  loadGoogleAnalytics(analyticsConfig.gaMeasurementId);
  document.addEventListener('click', handleClick, { capture: true });
}
