/* 只管這個資料夾，也只碰自己的快取（frozen-chop-site）。先抓網路上的最新版，沒網路時才用上次存下來的，所以更新時不必改版號 */
const C = 'frozen-chop-site';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).then((p) => { if (p.ok) { const q = p.clone(); caches.open(C).then((c) => c.put(r, q)); } return p; }).catch(() => caches.open(C).then((c) => c.match(r, { ignoreSearch: true })).then((m) => m || Response.error())));
});
