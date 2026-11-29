/* Service worker: lưu toàn bộ ứng dụng để mở được khi không có mạng. */
const VERSION = "cf3-v2";
const ASSETS = ["./","index.html","config.js","css/app.css","manifest.webmanifest","icons/icon.svg","icons/icon-192.png","icons/icon-512.png",
  "js/i18n.js","js/data.js","js/content.js","js/registry.js","js/seed.js","js/models.js","js/store.js","js/app-core.js","js/app-farmer.js","js/app-dash.js","js/main.js"];
const RUNTIME = ["fonts.googleapis.com","fonts.gstatic.com","cdnjs.cloudflare.com"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.pathname.includes("/api/")) return; // máy chủ đồng bộ: luôn qua mạng
  const sameOrigin = url.origin === location.origin;
  if (!sameOrigin && !RUNTIME.includes(url.hostname)) return;
  // tài nguyên của ứng dụng: trả bản đã lưu ngay, đồng thời cập nhật bản mới khi có mạng
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: sameOrigin });
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) c.put(req, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || (req.mode === "navigate" ? c.match("index.html") : Response.error());
  }));
});
