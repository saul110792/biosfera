// Interruptores generales del sitio.
export const siteConfig = {
  // true: la página principal ("/") muestra el aviso de próxima apertura.
  // El inicio completo sigue disponible en previewPath para revisarlo antes de publicar.
  comingSoon: true,
  previewPath: '/vista-previa',
};

// Registro de visitas y clics de contacto (ver docs/registro-de-eventos.md).
// Mientras ambos valores estén vacíos no se envía nada; en desarrollo los eventos se muestran en la consola.
export const analyticsConfig = {
  // URL de la aplicación web de Google Apps Script que guarda cada evento en una hoja de Google Sheets
  sheetsEndpoint: import.meta.env.VITE_LOG_ENDPOINT || '',
  // ID de medición de Google Analytics 4 (formato G-XXXXXXXXXX), opcional
  gaMeasurementId: import.meta.env.VITE_GA_ID || '',
  // Página para consultar los registros (no aparece en el menú)
  logsPath: '/registros',
};
