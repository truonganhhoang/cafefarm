/* Sổ đăng ký vùng trồng: hộ → lô đất → phân tích đất, vật tư, thu hoạch; tài khoản người dùng.
   Dữ liệu nạp sẵn được sinh tất định (cùng kết quả trên mọi máy) để làm nền; mọi chỉnh sửa
   của người dùng lưu thành bản ghi riêng trong kho dữ liệu và được đồng bộ. */
"use strict";
const REG = (function(){
  function mulberry(a){ return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  const R = mulberry(20261121);
  const pick = a => a[Math.floor(R()*a.length)];
  const between = (a,b) => a + R()*(b-a);
  const gauss = () => { let u=0,v=0; while(!u) u=R(); while(!v) v=R(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
  const round = (x,d=1) => Math.round(x*Math.pow(10,d))/Math.pow(10,d);
  const CBY = Object.fromEntries(COMMUNES.map(c=>[c.id,c]));

  const TH_HO=["Lò","Cà","Quàng","Lường","Tòng","Lù","Vì","Cầm","Điêu","Hoàng","Lò","Cà","Quàng"];
  const TH_NAM=["Minh","Hùng","Ơn","Pánh","Xuân","Thanh","Biên","Khoa","Tiến","Sơn","Phong","Quyết","Chung","Hặc","Nghiêm","Tuấn"];
  const TH_NU=["Lan","Mai","Ánh","Hương","Ngọc","Thu","Hiên","Nga","Dung","Phương","Ước","Kim"];
  const MG_HO=["Sồng","Giàng","Mùa","Thào","Vàng","Lầu","Lý","Hờ"];
  const MG_NAM=["Chứ","Lử","Sùng","Dế","Páo","Pó","Chua","Tủa","Vừ","Sính","Nếnh","Chống"];
  const MG_NU=["Mỷ","Dua","Sua","Pà","Chở","Si","Ka"];
  const KI_HO=["Nguyễn","Trần","Phạm","Lê","Đỗ","Bùi","Đinh","Vũ"];
  const KI_NAM=["Hải","Dũng","Cường","Long","Thành","Đức","Quân","Bình"];
  const KI_NU=["Hồng","Huyền","Thảo","Yến","Hà","Liên"];
  const BAN1=["Nà","Huổi","Pá","Co","Phiêng","Bó","Nong","Hua","Púng","Tà"], BAN2=["Lốm","Khoang","Sẳng","Hịa","Pết","Lạnh","Tậu","Mòn","Cáy","Nưa","Xa","Ổ"];
  const HTX_SUF=["Xanh","Thịnh Phát","Đồng Tâm"];
  const PLOT_NAMES=["Lô sau nhà","Lô đồi trên","Lô ven suối","Lô dưới dốc","Lô mới","Lô đầu bản"];
  const SOIL_TYPES=["Đất đỏ vàng trên đá phiến sét","Đất đỏ vàng trên đá vôi","Đất nâu đỏ trên đá bazơ","Đất vàng nhạt trên đá cát"];
  const HIGHLAND=new Set(["namlau","chiengmai","muongchanh","sopcop"]);
  function personName(cid){
    const r=R(), male=R()<.62, mongP=HIGHLAND.has(cid)?.32:.08;
    if(r<mongP) return pick(MG_HO)+(male?" A ":" Thị ")+pick(male?MG_NAM:MG_NU);
    if(r<mongP+.14) return pick(KI_HO)+(male?" Văn ":" Thị ")+pick(male?KI_NAM:KI_NU);
    return pick(TH_HO)+(male?" Văn ":" Thị ")+pick(male?TH_NAM:TH_NU);
  }
  function polygonAround(lat,lng,ha){
    const side=Math.sqrt(ha*10000), n=4+Math.floor(R()*3), rot=R()*Math.PI, pts=[];
    for(let k=0;k<n;k++){ const ang=rot+k*2*Math.PI/n+(R()-.5)*.5, rr=side*.62*(0.8+R()*.4); pts.push([round(lat+rr*Math.sin(ang)/110540,6), round(lng+rr*Math.cos(ang)/(111320*Math.cos(lat*Math.PI/180)),6)]); }
    return pts;
  }
  const PERSONAS=[
    {key:"p1", owner:"Lò Văn Ơn", cid:"muongchanh", ban:"Bản Huổi Lốm", htx:0, cert:"4C", msvt:true, dlat:-.008, dlng:.006,
      plots:[{elev:1040, terrain:"trung", variety:"Catimor", planted:2014, area:1.6, land:true, forest:"ok", geom:"polygon"},{elev:1000, terrain:"doc", variety:"Catimor", planted:2018, area:0.7, land:true, forest:"ok", geom:"polygon"}]},
    {key:"p2", owner:"Cà Thị Xuân", cid:"chiengan", ban:"Bản Co Pết", htx:0, cert:"RA", msvt:true, dlat:-.02, dlng:-.012,
      plots:[{elev:800, terrain:"trung", variety:"Catimor", planted:2012, area:2.1, land:true, forest:"ok", geom:"polygon"},{elev:860, terrain:"doc", variety:"Typica", planted:2009, area:0.8, land:true, forest:"ok", geom:"polygon"}]},
    {key:"p3", owner:"Sồng A Chứ", cid:"namlau", ban:"Bản Phiêng Xa", htx:-1, cert:"", msvt:false, dlat:.01, dlng:.008,
      plots:[{elev:1060, terrain:"doc", variety:"Catimor", planted:2017, area:0.9, land:true, forest:"ok", geom:"point"}]},
    {key:"p4", owner:"Quàng Văn Pánh", cid:"muoinoi", ban:"Bản Nà Tậu", htx:1, cert:"4C", msvt:true, dlat:.006, dlng:-.01,
      plots:[{elev:700, terrain:"doc", variety:"Typica", planted:2011, area:1.5, land:true, forest:"ok", geom:"polygon"},{elev:680, terrain:"trung", variety:"Catimor", planted:2016, area:0.9, land:true, forest:"ok", geom:"polygon"}]},
    {key:"p5", owner:"Nguyễn Văn Hải", cid:"chiengmai", ban:"Bản Bó Nưa", htx:0, cert:"", msvt:true, dlat:.012, dlng:-.004,
      plots:[{elev:930, terrain:"dinh", variety:"Stamaya", planted:2023, area:0.6, land:true, forest:"ok", geom:"polygon"},{elev:900, terrain:"doc", variety:"Catimor", planted:2010, area:1.2, land:true, forest:"ok", geom:"polygon"}]},
    {key:"p6", owner:"Mùa A Sùng", cid:"sopcop", ban:"Bản Pá Ổ", htx:-1, cert:"", msvt:false, dlat:-.015, dlng:.02,
      plots:[{elev:980, terrain:"doc", variety:"Catimor", planted:2022, area:1.2, land:false, forest:"nghi", geom:"polygon"}]}
  ];

  const HOUSEHOLDS=[], PLOTS=[], SOIL=[], INPUTS=[], HARVESTS=[], USERS=[];
  const SEASONS=["2023/24","2024/25","2025/26"];
  const commEff={}; COMMUNES.forEach(c=>commEff[c.id]=Math.exp(gauss()*0.12));
  const soilBase={}; COMMUNES.forEach(c=>soilBase[c.id]={pH:between(4.5,5.3), om:between(2.2,3.6), p:between(4,9), k:between(9,16), type:pick(SOIL_TYPES)});

  function ageFactor(age){ for(let i=1;i<AGE_CURVE.length;i++){ const [a0,f0]=AGE_CURVE[i-1],[a1,f1]=AGE_CURVE[i]; if(age<=a1) return f0+(f1-f0)*(age-a0)/(a1-a0||1); } return AGE_CURVE[AGE_CURVE.length-1][1]; }

  function makePlot(h, c, idx, spec){
    const p={ id:h.id+"-L"+(idx+1), hid:h.id, cid:c.id, name:PLOT_NAMES[idx%PLOT_NAMES.length] };
    if(spec){ Object.assign(p,{elev:spec.elev, terrain:spec.terrain, variety:spec.variety, planted:spec.planted, area:spec.area, landPre2020:spec.land, forest:spec.forest, geomType:spec.geom}); }
    else {
      p.elev=Math.round(between(c.range[0],c.range[1])/10)*10;
      const tr=R(); p.terrain= tr<.64?"doc":tr<.84?"trung":"dinh";
      const v=R(); p.variety = c.id==="chiengmai"&&v<.08?"Stamaya": v<.9?"Catimor": v<.96?"Typica":"Bourbon";
      const y=R(); p.planted = y<.86 ? 2004+Math.floor(R()*17) : 2021+Math.floor(R()*4);
      p.area = round(Math.min(4.8, Math.max(.2, Math.exp(between(-1.4,0.9)))),1);
      p.landPre2020 = p.planted<=2020 ? true : R()<.7;
      p.forest = (p.planted>2020 && R()<.35) || R()<.015 ? "nghi" : "ok";
      const g=R(); p.geomType = g<.8?"polygon": g<.93?"point":"none";
    }
    p.slope = p.terrain==="doc"? Math.round(between(12,30)) : p.terrain==="dinh"? Math.round(between(5,15)) : Math.round(between(2,10));
    p.soilType = soilBase[c.id].type;
    const ang=R()*Math.PI*2, dist=.002+R()*.004;
    p.lat=round(h.lat+dist*Math.sin(ang),6); p.lng=round(h.lng+dist*Math.cos(ang),6);
    p.coords = p.geomType==="polygon" ? polygonAround(p.lat,p.lng,p.area) : p.geomType==="point" ? [[p.lat,p.lng]] : [];
    p.trees = Math.round(p.area*4400/10)*10;
    p.shade = R()<.45;
    return p;
  }
  function makeSoil(p){
    const b=soilBase[p.cid], age=2026-p.planted, n = R()<.3?0: R()<.65?1:2, out=[];
    let pH=b.pH+gauss()*.25, om=b.om+gauss()*.5-(age>12?.4:0)-(p.slope>20?.4:0)+(p.shade?.3:0), P=b.p+gauss()*2, K=b.k+gauss()*3-(p.slope>20?2:0);
    for(let k=0;k<n;k++){
      const yr = n===2 ? (k===0?2024:2026) : (R()<.5?2025:2026), mo = 2+Math.floor(R()*8);
      out.push({id:p.id+"-S"+(k+1), plotId:p.id, date:yr+"-"+String(mo).padStart(2,"0")+"-"+String(5+Math.floor(R()*20)).padStart(2,"0"),
        pH:round(Math.max(3.8,Math.min(6.8,pH+(k?gauss()*.1-.05:0))),1), om:round(Math.max(.8,om+(k?gauss()*.15:0)),1), n:round(Math.max(.05,om*.05+gauss()*.01),2),
        p2o5:round(Math.max(1,P+(k?gauss():0)),1), k2o:round(Math.max(3,K+(k?gauss()*1.5:0)),1), texture:pick(["Thịt nặng","Sét","Thịt trung bình"]), lab:"Trung tâm Khuyến nông và Chuyển đổi số"});
    }
    return out;
  }
  const PRICE={ure:13000, lan:5000, kcl:12000, npk:15000, npk2:16000, huuco:4000, voi:2000};
  function makeInputs(p){
    const out=[], a=p.area, age=2026-p.planted; if(age<1) return out;
    const care = R(); // mức đầu tư của hộ
    const add=(d,kind,product,amount,unit,price,extra={})=>out.push({id:p.id+"-I"+(out.length+1), plotId:p.id, date:d, kind, product, amount:Math.round(amount), unit, cost:Math.round(amount*price/1000)*1000, ...extra});
    const npkKg=a*(care<.25?250:care<.75?500:750);
    add("2026-04-"+String(10+Math.floor(R()*15)).padStart(2,"0"),"fert","npk",npkKg*.4,"kg",PRICE.npk);
    add("2026-06-"+String(5+Math.floor(R()*20)).padStart(2,"0"),"fert",R()<.5?"npk":"npk2",npkKg*.35,"kg",PRICE.npk);
    if(R()<.7) add("2026-08-"+String(5+Math.floor(R()*20)).padStart(2,"0"),"fert","kcl",a*(care<.5?80:150),"kg",PRICE.kcl);
    if(R()<.4) add("2026-03-"+String(5+Math.floor(R()*20)).padStart(2,"0"),"fert","huuco",a*between(800,2000),"kg",PRICE.huuco);
    if(R()<.2) add("2026-02-"+String(5+Math.floor(R()*20)).padStart(2,"0"),"fert","voi",a*between(400,800),"kg",PRICE.voi);
    if(R()<.6) add("2026-07-"+String(5+Math.floor(R()*20)).padStart(2,"0"),"pest","Đồng oxyclorua 30WP",a*1.5,"kg",180000,{ai:"copper oxychloride",target:"Gỉ sắt",phi:7});
    if(R()<.25) add("2026-05-"+String(5+Math.floor(R()*20)).padStart(2,"0"),"pest","Hexaconazole 5SC",a*1,"lít",160000,{ai:"hexaconazole",target:"Gỉ sắt",phi:14});
    if(R()<.04) add("2026-04-"+String(1+Math.floor(R()*20)).padStart(2,"0"),"pest","Thuốc trừ cỏ (không rõ nhãn)",a*2,"lít",120000,{ai:"glyphosate",target:"Cỏ dại"});
    return out;
  }
  function priorPotential(p){ const age=2026-p.planted; return YIELD_REF.base*(YIELD_REF.variety[p.variety]||.85)*ageFactor(age)*(p.elev<700?.9:p.elev>1300?.85:1); }
  function makeHarvests(p){
    const out=[], plotEff=Math.exp(gauss()*0.18), frostProne = p.terrain==="trung" && p.elev>=780;
    const nRec = R()<.2?0: R()<.35?1: R()<.6?2:3;
    SEASONS.forEach((s,k)=>{
      if(k < 3-nRec) return;
      const age=2026-p.planted-(2-k); if(age<3) return;
      const ref = YIELD_REF.base*(YIELD_REF.variety[p.variety]||.85)*ageFactor(age)*(p.elev<700?.9:p.elev>1300?.85:1);
      const yearEff=[1.0,0.92,0.97][k]*(k===2&&frostProne?0.8:1);
      const tpha = ref*commEff[p.cid]*plotEff*yearEff*Math.exp(gauss()*0.08);
      out.push({id:p.id+"-H"+(k+1), plotId:p.id, season:s, kg:Math.round(tpha*p.area*1000/10)*10});
    });
    return out;
  }

  let seqUser=1;
  function addUser(u){ u.id="U"+String(seqUser++).padStart(4,"0"); u.phone="09"+String(12000000+seqUser*37).slice(0,8); USERS.push(u); return u; }

  COMMUNES.forEach(c=>{
    let seq=1;
    const mk=(p)=>{
      const h={ id:"SL-"+c.code+"-"+String(seq).padStart(4,"0"), cid:c.id };
      if(p){ h.persona=p.key; h.owner=p.owner; h.ban=p.ban; h.lat=c.lat+p.dlat; h.lng=c.lng+p.dlng; h.htx = p.htx<0?"":"HTX "+c.name+" "+HTX_SUF[p.htx]; h.cert=p.cert; h.msvt=p.msvt?"SL-CF-"+c.code+"-"+String(100+seq).padStart(4,"0"):""; }
      else {
        h.owner=personName(c.id); h.ban="Bản "+pick(BAN1)+" "+pick(BAN2);
        const ang=R()*Math.PI*2, dist=Math.sqrt(R())*.045; h.lat=c.lat+dist*Math.sin(ang)*.8; h.lng=c.lng+dist*Math.cos(ang);
        h.htx = R()<.66 ? "HTX "+c.name+" "+HTX_SUF[Math.floor(R()*2)] : "";
        h.msvt = (h.htx? R()<.86 : R()<.3) ? "SL-CF-"+c.code+"-"+String(100+seq).padStart(4,"0") : "";
        const ce=R(); h.cert = h.htx ? (ce<.55?"4C":ce<.8?"RA":ce<.83?"Hữu cơ":"") : (ce<.25?"4C":"");
      }
      h.lat=round(h.lat,6); h.lng=round(h.lng,6);
      const specs = p ? p.plots : Array.from({length: R()<.45?1: R()<.8?2:3}, ()=>null);
      h.plotIds=[];
      specs.forEach((sp,i)=>{ const pl=makePlot(h,c,i,sp); pl.msvt=h.msvt; PLOTS.push(pl); h.plotIds.push(pl.id); SOIL.push(...makeSoil(pl)); INPUTS.push(...makeInputs(pl)); HARVESTS.push(...makeHarvests(pl)); });
      HOUSEHOLDS.push(h); seq++;
      return h;
    };
    PERSONAS.filter(p=>p.cid===c.id).forEach(p=>mk(p));
    while(seq<=c.n) mk(null);
  });
  // Lô mẫu có phun thuốc gần đây (thời gian cách ly còn hiệu lực)
  const p4 = PLOTS.find(p=>p.hid===HOUSEHOLDS.find(h=>h.persona==="p4").id);
  INPUTS.push({id:p4.id+"-IX", plotId:p4.id, date:(()=>{ const d=new Date(); d.setDate(d.getDate()-4); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); })(), kind:"pest", product:"Dầu khoáng trừ rệp sáp", amount:3, unit:"lít", cost:450000, ai:"petroleum oil", target:"Rệp sáp", phi:14});

  // Tài khoản
  addUser({role:"admin", name:"Phòng Trồng trọt và BVTV", title:{vi:"Quản trị vùng",en:"Regional administrator"}, cids:COMMUNES.map(c=>c.id)});
  addUser({role:"expert", name:"Trạm Bảo vệ thực vật vùng", title:{vi:"Chuyên gia BVTV",en:"Plant protection expert"}, cids:COMMUNES.map(c=>c.id)});
  COMMUNES.forEach(c=>addUser({role:"officer", name:"Cán bộ nông nghiệp "+c.kind.toLowerCase()+" "+c.name, title:{vi:"Cán bộ khuyến nông",en:"Extension officer"}, cids:[c.id]}));
  [...new Set(HOUSEHOLDS.map(h=>h.htx).filter(Boolean))].sort().forEach(x=>{ const cid=HOUSEHOLDS.find(h=>h.htx===x).cid; addUser({role:"coop", name:x, title:{vi:"Hợp tác xã",en:"Cooperative"}, cids:[cid], htx:x}); });
  HOUSEHOLDS.forEach(h=>{ const u=addUser({role:"farmer", name:h.owner, title:{vi:"Chủ hộ",en:"Farmer"}, cids:[h.cid], hid:h.id}); h.userId=u.id; if(h.persona) u.featured=true; });

  return {HOUSEHOLDS, PLOTS, SOIL, INPUTS, HARVESTS, USERS, PERSONAS, SEASONS, CBY, ageFactor, priorPotential};
})();
