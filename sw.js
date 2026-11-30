/**
 * sw.js — Bước 16: Service Worker (chỉ chạy qua http/https, KHÔNG ảnh hưởng chạy bằng file://)
 *   · Code / dữ liệu (html, js, css, json): mạng trước → luôn nhận bản mới; mất mạng thì dùng bản đã lưu.
 *   · Ảnh / âm thanh (assets/): lấy ngay từ bộ nhớ đệm (mở lại game cực nhanh, không chớp Greybox),
 *     đồng thời kiểm tra bản mới ngầm phía sau (stale-while-revalidate).
 */
const CACHE = 'tempest-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.headers.has('range')) return; // âm thanh tua → để trình duyệt tự xử lý
  const isAsset = /\/assets\//.test(url.pathname) && !/\.(json)$/.test(url.pathname);
  e.respondWith(isAsset ? staleWhileRevalidate(req, e) : networkFirst(req));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req, { cache: 'no-cache' });
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}

async function staleWhileRevalidate(req, e) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  const net = fetch(req).then((res) => {
    if (res && res.ok && res.status === 200) cache.put(req, res.clone());
    return res;
  }).catch(() => null);
  if (hit) { e.waitUntil(net); return hit; }
  const res = await net;
  return res || Response.error();
}
