/* 只管這個資料夾，也只碰自己的快取（frozen-chop-site）。先抓網路上的最新版，沒網路時才用上次存下來的，所以更新時不必改版號 */
const C = 'frozen-chop-site', bare = (u) => u.split('?')[0]; /* 存的時候把 ?… 拿掉，不然每次檢查新版都多存一份 */
/* 換版那一分鐘可能暫時缺檔：等一下再抓，最多三次 */
const get = (r, n) => fetch(r, { cache: 'no-cache' }).then((p) => p.ok || p.status < 400 || n > 1 || !/\.(js|woff2)$/.test(new URL(r.url).pathname) ? p : new Promise((k) => setTimeout(k, 1500 * (n + 1))).then(() => get(r, n + 1)));
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(Promise.all([self.clients.claim(), caches.open(C).then((c) => c.keys().then((k) => Promise.all(k.filter((r) => r.url.includes('?')).map((r) => c.delete(r)))))])));
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(get(r, 0).then((p) => { if (p.ok) { const q = p.clone(); caches.open(C).then((c) => c.put(bare(r.url), q)); } return p; }).catch(() => caches.open(C).then((c) => c.match(bare(r.url))).then((m) => m || Response.error())));
});
