/* assets/js/print.js */
(function(){
  "use strict";

  function buildPrintHTML(tasks, title){
    const dt = new Date();
    const stamp = FiltersAPI.formatDateTime(dt.toISOString());
    const rows = tasks.map(t=>{
      const estado = (t.estado==="realizada" ? "REALIZADA" : "PENDIENTE");
      const fc = FiltersAPI.formatDMY(t.fecha_creacion);
      const fl = t.fecha_limite ? FiltersAPI.formatDMY(t.fecha_limite) : "—";
      const pob = escapeHtml(t.poblacion||"");
      const loc = escapeHtml(t.localizacion_centro||"");
      const notas = escapeHtml((t.notas||"").trim());
      const mat = escapeHtml((t.materiales_necesarios||"").trim());
      const fotos = Array.isArray(t.fotos)? t.fotos.length : 0;
      return `<tr>
        <td>${estado}</td>
        <td>${fc}</td>
        <td>${fl}</td>
        <td>${pob}</td>
        <td>${loc}</td>
        <td>${notas}</td>
        <td>${mat}</td>
        <td style="text-align:center">${fotos}</td>
      </tr>`;
    }).join("");

    return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${escapeHtml(title||"AGENDA TRABAJO – LISTADO")}</title>
<style>
  @page{ size: A4; margin: 10mm; }
  body{ font-family: system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial; color:#111; }
  h1{ font-size:18px; margin:0 0 6px; }
  .meta{ font-size:12px; margin:0 0 10px; }
  table{ width:100%; border-collapse:collapse; font-size:11px; }
  th,td{ border:1px solid #ddd; padding:6px; vertical-align:top; }
  th{ background:#f3f4f6; text-align:left; }
  .foot{ margin-top:10px; font-size:12px; font-weight:700; }
</style>
</head>
<body>
  <h1>AGENDA TRABAJO – LISTADO</h1>
  <div class="meta">Impresión: ${stamp}</div>
  <table>
    <thead>
      <tr>
        <th>Estado</th>
        <th>Fecha</th>
        <th>Fecha Concluir</th>
        <th>Población</th>
        <th>Localización</th>
        <th>Notas</th>
        <th>Materiales</th>
        <th>Fotos</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="foot">Total registros: ${tasks.length}</div>
</body></html>`;
  }

  function escapeHtml(s){
    return String(s??"").replace(/[&<>"']/g, c=>({
      "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"
    }[c]));
  }

  function openPrintWindow(html){
    const w = window.open("", "_blank");
    if(!w) return null;
    w.document.open();
    w.document.write(html);
    w.document.close();
    return w;
  }

  window.PrintAPI = { buildPrintHTML, openPrintWindow };
})();
