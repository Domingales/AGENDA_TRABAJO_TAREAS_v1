/* assets/js/storage.js */
(function(){
  "use strict";

  const DATA_KEY = "agenda_tareas_v2";
  const SETTINGS_KEY = "agenda_tareas_v2_settings";
  const SCHEMA_VERSION = 1;

  function nowISO(){ return new Date().toISOString(); }
  function genId(){
    return "t_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2,8);
  }

  function safeParse(jsonStr){
    try { return {ok:true, value: JSON.parse(jsonStr)}; }
    catch(e){ return {ok:false, error: e}; }
  }

  function getEmptyDB(){
    return { schema: SCHEMA_VERSION, tasks: [] };
  }

  function loadDB(){
    const raw = localStorage.getItem(DATA_KEY);
    if(!raw) return getEmptyDB();
    const p = safeParse(raw);
    if(!p.ok) return getEmptyDB();
    return migrateDB(p.value);
  }

  function saveDB(db){
    localStorage.setItem(DATA_KEY, JSON.stringify(db));
  }

  function migrateDB(db){
    if(!db || typeof db !== "object") return getEmptyDB();
    if(!db.schema) db.schema = 1;
    if(!Array.isArray(db.tasks)) db.tasks = [];
    // Future migrations can go here.
    return db;
  }

  function loadSettings(){
    const raw = localStorage.getItem(SETTINGS_KEY);
    if(!raw){
      return {
        barPos: "bottom",
        soonDays: 3,
        showAlerts: true,
        theme: "light"
      };
    }
    const p = safeParse(raw);
    if(!p.ok) return {barPos:"bottom", soonDays:3, showAlerts:true, theme:"light"};
    const s = p.value || {};
    return {
      barPos: (["bottom","top","left","right"].includes(s.barPos) ? s.barPos : "bottom"),
      soonDays: clampInt(s.soonDays, 1, 30, 3),
      showAlerts: !!s.showAlerts,
      theme: (s.theme==="dark" ? "dark" : "light")
    };
  }

  function saveSettings(settings){
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }

  function clampInt(v, min, max, dflt){
    const n = Number(v);
    if(!Number.isFinite(n)) return dflt;
    return Math.max(min, Math.min(max, Math.trunc(n)));
  }

  // CRUD
  function listTasks(){
    return loadDB().tasks.slice();
  }

  function getTask(id){
    const db = loadDB();
    return db.tasks.find(t=>t.id===id) || null;
  }

  function upsertTask(task){
    const db = loadDB();
    const idx = db.tasks.findIndex(t=>t.id===task.id);
    if(idx>=0) db.tasks[idx] = task;
    else db.tasks.push(task);
    saveDB(db);
  }

  function deleteTask(id){
    const db = loadDB();
    db.tasks = db.tasks.filter(t=>t.id!==id);
    saveDB(db);
  }

  function replaceAllTasks(tasks){
    const db = loadDB();
    db.tasks = tasks;
    saveDB(db);
  }

  function mergeTasks(tasks){
    const db = loadDB();
    const byId = new Map(db.tasks.map(t=>[t.id, t]));
    for(const t of tasks){
      if(!t || typeof t !== "object" || !t.id) continue;
      byId.set(t.id, t);
    }
    db.tasks = Array.from(byId.values());
    saveDB(db);
  }

  function getDataKey(){ return DATA_KEY; }
  function getSettingsKey(){ return SETTINGS_KEY; }
  function getSchemaVersion(){ return SCHEMA_VERSION; }
  function newTaskTemplate(){
    const iso = nowISO();
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth()+1).padStart(2,"0");
    const dd = String(d.getDate()).padStart(2,"0");
    const today = `${yyyy}-${mm}-${dd}`;
    return {
      id: genId(),
      estado: "pendiente",
      fecha_creacion: today,
      fecha_limite: "",
      poblacion: "",
      localizacion_centro: "",
      notas: "",
      materiales_necesarios: "",
      fotos: [],
      created_at: iso,
      updated_at: iso,
    };
  }

  // Example data on first run
  function ensureSeedData(){
    const raw = localStorage.getItem(DATA_KEY);
    if(raw) return; // already exists (even if empty)
    const db = getEmptyDB();
    const d0 = new Date();
    // helper date shift
    const toYMD = (dt)=>{
      const y = dt.getFullYear();
      const m = String(dt.getMonth()+1).padStart(2,"0");
      const d = String(dt.getDate()).padStart(2,"0");
      return `${y}-${m}-${d}`;
    };
    const shiftDays = (days)=>{
      const dt = new Date(d0);
      dt.setDate(dt.getDate()+days);
      return toYMD(dt);
    };

    const mk = (overrides)=> {
      const t = newTaskTemplate();
      Object.assign(t, overrides);
      t.updated_at = nowISO();
      t.created_at = nowISO();
      return t;
    };

    // 2 caducadas (-5, -1)
    // 2 hoy (0)
    // 2 pronto (+1, +3)
    // 1 sin fecha
    // 1 realizada
    db.tasks = [
      mk({fecha_creacion: shiftDays(-7), fecha_limite: shiftDays(-5), poblacion:"Picón", localizacion_centro:"Sala bombas", notas:"Revisar válvula y limpieza filtro.", materiales_necesarios:"Juntas, llave inglesa, trapo.", estado:"pendiente"}),
      mk({fecha_creacion: shiftDays(-3), fecha_limite: shiftDays(-1), poblacion:"Malagón", localizacion_centro:"Cinta de entrada", notas:"Ajustar tensión y comprobar rodillo.", materiales_necesarios:"Llaves Allen, grasa.", estado:"pendiente"}),
      mk({fecha_creacion: shiftDays(-1), fecha_limite: shiftDays(0), poblacion:"Albacete", localizacion_centro:"Cuadro eléctrico", notas:"Verificar magnetotérmico y reapretar bornes.", materiales_necesarios:"Destornillador, guantes dieléctricos.", estado:"pendiente"}),
      mk({fecha_creacion: shiftDays(0), fecha_limite: shiftDays(0), poblacion:"Ciudad Real", localizacion_centro:"Zona descarga", notas:"Comprobar manguera y fugas en racores.", materiales_necesarios:"Teflón, abrazaderas.", estado:"pendiente"}),
      mk({fecha_creacion: shiftDays(-2), fecha_limite: shiftDays(1), poblacion:"Daimiel", localizacion_centro:"Depósito agua", notas:"Purgar línea y revisar flotador.", materiales_necesarios:"Llave fija, junta.", estado:"pendiente"}),
      mk({fecha_creacion: shiftDays(-2), fecha_limite: shiftDays(3), poblacion:"Miguelturra", localizacion_centro:"Tolva", notas:"Revisar vibrador y fijaciones.", materiales_necesarios:"Tornillería M8, fijador roscas.", estado:"pendiente"}),
      mk({fecha_creacion: shiftDays(-4), fecha_limite: "", poblacion:"Picón", localizacion_centro:"Almacén", notas:"Pedir repuesto de correa (medidas).", materiales_necesarios:"—", estado:"pendiente"}),
      mk({fecha_creacion: shiftDays(-10), fecha_limite: shiftDays(-2), poblacion:"Malagón", localizacion_centro:"Línea 2", notas:"Tarea terminada: engrase general.", materiales_necesarios:"Grasa, trapo.", estado:"realizada"})
    ];
    saveDB(db);
  }

  window.StorageAPI = {
    loadDB, saveDB,
    listTasks, getTask, upsertTask, deleteTask,
    replaceAllTasks, mergeTasks,
    loadSettings, saveSettings,
    getDataKey, getSettingsKey, getSchemaVersion,
    newTaskTemplate, ensureSeedData,
    safeParse, clampInt
  };
})();
