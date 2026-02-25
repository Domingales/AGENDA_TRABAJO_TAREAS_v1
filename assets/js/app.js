/* assets/js/app.js */
(function(){
  "use strict";

  const $ = (sel, el=document)=>el.querySelector(sel);
  const $$ = (sel, el=document)=>Array.from(el.querySelectorAll(sel));

  const State = {
    view: "registros",
    activeCadFilter: null, // caducadas|hoy|pronto|sinfecha|null
    exportScope: "filter", // filter|all
    editId: null,
    draftPhotos: [] // dataUrls while editing
  };

  // Init
  StorageAPI.ensureSeedData();
  let settings = StorageAPI.loadSettings();
  applySettingsToUI(settings);

  // DOM
  const viewTitle = $("#viewTitle");
  const views = $$(".view");
  const bar = $("#bar");
  const barBtns = $$(".bar-btn", bar);

  const pillRow = $("#activeFilterPillRow");
  const pill = $("#activeFilterPill");
  const clearFilterBtn = $("#clearActiveFilterBtn");

  const tasksList = $("#tasksList");
  const emptyState = $("#emptyState");
  const expiryAlert = $("#expiryAlert");

  const statCad = $("#statCaducadas");
  const statHoy = $("#statHoy");
  const statPr = $("#statPronto");
  const statPen = $("#statPendientes");
  const statRea = $("#statRealizadas");

  // Editor
  const taskForm = $("#taskForm");
  const taskId = $("#taskId");
  const fFecha = $("#fFecha");
  const fConcluir = $("#fConcluir");
  const fPoblacion = $("#fPoblacion");
  const fLocalizacion = $("#fLocalizacion");
  const fNotas = $("#fNotas");
  const fMateriales = $("#fMateriales");
  const addPhotoBtn = $("#addPhotoBtn");
  const photoInput = $("#photoInput");
  const photoGrid = $("#photoGrid");
  const saveBackBtn = $("#saveBackBtn");
  const cancelBtn = $("#cancelBtn");

  // Search
  const searchInput = $("#searchInput");
  const searchResults = $("#searchResults");
  const searchEmpty = $("#searchEmpty");
  const searchClearBtn = $("#searchClearBtn");
  const searchBackBtn = $("#searchBackBtn");

  // Caducidad
  const cadBackBtn = $("#cadBackBtn");

  // Export
  const downloadCsvBtn = $("#downloadCsvBtn");
  const copyTsvBtn = $("#copyTsvBtn");
  const scopeFilter = $("#scopeFilter");
  const scopeAll = $("#scopeAll");
  const exportBackBtn = $("#exportBackBtn");

  // Print
  const printPreviewBtn = $("#printPreviewBtn");
  const printNowBtn = $("#printNowBtn");
  const printBackBtn = $("#printBackBtn");

  // Backup
  const backupGenerateBtn = $("#backupGenerateBtn");
  const backupCopyBtn = $("#backupCopyBtn");
  const backupDownloadBtn = $("#backupDownloadBtn");
  const backupTextarea = $("#backupTextarea");
  const restoreValidateBtn = $("#restoreValidateBtn");
  const restoreReplaceBtn = $("#restoreReplaceBtn");
  const restoreMergeBtn = $("#restoreMergeBtn");
  const restoreTextarea = $("#restoreTextarea");
  const backupBackBtn = $("#backupBackBtn");

  // Settings
  const setBarPos = $("#setBarPos");
  const setSoonDays = $("#setSoonDays");
  const setShowAlerts = $("#setShowAlerts");
  const setTheme = $("#setTheme");
  const saveSettingsBtn = $("#saveSettingsBtn");
  const settingsBackBtn = $("#settingsBackBtn");

  // Modal
  const photoModal = $("#photoModal");
  const photoModalImg = $("#photoModalImg");

  // Navigation
  bar.addEventListener("click", (e)=>{
    const btn = e.target.closest(".bar-btn");
    if(!btn) return;
    const nav = btn.getAttribute("data-nav");
    if(nav==="editor"){
      openEditorNew();
      setActiveBar("editor");
      return;
    }
    navigate(nav);
  });

  clearFilterBtn.addEventListener("click", ()=>{
    State.activeCadFilter = null;
    updateFilterPill();
    navigate("registros");
  });

  // Caducidad choices
  $$("#view-caducidad [data-expfilter]").forEach(b=>{
    b.addEventListener("click", ()=>{
      const k = b.getAttribute("data-expfilter");
      State.activeCadFilter = k;
      updateFilterPill();
      navigate("registros");
    });
  });
  cadBackBtn.addEventListener("click", ()=>navigate("registros"));

  // Search
  searchInput.addEventListener("input", renderSearch);
  searchClearBtn.addEventListener("click", ()=>{
    searchInput.value = "";
    renderSearch();
    toast("Limpio");
  });
  searchBackBtn.addEventListener("click", ()=>navigate("registros"));

  // Export scope
  scopeFilter.addEventListener("change", ()=>{ if(scopeFilter.checked) State.exportScope="filter"; });
  scopeAll.addEventListener("change", ()=>{ if(scopeAll.checked) State.exportScope="all"; });
  exportBackBtn.addEventListener("click", ()=>navigate("registros"));

  // Export actions
  downloadCsvBtn.addEventListener("click", ()=>{
    const tasks = getExportTasks();
    const csv = ExportAPI.toCSV(tasks);
    const filename = buildExportFilename("csv");
    ExportAPI.downloadText(filename, csv, "text/csv;charset=utf-8");
    toast("CSV generado");
  });
  copyTsvBtn.addEventListener("click", async ()=>{
    const tasks = getExportTasks();
    const tsv = ExportAPI.toTSV(tasks);
    const ok = await ExportAPI.copyToClipboard(tsv);
    toast(ok ? "Copiado" : "No se pudo copiar");
  });

  // Print
  printPreviewBtn.addEventListener("click", ()=>{
    const tasks = getExportTasks();
    const html = PrintAPI.buildPrintHTML(tasks, "AGENDA TRABAJO – LISTADO");
    const w = PrintAPI.openPrintWindow(html);
    if(!w) toast("Permite ventanas emergentes para vista previa");
  });
  printNowBtn.addEventListener("click", ()=>{
    const tasks = getExportTasks();
    const html = PrintAPI.buildPrintHTML(tasks, "AGENDA TRABAJO – LISTADO");
    const w = PrintAPI.openPrintWindow(html);
    if(!w){ toast("Permite ventanas emergentes para imprimir"); return; }
    w.focus();
    setTimeout(()=>w.print(), 250);
  });
  printBackBtn.addEventListener("click", ()=>navigate("registros"));

  // Backup
  backupGenerateBtn.addEventListener("click", ()=>{
    const db = StorageAPI.loadDB();
    backupTextarea.value = JSON.stringify(db, null, 2);
    toast("Generado");
  });
  backupCopyBtn.addEventListener("click", async ()=>{
    const ok = await ExportAPI.copyToClipboard(backupTextarea.value || "");
    toast(ok ? "Copiado" : "No se pudo copiar");
  });
  backupDownloadBtn.addEventListener("click", ()=>{
    const txt = backupTextarea.value || JSON.stringify(StorageAPI.loadDB(), null, 2);
    ExportAPI.downloadText("agenda_tareas_backup.json", txt, "application/json;charset=utf-8");
    toast("Descargado");
  });

  restoreValidateBtn.addEventListener("click", ()=>{
    const p = StorageAPI.safeParse(restoreTextarea.value || "");
    if(!p.ok){ toast("Error en JSON"); return; }
    const v = validateImportedDB(p.value);
    toast(v.ok ? "JSON válido" : ("Inválido: " + v.error));
  });

  restoreReplaceBtn.addEventListener("click", ()=>{
    if(!confirm("¿Seguro que quieres REEMPLAZAR TODO?")) return;
    const p = StorageAPI.safeParse(restoreTextarea.value || "");
    if(!p.ok){ toast("Error en JSON"); return; }
    const v = validateImportedDB(p.value);
    if(!v.ok){ toast("Inválido: " + v.error); return; }
    StorageAPI.saveDB(p.value);
    toast("Restaurado (reemplazo)");
    navigate("registros");
  });

  restoreMergeBtn.addEventListener("click", ()=>{
    if(!confirm("¿Seguro que quieres FUSIONAR con lo existente?")) return;
    const p = StorageAPI.safeParse(restoreTextarea.value || "");
    if(!p.ok){ toast("Error en JSON"); return; }
    const v = validateImportedDB(p.value);
    if(!v.ok){ toast("Inválido: " + v.error); return; }
    StorageAPI.mergeTasks(p.value.tasks || []);
    toast("Restaurado (fusión)");
    navigate("registros");
  });

  backupBackBtn.addEventListener("click", ()=>navigate("registros"));

  // Settings
  saveSettingsBtn.addEventListener("click", ()=>{
    const pos = setBarPos.value;
    const soon = StorageAPI.clampInt(setSoonDays.value, 1, 30, 3);
    const show = !!setShowAlerts.checked;
    const theme = (setTheme.value==="dark" ? "dark" : "light");
    settings = { barPos: pos, soonDays: soon, showAlerts: show, theme };
    StorageAPI.saveSettings(settings);
    applySettingsToUI(settings);
    toast("Ajustes guardados");
    navigate("registros");
  });
  settingsBackBtn.addEventListener("click", ()=>navigate("registros"));

  // Editor buttons
  addPhotoBtn.addEventListener("click", ()=>photoInput.click());
  photoInput.addEventListener("change", onPhotoPicked);

  cancelBtn.addEventListener("click", ()=>{
    if(confirm("¿Cancelar cambios?")) navigate("registros");
  });

  saveBackBtn.addEventListener("click", async ()=>{
    const ok = await saveEditorForm();
    if(ok) navigate("registros");
  });

  taskForm.addEventListener("submit", async (e)=>{
    e.preventDefault();
    await saveEditorForm();
  });

  // Modal close
  photoModal.addEventListener("click", (e)=>{
    const c = e.target.getAttribute("data-close");
    if(c==="1") closePhotoModal();
  });

  // Initial view
  syncSettingsForm();
  updateFilterPill();
  navigate("registros");

  // ---- View helpers
  function navigate(view){
    State.view = view;
    views.forEach(v=>v.hidden = (v.getAttribute("data-view") !== view));
    viewTitle.textContent = view.toUpperCase();
    setActiveBar(view);

    if(view==="registros"){
      renderRegistros();
    }else if(view==="buscar"){
      renderSearch();
      setTimeout(()=>searchInput.focus(), 50);
    }else if(view==="exportar"){
      // default export scope
      const hasFilter = !!State.activeCadFilter;
      State.exportScope = hasFilter ? "filter" : "all";
      scopeFilter.checked = hasFilter;
      scopeAll.checked = !hasFilter;
    }else if(view==="backup"){
      backupTextarea.value = "";
      // keep restoreTextarea
    }else if(view==="ajustes"){
      syncSettingsForm();
    }
  }

  function setActiveBar(view){
    barBtns.forEach(b=>{
      const nav = b.getAttribute("data-nav");
      const isActive = (view==="editor" && nav==="editor") || (nav===view);
      b.classList.toggle("active", isActive);
    });
  }

  function openEditorNew(){
    const t = StorageAPI.newTaskTemplate();
    State.editId = t.id;
    State.draftPhotos = [];
    fillEditor(t);
    navigate("editor");
  }

  function openEditorEdit(id){
    const t = StorageAPI.getTask(id);
    if(!t){ toast("No existe"); return; }
    State.editId = id;
    State.draftPhotos = (Array.isArray(t.fotos) ? t.fotos.slice() : []);
    fillEditor(t);
    navigate("editor");
  }

  function fillEditor(t){
    $("#viewTitle").textContent = (t && t.id && StorageAPI.getTask(t.id)) ? "EDITAR TAREA" : "NUEVA TAREA";
    taskId.value = t.id || "";
    fFecha.value = t.fecha_creacion || "";
    fConcluir.value = t.fecha_limite || "";
    fPoblacion.value = t.poblacion || "";
    fLocalizacion.value = t.localizacion_centro || "";
    fNotas.value = t.notas || "";
    fMateriales.value = t.materiales_necesarios || "";
    renderPhotoGrid();
  }

  async function saveEditorForm(){
    const id = taskId.value || State.editId;
    let t = StorageAPI.getTask(id);
    const isNew = !t;
    if(!t) t = StorageAPI.newTaskTemplate();
    t.id = id;

    const fc = fFecha.value;
    const fl = fConcluir.value;

    if(fl && fc && fl < fc){
      toast("Fecha Concluir no puede ser menor que Fecha");
      return false;
    }

    t.fecha_creacion = fc || t.fecha_creacion;
    t.fecha_limite = fl || "";
    t.poblacion = (fPoblacion.value || "").trim();
    t.localizacion_centro = (fLocalizacion.value || "").trim();
    t.notas = (fNotas.value || "").trim();
    t.materiales_necesarios = (fMateriales.value || "").trim();
    t.fotos = State.draftPhotos.slice();
    t.updated_at = new Date().toISOString();
    if(isNew) t.created_at = t.updated_at;

    // Approx size check (photos)
    const db = StorageAPI.loadDB();
    const idx = db.tasks.findIndex(x=>x.id===t.id);
    if(idx>=0) db.tasks[idx]=t; else db.tasks.push(t);
    const chk = ImagesAPI.canStoreMore(db);
    if(!chk.ok){
      toast("Aviso: tamaño de datos alto (bloqueado)");
      alert("El almacenamiento parece superar ~4MB. Reduce fotos o borra registros antiguos.");
      return false;
    }

    StorageAPI.upsertTask(t);
    toast("Guardado");
    return true;
  }

  // ---- Render: registros
  function renderRegistros(){
    const all = StorageAPI.listTasks();
    const st = FiltersAPI.stats(all, settings.soonDays);
    statCad.textContent = st.cad;
    statHoy.textContent = st.hoy;
    statPr.textContent = st.pr;
    statPen.textContent = st.pen;
    statRea.textContent = st.rea;

    if(settings.showAlerts){
      const msgParts = [];
      if(st.cad>0) msgParts.push(`Caducadas: ${st.cad}`);
      if(st.hoy>0) msgParts.push(`Hoy: ${st.hoy}`);
      if(msgParts.length){
        expiryAlert.hidden = false;
        expiryAlert.textContent = "⚠ Aviso: " + msgParts.join(" · ");
      }else{
        expiryAlert.hidden = true;
      }
    }else{
      expiryAlert.hidden = true;
    }

    let tasks = all;
    tasks = FiltersAPI.applyCaducidadFilter(tasks, State.activeCadFilter, settings.soonDays);
    tasks = FiltersAPI.sortTasks(tasks, settings.soonDays);

    tasksList.innerHTML = "";
    if(tasks.length===0){
      emptyState.hidden = false;
      return;
    }
    emptyState.hidden = true;

    for(const t of tasks){
      tasksList.appendChild(renderCard(t));
    }
  }

  function renderCard(t){
    const st = FiltersAPI.expiryStatus(t, settings.soonDays);
    const card = document.createElement("div");
    card.className = "card";

    const badgeCls = (t.estado==="realizada") ? "done" : "pending";
    const badgeText = (t.estado==="realizada") ? "REALIZADA" : "PENDIENTE";

    const urg = document.createElement("div");
    urg.className = "urgency " + (st.cls||"");
    urg.textContent = st.label || "—";

    const top = document.createElement("div");
    top.className = "card-top";
    top.innerHTML = `
      <div class="badge ${badgeCls}">${badgeText}</div>
    `;
    top.appendChild(urg);

    const lines = document.createElement("div");
    lines.className = "card-lines";
    const conclude = t.fecha_limite ? FiltersAPI.formatDMY(t.fecha_limite) : "—";
    const created = FiltersAPI.formatDMY(t.fecha_creacion);
    lines.innerHTML = `
      <div class="kv"><div class="k">Concluir:</div><div class="v">${conclude}</div></div>
      <div class="kv"><div class="k">Fecha:</div><div class="v">${created}</div></div>
      <div class="kv"><div class="k">Población:</div><div class="v ellipsis">${escapeHtml(t.poblacion||"")}</div></div>
      <div class="kv"><div class="k">Localización:</div><div class="v ellipsis">${escapeHtml(t.localizacion_centro||"")}</div></div>
      <div class="kv"><div class="k">Notas:</div><div class="v ellipsis">${escapeHtml((t.notas||"").trim())}</div></div>
      <div class="kv"><div class="k">Materiales:</div><div class="v ellipsis">${escapeHtml((t.materiales_necesarios||"").trim())}</div></div>
      <div class="kv"><div class="k">Fotos:</div><div class="v">${Array.isArray(t.fotos)?t.fotos.length:0}</div></div>
    `;

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const bEdit = mkBtn("EDITAR", "btn");
    bEdit.addEventListener("click", ()=>openEditorEdit(t.id));

    const bToggle = mkBtn((t.estado==="realizada") ? "PENDIENTE" : "HECHO", "btn");
    bToggle.addEventListener("click", ()=>{
      const x = StorageAPI.getTask(t.id);
      if(!x) return;
      x.estado = (x.estado==="realizada") ? "pendiente" : "realizada";
      x.updated_at = new Date().toISOString();
      StorageAPI.upsertTask(x);
      toast("Actualizado");
      renderRegistros();
    });

    const bDel = mkBtn("BORRAR", "btn btn-danger");
    bDel.addEventListener("click", ()=>{
      if(!confirm("¿Borrar esta tarea?")) return;
      StorageAPI.deleteTask(t.id);
      toast("Borrado");
      renderRegistros();
    });

    const bDup = mkBtn("DUPLICAR", "btn btn-ghost");
    bDup.addEventListener("click", ()=>{
      const x = StorageAPI.getTask(t.id);
      if(!x) return;
      const n = StorageAPI.newTaskTemplate();
      n.fecha_creacion = x.fecha_creacion;
      n.fecha_limite = x.fecha_limite;
      n.poblacion = x.poblacion;
      n.localizacion_centro = x.localizacion_centro;
      n.notas = x.notas;
      n.materiales_necesarios = x.materiales_necesarios;
      n.fotos = (Array.isArray(x.fotos) ? x.fotos.slice() : []);
      n.estado = "pendiente";
      n.updated_at = new Date().toISOString();
      n.created_at = n.updated_at;
      StorageAPI.upsertTask(n);
      toast("Duplicado");
      renderRegistros();
    });

    actions.append(bEdit, bToggle, bDel, bDup);

    card.append(top, lines, actions);
    return card;
  }

  // ---- Search render
  function renderSearch(){
    const q = (searchInput.value || "").trim();
    const all = StorageAPI.listTasks();
    let res = all.filter(t=>FiltersAPI.matchesText(t, q));
    res = FiltersAPI.sortTasks(res, settings.soonDays);

    searchResults.innerHTML = "";
    if(res.length===0){
      searchEmpty.hidden = false;
      return;
    }
    searchEmpty.hidden = true;
    for(const t of res){
      searchResults.appendChild(renderCard(t));
    }
  }

  // ---- Export/print tasks according to scope
  function getExportTasks(){
    const all = StorageAPI.listTasks();
    let tasks = all;
    if(State.exportScope==="filter" && State.activeCadFilter){
      tasks = FiltersAPI.applyCaducidadFilter(all, State.activeCadFilter, settings.soonDays);
    }
    tasks = FiltersAPI.sortTasks(tasks, settings.soonDays);
    return tasks;
  }

  function buildExportFilename(ext){
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth()+1).padStart(2,"0");
    const day = String(d.getDate()).padStart(2,"0");
    const filter = State.activeCadFilter ? ("_" + State.activeCadFilter) : "";
    return `agenda_tareas_${y}${m}${day}${filter}.${ext}`;
  }

  // ---- Filter pill
  function updateFilterPill(){
    if(!State.activeCadFilter){
      pillRow.hidden = true;
      pill.textContent = "";
      return;
    }
    const map = {
      caducadas: "CADUCADAS",
      hoy: "CADUCAN HOY",
      pronto: "CADUCAN PRONTO",
      sinfecha: "SIN FECHA LÍMITE"
    };
    pillRow.hidden = false;
    pill.textContent = "Filtro: " + (map[State.activeCadFilter] || State.activeCadFilter);
  }

  // ---- Backup validation
  function validateImportedDB(obj){
    if(!obj || typeof obj !== "object") return {ok:false, error:"No es un objeto"};
    if(!Array.isArray(obj.tasks)) return {ok:false, error:"Falta tasks[]"};
    // quick sanity on tasks
    for(const t of obj.tasks){
      if(!t || typeof t !== "object") return {ok:false, error:"Elemento tasks no válido"};
      if(!t.id) return {ok:false, error:"Tarea sin id"};
    }
    return {ok:true};
  }

  // ---- Photos in editor
  async function onPhotoPicked(){
    const files = Array.from(photoInput.files || []);
    if(!files.length) return;
    photoInput.value = ""; // reset

    const db = StorageAPI.loadDB();
    // incorporate current editor task snapshot into db for size estimation
    const tempTask = StorageAPI.getTask(taskId.value) || StorageAPI.newTaskTemplate();
    tempTask.id = taskId.value || tempTask.id;
    tempTask.fotos = State.draftPhotos.slice();

    let added = 0;
    for(const f of files){
      try{
        const {dataUrl} = await ImagesAPI.compressImageFile(f);
        // optimistic size check
        tempTask.fotos.push(dataUrl);
        const idx = db.tasks.findIndex(x=>x.id===tempTask.id);
        if(idx>=0) db.tasks[idx]=tempTask; else db.tasks.push(tempTask);
        const chk = ImagesAPI.canStoreMore(db);
        if(!chk.ok){
          tempTask.fotos.pop();
          toast("Límite de tamaño (~4MB)");
          alert("Se ha alcanzado el límite aproximado de almacenamiento. Reduce fotos o borra tareas.");
          break;
        }
        State.draftPhotos.push(dataUrl);
        added++;
      }catch(e){
        console.error(e);
        toast("No se pudo añadir foto");
      }
    }
    if(added>0) renderPhotoGrid();
  }

  function renderPhotoGrid(){
    photoGrid.innerHTML = "";
    const fotos = State.draftPhotos || [];
    fotos.forEach((url, idx)=>{
      const cell = document.createElement("div");
      cell.className = "photo";
      const img = document.createElement("img");
      img.src = url;
      img.alt = "Foto";
      const x = document.createElement("button");
      x.className = "x";
      x.type = "button";
      x.textContent = "X";
      x.addEventListener("click", ()=>{
        if(!confirm("¿Eliminar esta foto?")) return;
        State.draftPhotos.splice(idx,1);
        renderPhotoGrid();
      });
      const zoom = document.createElement("button");
      zoom.className = "zoom";
      zoom.type = "button";
      zoom.textContent = "Ver";
      zoom.addEventListener("click", ()=>openPhotoModal(url));
      cell.append(img, x, zoom);
      photoGrid.appendChild(cell);
    });
  }

  function openPhotoModal(url){
    photoModalImg.src = url;
    photoModal.hidden = false;
  }
  function closePhotoModal(){
    photoModal.hidden = true;
    photoModalImg.src = "";
  }

  // ---- Settings UI
  function applySettingsToUI(s){
    document.body.classList.remove("barpos-bottom","barpos-top","barpos-left","barpos-right");
    document.body.classList.add("barpos-" + (s.barPos || "bottom"));
    document.body.classList.toggle("theme-light", s.theme!=="dark");
    document.body.classList.toggle("theme-dark", s.theme==="dark");
  }

  function syncSettingsForm(){
    setBarPos.value = settings.barPos;
    setSoonDays.value = settings.soonDays;
    setShowAlerts.checked = !!settings.showAlerts;
    setTheme.value = settings.theme;
  }

  // ---- Utilities
  function mkBtn(label, cls){
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.textContent = label;
    return b;
  }

  function toast(msg){
    const t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._timer);
    toast._timer = setTimeout(()=>{ t.hidden = true; }, 1600);
  }

  function escapeHtml(s){
    return String(s??"").replace(/[&<>"']/g, c=>({
      "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"
    }[c]));
  }
})();
