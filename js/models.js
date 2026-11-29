/* Mô hình: nguy cơ thời tiết, sức khoẻ đất, kế hoạch bón phân, kiểm tra vật tư, dự báo năng suất. */
"use strict";
const M = (function(){
  const CBY = Object.fromEntries(COMMUNES.map(c=>[c.id,c]));
  const parseISO = s => { const [y,m,d]=s.split("-").map(Number); return new Date(y,m-1,d); };
  const addDays = (d,n) => { const x=new Date(d); x.setDate(x.getDate()+n); return x; };

  /* ---------- thời tiết → nguy cơ ---------- */
  let scenario="real";
  const DS = () => WX[scenario];
  const setScenario = s => { scenario=s; };
  const today = () => addDays(parseISO(DS().start), DS().today);
  function dayAt(cid,i){ const ds=DS(), w=ds.data[cid]; if(!w||i<0||i>=w.tn.length) return null; return {d:addDays(parseISO(ds.start),i), tmin:w.tn[i], tmax:w.tx[i], rain:w.r[i], rh:w.h[i], cloud:w.c[i], wind:w.w[i]}; }
  function window7(cid){ const o=[]; for(let i=DS().today;i<DS().today+7;i++){ const d=dayAt(cid,i); if(d) o.push(d); } return o; }
  const POOL={trung:-3, doc:-0.5, dinh:0.5};
  const radiative = d => d.cloud<35 && d.wind<16;
  function airMin(d,p){ const g=CBY[p.cid].gridElev; let t=d.tmin-0.6*((+p.elev||g)-g)/100; if(radiative(d)) t+=POOL[p.terrain]??0; return t; }
  function airMax(d,p){ const g=CBY[p.cid].gridElev; return d.tmax-0.6*((+p.elev||g)-g)/100; }
  const leafT = (d,p) => airMin(d,p)-(radiative(d)?3:1);
  function frostLevel(d,p){ const t=leafT(d,p); return t<=-2?3: t<=0?2: t<=2?1:0; }
  function frostWorst(p){ let b={lvl:0,t:99,day:null,i:0}; window7(p.cid).forEach((d,i)=>{ const l=frostLevel(d,p), t=leafT(d,p); if(l>b.lvl||(l===b.lvl&&t<b.t)) b={lvl:l,t,day:d,i}; }); return b; }
  function rust(p){ let fav=0; for(const d of window7(p.cid)){ const m=(airMin(d,p)+airMax(d,p))/2; if((d.rh>=88||d.rain>=1)&&m>=15&&m<=28) fav++; } let l=fav>=5?3:fav>=3?2:fav>=1?1:0; if(!["Catimor","Stamaya"].includes(p.variety)&&l>0&&l<3) l++; return {lvl:l,fav}; }
  function cbb(){ const m=today().getMonth(); return {lvl:[9,10,11,0].includes(m)?2:[7,8,1].includes(m)?1:0}; }

  /* ---------- đất ---------- */
  function band(key,v){ const s=SOIL_SCALE[key]; if(v==null||isNaN(v)) return null; const b=s.bands.find(([a,c])=>v>=a&&v<c); return b?b[2]:null; }
  function soilScore(t, p, organic){
    if(!t) return null;
    let s=0;
    s += (t.pH>=5&&t.pH<=6)?25 : (t.pH>=4.5&&t.pH<6.5)?15 : 5;
    s += t.om>=4?25 : t.om>=2? 15+(t.om-2)*5 : 5;
    s += t.p2o5>=10?20 : t.p2o5>=5?12 : 5;
    s += t.k2o>=20?20 : t.k2o>=10?12 : 5;
    if(p && p.slope>20 && !p.shade) s-=8;
    if(organic) s+=8;
    return Math.max(0,Math.min(100,Math.round(s)));
  }
  const soilFactor = sc => sc==null ? 1 : Math.max(.85, Math.min(1.1, .85+sc/100*.3));

  /* ---------- vật tư ---------- */
  const PRODUCT = Object.fromEntries(FERT_PRODUCTS.map(f=>[f.id,f]));
  function nutrientsApplied(inputs, season){
    const tot={N:0,P2O5:0,K2O:0,lime:0,organic:0,cost:0};
    for(const i of inputs){ if(season && !String(i.date).startsWith(season)) continue; tot.cost+=+i.cost||0; if(i.kind!=="fert") continue; const pr=PRODUCT[i.product]; if(!pr) continue; const kg=+i.amount||0; tot.N+=kg*pr.N/100; tot.P2O5+=kg*pr.P2O5/100; tot.K2O+=kg*pr.K2O/100; if(pr.lime) tot.lime+=kg; if(pr.organic) tot.organic+=kg; }
    return tot;
  }
  function checkInput(i){
    const ai=String(i.ai||"").toLowerCase(); if(!ai) return null;
    const hit=BANNED_AI.find(b=>ai.includes(b.ai)); return hit?{level:hit.phaseout?"warn":"banned",ai:hit.ai,note:hit.note}:null;
  }

  /* ---------- năng suất ---------- */
  function ageFactor(age){ for(let i=1;i<AGE_CURVE.length;i++){ const [a0,f0]=AGE_CURVE[i-1],[a1,f1]=AGE_CURVE[i]; if(age<=a1) return f0+(f1-f0)*(age-a0)/((a1-a0)||1); } return AGE_CURVE[AGE_CURVE.length-1][1]; }
  function refTpha(p, year, soilSc){ const age=year-p.planted; return YIELD_REF.base*(YIELD_REF.variety[p.variety]||.85)*ageFactor(age)*(p.elev<700?.9:p.elev>1300?.85:1)*soilFactor(soilSc); }
  const seasonYear = s => +String(s).slice(0,4)+1; // "2025/26" → thu hoạch chủ yếu đầu 2026
  function dist(a,b){ const R=6371, dLat=(b.lat-a.lat)*Math.PI/180, dLng=(b.lng-a.lng)*Math.PI/180, x=Math.sin(dLat/2)**2+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLng/2)**2; return 2*R*Math.asin(Math.sqrt(x)); }

  /* Dự báo cho toàn bộ lô: tham chiếu × hiệu chỉnh từ lịch sử của chính lô × nội suy từ lô lân cận (IDW, bán kính 5 km) */
  function forecastAll(plots, harvestsByPlot, soilByPlot, targetYear){
    const obs={};
    for(const p of plots){
      const hs=harvestsByPlot[p.id]||[], sc=soilByPlot[p.id];
      const logs=hs.map(h=>{ const ref=refTpha(p,seasonYear(h.season),sc); if(ref<=0.5) return null; return Math.log(Math.max(.05,(h.kg/1000/p.area)/ref)); }).filter(x=>x!=null);
      obs[p.id]= logs.length? {n:logs.length, mean:logs.reduce((a,b)=>a+b,0)/logs.length} : null;
    }
    const out={};
    for(const p of plots){
      const sc=soilByPlot[p.id], prior=refTpha(p,targetYear,sc);
      const o=obs[p.id], wOwn=o? o.n/(o.n+2) : 0;
      let num=0, den=0, cnt=0;
      for(const q of plots){ if(q===p||q.hid===p.hid) continue; const oq=obs[q.id]; if(!oq) continue; const d=dist(p,q); if(d>5) continue; const w=1/Math.pow(d+.3,2); num+=w*oq.mean; den+=w; cnt++; }
      const nb = den? num/den : 0, wNb = den? Math.min(.8, cnt/(cnt+4)) : 0;
      const logR = wOwn*(o?o.mean:0) + (1-wOwn)*wNb*nb;
      const sigma = Math.sqrt(0.2*0.2*(1-wOwn)*(1-wNb*.5)+0.08*0.08);
      const tpha = prior*Math.exp(logR);
      out[p.id]={prior, tpha, kg:tpha*p.area*1000, own:o?{n:o.n,ratio:Math.exp(o.mean)}:null, nb:den?{n:cnt,ratio:Math.exp(nb)}:null, wOwn, wNb, ratio:Math.exp(logR), low:tpha*Math.exp(-1.28*sigma), high:tpha*Math.exp(1.28*sigma), soilFactor:soilFactor(sc)};
    }
    return out;
  }

  /* ---------- kế hoạch chăm sóc theo lô ---------- */
  function carePlan(p, test, fc, applied, organicOk){
    const acts=[]; const a=p.area||1;
    if(!test) acts.push({k:"test_soil", pri:2});
    else {
      const ageY = (Date.now()-parseISO(test.date).getTime())/31557600000; if(ageY>2) acts.push({k:"retest_soil", pri:1});
      if(test.pH<4.5) acts.push({k:"lime", pri:3, kg:Math.round(1000*a)}); else if(test.pH<5) acts.push({k:"lime", pri:2, kg:Math.round(500*a)});
      if(test.om<2) acts.push({k:"organic", pri:3, kg:Math.round(2000*a)}); else if(test.om<3 && !organicOk) acts.push({k:"organic", pri:1, kg:Math.round(1500*a)});
    }
    if(p.slope>20) acts.push({k:"erosion", pri:p.shade?1:2});
    if(!p.shade) acts.push({k:"shade", pri:p.terrain==="trung"&&p.elev>=780?2:1});
    // nhu cầu dinh dưỡng theo năng suất dự báo (kg/ha → kg/lô)
    const green = fc ? fc.tpha/NUTRIENT_REMOVAL.cherryPerGreen : 1.5;
    const adj = (k,b)=> b==="low"?1.2: b==="good"?0.8: 1;
    const need = {
      N: green*NUTRIENT_REMOVAL.N*FERT_EFF.vegFactor/FERT_EFF.N*(test&&test.om<2?1.1:1),
      P2O5: green*NUTRIENT_REMOVAL.P2O5*FERT_EFF.vegFactor/FERT_EFF.P2O5*adj("p",test&&band("p2o5",test.p2o5)),
      K2O: green*NUTRIENT_REMOVAL.K2O*FERT_EFF.vegFactor/FERT_EFF.K2O*adj("k",test&&band("k2o",test.k2o))
    };
    const plot = {N:need.N*a, P2O5:need.P2O5*a, K2O:need.K2O*a};
    const npk = plot.P2O5/0.08, urea=Math.max(0,(plot.N-npk*.16)/.46), kcl=Math.max(0,(plot.K2O-npk*.16)/.6);
    const products={npk:Math.round(npk/5)*5, ure:Math.round(urea/5)*5, kcl:Math.round(kcl/5)*5};
    const pct = applied ? {N:applied.N/plot.N, P2O5:applied.P2O5/plot.P2O5, K2O:applied.K2O/plot.K2O} : null;
    acts.sort((x,y)=>y.pri-x.pri);
    return {acts, needHa:need, need:plot, products, pct};
  }
  return {setScenario, get scenario(){ return scenario; }, DS, today, dayAt, window7, airMin, airMax, leafT, frostLevel, frostWorst, rust, cbb, radiative,
    band, soilScore, soilFactor, nutrientsApplied, checkInput, refTpha, forecastAll, carePlan, dist, seasonYear, parseISO, addDays, ageFactor};
})();
