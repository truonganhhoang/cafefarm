// Sinh worker/seed.sql (tài khoản, hộ) từ sổ đăng ký của ứng dụng: node worker/seed.mjs
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import url from "node:url";
const root=path.resolve(path.dirname(url.fileURLToPath(import.meta.url)),"..");
const ctx={console}; vm.createContext(ctx);
for(const f of ["js/data.js","js/registry.js"]) vm.runInContext(fs.readFileSync(path.join(root,f),"utf8").replace(/^"use strict";/m,"")+(f.includes("registry")?";this.REG=REG;":""),ctx);
const q=s=>s==null?"NULL":"'"+String(s).replace(/'/g,"''")+"'";
let sql="DELETE FROM users;\nDELETE FROM households;\n";
for(const u of ctx.REG.USERS) sql+=`INSERT INTO users(id,phone,name,role,cids,htx,hid) VALUES(${q(u.id)},${q(u.phone)},${q(u.name)},${q(u.role)},${q(JSON.stringify(u.cids||[]))},${q(u.htx||null)},${q(u.hid||null)});\n`;
for(const h of ctx.REG.HOUSEHOLDS) sql+=`INSERT INTO households(hid,cid,htx) VALUES(${q(h.id)},${q(h.cid)},${q(h.htx||null)});\n`;
fs.writeFileSync(path.join(root,"worker/seed.sql"),sql); console.log("seed.sql:",ctx.REG.USERS.length,"users,",ctx.REG.HOUSEHOLDS.length,"households");
