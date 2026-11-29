/* Ứng dụng của hộ trồng cà phê: Hôm nay, Bác sĩ cây, Hỏi đáp, Vườn (lô đất), Kiến thức. */
"use strict";
const LV = () => [t("lv0"),t("lv1"),t("lv2"),t("lv3")];
const TABS=[["today","tab_today",'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>'],["doctor","tab_doctor",'<path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15"/><path d="M5 19 13 11"/>'],["ask","tab_ask",'<path d="M4 5h16v11H9l-5 4z"/>'],["farm","tab_farm",'<path d="M3 20 9 6l4 8 3-4 5 10z"/>'],["lib","tab_lib",'<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>']];
function renderTabs(){ $("#tabs").innerHTML=TABS.map(([k,l,ic])=>'<button role="tab" data-v="'+k+'" aria-selected="'+(A.tab===k)+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">'+ic+'</svg>'+esc(t(l))+'</button>').join(""); $$("#tabs [data-v]").forEach(b=>b.onclick=()=>{ A.tab=b.dataset.v; if(A.tab==="farm"){ A.farmView="list"; A.plotId=null; } renderAll(); $("#views").scrollTop=0; }); }
function renderAll(){
  if(!A.user){ renderLogin(); return; }
  if(!curHH()){ const f=scopedHH()[0]; A.hid=f?f.id:null; }
  renderHeader(); renderTabs();
  $$(".view").forEach(v=>v.classList.toggle("on",v.id==="v-"+A.tab));
  if(A.hid){ ({today:renderToday,doctor:renderDoctor,ask:renderAsk,farm:renderFarm,lib:renderLib})[A.tab](); }
  if(can("dashboard")) renderDash();
}

/* =================== HÔM NAY =================== */
function hhAlerts(h){
  const ps=plotsOf(h.id); if(!ps.length) return {list:[],frost:0,rust:0,cbb:0};
  const fr=ps.map(p=>({p,w:M.frostWorst(p)})).sort((a,b)=>b.w.lvl-a.w.lvl||a.w.t-b.w.t)[0];
  const ru=ps.map(p=>({p,r:M.rust(p)})).sort((a,b)=>b.r.lvl-a.r.lvl)[0];
  const cb=M.cbb(), out=[];
  if(fr.w.lvl>=1){ const p=fr.p, days=M.window7(p.cid); const first=days.map((d,i)=>({d,i,l:M.frostLevel(d,p),t:M.leafT(d,p)})).find(x=>x.l>=Math.min(2,fr.w.lvl))||{d:fr.w.day,i:fr.w.i,t:fr.w.t};
    const when= first.i===0?t("tonight"):first.i===1?t("tomorrow_night"):t("night_of",{d:DOW()[first.d.d.getDay()]+" "+fmtD(first.d.d)});
    out.push({k:"frost",lvl:fr.w.lvl,title:fr.w.lvl>=2?t("frost_title",{when}):t("frost_watch"),body:t("frost_body",{plot:p.name,air:num(M.airMin(first.d,p),1),leaf:num(first.t,1),elev:p.elev})+(p.terrain==="trung"?" "+t("frost_hollow"):""),acts:fr.w.lvl>=2?t("frost_acts").split("|"):t("frost_acts_watch").split("|")}); }
  if(ru.r.lvl>=2) out.push({k:"rust",lvl:ru.r.lvl,title:t("rust_title"),body:t("rust_body",{n:ru.r.fav,plot:ru.p.name,variety:ru.p.variety}),acts:t("rust_acts").split("|")});
  if(cb.lvl>=2) out.push({k:"cbb",lvl:cb.lvl,title:t("cbb_title"),body:t("cbb_body"),acts:t("cbb_acts").split("|")});
  out.sort((a,b)=>b.lvl-a.lvl); return {list:out,frost:fr.w.lvl,rust:ru.r.lvl,cbb:cb.lvl};
}
function renderToday(){
  const h=curHH(), ps=plotsOf(h.id), al=hhAlerts(h), td=M.today(), replay=M.scenario==="jan25";
  const ds=WX.real, a=M.addDays(M.parseISO(ds.start),ds.today);
  const wxPlot = D.plotBy[A.scnPlot] && D.plotBy[A.scnPlot].hid===h.id ? D.plotBy[A.scnPlot] : (ps.map(p=>({p,w:M.frostWorst(p)})).sort((x,y)=>y.w.lvl-x.w.lvl||x.w.t-y.w.t)[0]||{}).p;
  let html='<div class="card stack"><div class="chips" id="scn"><button class="chip" data-s="real" aria-pressed="'+(!replay)+'">'+esc(t("scn_real",{a:fmtD(a),b:fmtD(M.addDays(a,6))}))+'</button><button class="chip" data-s="jan25" aria-pressed="'+replay+'">'+esc(t("scn_jan25"))+'</button></div><div class="tiny muted">'+esc(replay?t("scn_note_jan25"):(typeof ds.note==="number"?t("scn_note_live",{time:new Date(ds.note).toLocaleString(I18N.lang==="en"?"en-GB":"vi-VN")}):t("scn_note_cached")))+'</div></div>';
  html+='<div class="hello"><div class="muted small">'+esc(DOW()[td.getDay()]+", "+fmtDY(td))+(replay?" · "+esc(t("replay")):"")+'</div><h1>'+esc(t("hello",{name:h.owner}))+'</h1><div class="tiny muted">'+esc(cname(h.cid)+" · "+t("n_plots",{n:ps.length})+" · "+num(ps.reduce((s,p)=>s+p.area,0),1)+" ha")+'</div></div>';
  if(replay) html+='<div class="banner">'+esc(t("replay_banner"))+'</div>';
  const b=Store.all("broadcasts").filter(x=>(x.scenario||"real")===M.scenario&&(x.all||(x.cids||[]).includes(h.cid))).sort((x,y)=>y.ts-x.ts)[0];
  if(b) html+='<div class="card alert li"><div class="lvl">'+esc(t("broadcast_from"))+'</div><h3>'+esc(b.title)+'</h3><div class="small pre">'+esc(b.body)+'</div><div class="tiny muted" style="margin-top:6px">'+esc(new Date(b.ts).toLocaleString(I18N.lang==="en"?"en-GB":"vi-VN"))+'</div></div>';
  const ns=myNotifs().slice(0,3);
  if(ns.length) html+='<div class="card stack" id="notif-card"><h2>'+esc(t("notifications"))+'</h2>'+ns.map(n=>{ const read=(n.readBy||[]).includes(h.id); return '<div class="notif'+(read?" read":"")+'"><div class="row" style="justify-content:space-between"><b>'+esc(n.title)+'</b>'+(read?"":'<button class="btn tiny-btn" data-read="'+n.id+'">'+esc(t("mark_read"))+'</button>')+'</div><div class="small pre">'+esc(n.body)+'</div><div class="tiny muted">'+esc(fmtDate(n.ts))+(n.distKm!=null&&n.distByHid&&n.distByHid[h.id]!=null?" · "+t("km_from_you",{km:num(n.distByHid[h.id],1)}):"")+'</div></div>'; }).join("")+'</div>';
  const top=al.list[0];
  html+= top ? '<div class="card alert l'+top.lvl+'"><div class="row" style="justify-content:space-between"><span class="lvl">'+esc(t("risk_level",{l:LV()[top.lvl]}))+'</span><button class="btn ghost tiny-btn" id="speak">'+esc(t("read_aloud"))+'</button></div><h3>'+esc(top.title)+'</h3><div class="small">'+esc(top.body)+'</div><ol class="small">'+top.acts.map(x=>"<li>"+esc(x)+"</li>").join("")+'</ol>'+(al.list.length>1?'<div class="tiny muted">'+esc(t("more_alerts",{n:al.list.length-1,list:al.list.slice(1).map(x=>x.title).join("; ")}))+'</div>':"")+'</div>'
    : '<div class="card alert l0"><div class="lvl">'+esc(t("stable"))+'</div><h3>'+esc(t("no_alert"))+'</h3></div>';
  html+='<div class="risks">'+[["risk_frost",al.frost,"frost"],["risk_rust",al.rust,"rust"],["risk_cbb",al.cbb,"cbb"]].map(([n,l,id])=>'<button class="risk l'+l+'" data-lib="'+id+'"><div class="name">'+esc(t(n))+'</div><div class="val">'+esc(LV()[l])+'</div><div class="meter">'+[0,1,2,3].map(i=>'<i class="'+(i<=l?"f":"")+'"></i>').join("")+'</div></button>').join("")+'</div>';
  if(wxPlot){ html+='<div class="card"><h2>'+esc(t("wx_title"))+'<span class="sub">'+esc(wxPlot.name+" · "+wxPlot.elev+" m")+'</span></h2>'+(ps.length>1?'<div class="chips" style="margin:6px 0">'+ps.map(p=>'<button class="chip" data-wxp="'+p.id+'" aria-pressed="'+(p===wxPlot)+'">'+esc(p.name)+'</button>').join("")+'</div>':"")+'<div class="fc num">'+M.window7(wxPlot.cid).map((d,i)=>{ const l=M.frostLevel(d,wxPlot), hh=Math.min(34,Math.round(d.rain*2.2)); return '<div class="day'+(i===0?" today":"")+' l'+l+'"><div class="dn">'+esc(i===0?t("today_short"):DOW()[d.d.getDay()])+'</div><div class="tiny muted">'+fmtD(d.d)+'</div><div class="tmin">'+Math.round(M.airMin(d,wxPlot))+'°</div><div class="tiny muted">'+Math.round(M.airMax(d,wxPlot))+'°</div><div class="bar"><span style="height:'+hh+'px"></span></div><div class="tiny muted">'+(d.rain>=.5?num(d.rain,0)+"mm":"–")+'</div><div class="dot"></div></div>'; }).join("")+'</div><div class="tiny muted" style="margin-top:6px">'+esc(t("wx_note"))+'</div></div>'; }
  const phi=[]; ps.forEach(p=>(D.logsBy[p.id]||[]).forEach(i=>{ if(i.kind==="pest"&&+i.phi>0&&i.date&&/^\d{4}-/.test(i.date)){ const end=M.addDays(M.parseISO(i.date),+i.phi); if(end>REAL_TODAY) phi.push({p,i,end}); } }));
  if(!replay&&phi.length){ const x=phi.sort((a,b)=>b.end-a.end)[0]; html+='<div class="card alert l2"><div class="lvl">'+esc(t("phi"))+'</div><h3>'+esc(t("phi_title",{plot:x.p.name,d:fmtD(x.end)}))+'</h3><div class="small">'+esc(t("phi_body",{product:x.i.product,d:fmtDate(x.i.date),n:x.i.phi}))+'</div></div>'; }
  const m=td.getMonth(), cal=CAL.find(c=>c.months.includes(m)), done=load("cf3-tasks",{});
  html+='<div class="card"><h2>'+esc(t("tasks_month"))+'<span class="sub">'+esc(t("month_"+m))+'</span></h2>'+L(cal).map((x,i)=>{ const k=m+"-"+i; return '<label class="check'+(done[k]?" done":"")+'" for="tk'+i+'"><input type="checkbox" id="tk'+i+'" data-k="'+k+'"'+(done[k]?" checked":"")+'><span class="small">'+esc(x)+'</span></label>'; }).join("")+'</div>';
  html+=pricesCard(h);
  $("#v-today").innerHTML=html;
  $$("#scn [data-s]").forEach(b=>b.onclick=()=>{ M.setScenario(b.dataset.s); renderAll(); });
  $$("[data-lib]").forEach(b=>b.onclick=()=>openLib(b.dataset.lib));
  $$("[data-wxp]").forEach(b=>b.onclick=()=>{ A.scnPlot=b.dataset.wxp; renderToday(); });
  $$("[data-read]").forEach(b=>b.onclick=()=>{ const n=Store.get("notifications",b.dataset.read); Store.put("notifications",{...n,readBy:[...(n.readBy||[]),h.id]}); });
  $$("#v-today [data-k]").forEach(c=>c.onchange=()=>{ const d=load("cf3-tasks",{}); d[c.dataset.k]=c.checked; saveLS("cf3-tasks",d); c.closest(".check").classList.toggle("done",c.checked); });
  const sp=$("#speak"); if(sp){ if(!("speechSynthesis" in window)) sp.style.display="none"; else sp.onclick=()=>speak(top.title+". "+top.body+" "+top.acts.join(". ")); }
  wirePrices(h);
}
function load(k,d){ try{ return JSON.parse(localStorage.getItem(k)||"null")??d; }catch(e){ return d; } }
function saveLS(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
function speak(text){ const vs=speechSynthesis.getVoices(), want=I18N.lang==="en"?/^en/i:/^vi/i, v=vs.find(x=>want.test(x.lang)); if(!v){ toast(t("no_voice")); return; } speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text); u.voice=v; u.lang=v.lang; u.rate=.95; speechSynthesis.speak(u); }
const median=v=>{ const s=v.slice().sort((a,b)=>a-b); return s.length?s[Math.floor(s.length/2)]:0; };
function priceRows(days=7){ const wk=Date.now()-days*86400000; return Store.all("prices").filter(p=>p.ts>=wk&&+p.gia>0); }
function pricesCard(h){
  const rows=priceRows(), by=groupBy(rows,"loai");
  return '<div class="card"><h2>'+esc(t("prices_title"))+'<span class="sub">'+esc(t("last7"))+'</span></h2><div class="stack" style="margin-top:8px">'+(rows.length?Object.entries(by).map(([k,arr])=>{ const v=arr.map(p=>+p.gia).sort((a,b)=>a-b); return '<div class="row" style="justify-content:space-between"><span><b>'+esc(t("ptype_"+k)||k)+'</b><br><span class="tiny muted">'+esc(t("n_reports",{n:v.length}))+'</span></span><span style="text-align:right"><b class="num" style="font-size:17px">'+num(median(v))+'</b> <span class="tiny muted">'+esc(t("vnd_kg"))+'</span><br><span class="tiny muted num">'+num(v[0])+' – '+num(v[v.length-1])+'</span></span></div>'; }).join(""):'<div class="small muted">'+esc(t("no_prices"))+'</div>')+'</div><form id="price-form" class="row" style="margin-top:10px"><select class="inp" id="p-loai" style="flex:1" aria-label="'+esc(t("type"))+'">'+["Quả tươi","Thóc khô","Nhân xô"].map(x=>'<option value="'+x+'">'+esc(t("ptype_"+x))+'</option>').join("")+'</select><input class="inp num" id="p-gia" type="number" min="1000" max="500000" step="100" placeholder="'+esc(t("price_ph"))+'" style="flex:1" aria-label="'+esc(t("price"))+'"><button class="btn" type="submit">'+esc(t("report_price"))+'</button></form></div>';
}
function wirePrices(h){ const f=$("#price-form"); if(!f) return; f.onsubmit=e=>{ e.preventDefault(); const g=Math.round(+$("#p-gia").value); if(!(g>=1000&&g<=500000)){ toast(t("price_rule")); return; } Store.put("prices",{loai:$("#p-loai").value,gia:g,cid:h.cid,xa:cname(h.cid),ts:Date.now(),by:A.user.id}); toast(t("thanks_price")); }; }

/* =================== BÁC SĨ CÂY =================== */
let DOC={blob:null,url:""};
function renderDoctor(){
  const h=curHH(), ps=plotsOf(h.id);
  $("#v-doctor").innerHTML='<div class="card stack"><h2>'+esc(t("doc_title"))+'</h2><label class="drop" for="photo">'+(DOC.url?'<img alt="" src="'+DOC.url+'"><span class="tiny muted">'+esc(t("change_photo"))+'</span>':'<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><b>'+esc(t("take_photo"))+'</b><span class="tiny muted">'+esc(t("photo_tip"))+'</span>')+'</label><input type="file" id="photo" accept="image/*" capture="environment" hidden><label class="f" for="doc-plot">'+esc(t("plot"))+'<select class="inp" id="doc-plot">'+ps.map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join("")+'</select></label><label class="f" for="doc-note">'+esc(t("describe_more"))+'<input class="inp" id="doc-note"></label><button class="btn primary" id="diag" '+(DOC.blob?"":"disabled")+'>'+esc(t("diagnose"))+'</button><div class="small muted" id="diag-st">'+esc(AI_URL?"":t("ai_not_connected"))+'</div></div><div class="card result" id="diag-res" style="display:none"></div><div class="card stack"><h2>'+esc(t("sym_title"))+'</h2><div class="small muted">'+esc(t("sym_hint"))+'</div><div id="syms">'+SYMS.map((s,i)=>'<label class="sym" for="sy'+i+'"><input type="checkbox" id="sy'+i+'" data-i="'+i+'"> '+esc(L(s[0]))+'</label>').join("")+'</div><div id="sym-out"></div></div>';
  $("#photo").onchange=async e=>{ const f=e.target.files[0]; if(!f) return; try{ DOC.blob=await shrink(f,1280,.85); DOC.url=URL.createObjectURL(DOC.blob); renderDoctor(); }catch(err){ toast(t("bad_image")); } };
  $("#diag").onclick=async()=>{ const p=D.plotBy[$("#doc-plot").value]; $("#diag-st").innerHTML='<span class="spin"></span> '+esc(t("analyzing"));
    try{ const r=await aiJSON(diagPrompt(p,$("#doc-note").value),[DOC.blob]); showDiag(r,p); $("#diag-st").textContent=""; }catch(err){ $("#diag-st").textContent=aiErr(err); } };
  $("#syms").onchange=()=>{ const sc={}; $$("#syms input:checked").forEach(c=>{ const w=SYMS[+c.dataset.i][1]; for(const k in w) sc[k]=(sc[k]||0)+w[k]; }); const top=Object.entries(sc).sort((a,b)=>b[1]-a[1]).slice(0,2); $("#sym-out").innerHTML=top.map(([k,v])=>{ const x=LIB.find(l=>l.id===k); return '<div class="row" style="justify-content:space-between;margin-top:6px"><span>'+esc(L(x.name))+' <span class="tiny muted">('+esc(v>=3?t("match_high"):t("match_low"))+')</span></span><button class="btn" data-open="'+k+'">'+esc(t("see_treatment"))+'</button></div>'; }).join(""); $$("[data-open]").forEach(b=>b.onclick=()=>openLib(b.dataset.open)); };
}
const SYMS=[[{vi:"Bột vàng cam ở mặt dưới lá",en:"Orange powder under leaves"},{rust:3}],[{vi:"Lá non, ngọn cháy đen sau đêm rét",en:"Young leaves blackened after a cold night"},{frost:3}],[{vi:"Lỗ nhỏ ở núm quả",en:"Small hole at cherry tip"},{cbb:3}],[{vi:"Quả non rụng nhiều",en:"Many young cherries dropping"},{cbb:1,anthrac:1}],[{vi:"Đám bông trắng ở chùm quả",en:"White cottony masses on clusters"},{mealy:3}],[{vi:"Kiến bò nhiều trên cây",en:"Many ants on the tree"},{mealy:1}],[{vi:"Quả thâm đen, cành khô từ ngọn",en:"Black cherries, dieback from tips"},{anthrac:3}],[{vi:"Thân cành có lỗ đục, mùn gỗ",en:"Bore holes with sawdust"},{borer:3}],[{vi:"Cây héo dù đất ẩm",en:"Wilting despite moist soil"},{borer:2}],[{vi:"Lá vàng đều cả cây",en:"Uniform yellowing"},{nutri:2}],[{vi:"Rụng lá nhiều",en:"Heavy leaf drop"},{rust:1,nutri:1}]];
const DIAG_SCHEMA='{"is_coffee":true,"problem":"","scientific":"","confidence":"high|medium|low","severity":"mild|moderate|severe","signs":["..."],"cause":"","act_now":["..."],"prevent":["..."],"need_expert":false,"reason":"","questions":["..."],"alternatives":["..."],"spread_risk":"low|medium|high"}';
function diagPrompt(p,note,extra=""){ return "Bạn là chuyên gia bảo vệ thực vật cho cà phê chè (Arabica) vùng Tây Bắc Việt Nam. Phân tích ảnh hiện trường.\n"+aiCtx(p)+"\nMô tả của người báo: "+(note||"(không có)")+extra+"\nQuy tắc: câu ngắn, dễ hiểu. Ưu tiên quản lý dịch hại tổng hợp. Nếu cần thuốc hoá học chỉ nêu nhóm hoạt chất trong Danh mục thuốc BVTV được phép sử dụng tại Việt Nam, nhắc theo nhãn và thời gian cách ly, không nêu liều. Ảnh không rõ thì để confidence thấp và đặt câu hỏi thêm. need_expert=true khi tin cậy thấp, bệnh nặng hoặc có nguy cơ lây sang vườn khác. Mỗi danh sách tối đa 4 ý. "+ANSWER_LANG()+" Chỉ trả về JSON: "+DIAG_SCHEMA; }
function aiErr(e){ return e&&e.code==="no_ai"?t("ai_not_connected"):e&&e.code==="offline"?t("ai_offline"):e&&e.code==="rate_limited"?t("ai_busy"):t("ai_failed"); }
function diagHTML(r){
  if(!r) return ""; if(r.is_coffee===false) return '<h3>'+esc(t("not_coffee"))+'</h3>';
  const li=a=>(Array.isArray(a)?a:[]).slice(0,5).map(x=>"<li>"+esc(x)+"</li>").join(""), sec=(k,h)=>h?'<h4>'+esc(t(k))+'</h4>'+h:"";
  return '<div class="row" style="justify-content:space-between"><span class="tag">'+esc(t("ai_prelim"))+'</span><span class="conf c-'+esc(r.confidence)+'">'+esc(t("confidence")+": "+(t("conf_"+r.confidence)||r.confidence))+'</span></div><h3>'+esc(r.problem||"")+'</h3>'+(r.scientific?'<div class="small muted"><i>'+esc(r.scientific)+'</i></div>':"")+sec("signs",li(r.signs)?'<ul class="small">'+li(r.signs)+'</ul>':"")+sec("cause",r.cause?'<div class="small">'+esc(r.cause)+'</div>':"")+sec("act_now",li(r.act_now)?'<ul class="small">'+li(r.act_now)+'</ul>':"")+sec("prevent",li(r.prevent)?'<ul class="small">'+li(r.prevent)+'</ul>':"")+sec("questions",li(r.questions)?'<ul class="small">'+li(r.questions)+'</ul>':"");
}
function showDiag(r,p){ const el=$("#diag-res"); el.style.display=""; el.innerHTML=diagHTML(r)+'<div class="row" style="margin-top:10px"><button class="btn'+(r.need_expert?" primary":"")+'" id="to-report">'+esc(t("send_as_report"))+'</button>'+(r.need_expert?'<span class="tiny" style="color:var(--high)">'+esc(r.reason||"")+'</span>':"")+'</div>';
  $("#to-report").onclick=()=>{ A.tab="farm"; A.farmView="report"; A.prefill={plotId:p.id,text:$("#doc-note").value,blobs:[DOC.blob],ai:r}; renderAll(); }; }

/* =================== HỎI ĐÁP =================== */
let CHAT=[], chatBusy=false;
function renderAsk(){
  const qs=Store.all("questions").sort((a,b)=>b.ts-a.ts), h=curHH();
  $("#v-ask").innerHTML='<div class="card stack"><h2>'+esc(t("assistant"))+'<span class="sub">'+esc(t("instant"))+'</span></h2><div class="msgs" id="msgs">'+(CHAT.length?CHAT.map(m=>'<div class="msg '+(m.role==="user"?"u":"a")+'">'+esc(m.content)+'</div>').join(""):'<div class="msg a">'+esc(t("assistant_hello",{name:h.owner}))+'</div>')+'</div><div class="chips" id="sugg">'+t("sugg").split("|").map(s=>'<button class="chip">'+esc(s)+'</button>').join("")+'</div><form class="composer" id="chat-form"><input class="inp" id="chat-in" placeholder="'+esc(t("ask_ph"))+'" autocomplete="off"><button class="btn primary" id="chat-send">'+esc(t("send"))+'</button></form><div class="tiny muted">'+esc(AI_URL?"":t("ai_not_connected"))+'</div></div>'+
  '<div class="card stack"><h2>'+esc(t("ask_officer"))+'<span class="sub">'+esc(t("n_questions",{n:qs.length}))+'</span></h2><form id="q-form" class="stack"><textarea class="inp" id="q-text" placeholder="'+esc(t("q_ph"))+'"></textarea><button class="btn" type="submit">'+esc(t("send_question"))+'</button></form><div class="stack">'+qs.slice(0,30).map(qHTML).join("")+'</div></div>';
  $("#chat-form").onsubmit=e=>{ e.preventDefault(); const v=$("#chat-in").value; $("#chat-in").value=""; ask(v); };
  $$("#sugg .chip").forEach(b=>b.onclick=()=>ask(b.textContent));
  $("#q-form").onsubmit=e=>{ e.preventDefault(); const v=$("#q-text").value.trim(); if(v.length<8){ toast(t("q_short")); return; } Store.put("questions",{text:v,cid:h.cid,hid:h.id,xa:cname(h.cid),ts:Date.now(),by:A.user.id,answers:[]}); toast(t("q_sent")); };
  wireAnswers("#v-ask");
}
function qHTML(q){ const ans=q.answers||[]; return '<div class="q"><div class="meta">'+esc((q.xa||cname(q.cid))+(q.elev?" · "+q.elev+" m":"")+(q.variety?" · "+q.variety:"")+" · "+fmtDate(q.ts))+'</div><div>'+esc(q.text)+'</div>'+(q.ai?'<div class="tiny muted">'+esc(t("ai_thinks")+": "+q.ai)+'</div>':"")+ans.map(a=>'<div class="ans"><b>'+esc(a.expert?(a.name||t("officer")):t("farmer_peer"))+':</b> '+esc(a.text)+'</div>').join("")+'<form class="composer" data-q="'+esc(q.id)+'" style="margin-top:6px"><input class="inp" placeholder="'+esc(can("answer")?t("answer_as_officer"):t("share_experience"))+'" aria-label="'+esc(t("answer"))+'"><button class="btn">'+esc(t("answer"))+'</button></form></div>'; }
function wireAnswers(root){ $$(root+" form[data-q]").forEach(f=>f.onsubmit=e=>{ e.preventDefault(); const v=f.querySelector("input").value.trim(); if(!v) return; const q=Store.get("questions",f.dataset.q); Store.put("questions",{...q,answers:[...(q.answers||[]),{text:v,expert:can("answer"),name:can("answer")?A.user.name:"",by:A.user.id,ts:Date.now()}]}); }); }
async function ask(text){
  if(!text.trim()||chatBusy) return; chatBusy=true; const h=curHH(), p=plotsOf(h.id)[0];
  CHAT.push({role:"user",content:text.trim()}); CHAT.push({role:"assistant",content:"…"}); renderAsk();
  const sys="Bạn là trợ lý khuyến nông cho người trồng cà phê chè ở Tây Bắc Việt Nam. Câu ngắn, dễ hiểu với bà con dân tộc thiểu số; không dùng markdown; tối đa 150 từ; các bước đánh số. Thuốc BVTV chỉ nêu nhóm hoạt chất trong Danh mục được phép, nhắc nhãn và thời gian cách ly, không nêu liều. Không chắc thì khuyên gửi câu hỏi cho cán bộ. "+ANSWER_LANG()+"\n"+(p?aiCtx(p):"");
  const msgs=CHAT.slice(0,-1).map((m,i)=>({role:m.role,content:i===0?sys+"\n\n"+m.content:m.content}));
  try{ CHAT[CHAT.length-1].content=await aiCall(msgs); }catch(e){ CHAT[CHAT.length-1].content=aiErr(e); }
  chatBusy=false; if(A.tab==="ask") renderAsk();
}

/* =================== VƯỜN =================== */
function renderFarm(){ ({list:farmList, plot:plotView, report:reportForm})[A.farmView](); }
function eudrGaps(p,h){ const g=[]; if(!p.coords||!p.coords.length) g.push("gap_coords"); else if(p.area>4&&p.coords.length<3) g.push("gap_polygon"); if(!p.landPre2020) g.push("gap_land"); if(p.forest==="nghi") g.push("gap_forest"); if(!String(p.msvt||h.msvt||"").trim()) g.push("gap_msvt"); return g; }
function scorePill(sc){ if(sc==null) return '<span class="pill l1">'+esc(t("no_test"))+'</span>'; const l=sc>=70?0:sc>=50?1:sc>=35?2:3; return '<span class="pill l'+l+'">'+sc+'/100</span>'; }
function farmList(){
  const h=curHH(), ps=plotsOf(h.id), edit=canEditHH(h);
  const gapsAll=ps.map(p=>eudrGaps(p,h)), ready=gapsAll.filter(g=>!g.length).length;
  const fcTot=ps.reduce((s,p)=>s+(D.fc[p.id]?D.fc[p.id].kg:0),0);
  const reps=Store.all("reports").filter(r=>r.hid===h.id).sort((a,b)=>b.ts-a.ts);
  let html='<div class="card stack"><div class="row" style="justify-content:space-between"><div><h2 style="font-size:17px">'+esc(h.owner)+'</h2><div class="tiny muted">'+esc(h.ban+", "+cname(h.cid))+'</div></div><span class="tag">'+esc(h.id)+'</span></div><div class="kv small"><span>'+esc(t("coop"))+'</span><b>'+esc(h.htx||t("none"))+'</b><span>'+esc(t("cert"))+'</span><b>'+esc(h.cert||t("none"))+'</b><span>'+esc(t("msvt"))+'</span><b>'+esc(h.msvt||t("none"))+'</b><span>'+esc(t("forecast_season"))+'</span><b class="num">'+num(fcTot/1000,1)+' '+esc(t("t_cherry"))+'</b><span>'+esc(t("eudr_ready"))+'</span><b>'+ready+'/'+ps.length+' '+esc(t("plots_word"))+'</b></div><div class="qr" id="qr"></div></div>';
  html+='<button class="btn warn big-btn" id="new-report">'+ALERT_IC+' '+esc(t("report_anomaly"))+'</button>';
  if(reps.length) html+='<div class="card stack"><h2>'+esc(t("my_reports"))+'</h2>'+reps.slice(0,5).map(r=>repRow(r)).join("")+'</div>';
  html+='<div class="stack">'+ps.map(p=>{ const fc=D.fc[p.id], g=gapsAll[ps.indexOf(p)], fw=M.frostWorst(p); return '<button class="card plotcard" data-plot="'+p.id+'"><div class="row" style="justify-content:space-between"><b>'+esc(p.name)+'</b>'+scorePill(D.soilSc[p.id])+'</div><div class="tiny muted">'+esc(num(p.area,1)+" ha · "+p.elev+" m · "+terrainName(p.terrain)+" · "+p.variety+" "+p.planted)+'</div><div class="mini"><span>'+esc(t("yield_fc"))+': <b class="num">'+(fc?num(fc.tpha,1):"–")+'</b> '+esc(t("t_ha"))+'</span><span>'+esc(t("eudr"))+': <b style="color:var('+(g.length?"--warn":"--ok")+')">'+esc(g.length?t("gaps_n",{n:g.length}):t("ok"))+'</b></span><span>'+esc(t("risk_frost"))+': <b class="lvtxt l'+fw.lvl+'">'+esc(LV()[fw.lvl])+'</b></span></div></button>'; }).join("")+'</div>';
  if(edit) html+='<button class="btn" id="add-plot">'+esc(t("add_plot"))+'</button>';
  $("#v-farm").innerHTML=html;
  $$("[data-plot]").forEach(b=>b.onclick=()=>{ A.plotId=b.dataset.plot; A.farmView="plot"; A.plotTab="overview"; renderFarm(); $("#views").scrollTop=0; });
  $("#new-report").onclick=()=>{ A.farmView="report"; A.prefill=null; renderFarm(); };
  $$("[data-rep]").forEach(b=>b.onclick=()=>openReport(b.dataset.rep));
  const ap=$("#add-plot"); if(ap) ap.onclick=()=>{ const id=h.id+"-L"+(ps.length+1)+"x"+Date.now().toString(36).slice(-3); Store.put("plots",{id,hid:h.id,cid:h.cid,name:t("new_plot"),elev:CBY[h.cid].gridElev,terrain:"doc",variety:"Catimor",planted:2026,area:0.5,landPre2020:true,forest:"ok",geomType:"none",coords:[],lat:h.lat,lng:h.lng,slope:10,trees:2200,shade:false,msvt:h.msvt}); A.plotId=id; A.farmView="plot"; A.plotTab="overview"; };
  renderQR(h,ps);
}
const ALERT_IC='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/></svg>';
function repStatus(r){ return '<span class="tag st-'+r.status+'">'+esc(t("st_"+r.status))+'</span>'; }
function repRow(r){ const p=D.plotBy[r.plotId]; return '<button class="reprow" data-rep="'+r.id+'"><span><b>'+esc(t("rtype_"+r.type))+'</b> · '+esc(p?p.name:"")+'<br><span class="tiny muted">'+esc(fmtDate(r.ts)+" · "+(r.text||"").slice(0,70))+'</span></span>'+repStatus(r)+'</button>'; }
function renderQR(h,ps){
  const box=$("#qr"); if(!box) return; if(typeof qrcode!=="function"){ box.innerHTML=""; return; }
  const plain=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").replace(/[|]/g,"/");
  const payload=["CFTB",h.id,"MSVT:"+plain(h.msvt||"-"),"Ho:"+plain(h.owner),"Xa:"+plain(CBY[h.cid].name),"Lo:"+ps.map(p=>p.id.split("-").pop()+"@"+(p.coords[0]?p.coords[0][0].toFixed(5)+","+p.coords[0][1].toFixed(5):"-")+"/"+p.area+"ha").join(";")].join("|");
  try{ const q=qrcode(0,"M"); q.addData(payload); q.make(); box.innerHTML='<img alt="QR" src="'+q.createDataURL(3,2)+'"><div class="tiny muted">'+esc(t("qr_note"))+'</div>'; }catch(e){ box.innerHTML=""; }
}

/* ---------- chi tiết lô ---------- */
const PTABS=["overview","soil","inputs","yield","eudr"];
function plotView(){
  const p=D.plotBy[A.plotId]; if(!p){ A.farmView="list"; return farmList(); }
  const h=D.hhBy[p.hid];
  let html='<div class="row"><button class="btn ghost" id="back">← '+esc(t("back"))+'</button><h2 style="font-size:17px;margin-left:4px">'+esc(p.name)+'</h2><span class="tiny muted" style="margin-left:auto">'+esc(p.id)+'</span></div><div class="seg wide">'+PTABS.map(k=>'<button data-pt="'+k+'" aria-pressed="'+(A.plotTab===k)+'">'+esc(t("pt_"+k))+'</button>').join("")+'</div><div id="ptab"></div>';
  $("#v-farm").innerHTML=html;
  $("#back").onclick=()=>{ A.farmView="list"; A.plotId=null; renderFarm(); };
  $$("[data-pt]").forEach(b=>b.onclick=()=>{ A.plotTab=b.dataset.pt; plotView(); });
  ({overview:ptOverview,soil:ptSoil,inputs:ptInputs,yield:ptYield,eudr:ptEudr})[A.plotTab](p,h);
}
function plotCtx(p){ const test=D.latestSoil[p.id], fc=D.fc[p.id], applied=M.nutrientsApplied(D.logsBy[p.id]||[],CUR_YEAR), org=applied.organic>0; return {test,fc,applied,plan:M.carePlan(p,test,fc,applied,org)}; }
function actText(a,p){ return t("act_"+a.k,{kg:num(a.kg||0)}); }
function ptOverview(p,h){
  const {test,fc,plan}=plotCtx(p), fw=M.frostWorst(p), ru=M.rust(p), edit=canEditHH(h);
  let html='<div class="card stack"><div class="kv small"><span>'+esc(t("area"))+'</span><b>'+num(p.area,2)+' ha · '+num(p.trees)+' '+esc(t("trees"))+'</b><span>'+esc(t("variety"))+'</span><b>'+esc(p.variety)+' · '+esc(t("planted"))+' '+p.planted+'</b><span>'+esc(t("terrain"))+'</span><b>'+esc(p.elev+" m · "+terrainName(p.terrain)+" · "+t("slope")+" "+p.slope+"°")+'</b><span>'+esc(t("shade"))+'</span><b>'+esc(p.shade?t("yes"):t("no"))+'</b><span>'+esc(t("soil_type"))+'</span><b>'+esc(p.soilType||"–")+'</b></div></div>';
  html+='<div class="tiles2"><div class="tile"><div class="k">'+esc(t("soil_health"))+'</div><div class="v">'+(D.soilSc[p.id]==null?"–":D.soilSc[p.id]+"/100")+'</div><div class="s">'+esc(test?t("tested_on",{d:fmtDate(test.date)}):t("no_test"))+'</div></div><div class="tile"><div class="k">'+esc(t("yield_fc"))+'</div><div class="v num">'+(fc?num(fc.tpha,1):"–")+'</div><div class="s">'+esc(t("t_ha")+" · "+(fc?num(fc.kg/1000,2)+" "+t("t_cherry"):""))+'</div></div><div class="tile l'+fw.lvl+'"><div class="k">'+esc(t("risk_frost"))+'</div><div class="v">'+esc(LV()[fw.lvl])+'</div><div class="s">'+esc(t("leaf_min",{t:num(fw.t,1)}))+'</div></div><div class="tile l'+ru.lvl+'"><div class="k">'+esc(t("risk_rust"))+'</div><div class="v">'+esc(LV()[ru.lvl])+'</div></div></div>';
  html+='<div class="card stack"><h2>'+esc(t("care_plan"))+'<span class="sub">'+esc(t("personalized"))+'</span></h2>'+plan.acts.map(a=>'<div class="ck"><span class="m p'+a.pri+'">'+a.pri+'</span><span class="small">'+esc(actText(a,p))+'</span></div>').join("")+'<div class="ck"><span class="m p2">N</span><span class="small">'+esc(t("fert_plan_line",{npk:num(plan.products.npk),ure:num(plan.products.ure),kcl:num(plan.products.kcl)}))+'</span></div><button class="btn ghost" data-goto="inputs">'+esc(t("see_inputs"))+'</button></div>';
  if(edit) html+=plotEditForm(p);
  $("#ptab").innerHTML=html; wirePlotEdit(p);
  $$("[data-goto]").forEach(b=>b.onclick=()=>{ A.plotTab=b.dataset.goto; plotView(); });
}
function plotEditForm(p){ const f=(id,label,inp)=>'<label class="f" for="'+id+'">'+esc(t(label))+inp+'</label>';
  return '<details class="card"><summary><b>'+esc(t("edit_plot"))+'</b></summary><form id="plot-form" class="stack" style="margin-top:8px"><div class="grid2">'+
  f("pf-name","plot_name",'<input class="inp" id="pf-name" value="'+esc(p.name)+'">')+f("pf-area","area_ha",'<input class="inp num" id="pf-area" type="number" step="0.01" min="0" value="'+p.area+'">')+
  f("pf-elev","elev_m",'<input class="inp num" id="pf-elev" type="number" step="10" value="'+p.elev+'">')+f("pf-terrain","terrain",'<select class="inp" id="pf-terrain">'+["doc","trung","dinh"].map(k=>'<option value="'+k+'"'+(p.terrain===k?" selected":"")+'>'+esc(terrainName(k))+'</option>').join("")+'</select>')+
  f("pf-variety","variety",'<select class="inp" id="pf-variety">'+Object.keys(YIELD_REF.variety).map(v=>'<option'+(p.variety===v?" selected":"")+'>'+esc(v)+'</option>').join("")+'</select>')+f("pf-planted","planted",'<input class="inp num" id="pf-planted" type="number" value="'+p.planted+'">')+
  f("pf-slope","slope_deg",'<input class="inp num" id="pf-slope" type="number" value="'+p.slope+'">')+f("pf-trees","trees",'<input class="inp num" id="pf-trees" type="number" value="'+p.trees+'">')+
  '</div><label class="sym" for="pf-shade"><input type="checkbox" id="pf-shade"'+(p.shade?" checked":"")+'> '+esc(t("has_shade"))+'</label><button class="btn primary" type="submit">'+esc(t("save"))+'</button></form></details>'; }
function wirePlotEdit(p){ const f=$("#plot-form"); if(!f) return; f.onsubmit=e=>{ e.preventDefault(); Store.put("plots",{...p,name:$("#pf-name").value.trim()||p.name,area:+$("#pf-area").value||p.area,elev:+$("#pf-elev").value||p.elev,terrain:$("#pf-terrain").value,variety:$("#pf-variety").value,planted:+$("#pf-planted").value||p.planted,slope:+$("#pf-slope").value||0,trees:+$("#pf-trees").value||0,shade:$("#pf-shade").checked}); toast(t("saved")); }; }
function soilRow(k,v){ const b=M.band(k,v), cls={very_low:"l3",low:"l2",medium:"l1",good:"l0",high:"l1",very_high:"l2"}[b]||""; return '<tr><td>'+esc(t("soil_"+k))+'</td><td class="num"><b>'+(v==null?"–":num(v,k==="pH"?1:1))+'</b> '+esc(SOIL_SCALE[k].unit)+'</td><td><span class="pill '+cls+'">'+esc(b?t("band_"+b):"–")+'</span></td><td class="tiny muted">'+esc(SOIL_SCALE[k].target.join("–")+" "+SOIL_SCALE[k].unit)+'</td></tr>'; }
function ptSoil(p,h){
  const tests=(D.soilBy[p.id]||[]).slice().reverse(), last=tests[0], prev=tests[1], edit=canEditHH(h)||can("review");
  let html='<div class="card stack"><h2>'+esc(t("soil_profile"))+'<span class="sub">'+scorePill(D.soilSc[p.id])+'</span></h2>';
  if(last){ html+='<div class="tiny muted">'+esc(t("tested_on",{d:fmtDate(last.date)})+" · "+(last.lab||"")+" · "+(last.texture||""))+'</div><div class="tbl"><table class="soil"><thead><tr><th>'+esc(t("indicator"))+'</th><th>'+esc(t("value"))+'</th><th>'+esc(t("rating"))+'</th><th>'+esc(t("target"))+'</th></tr></thead><tbody>'+["pH","om","p2o5","k2o"].map(k=>soilRow(k,last[k])).join("")+'</tbody></table></div>';
    if(prev) html+='<div class="small">'+esc(t("trend_since",{d:fmtDate(prev.date)}))+' '+["pH","om","p2o5","k2o"].map(k=>{ const d=last[k]-prev[k]; return esc(t("soil_"+k))+' <b class="num" style="color:var('+(d>=0?"--ok":"--warn")+')">'+(d>=0?"+":"")+num(d,1)+'</b>'; }).join(" · ")+'</div>';
  } else html+='<div class="small muted">'+esc(t("no_test_long"))+'</div>';
  html+='</div>';
  if(tests.length>1) html+='<div class="card"><h2>'+esc(t("soil_history"))+'</h2><div class="tbl"><table class="num"><thead><tr><th>'+esc(t("date"))+'</th><th>pH</th><th>OM %</th><th>P₂O₅</th><th>K₂O</th></tr></thead><tbody>'+tests.map(x=>'<tr><td>'+fmtDate(x.date)+'</td><td>'+num(x.pH,1)+'</td><td>'+num(x.om,1)+'</td><td>'+num(x.p2o5,1)+'</td><td>'+num(x.k2o,1)+'</td></tr>').join("")+'</tbody></table></div></div>';
  if(edit) html+='<details class="card"><summary><b>'+esc(t("add_soil_test"))+'</b></summary><form id="soil-form" class="stack" style="margin-top:8px"><div class="grid2"><label class="f" for="sf-date">'+esc(t("date"))+'<input class="inp" type="date" id="sf-date" value="'+iso(REAL_TODAY)+'"></label><label class="f" for="sf-ph">pH (KCl)<input class="inp num" id="sf-ph" type="number" step="0.1" min="3" max="9"></label><label class="f" for="sf-om">'+esc(t("soil_om"))+' (%)<input class="inp num" id="sf-om" type="number" step="0.1" min="0"></label><label class="f" for="sf-p">P₂O₅ (mg/100g)<input class="inp num" id="sf-p" type="number" step="0.1" min="0"></label><label class="f" for="sf-k">K₂O (mg/100g)<input class="inp num" id="sf-k" type="number" step="0.1" min="0"></label><label class="f" for="sf-lab">'+esc(t("lab"))+'<input class="inp" id="sf-lab"></label></div><button class="btn primary" type="submit">'+esc(t("save"))+'</button></form></details>';
  html+='<div class="card small muted">'+esc(L(ARTICLES[0].body))+'</div>';
  $("#ptab").innerHTML=html;
  const f=$("#soil-form"); if(f) f.onsubmit=e=>{ e.preventDefault(); const v=id=>{ const x=$(id).value; return x===""?null:+x; }; if(v("#sf-ph")==null){ toast(t("need_ph")); return; } Store.put("soil",{plotId:p.id,date:$("#sf-date").value||iso(REAL_TODAY),pH:v("#sf-ph"),om:v("#sf-om"),p2o5:v("#sf-p"),k2o:v("#sf-k"),lab:$("#sf-lab").value.trim(),by:A.user.id}); toast(t("saved")); };
}
const KINDS=["fert","pest","harvest","prune","weed","other"];
function ptInputs(p,h){
  const {plan,applied}=plotCtx(p), logs=D.logsBy[p.id]||[], edit=canEditHH(h);
  const bar=(k)=>{ const need=plan.need[k], got=applied[k], pct=need?Math.min(1.5,got/need):0, cls=pct<.7?"l2":pct>1.25?"l1":"l0"; return '<div class="nbar"><span>'+k.replace("2O5","₂O₅").replace("2O","₂O")+'</span><div class="track"><i class="'+cls+'" style="width:'+Math.min(100,pct/1.5*100)+'%"></i><b style="left:'+(100/1.5)+'%"></b></div><span class="num tiny">'+num(got)+' / '+num(need)+' kg</span></div>'; };
  let html='<div class="card stack"><h2>'+esc(t("nutrient_vs_plan"))+'<span class="sub">'+esc(t("season")+" "+CUR_YEAR)+'</span></h2>'+["N","P2O5","K2O"].map(bar).join("")+'<div class="small">'+esc(t("fert_plan_line",{npk:num(plan.products.npk),ure:num(plan.products.ure),kcl:num(plan.products.kcl)}))+'</div><div class="small">'+esc(t("split_plan"))+'</div><div class="tiny muted">'+esc(t("cost_season",{c:num(applied.cost)}))+'</div></div>';
  const flagged=logs.map(i=>({i,c:M.checkInput(i)})).filter(x=>x.c);
  if(flagged.length) html+='<div class="card alert l3"><div class="lvl">'+esc(t("banned_title"))+'</div>'+flagged.map(x=>'<div class="small"><b>'+esc(x.i.product)+'</b> ('+esc(x.i.ai)+') · '+esc(fmtDate(x.i.date))+' — '+esc(L(x.c.note))+'</div>').join("")+'</div>';
  html+='<div class="card stack"><h2>'+esc(t("plot_log"))+'<span class="sub">'+esc(t("n_entries",{n:logs.length}))+'</span></h2>';
  if(edit) html+='<details><summary class="btn">'+esc(t("add_entry"))+'</summary><form id="in-form" class="stack" style="margin-top:8px"><div class="grid2"><label class="f" for="if-date">'+esc(t("date"))+'<input class="inp" type="date" id="if-date" value="'+iso(REAL_TODAY)+'"></label><label class="f" for="if-kind">'+esc(t("work"))+'<select class="inp" id="if-kind">'+KINDS.map(k=>'<option value="'+k+'">'+esc(t("kind_"+k))+'</option>').join("")+'</select></label><label class="f" for="if-product">'+esc(t("product"))+'<select class="inp" id="if-fp">'+FERT_PRODUCTS.map(f=>'<option value="'+f.id+'">'+esc(L(f.name))+'</option>').join("")+'</select><input class="inp" id="if-product" style="display:none"></label><label class="f" for="if-ai" id="if-ai-w" style="display:none">'+esc(t("active_ingredient"))+'<input class="inp" id="if-ai" placeholder="vd hexaconazole"></label><label class="f" for="if-amount">'+esc(t("amount"))+'<input class="inp num" id="if-amount" type="number" step="0.1" min="0"></label><label class="f" for="if-unit">'+esc(t("unit"))+'<select class="inp" id="if-unit"><option>kg</option><option>lít</option><option>'+esc(t("bags"))+'</option></select></label><label class="f" for="if-cost">'+esc(t("cost_vnd"))+'<input class="inp num" id="if-cost" type="number" step="1000" min="0"></label><label class="f" for="if-phi" id="if-phi-w" style="display:none">'+esc(t("phi_days"))+'<input class="inp num" id="if-phi" type="number" min="0" max="90"></label></div><div class="small" id="if-warn" style="color:var(--crit)"></div><button class="btn primary" type="submit">'+esc(t("save"))+'</button></form></details>';
  html+='<div class="diary">'+logs.slice(0,60).map(i=>{ const c=M.checkInput(i), pr=FERT_PRODUCTS.find(f=>f.id===i.product); return '<div class="dr"><span class="num muted">'+esc(fmtDate(i.date))+'</span><span><b>'+esc(t("kind_"+i.kind))+'</b> · '+esc(pr?L(pr.name):i.product)+(i.ai?' <span class="muted">('+esc(i.ai)+')</span>':"")+(i.amount?' · <span class="num">'+num(i.amount,1)+" "+esc(i.unit||"")+'</span>':"")+(i.cost?' · <span class="num muted">'+num(i.cost)+'đ</span>':"")+(i.phi?' <span class="tag">'+esc(t("phi_n",{n:i.phi}))+'</span>':"")+(c?' <span class="tag '+(c.level==="banned"?"crit":"warn")+'">'+esc(c.level==="banned"?t("banned"):t("phaseout"))+'</span>':"")+'</span></div>'; }).join("")+'</div></div>';
  $("#ptab").innerHTML=html;
  const f=$("#in-form"); if(!f) return;
  const sync=()=>{ const k=$("#if-kind").value; $("#if-fp").style.display=k==="fert"?"":"none"; $("#if-product").style.display=k==="fert"?"none":""; $("#if-ai-w").style.display=k==="pest"?"":"none"; $("#if-phi-w").style.display=k==="pest"?"":"none"; $("#if-unit").value=k==="pest"?"lít":"kg"; };
  $("#if-kind").onchange=sync; sync();
  $("#if-ai").oninput=()=>{ const c=M.checkInput({ai:$("#if-ai").value}); $("#if-warn").textContent=c?(c.level==="banned"?t("banned_warn"):t("phaseout_warn"))+": "+L(c.note):""; };
  f.onsubmit=e=>{ e.preventDefault(); const k=$("#if-kind").value, amt=+$("#if-amount").value||0; const doc={plotId:p.id,date:$("#if-date").value||iso(REAL_TODAY),kind:k,product:k==="fert"?$("#if-fp").value:($("#if-product").value.trim()||t("kind_"+k)),amount:amt,unit:$("#if-unit").value,cost:+$("#if-cost").value||0,by:A.user.id};
    if(k==="pest"){ doc.ai=$("#if-ai").value.trim(); doc.phi=+$("#if-phi").value||0; }
    Store.put("inputs",doc);
    if(k==="harvest"&&amt>0){ const cur=(D.harvBy[p.id]||[]).find(x=>x.season===CUR_SEASON); Store.put("harvests",{...(cur||{}),id:cur?cur.id:p.id+"-H"+CUR_SEASON.replace("/",""),plotId:p.id,season:CUR_SEASON,kg:(cur?cur.kg:0)+amt,partial:true}); }
    toast(t("saved")); };
}
function ptYield(p,h){
  const fc=D.fc[p.id], hs=(D.harvBy[p.id]||[]).slice().sort((a,b)=>String(a.season||"").localeCompare(String(b.season||""))), edit=canEditHH(h);
  let html='<div class="card stack"><h2>'+esc(t("yield_fc_season",{s:CUR_SEASON}))+'</h2>';
  if(fc){ html+='<div class="tiles2"><div class="tile"><div class="k">'+esc(t("t_ha"))+'</div><div class="v num">'+num(fc.tpha,1)+'</div><div class="s num">'+esc(t("range80",{a:num(fc.low,1),b:num(fc.high,1)}))+'</div></div><div class="tile"><div class="k">'+esc(t("plot_total"))+'</div><div class="v num">'+num(fc.kg)+' kg</div><div class="s">'+esc(t("green_eq",{t:num(fc.kg/NUTRIENT_REMOVAL.cherryPerGreen)}))+'</div></div></div>';
    html+='<div class="steps"><div><span>1</span><b>'+esc(t("step_ref"))+'</b> '+num(fc.prior,1)+' '+esc(t("t_ha"))+'<div class="tiny muted">'+esc(t("step_ref_d",{age:2027-p.planted,variety:p.variety,elev:p.elev,soil:num(fc.soilFactor,2)}))+'</div></div><div><span>2</span><b>'+esc(t("step_own"))+'</b> '+(fc.own?'×'+num(fc.own.ratio,2):'—')+'<div class="tiny muted">'+esc(fc.own?t("step_own_d",{n:fc.own.n,w:Math.round(fc.wOwn*100)}):t("step_own_none"))+'</div></div><div><span>3</span><b>'+esc(t("step_nb"))+'</b> '+(fc.nb?'×'+num(fc.nb.ratio,2):'—')+'<div class="tiny muted">'+esc(fc.nb?t("step_nb_d",{n:fc.nb.n,w:Math.round((1-fc.wOwn)*fc.wNb*100)}):t("step_nb_none"))+'</div></div><div><span>=</span><b>'+esc(t("step_final"))+'</b> '+num(fc.tpha,1)+' '+esc(t("t_ha"))+'</div></div>'; }
  else html+='<div class="small muted">'+esc(t("no_forecast"))+'</div>';
  html+='</div><div class="card stack"><h2>'+esc(t("harvest_history"))+'</h2>'+(hs.length?'<div class="hbars">'+hs.map(x=>{ const tp=x.kg/1000/p.area; return '<div><span class="tiny">'+esc(x.season)+(x.partial?"*":"")+'</span><div class="track"><i style="width:'+Math.min(100,tp/20*100)+'%"></i></div><span class="num tiny">'+num(x.kg)+' kg · '+num(tp,1)+' '+esc(t("t_ha"))+'</span></div>'; }).join("")+'</div>':'<div class="small muted">'+esc(t("no_history"))+'</div>')+(hs.some(x=>x.partial)?'<div class="tiny muted">* '+esc(t("partial_note"))+'</div>':"");
  if(edit) html+='<form id="hv-form" class="row"><select class="inp" id="hv-season" style="flex:1" aria-label="'+esc(t("season"))+'">'+["2022/23","2023/24","2024/25","2025/26"].map(s=>'<option>'+s+'</option>').join("")+'</select><input class="inp num" id="hv-kg" type="number" min="0" step="10" placeholder="kg" style="flex:1" aria-label="kg"><button class="btn" type="submit">'+esc(t("record_harvest"))+'</button></form>';
  html+='</div><div class="card small muted">'+esc(L(ARTICLES[2].body))+'</div>';
  $("#ptab").innerHTML=html;
  const f=$("#hv-form"); if(f) f.onsubmit=e=>{ e.preventDefault(); const s=$("#hv-season").value, kg=+$("#hv-kg").value; if(!(kg>0)){ toast(t("need_kg")); return; } const cur=(D.harvBy[p.id]||[]).find(x=>x.season===s); Store.put("harvests",{...(cur||{}),id:cur?cur.id:p.id+"-H"+s.replace("/",""),plotId:p.id,season:s,kg}); toast(t("saved")); };
}
function ptEudr(p,h){
  const g=eudrGaps(p,h), edit=canEditHH(h), dl=Math.ceil((new Date(2026,11,30)-REAL_TODAY)/86400000);
  const items=[["gap_coords",!g.includes("gap_coords")&&!g.includes("gap_polygon"),p.coords.length?(p.coords.length>=3?t("polygon_n",{n:p.coords.length}):t("one_point")):t("none")],["gap_land",!!p.landPre2020,t("cutoff_note")],["gap_forest",p.forest!=="nghi",p.forest==="nghi"?t("forest_check"):t("forest_ok")],["gap_msvt",!!(p.msvt||h.msvt),p.msvt||h.msvt||t("msvt_how")]];
  let html='<div class="card stack"><h2>'+esc(t("eudr_title"))+'<span class="sub">'+esc(dl>0?t("days_left",{n:dl}):t("in_force"))+'</span></h2>'+items.map(([k,ok,d])=>'<div class="ck"><span class="m'+(ok?" y":"")+'">'+(ok?"✓":"!")+'</span><span><b>'+esc(t("chk_"+k))+'</b><br><span class="tiny muted">'+esc(d)+'</span></span></div>').join("")+'<canvas id="plot" width="600" height="300" aria-label="'+esc(t("boundary"))+'"></canvas><div class="small" id="area-out"></div></div>';
  if(edit) html+='<details class="card"><summary><b>'+esc(t("edit_boundary"))+'</b></summary><form id="geo-form" class="stack" style="margin-top:8px"><label class="f" for="gf-coords">'+esc(t("coords_label"))+'<textarea class="inp num" id="gf-coords" rows="5">'+esc(p.coords.map(c=>c[0]+", "+c[1]).join("\n"))+'</textarea></label><div class="row"><button class="btn" type="button" id="gf-gps">'+esc(t("add_gps_point"))+'</button></div><label class="sym" for="gf-land"><input type="checkbox" id="gf-land"'+(p.landPre2020?" checked":"")+'> '+esc(t("chk_land_long"))+'</label><label class="sym" for="gf-forest"><input type="checkbox" id="gf-forest"'+(p.forest!=="nghi"?" checked":"")+'> '+esc(t("chk_forest_long"))+'</label><button class="btn primary" type="submit">'+esc(t("save"))+'</button></form></details>';
  $("#ptab").innerHTML=html; drawPlot(p.coords);
  const f=$("#geo-form"); if(!f) return;
  $("#gf-gps").onclick=()=>{ if(!navigator.geolocation){ toast(t("no_gps")); return; } navigator.geolocation.getCurrentPosition(pos=>{ const ta=$("#gf-coords"); ta.value=(ta.value.trim()?ta.value.trim()+"\n":"")+pos.coords.latitude.toFixed(6)+", "+pos.coords.longitude.toFixed(6); },()=>toast(t("no_gps")),{enableHighAccuracy:true,timeout:15000}); };
  f.onsubmit=e=>{ e.preventDefault(); const pts=parseCoords($("#gf-coords").value); const ha=areaHa(pts); Store.put("plots",{...p,coords:pts,geomType:pts.length>=3?"polygon":pts.length?"point":"none",lat:pts[0]?pts[0][0]:p.lat,lng:pts[0]?pts[0][1]:p.lng,area:ha>0?Math.round(ha*100)/100:p.area,landPre2020:$("#gf-land").checked,forest:$("#gf-forest").checked?"ok":"nghi"}); toast(t("saved")); };
}
function parseCoords(txt){ return String(txt||"").split(/\n+/).map(l=>l.split(/[,;\s]+/).filter(Boolean).map(Number)).filter(p=>p.length>=2&&isFinite(p[0])&&isFinite(p[1])&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180).map(p=>[p[0],p[1]]); }
function areaHa(pts){ if(pts.length<3) return 0; const lat0=pts.reduce((s,p)=>s+p[0],0)/pts.length*Math.PI/180; const xy=pts.map(p=>[p[1]*111320*Math.cos(lat0),p[0]*110540]); let a=0; for(let i=0;i<xy.length;i++){ const j=(i+1)%xy.length; a+=xy[i][0]*xy[j][1]-xy[j][0]*xy[i][1]; } return Math.abs(a)/2/10000; }
function drawPlot(pts){
  const cv=$("#plot"); if(!cv) return; const ctx=cv.getContext("2d"), W=cv.width, H=cv.height; ctx.clearRect(0,0,W,H); const cs=getComputedStyle(document.documentElement);
  $("#area-out").innerHTML=pts.length?(pts.length>=3?esc(t("area_by_boundary",{ha:num(areaHa(pts),2),n:pts.length})):esc(t("one_point_ok"))):'<span style="color:var(--warn)">'+esc(t("no_coords"))+'</span>';
  if(!pts.length) return;
  const lat0=pts[0][0]*Math.PI/180, xy=pts.map(p=>[p[1]*Math.cos(lat0),p[0]]), xs=xy.map(p=>p[0]), ys=xy.map(p=>p[1]);
  const minx=Math.min(...xs),maxx=Math.max(...xs),miny=Math.min(...ys),maxy=Math.max(...ys), span=Math.max(maxx-minx,maxy-miny)||1e-4, pad=30, sc=Math.min(W-2*pad,H-2*pad)/span, ox=(W-(maxx-minx)*sc)/2, oy=(H-(maxy-miny)*sc)/2;
  const P=xy.map(p=>[ox+(p[0]-minx)*sc,H-(oy+(p[1]-miny)*sc)]);
  ctx.lineWidth=3; ctx.strokeStyle=cs.getPropertyValue("--leaf").trim(); ctx.fillStyle=cs.getPropertyValue("--leaf-soft").trim();
  if(P.length>=3){ ctx.beginPath(); P.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle=cs.getPropertyValue("--cherry").trim(); P.forEach(p=>{ ctx.beginPath(); ctx.arc(p[0],p[1],6,0,7); ctx.fill(); });
}

/* ---------- báo cáo bất thường ---------- */
const RTYPES=["disease","pest","weather","other"];
let REPMEDIA=[];
function reportForm(){
  const h=curHH(), ps=plotsOf(h.id), pf=A.prefill||{};
  if(pf.blobs&&!REPMEDIA.length) REPMEDIA=pf.blobs.filter(Boolean).map(b=>({blob:b,kind:"image",url:URL.createObjectURL(b)}));
  $("#v-farm").innerHTML='<div class="row"><button class="btn ghost" id="back">← '+esc(t("back"))+'</button><h2 style="font-size:17px">'+esc(t("report_anomaly"))+'</h2></div><div class="card stack"><div class="small muted">'+esc(t("report_intro"))+'</div><label class="f" for="rf-plot">'+esc(t("plot"))+'<select class="inp" id="rf-plot">'+ps.map(p=>'<option value="'+p.id+'"'+(pf.plotId===p.id?" selected":"")+'>'+esc(p.name)+'</option>').join("")+'</select></label><label class="f" for="rf-type">'+esc(t("type"))+'<select class="inp" id="rf-type">'+RTYPES.map(k=>'<option value="'+k+'">'+esc(t("rtype_"+k))+'</option>').join("")+'</select></label><label class="f" for="rf-text">'+esc(t("describe"))+'<textarea class="inp" id="rf-text" rows="4" placeholder="'+esc(t("report_ph"))+'">'+esc(pf.text||"")+'</textarea></label><label class="f" for="rf-share">'+esc(t("affected_share"))+'<select class="inp" id="rf-share"><option value="few">'+esc(t("share_few"))+'</option><option value="part">'+esc(t("share_part"))+'</option><option value="most">'+esc(t("share_most"))+'</option></select></label><div class="media-grid" id="rf-media">'+REPMEDIA.map((m,i)=>'<div class="mthumb">'+(m.kind==="video"?'<video src="'+m.url+'" muted></video><span class="vtag">video</span>':'<img alt="" src="'+m.url+'">')+'<button type="button" data-rm="'+i+'" aria-label="'+esc(t("remove"))+'">×</button></div>').join("")+'</div><div class="row"><label class="btn" for="rf-photo">'+esc(t("add_photos"))+'</label><input type="file" id="rf-photo" accept="image/*" multiple hidden><label class="btn" for="rf-video">'+esc(t("add_video"))+'</label><input type="file" id="rf-video" accept="video/*" capture="environment" hidden></div><div class="tiny muted">'+esc(t("media_offline_note"))+'</div><button class="btn primary big-btn" id="rf-send">'+esc(t("send_report"))+'</button><div class="small" id="rf-st"></div></div>';
  $("#back").onclick=()=>{ REPMEDIA=[]; A.prefill=null; A.farmView="list"; renderFarm(); };
  $("#rf-photo").onchange=async e=>{ for(const f of e.target.files){ try{ const b=await shrink(f,1600,.82); REPMEDIA.push({blob:b,kind:"image",url:URL.createObjectURL(b)}); }catch(err){} } keepForm(); };
  $("#rf-video").onchange=e=>{ const f=e.target.files[0]; if(!f) return; if(f.size>60*1024*1024){ toast(t("video_big")); return; } REPMEDIA=REPMEDIA.filter(m=>m.kind!=="video"); REPMEDIA.push({blob:f,kind:"video",url:URL.createObjectURL(f)}); keepForm(); };
  $$("[data-rm]").forEach(b=>b.onclick=()=>{ REPMEDIA.splice(+b.dataset.rm,1); keepForm(); });
  $("#rf-send").onclick=submitReport;
}
function keepForm(){ const keep={plotId:$("#rf-plot").value,text:$("#rf-text").value,type:$("#rf-type").value,share:$("#rf-share").value}; A.prefill={...(A.prefill||{}),...keep,blobs:null}; reportForm(); $("#rf-type").value=keep.type; $("#rf-share").value=keep.share; }
async function submitReport(){
  const h=curHH(), p=D.plotBy[$("#rf-plot").value], text=$("#rf-text").value.trim();
  if(text.length<6&&!REPMEDIA.length){ toast(t("report_need")); return; }
  $("#rf-send").disabled=true; $("#rf-st").innerHTML='<span class="spin"></span> '+esc(t("saving"));
  const media=[]; for(const m of REPMEDIA){ media.push({id:await Store.putMedia(m.blob),kind:m.kind}); }
  const ai = A.prefill&&A.prefill.ai ? A.prefill.ai : null;
  const id=Store.put("reports",{hid:h.id,plotId:p.id,cid:p.cid,lat:p.lat,lng:p.lng,type:$("#rf-type").value,share:$("#rf-share").value,text,media,ts:Date.now(),status:"new",by:A.user.id,ai});
  const blobs=REPMEDIA.map(m=>m); REPMEDIA=[]; A.prefill=null;
  toast(t("report_saved")); A.farmView="list"; renderFarm();
  if(!ai) runReportAI(id, blobs);
}
async function runReportAI(id, mediaList){
  if(!AI_URL||!navigator.onLine) return;
  try{
    const r=Store.get("reports",id), p=D.plotBy[r.plotId]; let imgs=[];
    for(const m of mediaList||[]){ if(m.kind==="image") imgs.push(m.blob); else imgs.push(...await videoFrames(m.blob,3)); }
    if(!mediaList){ for(const m of r.media||[]){ const b=await Store.mediaBlob(m.id); if(!b) continue; if(m.kind==="image") imgs.push(b); else imgs.push(...await videoFrames(b,3)); } }
    const ai=await aiJSON(diagPrompt(p,r.text," Loại: "+t("rtype_"+r.type)+". Phạm vi: "+t("share_"+r.share)+". Ảnh có thể gồm khung hình trích từ video."), imgs.slice(0,6));
    Store.put("reports",{...Store.get("reports",id),ai});
  }catch(e){ console.warn("AI",e); }
}
async function openReport(id){
  const r=Store.get("reports",id); if(!r) return; const p=D.plotBy[r.plotId], m=$("#modal");
  m.innerHTML='<div class="sheet stack"><div class="row" style="justify-content:space-between"><b>'+esc(t("rtype_"+r.type))+' · '+esc(p?p.name:"")+'</b>'+repStatus(r)+'</div><div class="tiny muted">'+esc(fmtDate(r.ts)+" · "+cname(r.cid))+'</div><div class="small pre">'+esc(r.text)+'</div><div class="media-grid" id="rm-media"></div>'+(r.ai?'<div class="card result">'+diagHTML(r.ai)+'</div>':'<div class="tiny muted">'+esc(AI_URL?t("ai_pending"):t("ai_not_connected"))+'</div>')+(r.expert?'<div class="card alert l'+(r.expert.severity==="high"?3:r.expert.severity==="medium"?2:1)+'"><div class="lvl">'+esc(t("expert_conclusion"))+'</div><h3>'+esc(r.expert.diagnosis)+'</h3><div class="small pre">'+esc(r.expert.advice)+'</div><div class="tiny muted">'+esc((r.expert.name||"")+" · "+fmtDate(r.expert.ts)+(r.notified?" · "+t("notified_n",{n:r.notified}):""))+'</div></div>':"")+'<button class="btn" id="closem">'+esc(t("close"))+'</button></div>';
  m.style.display=""; $("#closem").onclick=()=>m.style.display="none"; m.onclick=e=>{ if(e.target===m) m.style.display="none"; };
  fillMedia("#rm-media", r.media);
}
async function fillMedia(sel, media){ const box=$(sel); if(!box) return; for(const x of media||[]){ const u=await Store.mediaURL(x.id); if(!u) continue; const d=document.createElement("div"); d.className="mthumb"; d.innerHTML=x.kind==="video"?'<video src="'+u+'" controls playsinline></video>':'<a href="'+u+'" target="_blank" rel="noopener"><img alt="" src="'+u+'"></a>'; box.appendChild(d); } if(!(media||[]).length) box.innerHTML='<span class="tiny muted">'+esc(t("no_media"))+'</span>'; }

/* =================== KIẾN THỨC =================== */
function renderLib(){
  const q=(A.libQ||"").trim().toLowerCase();
  const items=LIB.filter(x=>!q||(L(x.name)+" "+L(x.sci)+" "+L(x.sign).join(" ")+" "+L(x.cause)).toLowerCase().includes(q));
  const arts=ARTICLES.filter(x=>!q||(L(x.title)+" "+L(x.body)).toLowerCase().includes(q));
  $("#v-lib").innerHTML='<input class="inp" id="lib-q" placeholder="'+esc(t("lib_search"))+'" value="'+esc(A.libQ||"")+'" aria-label="'+esc(t("lib_search"))+'"><div class="lib">'+items.map(x=>'<details id="lib-'+x.id+'"><summary>'+esc(L(x.name))+' <span class="sci">'+esc(L(x.sci))+'</span></summary><h4>'+esc(t("signs"))+'</h4><ul>'+L(x.sign).map(s=>"<li>"+esc(s)+"</li>").join("")+'</ul><h4>'+esc(t("cause"))+'</h4><div class="small">'+esc(L(x.cause))+'</div><h4>'+esc(t("act_now"))+'</h4><ul>'+L(x.act).map(s=>"<li>"+esc(s)+"</li>").join("")+'</ul><h4>'+esc(t("prevent"))+'</h4><ul>'+L(x.prev).map(s=>"<li>"+esc(s)+"</li>").join("")+'</ul></details>').join("")+arts.map(a=>'<details id="art-'+a.id+'"><summary>'+esc(L(a.title))+' <span class="tag">'+esc(t("guide"))+'</span></summary><p class="small">'+esc(L(a.body))+'</p></details>').join("")+'</div><div class="card small muted">'+esc(t("lib_note"))+'</div>';
  const i=$("#lib-q"); i.oninput=e=>{ A.libQ=e.target.value; const pos=e.target.selectionStart; renderLib(); const n=$("#lib-q"); n.focus(); n.setSelectionRange(pos,pos); };
}
function openLib(id){ A.tab="lib"; A.libQ=""; renderAll(); const d=$("#lib-"+id); if(d){ d.open=true; d.scrollIntoView({block:"start"}); } }
