import { useEffect, useMemo, useState } from 'react';
import { analyticsConfig } from '../data/site';
import BrandLogo from '../components/BrandLogo';
import usePageTitle from '../hooks/usePageTitle';
import { demoEvents } from '../utils/demoEvents';

const KEY_STORAGE = 'bio_logs_key';

const RANGES = [
  ['hoy', 'Hoy', 1],
  ['7d', 'Últimos 7 días', 7],
  ['30d', 'Últimos 30 días', 30],
  ['todo', 'Todo', null],
];

const EVENT_LABELS = { visita: 'Visita', clic_contacto: 'Clic de contacto', envio_formulario: 'Formulario enviado' };
const CHANNEL_LABELS = { whatsapp: 'WhatsApp', telefono: 'Teléfono', correo: 'Correo', red_social: 'Red social' };
const LOCATION_LABELS = {
  boton_flotante: 'Botón flotante',
  encabezado: 'Encabezado',
  pie_de_pagina: 'Pie de página',
  portada: 'Portada',
  banner: 'Banner',
  tarjeta_final: 'Tarjeta final',
  tarjeta: 'Tarjeta',
  contenido: 'Contenido',
  contacto: 'Formulario de contacto',
};

// Ubicación del contacto: el botón donde se hizo clic o, si fue formulario, cuál
const contactLocation = (ev) => ev.ubicacion || ev.formulario || '';

const readKey = () => {
  try {
    return sessionStorage.getItem(KEY_STORAGE) || '';
  } catch {
    return '';
  }
};

const parseDate = (value) => new Date(String(value).replace(' ', 'T'));

function countBy(list, field) {
  const counts = {};
  for (const item of list) {
    const value = item[field] || '—';
    counts[value] = (counts[value] || 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

function BreakdownList({ title, rows, labels = {} }) {
  return (
    <div className="bio_logs_panel">
      <h3>{title}</h3>
      {rows.length === 0 ? (
        <p className="bio_logs_empty">Sin datos en este periodo.</p>
      ) : (
        <ul className="bio_logs_breakdown">
          {rows.slice(0, 6).map(([label, count]) => (
            <li key={label}>
              <span>{labels[label] || label}</span>
              <strong>{count}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Consulta de los eventos guardados en Google Sheets (visitas, clics de contacto y formularios)
export default function Logs() {
  usePageTitle('Registros');
  const isDemo = import.meta.env.DEV && new URLSearchParams(window.location.search).has('demo');
  const endpoint = analyticsConfig.sheetsEndpoint;

  const [key, setKey] = useState(readKey);
  const [keyInput, setKeyInput] = useState('');
  const [events, setEvents] = useState(isDemo ? demoEvents() : []);
  const [status, setStatus] = useState(isDemo ? 'listo' : 'inicio');
  const [range, setRange] = useState('7d');
  const [eventFilter, setEventFilter] = useState('todos');

  // Página privada: que no aparezca en buscadores
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  const load = async (currentKey) => {
    if (!endpoint || !currentKey) return;
    setStatus('cargando');
    try {
      const response = await fetch(`${endpoint}?key=${encodeURIComponent(currentKey)}&limit=5000`);
      const data = await response.json();
      if (data.error) {
        setStatus('clave');
        try {
          sessionStorage.removeItem(KEY_STORAGE);
        } catch {
          /* sin almacenamiento disponible */
        }
        setKey('');
        return;
      }
      setEvents(data.eventos || []);
      setStatus('listo');
    } catch {
      setStatus('error');
    }
  };

  useEffect(() => {
    if (key && !isDemo) load(key);
    // load depende solo de la clave y del endpoint, que no cambia
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const submitKey = (e) => {
    e.preventDefault();
    const value = keyInput.trim();
    if (!value) return;
    try {
      sessionStorage.setItem(KEY_STORAGE, value);
    } catch {
      /* sin almacenamiento disponible */
    }
    setKey(value);
    setKeyInput('');
  };

  const logout = () => {
    try {
      sessionStorage.removeItem(KEY_STORAGE);
    } catch {
      /* sin almacenamiento disponible */
    }
    setKey('');
    setEvents([]);
    setStatus('inicio');
  };

  // El resumen usa solo el periodo; la tabla además filtra por tipo de evento
  const inRange = useMemo(() => {
    const days = RANGES.find(([id]) => id === range)[2];
    if (!days) return events;
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - (days - 1));
    return events.filter((ev) => parseDate(ev.fecha_local) >= from);
  }, [events, range]);

  const filtered = useMemo(
    () => (eventFilter === 'todos' ? inRange : inRange.filter((ev) => ev.evento === eventFilter)),
    [inRange, eventFilter],
  );

  const visits = inRange.filter((ev) => ev.evento === 'visita');
  const contacts = inRange.filter((ev) => ev.evento === 'clic_contacto');
  const forms = inRange.filter((ev) => ev.evento === 'envio_formulario');
  const sessions = new Set(visits.map((ev) => ev.sesion)).size;
  const byChannel = Object.fromEntries(countBy(contacts, 'canal'));

  const stats = [
    ['Visitas', visits.length],
    ['Sesiones', sessions],
    ['WhatsApp', byChannel.whatsapp || 0],
    ['Teléfono', byChannel.telefono || 0],
    ['Correo', byChannel.correo || 0],
    ['Formularios', forms.length],
  ];

  const needsKey = !isDemo && endpoint && !key;

  return (
    <main className="bio_logs">
      <header className="bio_logs_header">
        <BrandLogo tone="dark" />
        <span className="bio_logs_badge">Registros</span>
        {key && !isDemo && (
          <div className="bio_logs_header_actions">
            <button type="button" onClick={() => load(key)} disabled={status === 'cargando'}>
              Actualizar
            </button>
            <button type="button" onClick={logout}>
              Salir
            </button>
          </div>
        )}
      </header>

      {!endpoint && !isDemo && (
        <section className="bio_logs_notice">
          <h1>Registro aún no configurado</h1>
          <p>
            Falta conectar la hoja de Google Sheets. Sigue los pasos de <code>docs/registro-de-eventos.md</code> y agrega la URL del script en la
            variable <code>VITE_LOG_ENDPOINT</code>.
          </p>
        </section>
      )}

      {needsKey && (
        <section className="bio_logs_notice">
          <h1>Consulta de registros</h1>
          <p>Ingresa la clave de acceso para ver las visitas y los contactos del sitio.</p>
          {status === 'clave' && <p className="bio_logs_error">La clave no es correcta.</p>}
          <form className="bio_logs_login" onSubmit={submitKey}>
            <input
              type="password"
              className="cs_form_field"
              placeholder="Clave de acceso"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              autoComplete="current-password"
            />
            <button type="submit" className="cs_btn cs_style_1 cs_bold cs_heading_bg cs_white_color">
              Entrar
            </button>
          </form>
        </section>
      )}

      {(isDemo || key) && (
        <>
          {isDemo && <p className="bio_logs_demo">Datos de ejemplo (modo demo, solo en desarrollo).</p>}
          {status === 'cargando' && <p className="bio_logs_status">Cargando registros…</p>}
          {status === 'error' && <p className="bio_logs_error">No se pudieron cargar los registros. Revisa la conexión e intenta de nuevo.</p>}

          <div className="bio_logs_filters">
            <div className="bio_logs_tabs" role="tablist" aria-label="Periodo">
              {RANGES.map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={range === id} className={range === id ? 'active' : ''} onClick={() => setRange(id)}>
                  {label}
                </button>
              ))}
            </div>
            <select className="cs_form_field" value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} aria-label="Tipo de evento">
              <option value="todos">Todos los eventos</option>
              {Object.entries(EVENT_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="bio_logs_stats">
            {stats.map(([label, value]) => (
              <div className="bio_logs_stat" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>

          <div className="bio_logs_panels">
            <BreakdownList title="Contactos por canal" rows={countBy(contacts, 'canal')} labels={CHANNEL_LABELS} />
            <BreakdownList
              title="Desde dónde contactan"
              rows={countBy([...contacts, ...forms].map((ev) => ({ ubicacion: contactLocation(ev) })), 'ubicacion')}
              labels={LOCATION_LABELS}
            />
            <BreakdownList title="Páginas más visitadas" rows={countBy(visits, 'pagina')} />
            <BreakdownList title="Origen de las visitas" rows={countBy(visits, 'origen')} />
          </div>

          <div className="bio_logs_table_wrap">
            <table className="bio_logs_table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Evento</th>
                  <th>Página</th>
                  <th>Canal</th>
                  <th>Ubicación</th>
                  <th>Servicio</th>
                  <th>Dispositivo</th>
                  <th>Origen</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 300).map((ev, i) => (
                  <tr key={`${ev.fecha_local}-${ev.sesion}-${i}`}>
                    <td>{ev.fecha_local}</td>
                    <td>{EVENT_LABELS[ev.evento] || ev.evento}</td>
                    <td>{ev.pagina}</td>
                    <td>{CHANNEL_LABELS[ev.canal] || ev.canal}</td>
                    <td>{LOCATION_LABELS[contactLocation(ev)] || contactLocation(ev)}</td>
                    <td>{ev.servicio}</td>
                    <td>{ev.dispositivo}</td>
                    <td>{ev.origen}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && <p className="bio_logs_empty">No hay eventos en este periodo.</p>}
            {filtered.length > 300 && <p className="bio_logs_empty">Se muestran los 300 más recientes de {filtered.length}. La lista completa está en la hoja de Google Sheets.</p>}
          </div>
        </>
      )}
    </main>
  );
}
