/* Máy chủ Cà phê Tây Bắc trên Cloudflare Workers.
   /api/login   đăng nhập bằng số điện thoại + PIN, trả token ký HMAC
   /api/sync    nhận thay đổi từ máy (kiểm tra quyền), trả thay đổi trong phạm vi quyền của người dùng
   /api/media   lưu, lấy ảnh/video (R2)
   /api/ai      chuyển yêu cầu tới Claude, giữ khoá API phía máy chủ
   Ràng buộc: DB (D1), MEDIA (R2). Biến: ALLOWED_ORIGINS, DEFAULT_PIN, MODEL. Secret: SESSION_SECRET, ANTHROPIC_API_KEY. */
const HH_COLLS = new Set(["households","plots","soil","inputs","harvests","reports"]);
const SHARED = new Set(["questions","prices","broadcasts"]);
const ALL_COLLS = new Set([...HH_COLLS, ...SHARED, "notifications", "users"]);
const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const fromB64u = s => Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")), c => c.charCodeAt(0));
async function hmac(secret, data){ const k=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]); return b64u(await crypto.subtle.sign("HMAC",k,enc.encode(data))); }
async function sha256hex(s){ const b=await crypto.subtle.digest("SHA-256",enc.encode(s)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join(""); }
async function makeToken(env,u){ const body=b64u(enc.encode(JSON.stringify({uid:u.id,exp:Date.now()+30*86400000}))); return body+"."+await hmac(env.SESSION_SECRET||"dev-secret",body); }
async function readToken(env,req){ const h=req.headers.get("authorization")||""; const tok=h.replace(/^Bearer\s+/i,""); const [body,sig]=tok.split("."); if(!body||!sig) return null; if(sig!==await hmac(env.SESSION_SECRET||"dev-secret",body)) return null; const p=JSON.parse(new TextDecoder().decode(fromB64u(body))); if(p.exp<Date.now()) return null; const u=await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(p.uid).first(); if(!u||u.locked) return null; u.cids=JSON.parse(u.cids||"[]"); return u; }

function hidOf(c, d){ if(d.hid) return d.hid; if(c==="households") return null; const pid=d.plotId||""; const i=pid.lastIndexOf("-L"); return i>0?pid.slice(0,i):null; }
async function resolveScope(env, c, id, d){
  let hid = c==="households" ? id : hidOf(c,d), cid=d.cid||null, htx=null;
  if(hid){ const h=await env.DB.prepare("SELECT cid,htx FROM households WHERE hid=?").bind(hid).first(); if(h){ cid=cid||h.cid; htx=h.htx; } else if(c==="households"){ cid=d.cid; htx=d.htx; await env.DB.prepare("INSERT OR IGNORE INTO households(hid,cid,htx) VALUES(?,?,?)").bind(id,d.cid||null,d.htx||null).run(); } }
  return {hid,cid,htx};
}
function canWrite(u, c, id, d, sc){
  const r=u.role;
  if(r==="admin") return true;
  if(c==="users") return id===u.id && Object.keys(d).every(k=>["pinHash","updatedAt","_by","name","phone","role","cids","htx","hid","title","featured","locked"].includes(k)) && d.role===u.role;
  if(c==="prices"||c==="questions") return true;
  if(c==="broadcasts") return r==="officer" && (d.cids||[]).every(x=>u.cids.includes(x)) && !d.all;
  if(c==="notifications") return r==="expert"||r==="officer"||(r==="farmer"&&(d.hids||[]).includes(u.hid));
  if(c==="reports"){ if(r==="expert") return true; if(r==="officer") return u.cids.includes(sc.cid); return r==="farmer" && sc.hid===u.hid; }
  if(HH_COLLS.has(c)){ if(r==="officer") return u.cids.includes(sc.cid); if(r==="farmer") return sc.hid===u.hid; return false; }
  return false;
}
function visibleSQL(u){
  const r=u.role;
  if(r==="admin") return {w:"1=1",b:[]};
  const hh=[...HH_COLLS].map(x=>"'"+x+"'").join(","), sh=[...SHARED].map(x=>"'"+x+"'").join(",");
  if(r==="expert") return {w:"(c<>'users' OR id=?)",b:[u.id]};
  if(r==="officer"){ const ph=u.cids.map(()=>"?").join(",")||"''"; return {w:`(c IN (${sh}) OR c='notifications' OR (c='users' AND id=?) OR (c IN (${hh}) AND cid IN (${ph})))`,b:[u.id,...u.cids]}; }
  if(r==="coop") return {w:`(c IN (${sh}) OR (c='users' AND id=?) OR (c IN (${hh}) AND htx=?))`,b:[u.id,u.htx||""]};
  return {w:`(c IN (${sh}) OR (c='users' AND id=?) OR (c='notifications' AND data LIKE ?) OR (c IN (${hh}) AND hid=?))`,b:[u.id,'%"'+u.hid+'"%',u.hid||""]};
}

export default {
  async fetch(req, env){
    const url=new URL(req.url), origin=req.headers.get("Origin")||"";
    const allowed=(env.ALLOWED_ORIGINS||"").split(",").map(s=>s.trim()).filter(Boolean);
    const okOrigin = !origin || !allowed.length || allowed.includes(origin);
    const cors={"Access-Control-Allow-Origin":origin&&okOrigin?origin:"*","Access-Control-Allow-Methods":"GET, POST, PUT, OPTIONS","Access-Control-Allow-Headers":"content-type, authorization","Vary":"Origin"};
    const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...cors,"content-type":"application/json"}});
    if(req.method==="OPTIONS") return new Response(null,{headers:cors});
    if(!okOrigin) return json({error:"origin"},403);
    try{
      if(url.pathname==="/api/login" && req.method==="POST"){
        const {phone,pin}=await req.json(); const u=await env.DB.prepare("SELECT * FROM users WHERE phone=?").bind(String(phone||"")).first();
        if(!u||u.locked) return json({error:"auth"},401);
        const ok = u.pin_hash ? (await sha256hex(u.phone+":"+pin))===u.pin_hash : String(pin)===(env.DEFAULT_PIN||"1234");
        if(!ok) return json({error:"auth"},401);
        return json({token:await makeToken(env,u), user:{id:u.id,role:u.role}});
      }
      if(url.pathname.startsWith("/api/media/")){
        const key=decodeURIComponent(url.pathname.slice(11)); if(!/^[\w-]{4,80}$/.test(key)) return json({error:"key"},400);
        if(req.method==="GET"){ const o=await env.MEDIA.get(key); if(!o) return json({error:"not_found"},404); return new Response(o.body,{headers:{...cors,"content-type":o.httpMetadata&&o.httpMetadata.contentType||"application/octet-stream","cache-control":"private, max-age=31536000"}}); }
        if(req.method==="PUT"){ const u=await readToken(env,req); if(!u) return json({error:"auth"},401); const len=+req.headers.get("content-length")||0; if(len>80*1024*1024) return json({error:"too_large"},413); await env.MEDIA.put(key,req.body,{httpMetadata:{contentType:req.headers.get("content-type")||"application/octet-stream"},customMetadata:{by:u.id}}); return json({ok:true}); }
      }
      if(url.pathname==="/api/sync" && req.method==="POST"){
        const u=await readToken(env,req); if(!u) return json({error:"auth"},401);
        const {since=0,changes=[]}=await req.json(); const rejected=[]; let seq=Date.now()*1000;
        for(const ch of changes.slice(0,500)){
          const c=String(ch.c||""), id=String(ch.id||""), d=ch.data||{}; if(!ALL_COLLS.has(c)||!id){ rejected.push(id); continue; }
          const sc=await resolveScope(env,c,id,d);
          if(!canWrite(u,c,id,d,sc)){ rejected.push(id); continue; }
          const cur=await env.DB.prepare("SELECT updated_at FROM docs WHERE c=? AND id=?").bind(c,id).first();
          if(cur && cur.updated_at>(+ch.updatedAt||0)) continue;
          await env.DB.prepare("INSERT INTO docs(c,id,data,updated_at,cid,hid,htx,seq) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(c,id) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at,cid=excluded.cid,hid=excluded.hid,htx=excluded.htx,seq=excluded.seq")
            .bind(c,id,JSON.stringify(d),+ch.updatedAt||Date.now(),sc.cid,sc.hid,sc.htx,++seq).run();
          if(c==="users"){ if(u.role==="admin"&&!(await env.DB.prepare("SELECT id FROM users WHERE id=?").bind(id).first())) await env.DB.prepare("INSERT INTO users(id,phone,name,role,cids,htx,hid) VALUES(?,?,?,?,?,?,?)").bind(id,d.phone,d.name,d.role,JSON.stringify(d.cids||[]),d.htx||null,d.hid||null).run();
            else if(u.role==="admin") await env.DB.prepare("UPDATE users SET phone=?,name=?,role=?,cids=?,htx=?,locked=? WHERE id=?").bind(d.phone,d.name,d.role,JSON.stringify(d.cids||[]),d.htx||null,d.locked?1:0,id).run();
            if("pinHash" in d) await env.DB.prepare("UPDATE users SET pin_hash=? WHERE id=?").bind(d.pinHash||null,id).run(); }
        }
        const v=visibleSQL(u);
        const rows=await env.DB.prepare(`SELECT c,id,data,updated_at,seq FROM docs WHERE seq>? AND ${v.w} ORDER BY seq LIMIT 2000`).bind(+since||0,...v.b).all();
        const out=(rows.results||[]).map(r=>{ const data=JSON.parse(r.data); if(r.c==="users") delete data.pinHash; return {c:r.c,id:r.id,data,updatedAt:r.updated_at}; });
        const now=(rows.results||[]).reduce((m,r)=>Math.max(m,r.seq),+since||0);
        return json({changes:out,now,rejected});
      }
      if(url.pathname==="/api/ai" && req.method==="POST"){
        const u=await readToken(env,req); if(!u) return json({error:"auth"},401);
        if(!env.ANTHROPIC_API_KEY) return json({error:"no_key"},503);
        const body=await req.json();
        const msgs=(Array.isArray(body.messages)?body.messages:[]).slice(-12).map(m=>({role:m.role==="assistant"?"assistant":"user",content:String(m.content||"").slice(0,8000)}));
        if(!msgs.length||msgs[msgs.length-1].role!=="user") return json({error:"no_message"},400);
        const imgs=(Array.isArray(body.images)?body.images:[]).slice(0,6).filter(i=>/^image\/(jpeg|png|webp)$/.test(i.media_type)&&typeof i.data==="string"&&i.data.length<3000000);
        if(imgs.length){ const last=msgs[msgs.length-1]; last.content=[...imgs.map(i=>({type:"image",source:{type:"base64",media_type:i.media_type,data:i.data}})),{type:"text",text:last.content}]; }
        const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"x-api-key":env.ANTHROPIC_API_KEY,"anthropic-version":"2023-06-01","content-type":"application/json"},body:JSON.stringify({model:env.MODEL||"claude-sonnet-5-5",max_tokens:1500,messages:msgs})});
        if(!r.ok) return json({error:"upstream_"+r.status},r.status===429?429:502);
        const j=await r.json(); return json({text:(j.content||[]).filter(c=>c.type==="text").map(c=>c.text).join("")});
      }
      if(url.pathname==="/api/health") return json({ok:true,time:Date.now()});
      return json({error:"not_found"},404);
    }catch(e){ return json({error:"server",message:String(e&&e.message||e)},500); }
  }
};
