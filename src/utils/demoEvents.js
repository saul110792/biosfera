// Eventos de ejemplo para revisar la página /registros en desarrollo (?demo=1). No se usan en producción.
const pages = ['/', '/servicios', '/servicios/cucarachas', '/contacto', '/promociones', '/sectores', '/blog/mitos-sobre-las-plagas'];
const origins = ['directo', 'www.google.com', 'l.instagram.com', 'www.facebook.com'];
const devices = ['celular', 'celular', 'escritorio', 'tablet'];
const locations = ['boton_flotante', 'encabezado', 'portada', 'banner', 'tarjeta', 'pie_de_pagina'];
const channels = ['whatsapp', 'whatsapp', 'whatsapp', 'telefono', 'correo', 'red_social'];

const pick = (list, n) => list[n % list.length];

const format = (date) => {
  const pad = (v) => String(v).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
};

export function demoEvents() {
  const events = [];
  const now = Date.now();
  for (let i = 0; i < 160; i++) {
    const date = new Date(now - i * 47 * 60 * 1000);
    const base = { fecha_local: format(date), sesion: `s${Math.floor(i / 3)}`, dispositivo: pick(devices, i), origen: pick(origins, i) };
    if (i % 5 === 0) {
      events.push({ ...base, evento: 'clic_contacto', pagina: pick(pages, i), canal: pick(channels, i), ubicacion: pick(locations, i) });
    } else if (i % 17 === 0) {
      events.push({ ...base, evento: 'envio_formulario', pagina: '/contacto', canal: 'whatsapp', formulario: 'contacto', servicio: 'Control de chinches' });
    } else {
      events.push({ ...base, evento: 'visita', pagina: pick(pages, i) });
    }
  }
  return events;
}
