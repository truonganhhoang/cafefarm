// Sinh worker/seed-data.js (tài khoản, hộ ban đầu) và worker/dist/cafefarm-api.js (một tệp, dán được vào trình sửa mã của Cloudflare).
// Chạy: node worker/seed.mjs
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import url from "node:url";
const here=path.dirname(url.fileURLToPath(import.meta.url)), root=path.resolve(here,"..");
const ctx={console}; vm.createContext(ctx);
for(const f of ["js/data.js","js/registry.js"]) vm.runInContext(fs.readFileSync(path.join(root,f),"utf8")+(f.includes("registry")?";this.REG=REG;":""),ctx);
const SEED={users:ctx.REG.USERS.map(u=>[u.id,u.phone,u.name,u.role,u.cids||[],u.htx||null,u.hid||null]), households:ctx.REG.HOUSEHOLDS.map(h=>[h.id,h.cid,h.htx||null])};
const data="export const SEED = "+JSON.stringify(SEED)+";\n";
fs.writeFileSync(path.join(here,"seed-data.js"),"// Tự sinh bởi seed.mjs từ js/registry.js\n"+data);
fs.mkdirSync(path.join(here,"dist"),{recursive:true});
const w=fs.readFileSync(path.join(here,"worker.js"),"utf8").replace('import { SEED } from "./seed-data.js";',data.replace("export ",""));
fs.writeFileSync(path.join(here,"dist/cafefarm-api.js"),w);
console.log("seed:",SEED.users.length,"users,",SEED.households.length,"households; bundle",Math.round(w.length/1024),"KB");
