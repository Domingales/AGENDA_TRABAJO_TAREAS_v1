# AGENDA TRABAJO – TAREAS (v2)

App móvil **offline** en **HTML/CSS/JS puro**, pensada para abrirse con `index.html` (file://) y funcionar en Android (WebView).

## 1) Cómo usar
1. Copia la carpeta del proyecto en tu móvil/PC.
2. Abre `index.html` con el navegador (Chrome/Android o similar).
3. La app guarda datos en `localStorage` automáticamente.

## 2) Botones principales
- **NUEVO**: crea una tarea.
- **REGISTROS**: listado principal con contadores.
- **BUSCAR**: búsqueda global por texto.
- **CADUCIDAD**: filtros rápidos (caducadas/hoy/pronto/sin fecha).
- **EXPORTAR**: CSV para Excel + copiar TSV.
- **IMPRIMIR**: vista previa e impresión.
- **BACKUP**: exportar/importar JSON (copiar/pegar).
- **AJUSTES**: posición de botones, días “pronto”, avisos, tema.

## 3) Exportar a Excel
En **EXPORTAR**:
- **DESCARGAR CSV** genera un archivo `.csv` con separador `;` (Excel ES).
- **COPIAR TSV** copia con tabuladores para pegar en Excel/Sheets.

El export respeta el filtro activo si seleccionas “EXPORTAR FILTRO ACTUAL”.

## 4) Backup / Restauración (JSON)
En **BACKUP**:
- **GENERAR** crea el JSON (base de datos).
- **COPIAR** lo copia al portapapeles.
- En restauración:
  - **VALIDAR** comprueba que el JSON tiene `tasks[]`.
  - **REEMPLAZAR TODO** sobrescribe.
  - **FUSIONAR** añade/actualiza por `id`.

## 5) Fotos
- Puedes añadir varias fotos por tarea.
- Se comprimen/redimensionan (ancho máx 1280px, JPEG calidad ~0.7).
- Hay un límite aproximado de ~4MB para evitar problemas de `localStorage`.

## 6) Convertir a APK (idea rápida)
- Puedes usar WebIntoApp (o herramientas tipo Cordova/Capacitor).
- Carga el `index.html` como contenido offline (según la herramienta).

## 7) Estructura
- `index.html`
- `assets/css/styles.css`
- `assets/js/app.js`
- `assets/js/storage.js`
- `assets/js/filters.js`
- `assets/js/export.js`
- `assets/js/print.js`
- `assets/js/images.js`
