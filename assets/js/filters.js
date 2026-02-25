/* assets/js/filters.js */
(function(){
  "use strict";

  function pad2(n){ return String(n).padStart(2,"0"); }
  function ymdToLocalDate(ymd){
    // ymd: YYYY-MM-DD
    if(!ymd) return null;
    const m = String(ymd).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(!m) return null;
    const y = Number(m[1]), mo = Number(m[2])-1, d = Number(m[3]);
    const dt = new Date(y, mo, d);
    if(!Number.isFinite(dt.getTime())) return null;
    return dt;
  }
  function todayStart(){
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }
  function addDays(dt, days){
    const x = new Date(dt);
    x.setDate(x.getDate()+days);
    return x;
  }
  function cmpDay(a,b){
    // compare by date only
    const da = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
    const db = new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime();
    return da - db;
  }
  function formatDMY(ymd){
    const dt = ymdToLocalDate(ymd);
    if(!dt) return "—";
    return `${pad2(dt.getDate())}/${pad2(dt.getMonth()+1)}/${dt.getFullYear()}`;
  }
  function formatDateTime(iso){
    if(!iso) return "";
    const d = new Date(iso);
    if(!Number.isFinite(d.getTime())) return "";
    return `${pad2(d.getDate())}/${pad2(d.getMonth()+1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function expiryStatus(task, soonDays){
    const t0 = todayStart();
    const dl = ymdToLocalDate(task.fecha_limite);
    if(!dl) return {kind:"none", label:"", cls:""};
    const c = cmpDay(dl, t0);
    if(c < 0) return {kind:"expired", label:"CADUCADA", cls:"expired"};
    if(c === 0) return {kind:"today", label:"HOY", cls:"today"};
    const maxSoon = addDays(t0, soonDays);
    if(cmpDay(dl, maxSoon) <= 0) return {kind:"soon", label:"PRONTO", cls:"soon"};
    return {kind:"future", label:"", cls:""};
  }

  function matchesText(task, q){
    if(!q) return true;
    const s = (x)=>String(x||"").toLowerCase();
    const hay = [
      s(task.poblacion),
      s(task.localizacion_centro),
      s(task.notas),
      s(task.materiales_necesarios),
    ].join(" ");
    return hay.includes(String(q).toLowerCase());
  }

  function applyCaducidadFilter(tasks, filterKey, soonDays){
    // filterKey: caducadas|hoy|pronto|sinfecha|null
    if(!filterKey) return tasks.slice();
    const t0 = todayStart();
    const maxSoon = addDays(t0, soonDays);
    return tasks.filter(t=>{
      const dl = ymdToLocalDate(t.fecha_limite);
      if(filterKey==="sinfecha") return !dl;
      if(!dl) return false;
      const c = cmpDay(dl, t0);
      if(filterKey==="caducadas") return c < 0;
      if(filterKey==="hoy") return c === 0;
      if(filterKey==="pronto") return c > 0 && cmpDay(dl, maxSoon) <= 0;
      return true;
    });
  }

  function sortTasks(tasks, soonDays){
    const t0 = todayStart();
    const maxSoon = addDays(t0, soonDays);

    function bucket(t){
      const st = expiryStatus(t, soonDays);
      const pending = (t.estado !== "realizada");
      if(!pending) return 50; // done at end
      if(st.kind==="expired") return 10;
      if(st.kind==="today") return 20;
      if(st.kind==="soon") return 30;
      return 40;
    }

    function dueTime(t){
      const dl = ymdToLocalDate(t.fecha_limite);
      if(!dl) return 9e15;
      return dl.getTime();
    }

    return tasks.slice().sort((a,b)=>{
      const ba = bucket(a), bb = bucket(b);
      if(ba !== bb) return ba - bb;
      // within bucket: earlier due first, then updated desc
      const da = dueTime(a), db = dueTime(b);
      if(da !== db) return da - db;
      const ua = new Date(a.updated_at||0).getTime();
      const ub = new Date(b.updated_at||0).getTime();
      return (ub - ua);
    });
  }

  function stats(tasks, soonDays){
    let cad=0,hoy=0,pr=0,pen=0,rea=0;
    for(const t of tasks){
      if(t.estado==="realizada") rea++;
      else pen++;
      const st = expiryStatus(t, soonDays);
      if(st.kind==="expired") cad++;
      else if(st.kind==="today") hoy++;
      else if(st.kind==="soon") pr++;
    }
    return {cad,hoy,pr,pen,rea};
  }

  window.FiltersAPI = {
    ymdToLocalDate, formatDMY, formatDateTime,
    expiryStatus, matchesText, applyCaducidadFilter, sortTasks, stats
  };
})();
