/* Service worker: lưu toàn bộ ứng dụng để mở được khi không có mạng. */
const VERSION = "cf3-v6";
const ASSETS = ["./","index.html","config.js","css/app.css","manifest.webmanifest","icons/icon.svg","icons/icon-192.png","icons/icon-512.png",
  "js/i18n.js","js/data.js","js/content.js","js/registry.js","js/seed.js","js/models.js","js/store.js","js/app-core.js","js/app-farmer.js","js/app-dash.js","js/main.js"];
const RUNTIME = ["fonts.googleapis.com","fonts.gstatic.com","cdnjs.cloudflare.com"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.pathname.includes("/api/")) return; // máy chủ đồng bộ: luôn qua mạng
  const sameOrigin = url.origin === location.origin;
  if (!sameOrigin && !RUNTIME.includes(url.hostname)) return;
  // cấu hình: ưu tiên bản mới trên mạng (chờ tối đa 3 giây), mất mạng thì dùng bản đã lưu
  if (sameOrigin && url.pathname.endsWith("/config.js")) {
    e.respondWith(caches.open(VERSION).then(async c => {
      const net = fetch(req, { cache: "no-cache" }).then(r => { if (r && r.ok) c.put("config.js", r.clone()); return r; }).catch(() => null);
      const timeout = new Promise(res => setTimeout(() => res(null), 3000));
      return (await Promise.race([net, timeout])) || (await c.match("config.js")) || (await net) || Response.error();
    }));
    return;
  }
  // tài nguyên của ứng dụng: trả bản đã lưu ngay, đồng thời cập nhật bản mới khi có mạng
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: sameOrigin });
    const net = fetch(sameOrigin ? new Request(req.url, { cache: "no-cache" }) : req).then(r => { if (r && (r.ok || r.type === "opaque")) c.put(req, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || (req.mode === "navigate" ? c.match("index.html") : Response.error());
  }));
});
