/* Kho dữ liệu chạy offline trước (local-first) và đồng bộ khi có mạng.
   - Bản ghi JSON: localStorage (nhỏ, đọc nhanh). Ảnh, video: IndexedDB.
   - Mọi thay đổi vào hàng đợi (outbox); khi có mạng và có máy chủ đồng bộ thì đẩy lên,
     đồng thời kéo thay đổi của người khác về (ghi đè theo thời điểm sửa mới nhất). */
"use strict";
const Store = (function(){
  const KEY="cf3-db", OUT="cf3-outbox", META="cf3-sync", SESS="cf3-session";
  const CFG = window.CF_CONFIG || {};
  const endpoint = (CFG.SYNC_ENDPOINT||"").replace(/\/$/,"");
  let base={}, local={}, outbox=[], meta={since:0,last:0}, subs=[], status={state:"local",pending:0,last:0,error:""}, session=null;
  const load=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||"null")??d; }catch(e){ return d; } };
  const save=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } };

  function init(seed){
    base=seed||{}; local=load(KEY,{}); outbox=load(OUT,[]); meta=load(META,{since:0,last:0}); session=load(SESS,null);
    updateStatus();
    window.addEventListener("online",()=>{ updateStatus(); sync(); });
    window.addEventListener("offline",()=>updateStatus());
    setInterval(()=>{ if(navigator.onLine) sync(); }, 60000);
  }
  function emit(c){ delete cache[c]; subs.forEach(f=>{ try{ f(c); }catch(e){ console.error(e); } }); }
  function subscribe(f){ subs.push(f); }
  const cache={};
  function all(c){ if(cache[c]) return cache[c]; const m={...(base[c]||{}),...(local[c]||{})}; return cache[c]=Object.entries(m).filter(([,d])=>d&&!d._deleted).map(([id,d])=>({id,...d})); }
  function get(c,id){ const d=(local[c]&&local[c][id])||(base[c]&&base[c][id]); return d&&!d._deleted?{id,...d}:null; }
  function newId(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
  function put(c,doc){
    const id=doc.id||newId(); const d={...doc}; delete d.id;
    d.updatedAt=Date.now(); d._by=session?session.userId:"";
    (local[c]=local[c]||{})[id]=d;
    outbox.push({c,id,data:d,updatedAt:d.updatedAt});
    if(!save(KEY,local)) console.warn("Bộ nhớ thiết bị đầy");
    save(OUT,outbox); updateStatus(); emit(c);
    if(navigator.onLine) setTimeout(sync,300);
    return id;
  }
  function remove(c,id){ const cur=get(c,id); if(!cur) return; put(c,{...cur,_deleted:true}); }

  /* ---------- ảnh, video (IndexedDB) ---------- */
  let dbp=null;
  function idb(){ if(dbp) return dbp; dbp=new Promise((res,rej)=>{ const r=indexedDB.open("cf3-media",1); r.onupgradeneeded=()=>{ r.result.createObjectStore("media"); r.result.createObjectStore("upload"); }; r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); return dbp; }
  async function tx(store,mode,fn){ const db=await idb(); return new Promise((res,rej)=>{ const t=db.transaction(store,mode), s=t.objectStore(store); const r=fn(s); t.oncomplete=()=>res(r&&r.result); t.onerror=()=>rej(t.error); }); }
  async function putMedia(blob){ const id="m"+newId(); await tx("media","readwrite",s=>s.put(blob,id)); await tx("upload","readwrite",s=>s.put(1,id)); updateStatus(); if(navigator.onLine) setTimeout(sync,300); return id; }
  const urlCache={};
  async function mediaURL(id){
    if(urlCache[id]) return urlCache[id];
    try{ const b=await tx("media","readonly",s=>s.get(id)); if(b){ return urlCache[id]=URL.createObjectURL(b); } }catch(e){}
    if(endpoint) return urlCache[id]=endpoint+"/api/media/"+encodeURIComponent(id);
    return "";
  }
  async function mediaBlob(id){ try{ return await tx("media","readonly",s=>s.get(id)); }catch(e){ return null; } }
  async function pendingUploads(){ try{ const db=await idb(); return await new Promise(res=>{ const r=db.transaction("upload").objectStore("upload").getAllKeys(); r.onsuccess=()=>res(r.result||[]); r.onerror=()=>res([]); }); }catch(e){ return []; } }

  /* ---------- đăng nhập ---------- */
  async function sha(s){ try{ const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join(""); }catch(e){ let h=5381; for(const ch of s) h=((h<<5)+h+ch.charCodeAt(0))|0; return "x"+(h>>>0).toString(16); } }
  async function login(user, pin){
    if(endpoint && navigator.onLine){
      try{ const r=await fetch(endpoint+"/api/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({phone:user.phone,pin})});
        if(r.status===401) return {ok:false,reason:"pin"};
        if(r.ok){ const j=await r.json(); session={userId:user.id,token:j.token,ts:Date.now()}; save(SESS,session); sync(); return {ok:true}; } }catch(e){}
    }
    const ov=get("users",user.id), hash=ov&&ov.pinHash;
    const ok = hash ? (await sha(user.phone+":"+pin))===hash : pin===(CFG.DEFAULT_PIN||"1234");
    if(!ok) return {ok:false,reason:"pin"};
    session={userId:user.id,token:"",ts:Date.now()}; save(SESS,session); return {ok:true};
  }
  function logout(){ session=null; try{ localStorage.removeItem(SESS); }catch(e){} }
  async function setPin(user,pin){ const cur=get("users",user.id)||{}; put("users",{...cur,id:user.id,pinHash:await sha(user.phone+":"+pin)}); }

  /* ---------- đồng bộ ---------- */
  function updateStatus(){
    pendingUploads().then(up=>{
      status.pending=outbox.length+up.length;
      status.state = !endpoint ? "local" : !navigator.onLine ? "offline" : status.state==="syncing" ? "syncing" : status.error ? "error" : status.pending ? "pending" : "synced";
      status.last=meta.last; emit("_status");
    });
  }
  let syncing=false;
  async function sync(){
    if(endpoint&&navigator.onLine&&session&&!session.token){ emit("_auth"); return; }
    if(!endpoint||!navigator.onLine||syncing||!session||!session.token) { updateStatus(); return; }
    syncing=true; status.state="syncing"; status.error=""; emit("_status");
    try{
      for(const id of await pendingUploads()){
        const b=await mediaBlob(id); if(!b){ await tx("upload","readwrite",s=>s.delete(id)); continue; }
        const r=await fetch(endpoint+"/api/media/"+encodeURIComponent(id),{method:"PUT",headers:{authorization:"Bearer "+session.token,"content-type":b.type||"application/octet-stream"},body:b});
        if(!r.ok) throw new Error("upload "+r.status);
        await tx("upload","readwrite",s=>s.delete(id));
      }
      const batch=outbox.slice(0,200);
      const r=await fetch(endpoint+"/api/sync",{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+session.token},body:JSON.stringify({since:meta.since,changes:batch})});
      if(r.status===401){ status.error="auth"; throw new Error("auth"); }
      if(!r.ok) throw new Error("sync "+r.status);
      const j=await r.json();
      outbox=outbox.slice(batch.length); save(OUT,outbox);
      const touched=new Set();
      for(const ch of j.changes||[]){
        const cur=local[ch.c]&&local[ch.c][ch.id];
        if(cur && cur.updatedAt>ch.updatedAt && outbox.some(o=>o.c===ch.c&&o.id===ch.id)) continue;
        (local[ch.c]=local[ch.c]||{})[ch.id]=ch.data; touched.add(ch.c);
      }
      meta.since=j.now||meta.since; meta.last=Date.now(); save(META,meta); save(KEY,local);
      touched.forEach(emit);
      status.error="";
      if(outbox.length) setTimeout(sync,200);
    }catch(e){ if(!status.error) status.error=String(e.message||e); }
    syncing=false; status.state="idle"; updateStatus();
    if(status.error==="auth") emit("_auth");
  }
  return {init, all, get, put, remove, subscribe, putMedia, mediaURL, mediaBlob, login, logout, setPin, sync,
    get session(){ return session; }, get status(){ return status; }, endpoint, newId};
})();
