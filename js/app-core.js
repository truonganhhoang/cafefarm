/* Lõi ứng dụng: trạng thái, dữ liệu gộp, phân quyền, đăng nhập, thanh tiêu đề. */
"use strict";
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CFG = window.CF_CONFIG || {};
const CBY = Object.fromEntries(COMMUNES.map(c=>[c.id,c]));
const REAL_TODAY = (()=>{ const d=new Date(); d.setHours(0,0,0,0); return d; })();
const iso = d => d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const CUR_SEASON = "2026/27", CUR_YEAR = "2026";
const A = { user:null, hid:null, tab:"today", plotId:null, plotTab:"overview", farmView:"list", dash:"ops", layer:"frost", selC:null, selFarm:null, repFilter:"open", repSel:null, userFilter:"", scnPlot:null };

function toast(msg){ const el=$("#toast"); el.textContent=msg; el.classList.add("on"); clearTimeout(toast._t); toast._t=setTimeout(()=>el.classList.remove("on"),2800); }
const num = (x,d=0) => (+x||0).toLocaleString(I18N.lang==="en"?"en-GB":"vi-VN",{maximumFractionDigits:d,minimumFractionDigits:d});
const fmtD = d => d.getDate()+"/"+(d.getMonth()+1);
const fmtDY = d => d.getDate()+"/"+(d.getMonth()+1)+"/"+d.getFullYear();
const fmtDate = s => { if(!s) return ""; const d = typeof s==="number"? new Date(s) : M.parseISO(String(s).slice(0,10)); return fmtDY(d); };
const DOW = () => t("dow").split(",");
const cname = id => CBY[id] ? (I18N.lang==="en" ? CBY[id].name+" "+(CBY[id].kind==="Xã"?"commune":"ward") : CBY[id].kind+" "+CBY[id].name) : "—";
const terrainName = k => t("terrain_"+k);

/* ---------- phân quyền ---------- */
const PERM = {
  dashboard:["admin","expert","officer","coop"],
  broadcast:["admin","officer"],
  answer:["admin","expert","officer"],
  review:["admin","expert","officer"],
  users:["admin"],
  export:["admin","officer","coop"],
  editPlot:["admin","officer","farmer"],
  viewAs:["admin","expert","officer","coop"]
};
const can = p => !!A.user && (PERM[p]||[]).includes(A.user.role);
function inScope(h){ const u=A.user; if(!u||!h) return false; if(u.role==="admin"||u.role==="expert") return true; if(u.role==="officer") return (u.cids||[]).includes(h.cid); if(u.role==="coop") return h.htx===u.htx; return h.id===u.hid; }
const canEditHH = h => can("editPlot") && inScope(h);

/* ---------- dữ liệu gộp (nền + chỉnh sửa) ---------- */
const D = { hh:[], hhBy:{}, plots:[], plotBy:{}, plotsByH:{}, soilBy:{}, logsBy:{}, harvBy:{}, users:[], userBy:{}, fc:{}, soilSc:{}, latestSoil:{} };
function seedStore(){
  const toMap = (arr) => Object.fromEntries(arr.map(x=>{ const {id,...r}=x; return [id,r]; }));
  const shift=Math.max(0,Date.now()-SEED_ANCHOR);
  const sh = obj => { const o={}; for(const id in obj){ const d=JSON.parse(JSON.stringify(obj[id])); if(d.scenario!=="jan25"){ if(d.ts) d.ts+=shift; (d.answers||[]).forEach(a=>a.ts+=shift); if(d.expert&&d.expert.ts) d.expert.ts+=shift; } o[id]=d; } return o; };
  return {
    households: toMap(REG.HOUSEHOLDS), plots: toMap(REG.PLOTS), soil: toMap(REG.SOIL), inputs: toMap(REG.INPUTS), harvests: toMap(REG.HARVESTS), users: toMap(REG.USERS),
    questions: sh(SEED.questions), prices: sh(SEED.prices), broadcasts: sh(SEED.broadcasts), reports: resolveReports(sh(SEED.reports||{})), notifications: resolveNotifs(sh(SEED.notifications||{}))
  };
}
function resolveReports(rs){ const P=Object.fromEntries(REG.PLOTS.map(p=>[p.id,p])); for(const id in rs){ const r=rs[id], p=P[r.plotId]; if(p){ r.lat=p.lat; r.lng=p.lng; r.cid=p.cid; } if(r.expert&&r.ts) r.expert.ts=Math.max(r.expert.ts, r.ts); } SEED_RES.reports=rs; return rs; }
const SEED_RES={};
function resolveNotifs(ns){ for(const id in ns){ const n=ns[id], r=SEED_RES.reports&&SEED_RES.reports[n.reportId]; if(!r) continue; const near=REG.HOUSEHOLDS.filter(h=>h.id!==r.hid).map(h=>({h,d:Math.min(...REG.PLOTS.filter(p=>p.hid===h.id).map(p=>M.dist(r,p)))})).filter(x=>x.d<=n.radiusKm); n.hids=[...near.map(x=>x.h.id),r.hid]; n.distByHid=Object.fromEntries(near.map(x=>[x.h.id,Math.round(x.d*10)/10])); n.distKm=n.radiusKm; r.notified=near.length; } return ns; }
function groupBy(arr,k){ const o={}; for(const x of arr){ (o[x[k]]=o[x[k]]||[]).push(x); } return o; }
function rebuild(){
  D.hh=Store.all("households"); D.hhBy=Object.fromEntries(D.hh.map(h=>[h.id,h]));
  D.plots=Store.all("plots").filter(p=>D.hhBy[p.hid]); D.plotBy=Object.fromEntries(D.plots.map(p=>[p.id,p])); D.plotsByH=groupBy(D.plots,"hid");
  D.soilBy=groupBy(Store.all("soil").sort((a,b)=>String(a.date||"").localeCompare(String(b.date||""))),"plotId");
  D.logsBy=groupBy(Store.all("inputs").sort((a,b)=>String(b.date).localeCompare(String(a.date))),"plotId");
  D.harvBy=groupBy(Store.all("harvests"),"plotId");
  D.users=Store.all("users"); D.userBy=Object.fromEntries(D.users.map(u=>[u.id,u]));
  D.latestSoil={}; D.soilSc={};
  for(const p of D.plots){ const ts=D.soilBy[p.id]; const last=ts&&ts[ts.length-1]; D.latestSoil[p.id]=last||null; const org=(D.logsBy[p.id]||[]).some(i=>i.product==="huuco"&&String(i.date)>="2025"); D.soilSc[p.id]=M.soilScore(last,p,org); }
  D.fc=M.forecastAll(D.plots, D.harvBy, D.soilSc, 2027);
  if(A.user) A.user=D.userBy[A.user.id]||A.user;
}
let rebuildT=null;
const DATA_COLLS=new Set(["households","plots","soil","inputs","harvests","users"]);
function onStore(c){
  if(c==="_status"){ renderSync(); return; }
  if(c==="_auth"){ if(A.user){ logout(); toast(t("relogin")); } return; }
  if(DATA_COLLS.has(c)){ clearTimeout(rebuildT); rebuildT=setTimeout(()=>{ rebuild(); renderAll(); },60); return; }
  clearTimeout(onStore._t); onStore._t=setTimeout(renderAll,60);
}
const plotsOf = hid => D.plotsByH[hid]||[];
const curHH = () => D.hhBy[A.hid];
function scopedHH(){ return D.hh.filter(inScope); }

/* ---------- đăng nhập ---------- */
const ROLE_ORDER=["admin","expert","officer","coop","farmer"];
function renderLogin(){
  const el=$("#login"); el.style.display="";
  const q=(A.loginQ||"").trim().toLowerCase();
  const list=D.users.filter(u=>!u.locked && (q ? (u.name+" "+u.phone).toLowerCase().includes(q) : (u.role!=="farmer"&&u.role!=="coop") || u.featured)).sort((a,b)=>ROLE_ORDER.indexOf(a.role)-ROLE_ORDER.indexOf(b.role)).slice(0,40);
  const sel=A.loginSel?D.userBy[A.loginSel]:null;
  el.innerHTML='<div class="login-card"><div class="row" style="justify-content:space-between"><div class="brand big">'+LOGO+' '+esc(t("app_name"))+'</div>'+langToggle()+'</div><p class="muted small">'+esc(t("login_intro"))+'</p>'+
   (sel? '<div class="card stack"><div><b>'+esc(sel.name)+'</b><div class="tiny muted">'+esc(t("role_"+sel.role))+' · '+esc(sel.phone)+'</div></div><label class="f" for="pin">'+esc(t("pin"))+'<input class="inp num" id="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password"></label><div class="tiny muted">'+esc(t("pin_hint"))+'</div><div class="row"><button class="btn primary" id="do-login">'+esc(t("login"))+'</button><button class="btn ghost" id="back-login">'+esc(t("back"))+'</button></div><div class="small" id="login-err" style="color:var(--crit)"></div></div>'
   : '<input class="inp" id="login-q" placeholder="'+esc(t("login_search"))+'" value="'+esc(A.loginQ||"")+'"><div class="ulist">'+list.map(u=>'<button class="urow" data-u="'+u.id+'"><span><b>'+esc(u.name)+'</b><br><span class="tiny muted">'+esc(u.role==="farmer"? cname(u.cids[0]) : u.role==="officer"? cname(u.cids[0]) : t("all_region"))+'</span></span><span class="tag r-'+u.role+'">'+esc(t("role_"+u.role))+'</span></button>').join("")+'</div><div class="tiny muted">'+esc(t("login_more"))+'</div>')+'</div>';
  const qi=$("#login-q"); if(qi){ qi.oninput=e=>{ A.loginQ=e.target.value; const pos=e.target.selectionStart; renderLogin(); const n=$("#login-q"); n.focus(); n.setSelectionRange(pos,pos); }; }
  $$(".urow").forEach(b=>b.onclick=()=>{ A.loginSel=b.dataset.u; renderLogin(); setTimeout(()=>$("#pin")&&$("#pin").focus(),50); });
  const bl=$("#back-login"); if(bl) bl.onclick=()=>{ A.loginSel=null; renderLogin(); };
  const go=$("#do-login"); if(go){ const f=async()=>{ go.disabled=true; const r=await Store.login(sel,$("#pin").value.trim()); go.disabled=false; if(!r.ok){ $("#login-err").textContent=t("pin_wrong"); return; } A.loginSel=null; startSession(); }; go.onclick=f; $("#pin").onkeydown=e=>{ if(e.key==="Enter") f(); }; }
  wireLang();
}
function startSession(){
  const s=Store.session; A.user=s&&D.userBy[s.userId]; if(!A.user){ renderLogin(); return; }
  $("#login").style.display="none";
  const mine = A.user.hid || (scopedHH().find(h=>h.persona)||scopedHH()[0]||{}).id;
  A.hid=mine; A.plotId=null; A.farmView="list"; A.tab="today"; A.dash="ops";
  document.body.classList.toggle("staff", can("dashboard"));
  renderAll(); Store.sync();
}
function logout(){ Store.logout(); A.user=null; document.body.classList.remove("staff","show-side"); renderLogin(); }

/* ---------- tiêu đề, ngôn ngữ, đồng bộ ---------- */
const LOGO='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="7" ry="9.5" fill="currentColor" opacity=".95"/><path d="M12 3c-2.5 3-2.5 15 0 18" stroke="var(--leaf)" stroke-width="1.6" fill="none"/></svg>';
function langToggle(){ return '<div class="seg small lang" role="group" aria-label="Language"><button data-lang="vi" aria-pressed="'+(I18N.lang==="vi")+'">VI</button><button data-lang="en" aria-pressed="'+(I18N.lang==="en")+'">EN</button></div>'; }
function wireLang(){ $$("[data-lang]").forEach(b=>b.onclick=()=>{ I18N.set(b.dataset.lang); document.documentElement.lang=I18N.lang; if(A.user) renderAll(); else renderLogin(); }); }
function syncText(){ const s=Store.status; const map={local:"sync_local",offline:"sync_offline",syncing:"sync_syncing",pending:"sync_pending",synced:"sync_synced",error:"sync_error",idle:"sync_synced"}; return t(map[s.state]||"sync_local",{n:s.pending}); }
function renderSync(){ const el=$("#sync"); if(!el) return; const s=Store.status; el.className="sync s-"+s.state+(!navigator.onLine?" s-offline":""); el.innerHTML='<i></i><span>'+esc(!navigator.onLine?t("sync_offline",{n:s.pending}):syncText())+'</span>'; el.setAttribute("aria-label",el.textContent); el.title=s.last? t("sync_last")+" "+new Date(s.last).toLocaleString(I18N.lang==="en"?"en-GB":"vi-VN") : ""; }
function myNotifs(){ return Store.all("notifications").filter(n=>(n.hids||[]).includes(A.hid)).sort((a,b)=>b.ts-a.ts); }
function renderHeader(){
  const u=A.user, h=curHH(), unread=myNotifs().filter(n=>!(n.readBy||[]).includes(A.hid)).length;
  $("#top").innerHTML='<div class="brand">'+LOGO+'<span>'+esc(t("app_name"))+'</span></div><span class="sync" id="sync"></span><button class="ibtn" id="bell" aria-label="'+esc(t("notifications"))+'">'+BELL+(unread?'<i class="dot-n">'+unread+'</i>':"")+'</button>'+langToggle()+'<button class="ibtn ume" id="ume" aria-label="'+esc(t("account"))+'">'+esc((u.name||"?").split(" ").pop().slice(0,2))+'</button>'+(can("dashboard")?'<button class="ibtn sidebtn" id="sidebtn">'+esc(t("dashboard_short"))+'</button>':"");
  renderSync(); wireLang();
  $("#bell").onclick=()=>{ A.tab="today"; renderAll(); setTimeout(()=>{ const n=$("#notif-card"); if(n) n.scrollIntoView({block:"start"}); },50); };
  $("#ume").onclick=()=>openUserMenu();
  const sb=$("#sidebtn"); if(sb) sb.onclick=()=>{ document.body.classList.add("show-side"); drawMap(); };
  const ctx=$("#ctx");
  if(can("viewAs")){
    const hh=scopedHH(); const opts=hh.slice().sort((a,b)=>(b.persona?1:0)-(a.persona?1:0)||String(a.cid||"").localeCompare(String(b.cid||""))).slice(0,400);
    ctx.style.display=""; ctx.innerHTML='<label class="f" for="viewas">'+esc(t("view_as"))+'<select class="inp" id="viewas">'+opts.map(x=>'<option value="'+x.id+'"'+(x.id===A.hid?" selected":"")+'>'+esc(x.owner+" · "+cname(x.cid)+" · "+x.id)+'</option>').join("")+'</select></label>';
    $("#viewas").onchange=e=>{ A.hid=e.target.value; A.plotId=null; A.farmView="list"; renderAll(); };
  } else ctx.style.display="none";
}
const BELL='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>';
function openUserMenu(){
  const u=A.user; const m=$("#modal");
  m.innerHTML='<div class="sheet stack"><div><b>'+esc(u.name)+'</b><div class="tiny muted">'+esc(t("role_"+u.role))+' · '+esc(u.phone)+(u.cids&&u.cids.length===1?' · '+esc(cname(u.cids[0])):"")+'</div></div><div class="tiny muted">'+esc(t("perm_title"))+': '+Object.keys(PERM).filter(can).map(p=>t("perm_"+p)).join(", ")+'</div><label class="f" for="newpin">'+esc(t("change_pin"))+'<input class="inp num" id="newpin" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password"></label><div class="row"><button class="btn" id="savepin">'+esc(t("save"))+'</button><button class="btn" id="dosync">'+esc(t("sync_now"))+'</button><button class="btn ghost" id="logout">'+esc(t("logout"))+'</button><button class="btn ghost" id="closem">'+esc(t("close"))+'</button></div><div class="tiny muted">'+esc(syncText())+(Store.endpoint?"":" · "+t("sync_no_server"))+'</div></div>';
  m.style.display="";
  $("#closem").onclick=()=>m.style.display="none"; m.onclick=e=>{ if(e.target===m) m.style.display="none"; };
  $("#logout").onclick=()=>{ m.style.display="none"; logout(); };
  $("#dosync").onclick=()=>{ Store.sync(); toast(t("sync_syncing")); };
  $("#savepin").onclick=async()=>{ const v=$("#newpin").value.trim(); if(!/^\d{4,8}$/.test(v)){ toast(t("pin_rule")); return; } await Store.setPin(u,v); toast(t("pin_saved")); m.style.display="none"; };
}

/* ---------- thời tiết trực tiếp ---------- */
async function loadLiveWeather(){
  const cacheKey="cf3-wx";
  try{ const c=JSON.parse(localStorage.getItem(cacheKey)||"null"); if(c&&c.data&&Date.now()-c.at<3*86400000){ WX.real=c.data; } }catch(e){}
  if(!navigator.onLine) return false;
  const lat=COMMUNES.map(c=>c.lat).join(","), lng=COMMUNES.map(c=>c.lng).join(",");
  const url="https://api.open-meteo.com/v1/forecast?latitude="+lat+"&longitude="+lng+"&daily=temperature_2m_min,temperature_2m_max,precipitation_sum,relative_humidity_2m_mean,cloud_cover_mean,wind_speed_10m_max&timezone=Asia%2FBangkok&past_days=7&forecast_days=14";
  const ctl=new AbortController(), to=setTimeout(()=>ctl.abort(),12000);
  try{
    const r=await fetch(url,{signal:ctl.signal}); clearTimeout(to); if(!r.ok) throw 0; const arr=await r.json(); if(!Array.isArray(arr)||arr.length!==COMMUNES.length) throw 0;
    const data={}; arr.forEach((o,k)=>{ const d=o.daily, n=v=>v.map(x=>x==null?0:x); data[COMMUNES[k].id]={tn:n(d.temperature_2m_min),tx:n(d.temperature_2m_max),r:n(d.precipitation_sum),h:n(d.relative_humidity_2m_mean),c:n(d.cloud_cover_mean),w:n(d.wind_speed_10m_max)}; });
    WX.real={label:"real",note:Date.now(),start:arr[0].daily.time[0],today:7,data};
    try{ localStorage.setItem(cacheKey,JSON.stringify({at:Date.now(),data:WX.real})); }catch(e){}
    return true;
  }catch(e){ clearTimeout(to); return false; }
}

/* ---------- AI ---------- */
const AI_URL = CFG.AI_ENDPOINT || (Store.endpoint ? Store.endpoint+"/api/ai" : "");
function blobToB64(b){ return new Promise(r=>{ const fr=new FileReader(); fr.onload=()=>r(String(fr.result).split(",")[1]); fr.readAsDataURL(b); }); }
async function aiCall(messages, images=[]){
  if(!AI_URL) throw {code:"no_ai"};
  if(!navigator.onLine) throw {code:"offline"};
  const body={messages}; if(images.length) body.images=await Promise.all(images.slice(0,4).map(async b=>({media_type:b.type||"image/jpeg",data:await blobToB64(b)})));
  const headers={"content-type":"application/json"}; if(Store.session&&Store.session.token) headers.authorization="Bearer "+Store.session.token;
  let r; try{ r=await fetch(AI_URL,{method:"POST",headers,body:JSON.stringify(body)}); }catch(e){ throw {code:"offline"}; }
  if(!r.ok) throw {code:r.status===429?"rate_limited":r.status===503?"no_ai":"error"};
  const j=await r.json(); return j.text||"";
}
async function aiJSON(prompt, images){ const txt=await aiCall([{role:"user",content:prompt}],images); const m=txt.match(/\{[\s\S]*\}/); return JSON.parse(m?m[0]:txt); }
async function shrink(file,max,q){ const bmp=await createImageBitmap(file); const s=Math.min(1,max/Math.max(bmp.width,bmp.height)); const c=document.createElement("canvas"); c.width=Math.round(bmp.width*s); c.height=Math.round(bmp.height*s); c.getContext("2d").drawImage(bmp,0,0,c.width,c.height); return await new Promise(r=>c.toBlob(r,"image/jpeg",q)); }
async function videoFrames(blob,n=3){
  return new Promise(res=>{ const v=document.createElement("video"); v.muted=true; v.playsInline=true; v.preload="auto"; v.src=URL.createObjectURL(blob); const out=[];
    v.onloadedmetadata=async()=>{ const dur=v.duration||1; const c=document.createElement("canvas"); const s=Math.min(1,1024/Math.max(v.videoWidth,v.videoHeight)); c.width=v.videoWidth*s; c.height=v.videoHeight*s;
      for(let k=1;k<=n;k++){ await new Promise(r=>{ v.onseeked=r; v.currentTime=dur*k/(n+1); }); c.getContext("2d").drawImage(v,0,0,c.width,c.height); out.push(await new Promise(r=>c.toBlob(r,"image/jpeg",.8))); }
      res(out); };
    v.onerror=()=>res([]); setTimeout(()=>res(out),15000); });
}
function aiCtx(p){ const h=D.hhBy[p.hid]; return "Lô: "+p.name+", giống "+p.variety+", trồng năm "+p.planted+", độ cao "+p.elev+" m, địa hình "+t("terrain_"+p.terrain)+", "+cname(p.cid)+" (Tây Bắc, Việt Nam). Hộ: "+(h?h.owner:"")+". Thời điểm: "+fmtDY(M.today())+"."; }
const ANSWER_LANG = () => I18N.lang==="en" ? "Answer in English." : "Trả lời bằng tiếng Việt.";
