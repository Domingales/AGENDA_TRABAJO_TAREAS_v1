/* assets/js/images.js */
(function(){
  "use strict";

  const MAX_W = 1280;
  const JPEG_Q = 0.7;
  const APPROX_LIMIT = 4 * 1024 * 1024; // 4MB approximate

  function dataUrlBytes(dataUrl){
    if(!dataUrl || typeof dataUrl !== "string") return 0;
    const i = dataUrl.indexOf(",");
    if(i<0) return 0;
    const b64 = dataUrl.slice(i+1);
    // base64 size approx (3/4)
    return Math.floor(b64.length * 3/4);
  }

  function estimateDBSizeBytes(dbObj){
    try{
      return new Blob([JSON.stringify(dbObj)]).size;
    }catch(e){
      return 0;
    }
  }

  function canStoreMore(dbObj){
    const size = estimateDBSizeBytes(dbObj);
    return {ok: size < APPROX_LIMIT, size};
  }

  async function compressImageFile(file){
    const img = await loadImageFromFile(file);
    const {canvas, w, h} = drawResized(img, MAX_W);
    const dataUrl = canvas.toDataURL("image/jpeg", JPEG_Q);
    return {dataUrl, w, h};
  }

  function loadImageFromFile(file){
    return new Promise((resolve,reject)=>{
      const fr = new FileReader();
      fr.onerror = ()=>reject(new Error("No se pudo leer la imagen"));
      fr.onload = ()=>{
        const img = new Image();
        img.onload = ()=>resolve(img);
        img.onerror = ()=>reject(new Error("No se pudo cargar la imagen"));
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  function drawResized(img, maxW){
    const w0 = img.naturalWidth || img.width;
    const h0 = img.naturalHeight || img.height;
    const scale = (w0>maxW) ? (maxW / w0) : 1;
    const w = Math.round(w0 * scale);
    const h = Math.round(h0 * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d", {alpha:false});
    ctx.drawImage(img, 0, 0, w, h);
    return {canvas, w, h};
  }

  window.ImagesAPI = {
    compressImageFile,
    dataUrlBytes,
    estimateDBSizeBytes,
    canStoreMore,
    MAX_W,
    JPEG_Q,
    APPROX_LIMIT
  };
})();
