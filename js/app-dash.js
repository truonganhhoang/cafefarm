/* Bảng điều hành cho cán bộ, chuyên gia, HTX, quản trị — dữ liệu lọc theo phạm vi quyền. */
"use strict";
const DTABS=[["ops","d_ops",null],["reports","d_reports","review"],["soil","d_soil",null],["yield","d_yield",null],["users","d_users","users"],["about","d_about",null]];
function renderDash(){
  const side=$("#side"); const tabs=DTABS.filter(([,, p])=>!p||can(p));
  if(!tabs.some(x=>x[0]===A.dash)) A.dash="ops";
  side.innerHTML='<button class="btn closeabout" id="closeside">← '+esc(t("back_to_app"))+'</button><div class="sidehead"><div><span class="tag r-'+A.user.role+'">'+esc(t("role_"+A.user.role))+'</span><h1>'+esc(t("dash_title"))+'</h1><div class="tiny muted">'+esc(scopeText())+'</div></div><div class="seg" id="seg">'+tabs.map(([k,l])=>'<button data-p="'+k+'" aria-pressed="'+(A.dash===k)+'">'+esc(t(l))+(k==="reports"?' <span class="cnt">'+openReports().length+'</span>':"")+'</button>').join("")+'</div></div><div id="pane"></div>';
  $("#closeside").onclick=()=>document.body.classList.remove("show-side");
  $$("#seg [data-p]").forEach(b=>b.onclick=()=>{ A.dash=b.dataset.p; renderDash(); });
  ({ops:dOps,reports:dReports,soil:dSoil,yield:dYield,users:dUsers,about:dAbout})[A.dash]();
}
function scopeText(){ const u=A.user; if(u.role==="admin"||u.role==="expert") return t("scope_all",{n:COMMUNES.length}); if(u.role==="coop") return t("scope_coop",{x:u.htx}); return t("scope_communes",{list:(u.cids||[]).map(cname).join(", ")}); }
const scopedPlots = () => { const ids=new Set(scopedHH().map(h=>h.id)); return D.plots.filter(p=>ids.has(p.hid)); };
const openReports = () => Store.all("reports").filter(r=>inScope(D.hhBy[r.hid])&&(r.status==="new"||r.status==="review"));

/* ---------- điều hành ---------- */
let STATS=null;
function computeStats(){
  const hh=scopedHH(), byC={}, gapCount={}; let ready=0, high=0, ha=0, kg=0;
  for(const h of hh){ const c=byC[h.cid]=byC[h.cid]||{c:CBY[h.cid],n:0,ha:0,kg:0,ready:0,high:0,plots:0,soil:[],tmin:Math.min(...M.window7(h.cid).map(d=>d.tmin))};
    const ps=plotsOf(h.id); let hReady=true, hHigh=false;
    for(const p of ps){ const g=eudrGaps(p,h); if(g.length) hReady=false; g.forEach(x=>gapCount[x]=(gapCount[x]||0)+1); const fw=M.frostWorst(p); p._fw=fw; if(fw.lvl>=2) hHigh=true; c.ha+=p.area; ha+=p.area; const f=D.fc[p.id]; if(f){ c.kg+=f.kg; kg+=f.kg; } c.plots++; if(D.soilSc[p.id]!=null) c.soil.push(D.soilSc[p.id]); }
    h._ready=hReady; h._high=hHigh; c.n++; if(hReady){ c.ready++; ready++; } if(hHigh){ c.high++; high++; } }
  STATS={hh,byC,gapCount,ready,high,ha,kg};
}
function dOps(){
  computeStats(); const S=STATS, unanswered=Store.all("questions").filter(q=>inScope(D.hhBy[q.hid]||{cid:q.cid,id:"",htx:""})).filter(q=>!(q.answers||[]).some(a=>a.expert));
  const dl=Math.ceil((new Date(2026,11,30)-REAL_TODAY)/86400000);
  let html='<div class="tiles">'+REGION_FACTS.map(x=>'<div class="tile"><div class="v num">'+esc(x.v)+'</div><div class="k">'+esc(L(x.k))+'</div><div class="s">'+esc(L(x.src))+'</div></div>').join("")+'</div>';
  html+='<div class="tiles">'+[
    [num(S.hh.length)+" · "+num(S.ha)+" ha", t("k_households"), t("k_households_s",{n:Object.keys(S.byC).length}),""],
    [Math.round(S.ready/Math.max(1,S.hh.length)*100)+"%", t("k_eudr"), t("k_eudr_s",{n:S.ready,d:dl}),"l1"],
    [num(S.high), t("k_frost"), M.scenario==="jan25"?t("replay_from"):t("forecast_from",{d:fmtD(M.today())}),"l"+(S.high?2:0)],
    [num(S.kg/1000), t("k_yield"), t("k_yield_s",{g:num(S.kg/1000/NUTRIENT_REMOVAL.cherryPerGreen)}),""],
    [num(openReports().length)+" · "+num(unanswered.length), t("k_queue"), t("k_queue_s"), openReports().length?"l2":""]
  ].map(([v,k,s,c])=>'<div class="tile '+c+'"><div class="v num">'+esc(v)+'</div><div class="k">'+esc(k)+'</div><div class="s">'+esc(s)+'</div></div>').join("")+'</div>';
  html+='<div class="grid-main"><div class="card stack"><h2>'+esc(t("map_title"))+'<span class="sub">'+esc(M.scenario==="jan25"?t("scn_jan25"):t("forecast_from",{d:fmtD(M.today())}))+'</span></h2><div class="chips" id="layers">'+["frost","eudr","soil","yield","reports","cert"].map(l=>'<button class="chip" data-l="'+l+'" aria-pressed="'+(A.layer===l)+'">'+esc(t("layer_"+l))+'</button>').join("")+'</div><canvas id="map" width="960" height="760" aria-label="'+esc(t("map_title"))+'"></canvas><div class="legend" id="legend"></div><div class="detail" id="farm-detail"><span class="muted small">'+esc(t("map_hint"))+'</span></div></div><div class="stack">';
  if(can("broadcast")) html+='<div class="card stack"><h2>'+esc(t("bc_title"))+'</h2><div id="bc-draft" class="small"></div><div class="row"><button class="btn primary" id="bc-send">'+esc(t("bc_send"))+'</button></div><div id="bc-list"></div></div>';
  if(can("export")) html+='<div class="card stack"><h2>'+esc(t("eudr_gaps"))+'<span class="sub">'+esc(t("n_households",{n:S.hh.length-S.ready}))+'</span></h2>'+Object.entries(S.gapCount).sort((a,b)=>b[1]-a[1]).map(([k,v])=>'<div class="gap-row"><span>'+esc(t(k))+'</span><b class="num">'+num(v)+' '+esc(t("plots_word"))+'</b></div>').join("")+'<div class="row"><button class="btn" id="copy-gaps">'+esc(t("copy_gaps"))+'</button><button class="btn" id="copy-geo">'+esc(t("copy_geojson"))+'</button></div></div>';
  if(can("answer")) html+='<div class="card stack"><h2>'+esc(t("q_queue"))+'<span class="sub">'+num(unanswered.length)+'</span></h2>'+unanswered.slice(0,4).map(q=>'<div class="gap-row"><span>'+esc(q.text.length>90?q.text.slice(0,90)+"…":q.text)+'<br><span class="tiny muted">'+esc((q.xa||cname(q.cid))+" · "+fmtDate(q.ts))+'</span></span></div>').join("")+'<div class="tiny muted">'+esc(t("q_queue_hint"))+'</div></div>';
  const pr=priceRows().filter(p=>p.loai==="Quả tươi"&&(A.user.role==="admin"||A.user.role==="expert"||(A.user.cids||[]).includes(p.cid)));
  html+='<div class="card stack"><h2>'+esc(t("prices_title"))+'<span class="sub">'+esc(t("last7"))+'</span></h2>'+(pr.length?'<div class="row" style="justify-content:space-between"><span class="small">'+esc(t("median_scope"))+'</span><b class="num">'+num(median(pr.map(p=>+p.gia)))+' '+esc(t("vnd_kg"))+'</b></div>'+Object.entries(groupBy(pr,"cid")).sort((a,b)=>median(b[1].map(x=>+x.gia))-median(a[1].map(x=>+x.gia))).map(([cid,v])=>'<div class="gap-row"><span>'+esc(cname(cid))+' <span class="tiny muted">('+v.length+')</span></span><span class="num">'+num(median(v.map(x=>+x.gia)))+'</span></div>').join(""):'<div class="small muted">'+esc(t("no_prices"))+'</div>')+'</div>';
  html+='</div></div>';
  const rows=Object.values(S.byC).sort((a,b)=>b.high-a.high||a.tmin-b.tmin);
  html+='<div class="card stack"><h2>'+esc(t("by_commune"))+'<span class="sub">'+esc(t("nq1681"))+'</span></h2><div class="tbl"><table class="num"><thead><tr><th>'+esc(t("commune"))+'</th><th>'+esc(t("households"))+'</th><th>'+esc(t("plots"))+'</th><th>ha</th><th>'+esc(t("fc_t_cherry"))+'</th><th>'+esc(t("soil_avg"))+'</th><th>EUDR</th><th>'+esc(t("tmin_grid"))+'</th><th>'+esc(t("hh_high"))+'</th></tr></thead><tbody>'+rows.map(s=>'<tr data-c="'+s.c.id+'"'+(A.selC===s.c.id?' class="sel"':"")+'><td><b>'+esc(cname(s.c.id))+'</b><br><span class="tiny muted">'+esc(s.c.prov+" · "+t("merged_from")+" "+s.c.from)+'</span></td><td>'+s.n+'</td><td>'+s.plots+'</td><td>'+num(s.ha,1)+'</td><td>'+num(s.kg/1000)+'</td><td>'+(s.soil.length?Math.round(s.soil.reduce((a,b)=>a+b,0)/s.soil.length):"–")+'</td><td>'+Math.round(s.ready/s.n*100)+'%</td><td>'+num(s.tmin,1)+' °C</td><td><span class="pill l'+(s.high?2:0)+'">'+(s.high?s.high:LV()[0])+'</span></td></tr>').join("")+'</tbody></table></div><div class="tiny muted">'+esc(t("table_note"))+'</div></div>';
  html+='<div class="chips"><button class="chip" data-s="real" aria-pressed="'+(M.scenario==="real")+'">'+esc(t("scn_real_short"))+'</button><button class="chip" data-s="jan25" aria-pressed="'+(M.scenario==="jan25")+'">'+esc(t("scn_jan25"))+'</button></div>';
  $("#pane").innerHTML=html;
  $$("#pane [data-s]").forEach(b=>b.onclick=()=>{ M.setScenario(b.dataset.s); renderAll(); });
  $$("#layers [data-l]").forEach(b=>b.onclick=()=>{ A.layer=b.dataset.l; $$("#layers [data-l]").forEach(x=>x.setAttribute("aria-pressed",x===b)); drawMap(); });
  $$("#pane tr[data-c]").forEach(tr=>tr.onclick=()=>{ A.selC=A.selC===tr.dataset.c?null:tr.dataset.c; dOps(); });
  if(can("broadcast")) wireBroadcast();
  if(can("export")) wireExport();
  drawMap();
}
function wireBroadcast(){
  const risky=Object.values(STATS.byC).filter(s=>s.high>0).sort((a,b)=>b.high-a.high);
  let title, body, cids, all=false;
  if(risky.length){ const first=STATS.hh.filter(h=>h._high).flatMap(h=>plotsOf(h.id).filter(p=>p._fw&&p._fw.lvl>=2).map(p=>p._fw.day.d)).sort((a,b)=>a-b)[0];
    title=t("bc_frost_title",{d:DOW()[first.getDay()]+" "+fmtD(first)}); body=t("bc_frost_body",{list:risky.slice(0,6).map(s=>CBY[s.c.id].name+" ("+s.high+")").join(", ")}); cids=risky.map(s=>s.c.id); }
  else { title=t("bc_general_title"); body=t("bc_general_body"); cids=[...new Set(STATS.hh.map(h=>h.cid))]; all=A.user.role==="admin"; }
  const recip=STATS.hh.filter(h=>cids.includes(h.cid)).length;
  $("#bc-draft").innerHTML='<div class="tiny muted">'+esc(t("bc_auto",{n:recip,c:cids.length}))+'</div><label class="f" for="bc-t">'+esc(t("title"))+'<input class="inp" id="bc-t" value="'+esc(title)+'"></label><label class="f" for="bc-b">'+esc(t("content"))+'<textarea class="inp" id="bc-b" rows="4">'+esc(body)+'</textarea></label>';
  $("#bc-send").onclick=()=>{ Store.put("broadcasts",{title:$("#bc-t").value.trim(),body:$("#bc-b").value.trim(),cids,all,scenario:M.scenario,ts:Date.now(),by:A.user.id,byName:A.user.name,recipients:recip}); toast(t("bc_sent",{n:recip})); };
  const sent=Store.all("broadcasts").sort((a,b)=>b.ts-a.ts).slice(0,3);
  $("#bc-list").innerHTML=sent.map(b=>'<div class="gap-row"><span>'+esc(b.title)+'</span><span class="tiny muted num">'+esc(fmtDate(b.ts))+' · '+(b.recipients||"")+'</span></div>').join("");
}
async function copyText(txt,msg){ try{ await navigator.clipboard.writeText(txt); toast(msg); }catch(e){ const b=new Blob([txt],{type:"text/plain"}); const a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download="export.txt"; a.click(); toast(msg); } }
function wireExport(){
  $("#copy-gaps").onclick=()=>{ const rows=[["plot_id","household","owner","commune","village","area_ha","cooperative","missing"]]; STATS.hh.forEach(h=>plotsOf(h.id).forEach(p=>{ const g=eudrGaps(p,h); if(g.length) rows.push([p.id,h.id,h.owner,cname(h.cid),h.ban,p.area,h.htx||"",g.map(x=>t(x)).join("; ")]); })); copyText(rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(",")).join("\n"),t("copied_rows",{n:rows.length-1})); };
  $("#copy-geo").onclick=()=>{ const feats=[]; STATS.hh.forEach(h=>plotsOf(h.id).forEach(p=>{ if(eudrGaps(p,h).length) return; feats.push({type:"Feature",properties:{ProducerName:h.owner,ProducerCountry:"VN",ProductionPlace:p.id,Area:p.area,msvt:p.msvt||h.msvt,commune:CBY[h.cid].name,province:CBY[h.cid].prov},geometry:p.coords.length>=3?{type:"Polygon",coordinates:[[...p.coords,p.coords[0]].map(c=>[c[1],c[0]])]}:{type:"Point",coordinates:[p.coords[0][1],p.coords[0][0]]}}); })); copyText(JSON.stringify({type:"FeatureCollection",features:feats}),t("copied_geo",{n:feats.length})); };
}

/* ---------- bản đồ ---------- */
let MAPPTS=[];
function layerLevel(p,h){
  switch(A.layer){
    case "frost": return (p._fw||M.frostWorst(p)).lvl;
    case "eudr": return p.forest==="nghi"?3:eudrGaps(p,h).length?1:0;
    case "soil": { const s=D.soilSc[p.id]; return s==null?-1: s>=70?0:s>=50?1:s>=35?2:3; }
    case "yield": { const f=D.fc[p.id]; if(!f||f.prior<1) return -1; const r=f.tpha/(YIELD_REF.base); return r>=1?0:r>=.8?1:r>=.6?2:3; }
    case "cert": return h.cert?0:1;
    default: return 0;
  }
}
function drawMap(){
  const cv=$("#map"); if(!cv||!STATS) return; const rect=cv.getBoundingClientRect(); if(!rect.width) return;
  const dpr=window.devicePixelRatio||1; cv.width=Math.round(rect.width*dpr); cv.height=Math.round(rect.height*dpr);
  const ctx=cv.getContext("2d"); ctx.setTransform(dpr,0,0,dpr,0,0); const W=rect.width, H=rect.height; ctx.clearRect(0,0,W,H);
  const cs=getComputedStyle(document.documentElement), col=n=>cs.getPropertyValue(n).trim();
  const cs2=[...new Set(STATS.hh.map(h=>h.cid))].map(id=>CBY[id]); const src=cs2.length?cs2:COMMUNES;
  const la0=Math.min(...src.map(c=>c.lat))-.06, la1=Math.max(...src.map(c=>c.lat))+.06, lo0=Math.min(...src.map(c=>c.lng))-.07, lo1=Math.max(...src.map(c=>c.lng))+.07;
  const k=Math.cos(21.2*Math.PI/180), s=Math.min((W-40)/((lo1-lo0)*k),(H-40)/(la1-la0)), ox=(W-(lo1-lo0)*k*s)/2, oy=(H-(la1-la0)*s)/2;
  const P=(lat,lng)=>[ox+(lng-lo0)*k*s, H-oy-(lat-la0)*s];
  ctx.strokeStyle=col("--line"); ctx.lineWidth=1; ctx.fillStyle=col("--muted"); ctx.font="10px "+col("--font");
  for(let la=Math.ceil(la0*10)/10; la<=la1; la+=.1){ const [x0,y]=P(la,lo0),[x1]=P(la,lo1); ctx.beginPath(); ctx.moveTo(x0,y); ctx.lineTo(x1,y); ctx.stroke(); ctx.fillText(la.toFixed(1)+"°N",4,y-2); }
  for(let lo=Math.ceil(lo0*10)/10; lo<=lo1; lo+=.1){ const [x,y0]=P(la0,lo),[,y1]=P(la1,lo); ctx.beginPath(); ctx.moveTo(x,y0); ctx.lineTo(x,y1); ctx.stroke(); ctx.fillText(lo.toFixed(1)+"°E",x+2,H-4); }
  MAPPTS=[]; const lv=["--ok","--warn","--high","--crit"];
  if(A.layer==="reports"){
    for(const r of Store.all("reports").filter(r=>inScope(D.hhBy[r.hid]))){ const [x,y]=P(r.lat,r.lng); const c=r.status==="confirmed"?"--crit":r.status==="dismissed"?"--muted":"--warn"; if(r.status==="confirmed"&&r.expert&&r.expert.radius){ ctx.globalAlpha=.12; ctx.fillStyle=col("--crit"); ctx.beginPath(); ctx.arc(x,y,r.expert.radius*s/111,0,7); ctx.fill(); }
      ctx.globalAlpha=1; ctx.fillStyle=col(c); ctx.beginPath(); ctx.moveTo(x,y-9); ctx.lineTo(x+8,y+6); ctx.lineTo(x-8,y+6); ctx.closePath(); ctx.fill(); MAPPTS.push({x,y,r:9,rep:r}); }
    for(const h of STATS.hh){ for(const p of plotsOf(h.id)){ const [x,y]=P(p.lat,p.lng); ctx.globalAlpha=.25; ctx.fillStyle=col("--muted"); ctx.beginPath(); ctx.arc(x,y,2,0,7); ctx.fill(); } }
  } else for(const h of STATS.hh){ for(const p of plotsOf(h.id)){
    const [x,y]=P(p.lat,p.lng), r=2+Math.sqrt(p.area)*2.2, l=layerLevel(p,h), dim=A.selC&&A.selC!==h.cid;
    ctx.globalAlpha=dim?.12:.85; ctx.fillStyle=l<0?col("--muted"):col(lv[l]); ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill();
    if(A.selFarm===p.id){ ctx.globalAlpha=1; ctx.strokeStyle=col("--ink"); ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(x,y,r+3,0,7); ctx.stroke(); }
    MAPPTS.push({x,y,r,p,h}); } }
  ctx.globalAlpha=1; ctx.font="600 12px "+col("--font");
  const LAB={chiengcoi:[30,-14,"left"],chiengan:[-34,-6,"right"],chiengsinh:[36,8,"left"],chiengmung:[-36,-8,"right"],chiengsung:[34,-10,"left"],maison:[0,28,"center"],yenchau:[0,26,"center"],chiengmai:[-34,0,"right"],muongchanh:[0,40,"center"],muoinoi:[0,-28,"center"],thuanchau:[-30,4,"right"],binhthuan:[0,-28,"center"],namlau:[-34,4,"right"]};
  for(const c of src){ const [x,y]=P(c.lat,c.lng), o=LAB[c.id]||[0,-28,"center"]; ctx.textAlign=o[2]; ctx.lineWidth=4; ctx.strokeStyle=col("--bg"); ctx.strokeText(c.name,x+o[0],y+o[1]); ctx.fillStyle=col("--ink"); ctx.fillText(c.name,x+o[0],y+o[1]); }
  ctx.textAlign="left";
  const Lg={frost:["lv0","lv1","lv2","lv3"],eudr:["lg_eudr_ok","lg_eudr_gap","lg_eudr_forest"],soil:["lg_soil_good","lg_soil_med","lg_soil_low","lg_soil_poor"],yield:["lg_y_high","lg_y_med","lg_y_low","lg_y_vlow"],cert:["lg_cert","lg_nocert"],reports:["lg_rep_new","lg_rep_conf"]}[A.layer];
  const cls={eudr:["l0","l1","l3"],reports:["l1","l3"],cert:["l0","l1"]}[A.layer]||["l0","l1","l2","l3"];
  $("#legend").innerHTML=Lg.map((k,i)=>'<span class="'+cls[i]+'"><i style="background:var(--lvl)"></i>'+esc(t(k))+'</span>').join("")+(A.layer==="soil"||A.layer==="yield"?'<span><i style="background:var(--muted)"></i>'+esc(t("lg_nodata"))+'</span>':"");
  cv.onclick=e=>{ const rc=cv.getBoundingClientRect(), x=e.clientX-rc.left, y=e.clientY-rc.top; let best=null, bd=14; for(const m of MAPPTS){ const d=Math.hypot(m.x-x,m.y-y)-m.r; if(d<bd){ bd=d; best=m; } }
    if(!best){ A.selFarm=null; drawMap(); return; }
    if(best.rep){ A.dash="reports"; A.repSel=best.rep.id; renderDash(); return; }
    A.selFarm=best.p.id; drawMap(); const p=best.p, h=best.h, f=D.fc[p.id], g=eudrGaps(p,h);
    $("#farm-detail").innerHTML='<b>'+esc(h.owner)+'</b> · '+esc(p.name)+' <span class="muted">('+esc(p.id)+')</span><dl><dt>'+esc(t("address"))+'</dt><dd>'+esc(h.ban+", "+cname(h.cid))+'</dd><dt>'+esc(t("plot"))+'</dt><dd>'+esc(num(p.area,2)+" ha · "+p.elev+" m · "+terrainName(p.terrain)+" · "+p.variety+" "+p.planted)+'</dd><dt>'+esc(t("soil_health"))+'</dt><dd>'+(D.soilSc[p.id]==null?esc(t("no_test")):D.soilSc[p.id]+"/100")+'</dd><dt>'+esc(t("yield_fc"))+'</dt><dd>'+(f?num(f.tpha,1)+" "+esc(t("t_ha"))+" · "+num(f.kg)+" kg":"–")+'</dd><dt>'+esc(t("risk_frost"))+'</dt><dd>'+esc(LV()[(p._fw||M.frostWorst(p)).lvl])+'</dd><dt>EUDR</dt><dd>'+esc(g.length?g.map(x=>t(x)).join("; "):t("ok"))+'</dd><dt>'+esc(t("coop"))+'</dt><dd>'+esc((h.htx||t("none"))+(h.cert?" · "+h.cert:""))+'</dd></dl><button class="btn" id="open-hh">'+esc(t("open_in_app"))+'</button>';
    $("#open-hh").onclick=()=>{ A.hid=h.id; A.tab="farm"; A.farmView="plot"; A.plotId=p.id; A.plotTab="overview"; document.body.classList.remove("show-side"); renderAll(); };
  };
}
window.addEventListener("resize",()=>{ clearTimeout(drawMap._t); drawMap._t=setTimeout(drawMap,150); });

/* ---------- báo cáo bất thường ---------- */
function nearbyHH(r, km){ return D.hh.filter(h=>h.id!==r.hid).map(h=>({h,d:Math.min(...plotsOf(h.id).map(p=>M.dist(r,p)).concat([M.dist(r,h)]))})).filter(x=>x.d<=km).sort((a,b)=>a.d-b.d); }
function dReports(){
  const all=Store.all("reports").filter(r=>inScope(D.hhBy[r.hid])).sort((a,b)=>b.ts-a.ts);
  const list=all.filter(r=>A.repFilter==="all"||(A.repFilter==="open"?(r.status==="new"||r.status==="review"):r.status===A.repFilter));
  const sel=Store.get("reports",A.repSel)||list[0];
  let html='<div class="chips">'+["open","confirmed","dismissed","all"].map(k=>'<button class="chip" data-f="'+k+'" aria-pressed="'+(A.repFilter===k)+'">'+esc(t("rf_"+k))+' ('+all.filter(r=>k==="all"||(k==="open"?(r.status==="new"||r.status==="review"):r.status===k)).length+')</button>').join("")+'</div><div class="grid-main"><div class="card stack replist">'+(list.length?list.map(r=>{ const h=D.hhBy[r.hid], p=D.plotBy[r.plotId]; return '<button class="reprow'+(sel&&sel.id===r.id?" sel":"")+'" data-r="'+r.id+'"><span><b>'+esc(t("rtype_"+r.type))+'</b> · '+esc((h?h.owner:"")+" · "+cname(r.cid))+'<br><span class="tiny muted">'+esc(fmtDate(r.ts)+" · "+(r.text||"").slice(0,80))+'</span>'+(r.ai&&r.ai.problem?'<br><span class="tiny">'+esc(t("ai_thinks")+": "+r.ai.problem)+'</span>':"")+'</span>'+repStatus(r)+'</button>'; }).join(""):'<div class="small muted">'+esc(t("no_reports"))+'</div>')+'</div><div id="rep-detail"></div></div>';
  $("#pane").innerHTML=html;
  $$("[data-f]").forEach(b=>b.onclick=()=>{ A.repFilter=b.dataset.f; A.repSel=null; dReports(); });
  $$("[data-r]").forEach(b=>b.onclick=()=>{ A.repSel=b.dataset.r; dReports(); });
  if(sel) repDetail(sel);
}
function repDetail(r){
  const h=D.hhBy[r.hid], p=D.plotBy[r.plotId], ex=r.expert||{}, radius=ex.radius||3, near=nearbyHH(r,radius);
  let html='<div class="card stack"><div class="row" style="justify-content:space-between"><h2>'+esc(t("rtype_"+r.type))+'</h2>'+repStatus(r)+'</div><div class="small"><b>'+esc(h?h.owner:"")+'</b> · '+esc((p?p.name+" · ":"")+cname(r.cid)+" · "+fmtDate(r.ts))+'</div><div class="tiny muted">'+esc(p?num(p.area,2)+" ha · "+p.elev+" m · "+p.variety+" · "+t("affected_share")+": "+t("share_"+(r.share||"few")):"")+'</div><div class="small pre">'+esc(r.text)+'</div><div class="media-grid" id="rd-media"></div>';
  html+= r.ai ? '<div class="card result">'+diagHTML(r.ai)+'</div>' : '<div class="row"><span class="tiny muted">'+esc(AI_URL?t("ai_pending"):t("ai_not_connected"))+'</span>'+(AI_URL?'<button class="btn" id="rd-ai">'+esc(t("run_ai"))+'</button>':"")+'</div>';
  if(can("review")){
    html+='<form id="rd-form" class="stack"><h3 style="font-size:15px">'+esc(t("expert_conclusion"))+'</h3><label class="f" for="rd-dx">'+esc(t("diagnosis"))+'<input class="inp" id="rd-dx" value="'+esc(ex.diagnosis||(r.ai&&r.ai.problem)||"")+'"></label><label class="f" for="rd-adv">'+esc(t("advice"))+'<textarea class="inp" id="rd-adv" rows="4">'+esc(ex.advice||(r.ai&&r.ai.act_now?r.ai.act_now.join("\n"):""))+'</textarea></label><div class="grid2"><label class="f" for="rd-sev">'+esc(t("severity"))+'<select class="inp" id="rd-sev">'+["low","medium","high"].map(k=>'<option value="'+k+'"'+(ex.severity===k?" selected":"")+'>'+esc(t("sev_"+k))+'</option>').join("")+'</select></label><label class="f" for="rd-rad">'+esc(t("notify_radius"))+'<input class="inp num" id="rd-rad" type="number" min="0.5" max="15" step="0.5" value="'+radius+'"></label></div><div class="small" id="rd-near">'+esc(t("near_n",{n:near.length,km:radius}))+'</div><div class="row"><button class="btn primary" type="submit" data-act="confirm">'+esc(t("confirm_notify"))+'</button><button class="btn" type="submit" data-act="review">'+esc(t("mark_review"))+'</button><button class="btn ghost" type="submit" data-act="dismiss">'+esc(t("dismiss"))+'</button></div></form>';
  }
  if(r.status==="confirmed") html+='<div class="tiny muted">'+esc(t("notified_n",{n:r.notified||0})+" · "+(ex.name||"")+" · "+fmtDate(ex.ts))+'</div>';
  html+='</div>';
  $("#rep-detail").innerHTML=html; fillMedia("#rd-media", r.media);
  const ab=$("#rd-ai"); if(ab) ab.onclick=async()=>{ ab.disabled=true; ab.innerHTML='<span class="spin"></span>'; await runReportAI(r.id,null); };
  const f=$("#rd-form"); if(!f) return;
  $("#rd-rad").oninput=()=>{ const km=+$("#rd-rad").value||3; $("#rd-near").textContent=t("near_n",{n:nearbyHH(r,km).length,km}); };
  f.onsubmit=e=>{ e.preventDefault(); const act=e.submitter&&e.submitter.dataset.act||"review"; const km=+$("#rd-rad").value||3;
    const expert={diagnosis:$("#rd-dx").value.trim(),advice:$("#rd-adv").value.trim(),severity:$("#rd-sev").value,radius:km,by:A.user.id,name:A.user.name,ts:Date.now()};
    const status=act==="confirm"?"confirmed":act==="dismiss"?"dismissed":"review";
    let notified=r.notified||0;
    if(act==="confirm"){
      const nb=nearbyHH(r,km), hids=nb.map(x=>x.h.id), distByHid=Object.fromEntries(nb.map(x=>[x.h.id,Math.round(x.d*10)/10]));
      Store.put("notifications",{reportId:r.id,hids:[...hids,r.hid],distByHid,distKm:km,title:t("nb_title",{dx:expert.diagnosis||t("rtype_"+r.type),c:CBY[r.cid].name}),body:expert.advice,severity:expert.severity,ts:Date.now(),by:A.user.id,readBy:[]});
      notified=hids.length;
    }
    Store.put("reports",{...r,status,expert,notified}); toast(act==="confirm"?t("notified_n",{n:notified}):t("saved"));
  };
}

/* ---------- đất & vật tư ---------- */
function dSoil(){
  const ps=scopedPlots(), byC=groupBy(ps,"cid");
  const rows=Object.entries(byC).map(([cid,arr])=>{ const tested=arr.filter(p=>D.latestSoil[p.id]), ts=tested.map(p=>D.latestSoil[p.id]); const avg=k=>ts.length?ts.reduce((s,x)=>s+(+x[k]||0),0)/ts.length:null; const ap=arr.map(p=>M.nutrientsApplied(D.logsBy[p.id]||[],CUR_YEAR)); const need=arr.map(p=>M.carePlan(p,D.latestSoil[p.id],D.fc[p.id],null,false).need);
    const sum=(a,k)=>a.reduce((s,x)=>s+(x[k]||0),0);
    return {cid,n:arr.length,tested:tested.length,pH:avg("pH"),om:avg("om"),acid:ts.filter(x=>x.pH<4.5).length,lowK:ts.filter(x=>x.k2o<10).length,lowOM:ts.filter(x=>x.om<2).length,score:tested.length?Math.round(tested.reduce((s,p)=>s+D.soilSc[p.id],0)/tested.length):null,nPct:sum(ap,"N")/Math.max(1,sum(need,"N")),kPct:sum(ap,"K2O")/Math.max(1,sum(need,"K2O")),cost:sum(ap,"cost")}; }).sort((a,b)=>(a.score??99)-(b.score??99));
  const flagged=[]; ps.forEach(p=>(D.logsBy[p.id]||[]).forEach(i=>{ const c=M.checkInput(i); if(c) flagged.push({p,i,c}); }));
  const untested=ps.filter(p=>!D.latestSoil[p.id]).length, acid=ps.filter(p=>D.latestSoil[p.id]&&D.latestSoil[p.id].pH<4.5).length;
  const totCost=rows.reduce((s,r)=>s+r.cost,0);
  let html='<div class="tiles">'+[[num(ps.length-untested)+"/"+num(ps.length),t("k_tested"),t("k_tested_s",{n:untested})],[num(acid),t("k_acid"),t("k_acid_s")],[Math.round(rows.reduce((s,r)=>s+r.nPct*r.n,0)/Math.max(1,ps.length)*100)+"%",t("k_napplied"),t("k_napplied_s")],[num(totCost/1e6,1)+" tr",t("k_cost"),t("k_cost_s",{y:CUR_YEAR})],[num(flagged.length),t("k_banned"),t("k_banned_s"),flagged.length?"l3":""]].map(([v,k,s,c])=>'<div class="tile '+(c||"")+'"><div class="v num">'+esc(v)+'</div><div class="k">'+esc(k)+'</div><div class="s">'+esc(s)+'</div></div>').join("")+'</div>';
  html+='<div class="card stack"><h2>'+esc(t("soil_by_commune"))+'</h2><div class="tbl"><table class="num"><thead><tr><th>'+esc(t("commune"))+'</th><th>'+esc(t("plots"))+'</th><th>'+esc(t("tested"))+'</th><th>'+esc(t("soil_avg"))+'</th><th>pH</th><th>OM %</th><th>'+esc(t("acid_plots"))+'</th><th>'+esc(t("lowk_plots"))+'</th><th>N '+esc(t("vs_plan"))+'</th><th>K₂O '+esc(t("vs_plan"))+'</th><th>'+esc(t("cost_m"))+'</th></tr></thead><tbody>'+rows.map(r=>'<tr><td><b>'+esc(cname(r.cid))+'</b></td><td>'+r.n+'</td><td>'+r.tested+'</td><td>'+(r.score??"–")+'</td><td>'+(r.pH?num(r.pH,1):"–")+'</td><td>'+(r.om?num(r.om,1):"–")+'</td><td>'+r.acid+'</td><td>'+r.lowK+'</td><td>'+Math.round(r.nPct*100)+'%</td><td>'+Math.round(r.kPct*100)+'%</td><td>'+num(r.cost/1e6,1)+'</td></tr>').join("")+'</tbody></table></div><div class="tiny muted">'+esc(t("soil_table_note"))+'</div></div>';
  html+='<div class="card stack"><h2>'+esc(t("banned_list"))+'<span class="sub">'+num(flagged.length)+'</span></h2>'+(flagged.length?flagged.slice(0,30).map(x=>{ const h=D.hhBy[x.p.hid]; return '<div class="gap-row"><span><b>'+esc(x.i.product)+'</b> ('+esc(x.i.ai)+') · '+esc(h.owner+" · "+x.p.name+" · "+cname(x.p.cid))+'<br><span class="tiny muted">'+esc(fmtDate(x.i.date)+" · "+L(x.c.note))+'</span></span><span class="tag '+(x.c.level==="banned"?"crit":"warn")+'">'+esc(x.c.level==="banned"?t("banned"):t("phaseout"))+'</span></div>'; }).join(""):'<div class="small muted">'+esc(t("none"))+'</div>')+'</div>';
  const worst=ps.filter(p=>D.soilSc[p.id]!=null).sort((a,b)=>D.soilSc[a.id]-D.soilSc[b.id]).slice(0,12);
  html+='<div class="card stack"><h2>'+esc(t("priority_plots"))+'</h2>'+worst.map(p=>{ const h=D.hhBy[p.hid], plan=M.carePlan(p,D.latestSoil[p.id],D.fc[p.id],null,false); return '<button class="reprow" data-goplot="'+p.id+'"><span><b>'+esc(h.owner)+'</b> · '+esc(p.name+" · "+cname(p.cid))+'<br><span class="tiny muted">'+esc(plan.acts.slice(0,2).map(a=>actText(a,p)).join(" · "))+'</span></span>'+scorePill(D.soilSc[p.id])+'</button>'; }).join("")+'</div>';
  $("#pane").innerHTML=html;
  $$("[data-goplot]").forEach(b=>b.onclick=()=>{ const p=D.plotBy[b.dataset.goplot]; A.hid=p.hid; A.tab="farm"; A.farmView="plot"; A.plotId=p.id; A.plotTab="soil"; document.body.classList.remove("show-side"); renderAll(); });
}

/* ---------- năng suất ---------- */
function dYield(){
  const ps=scopedPlots(), byC=groupBy(ps,"cid");
  const rows=Object.entries(byC).map(([cid,arr])=>{ const bearing=arr.filter(p=>D.fc[p.id]&&D.fc[p.id].prior>=1); const ha=bearing.reduce((s,p)=>s+p.area,0); const kg=arr.reduce((s,p)=>s+(D.fc[p.id]?D.fc[p.id].kg:0),0); const priorKg=arr.reduce((s,p)=>s+(D.fc[p.id]?D.fc[p.id].prior*p.area*1000:0),0); const withHist=arr.filter(p=>(D.harvBy[p.id]||[]).length).length; const last=arr.reduce((s,p)=>s+((D.harvBy[p.id]||[]).find(x=>x.season==="2025/26")||{kg:0}).kg,0); return {cid,n:arr.length,ha,kg,priorKg,withHist,last,tpha:ha?kg/1000/ha:0}; }).sort((a,b)=>b.kg-a.kg);
  const tot=rows.reduce((s,r)=>s+r.kg,0), totPrior=rows.reduce((s,r)=>s+r.priorKg,0), maxKg=Math.max(...rows.map(r=>r.kg),1);
  let html='<div class="tiles">'+[[num(tot/1000)+" t",t("y_total",{s:CUR_SEASON}),t("y_total_s",{g:num(tot/1000/NUTRIENT_REMOVAL.cherryPerGreen)})],[num(totPrior/1000)+" t",t("y_prior"),t("y_prior_s")],[(tot>=totPrior?"+":"")+Math.round((tot/Math.max(1,totPrior)-1)*100)+"%",t("y_adj"),t("y_adj_s")],[num(ps.filter(p=>(D.harvBy[p.id]||[]).length).length)+"/"+num(ps.length),t("y_hist"),t("y_hist_s")]].map(([v,k,s])=>'<div class="tile"><div class="v num">'+esc(v)+'</div><div class="k">'+esc(k)+'</div><div class="s">'+esc(s)+'</div></div>').join("")+'</div>';
  html+='<div class="card stack"><h2>'+esc(t("y_by_commune"))+'</h2><div class="tbl"><table class="num"><thead><tr><th>'+esc(t("commune"))+'</th><th>'+esc(t("bearing_ha"))+'</th><th>'+esc(t("t_ha"))+'</th><th>'+esc(t("fc_t_cherry"))+'</th><th>'+esc(t("vs_ref"))+'</th><th>'+esc(t("last_season"))+'</th><th>'+esc(t("plots_hist"))+'</th><th></th></tr></thead><tbody>'+rows.map(r=>'<tr><td><b>'+esc(cname(r.cid))+'</b></td><td>'+num(r.ha,1)+'</td><td>'+num(r.tpha,1)+'</td><td>'+num(r.kg/1000,1)+'</td><td>'+(r.kg>=r.priorKg?"+":"")+Math.round((r.kg/Math.max(1,r.priorKg)-1)*100)+'%</td><td>'+num(r.last/1000,1)+'</td><td>'+r.withHist+'/'+r.n+'</td><td style="min-width:120px"><div class="track"><i style="width:'+(r.kg/maxKg*100)+'%"></i></div></td></tr>').join("")+'</tbody></table></div></div>';
  html+='<div class="card prose"><h2>'+esc(L(ARTICLES[2].title))+'</h2><p class="small">'+esc(L(ARTICLES[2].body))+'</p></div>';
  $("#pane").innerHTML=html;
}

/* ---------- người dùng ---------- */
function dUsers(){
  const q=(A.userFilter||"").toLowerCase(), roleF=A.userRole||"";
  const list=D.users.filter(u=>(!roleF||u.role===roleF)&&(!q||(u.name+" "+u.phone).toLowerCase().includes(q))).sort((a,b)=>ROLE_ORDER.indexOf(a.role)-ROLE_ORDER.indexOf(b.role)||a.name.localeCompare(b.name)).slice(0,200);
  const counts=groupBy(D.users,"role");
  let html='<div class="card stack"><div class="row"><input class="inp" id="uq" placeholder="'+esc(t("search_user"))+'" value="'+esc(A.userFilter||"")+'" style="flex:2"><select class="inp" id="ur" style="flex:1" aria-label="'+esc(t("role"))+'"><option value="">'+esc(t("all_roles"))+'</option>'+ROLE_ORDER.map(r=>'<option value="'+r+'"'+(roleF===r?" selected":"")+'>'+esc(t("role_"+r))+' ('+(counts[r]||[]).length+')</option>').join("")+'</select><button class="btn primary" id="u-add">'+esc(t("add_user"))+'</button></div><div class="tbl"><table><thead><tr><th>'+esc(t("name"))+'</th><th>'+esc(t("role"))+'</th><th>'+esc(t("scope"))+'</th><th>'+esc(t("phone"))+'</th><th>'+esc(t("status"))+'</th></tr></thead><tbody>'+list.map(u=>'<tr data-u="'+u.id+'"><td><b>'+esc(u.name)+'</b></td><td><span class="tag r-'+u.role+'">'+esc(t("role_"+u.role))+'</span></td><td class="tiny">'+esc(u.role==="admin"||u.role==="expert"?t("all_region"):u.role==="coop"?u.htx:(u.cids||[]).map(c=>CBY[c]?CBY[c].name:c).join(", "))+'</td><td class="num">'+esc(u.phone)+'</td><td>'+esc(u.locked?t("locked"):t("active"))+'</td></tr>').join("")+'</tbody></table></div><div class="tiny muted">'+esc(t("perm_matrix"))+'</div></div><div id="u-edit"></div>';
  html+='<div class="card"><h2>'+esc(t("perm_table"))+'</h2><div class="tbl"><table class="cmp"><thead><tr><th></th>'+ROLE_ORDER.map(r=>'<th>'+esc(t("role_"+r))+'</th>').join("")+'</tr></thead><tbody>'+Object.keys(PERM).map(p=>'<tr><td>'+esc(t("perm_"+p))+'</td>'+ROLE_ORDER.map(r=>'<td class="'+(PERM[p].includes(r)?"y":"n")+'">'+(PERM[p].includes(r)?"✓":"–")+'</td>').join("")+'</tr>').join("")+'</tbody></table></div><div class="tiny muted">'+esc(t("scope_rule"))+'</div></div>';
  $("#pane").innerHTML=html;
  $("#uq").oninput=e=>{ A.userFilter=e.target.value; const pos=e.target.selectionStart; dUsers(); const n=$("#uq"); n.focus(); n.setSelectionRange(pos,pos); };
  $("#ur").onchange=e=>{ A.userRole=e.target.value; dUsers(); };
  $$("#pane tr[data-u]").forEach(tr=>tr.onclick=()=>userEdit(D.userBy[tr.dataset.u]));
  $("#u-add").onclick=()=>userEdit({id:"",name:"",role:"officer",cids:[],phone:""});
}
function userEdit(u){
  const isNew=!u.id;
  $("#u-edit").innerHTML='<div class="card stack"><h2>'+esc(isNew?t("add_user"):u.name)+'</h2><div class="grid2"><label class="f" for="ue-name">'+esc(t("name"))+'<input class="inp" id="ue-name" value="'+esc(u.name)+'"></label><label class="f" for="ue-phone">'+esc(t("phone"))+'<input class="inp num" id="ue-phone" value="'+esc(u.phone)+'"></label><label class="f" for="ue-role">'+esc(t("role"))+'<select class="inp" id="ue-role">'+ROLE_ORDER.map(r=>'<option value="'+r+'"'+(u.role===r?" selected":"")+'>'+esc(t("role_"+r))+'</option>').join("")+'</select></label><label class="f" for="ue-htx">'+esc(t("coop"))+'<input class="inp" id="ue-htx" value="'+esc(u.htx||"")+'"></label></div><fieldset class="cids"><legend class="small">'+esc(t("communes_scope"))+'</legend>'+COMMUNES.map(c=>'<label class="sym" for="uc-'+c.id+'"><input type="checkbox" id="uc-'+c.id+'" value="'+c.id+'"'+((u.cids||[]).includes(c.id)?" checked":"")+'> '+esc(c.name)+'</label>').join("")+'</fieldset><label class="sym" for="ue-lock"><input type="checkbox" id="ue-lock"'+(u.locked?" checked":"")+'> '+esc(t("lock_account"))+'</label><div class="row"><button class="btn primary" id="ue-save">'+esc(t("save"))+'</button>'+(isNew?"":'<button class="btn" id="ue-reset">'+esc(t("reset_pin"))+'</button>')+'</div></div>';
  $("#ue-save").onclick=()=>{ const name=$("#ue-name").value.trim(), phone=$("#ue-phone").value.trim(); if(!name||!/^0\d{8,10}$/.test(phone)){ toast(t("user_rule")); return; } const doc={...u,name,phone,role:$("#ue-role").value,htx:$("#ue-htx").value.trim(),cids:$$(".cids input:checked").map(x=>x.value),locked:$("#ue-lock").checked,title:u.title||{vi:t("role_"+$("#ue-role").value),en:t("role_"+$("#ue-role").value)}}; if(isNew) doc.id="U"+Store.newId().toUpperCase(); Store.put("users",doc); toast(t("saved")); };
  const rp=$("#ue-reset"); if(rp) rp.onclick=()=>{ const cur=Store.get("users",u.id); const {pinHash,...rest}=cur; Store.put("users",{...rest,pinHash:null}); toast(t("pin_reset_done")); };
}

/* ---------- giới thiệu ---------- */
function dAbout(){
  $("#pane").innerHTML='<div class="card prose stack"><p>'+esc(t("about_p1"))+'</p><h2>'+esc(t("about_modules"))+'</h2><ul>'+t("about_list").split("|").map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul><h2>'+esc(t("about_sources"))+'</h2><ul class="small">'+t("about_src").split("|").map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul><h2>'+esc(t("about_offline"))+'</h2><p class="small">'+esc(t("about_offline_p"))+'</p></div>';
}
