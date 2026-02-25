/* assets/js/export.js */
(function(){
  "use strict";

  const HEADERS = [
    "Estado",
    "Fecha",
    "Fecha Concluir",
    "Población",
    "Localización en el centro",
    "Notas",
    "Materiales necesarios",
    "Nº fotos",
    "updated_at"
  ];

  function escCSV(val){
    const s = String(val ?? "");
    if(/[";\n\r]/.test(s)){
      return '"' + s.replace(/"/g,'""') + '"';
    }
    return s;
  }

  function toCSV(tasks){
    const rows = [HEADERS.join(";")];
    for(const t of tasks){
      rows.push([
        t.estado==="realizada" ? "REALIZADA" : "PENDIENTE",
        FiltersAPI.formatDMY(t.fecha_creacion),
        t.fecha_limite ? FiltersAPI.formatDMY(t.fecha_limite) : "—",
        t.poblacion||"",
        t.localizacion_centro||"",
        (t.notas||"").replace(/\s+/g," ").trim(),
        (t.materiales_necesarios||"").replace(/\s+/g," ").trim(),
        Array.isArray(t.fotos)? t.fotos.length : 0,
        FiltersAPI.formatDateTime(t.updated_at)
      ].map(escCSV).join(";"));
    }
    return rows.join("\n");
  }

  function toTSV(tasks){
    const rows = [HEADERS.join("\t")];
    const esc = (s)=>String(s ?? "").replace(/\t/g," ").replace(/\r?\n/g," ⏎ ");
    for(const t of tasks){
      rows.push([
        t.estado==="realizada" ? "REALIZADA" : "PENDIENTE",
        FiltersAPI.formatDMY(t.fecha_creacion),
        t.fecha_limite ? FiltersAPI.formatDMY(t.fecha_limite) : "—",
        esc(t.poblacion||""),
        esc(t.localizacion_centro||""),
        esc((t.notas||"").trim()),
        esc((t.materiales_necesarios||"").trim()),
        Array.isArray(t.fotos)? t.fotos.length : 0,
        FiltersAPI.formatDateTime(t.updated_at)
      ].join("\t"));
    }
    return rows.join("\n");
  }

  function downloadText(filename, text, mime){
    const blob = new Blob([text], {type: mime || "text/plain;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 1500);
  }

  async function copyToClipboard(text){
    if(navigator.clipboard && navigator.clipboard.writeText){
      await navigator.clipboard.writeText(text);
      return true;
    }
    // fallback
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position="fixed";
    ta.style.left="-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }

  window.ExportAPI = {
    toCSV, toTSV, downloadText, copyToClipboard
  };
})();
