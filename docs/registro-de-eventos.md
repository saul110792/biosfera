# Registro de visitas y contactos

El sitio registra, de forma anónima, tres tipos de evento:

| Evento | Cuándo se registra | Datos |
| --- | --- | --- |
| `visita` | Cada vez que alguien abre una página | página, título, dispositivo, origen (Google, Instagram, directo…) |
| `clic_contacto` | Clic en WhatsApp, teléfono, correo o redes sociales | canal, ubicación del botón (encabezado, botón flotante, portada…), texto del botón |
| `envio_formulario` | Envío del formulario de contacto o del pie de página | formulario, canal (WhatsApp o correo), servicio elegido |

No se guardan nombres, teléfonos, correos ni direcciones IP. Cada visita lleva un identificador aleatorio de sesión para agrupar sus eventos.

Los eventos se guardan en una **hoja de Google Sheets** y se consultan en la página **`/registros`** del sitio (protegida con clave). Opcionalmente también se envían a **Google Analytics 4**.

## 1. Crear la hoja y el script (una sola vez)

1. Con la cuenta de Google de Biosfera, crea una hoja nueva en [sheets.google.com](https://sheets.google.com), por ejemplo "Registros sitio Biosfera".
2. En la hoja: **Extensiones → Apps Script**.
3. Borra el contenido de `Código.gs` y pega el de [`apps-script-registro.gs`](apps-script-registro.gs). Guarda.
4. Define la clave para consultar los registros: **Configuración del proyecto (engrane) → Propiedades de la secuencia de comandos → Agregar propiedad**:
   - Propiedad: `LOG_KEY`
   - Valor: una clave larga, por ejemplo `biosfera-2026-…`. Es la que se pedirá en `/registros`.
5. **Implementar → Nueva implementación → Tipo: Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
6. Autoriza los permisos y copia la **URL de la aplicación web** (termina en `/exec`).

Si después cambias el script, usa **Implementar → Administrar implementaciones → Editar → Nueva versión** para conservar la misma URL.

## 2. Conectar el sitio

- **En Render:** en el servicio, **Environment → Environment Variables**, agrega `VITE_LOG_ENDPOINT` con la URL del paso 6 y vuelve a desplegar (las variables `VITE_` se leen al compilar).
- **En local:** crea un archivo `.env.local` en la raíz del proyecto (no se sube a GitHub):

  ```
  VITE_LOG_ENDPOINT=https://script.google.com/macros/s/…/exec
  ```

Para **Google Analytics 4** (opcional), crea una propiedad en [analytics.google.com](https://analytics.google.com), copia el ID de medición (`G-XXXXXXXXXX`) y agrégalo como `VITE_GA_ID`.

## 3. Consultar los registros

- Abre `https://tu-dominio/registros` e ingresa la clave `LOG_KEY`.
- Verás el resumen (visitas, sesiones, clics por canal, formularios), desde dónde contactan, páginas más visitadas, origen de las visitas y la tabla de eventos, con filtros por periodo y tipo.
- La hoja de Google Sheets tiene la lista completa y se puede filtrar o exportar desde ahí.

En desarrollo puedes ver la página con datos de ejemplo en `http://localhost:5173/registros?demo=1`. Los eventos que genera el sitio local se muestran en la consola del navegador.

## Privacidad

Aunque el registro es anónimo, el sitio recibe datos de contacto en sus formularios y, si se activa Google Analytics, usa cookies. Conviene publicar un **aviso de privacidad** que lo mencione.
