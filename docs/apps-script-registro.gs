/**
 * Registro de eventos del sitio de Biosfera en Google Sheets.
 * Instrucciones de instalación en docs/registro-de-eventos.md.
 *
 * - doPost: el sitio envía cada evento (visita, clic de contacto, envío de formulario) y se agrega una fila.
 * - doGet:  la página /registros consulta los eventos; requiere la clave guardada en la propiedad LOG_KEY.
 */

const SHEET_NAME = 'Registros';
const TIMEZONE = 'America/Mexico_City';
const COLUMNS = [
  'fecha_local', 'evento', 'pagina', 'canal', 'ubicacion', 'texto',
  'formulario', 'servicio', 'dispositivo', 'origen', 'sesion', 'titulo',
];
const ALLOWED_EVENTS = ['visita', 'clic_contacto', 'envio_formulario'];

function getSheet_() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = book.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(COLUMNS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (ALLOWED_EVENTS.indexOf(data.evento) === -1) return json_({ ok: false });
    const row = COLUMNS.map(function (col) {
      if (col === 'fecha_local') return Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
      return String(data[col] == null ? '' : data[col]).slice(0, 120);
    });
    const lock = LockService.getScriptLock();
    lock.waitLock(5000);
    getSheet_().appendRow(row);
    lock.releaseLock();
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false });
  }
}

function doGet(e) {
  const key = PropertiesService.getScriptProperties().getProperty('LOG_KEY');
  if (!key || !e.parameter || e.parameter.key !== key) return json_({ error: 'no_autorizado' });

  const limit = Math.min(Number(e.parameter.limit) || 1000, 5000);
  const sheet = getSheet_();
  const last = sheet.getLastRow();
  if (last < 2) return json_({ eventos: [] });

  const start = Math.max(2, last - limit + 1);
  const values = sheet.getRange(start, 1, last - start + 1, COLUMNS.length).getDisplayValues();
  const eventos = values.reverse().map(function (row) {
    const item = {};
    COLUMNS.forEach(function (col, i) { item[col] = row[i]; });
    return item;
  });
  return json_({ eventos: eventos });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
