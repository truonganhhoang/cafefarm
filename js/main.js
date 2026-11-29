/* Khởi động: nạp dữ liệu, đăng nhập lại phiên cũ, tải thời tiết, đăng ký service worker. */
"use strict";
(async function(){
  document.documentElement.lang=I18N.lang;
  Store.init(seedStore());
  rebuild();
  Store.subscribe(onStore);
  if(Store.session&&D.userBy[Store.session.userId]) startSession(); else renderLogin();
  if(await loadLiveWeather()) { if(A.user) renderAll(); }
  if("serviceWorker" in navigator && location.protocol.startsWith("http")){
    try{ await navigator.serviceWorker.register("sw.js"); }catch(e){ console.warn("SW",e); }
  }
})();
