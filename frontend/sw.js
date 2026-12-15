/* SPARK offline cache. Precaches the whole presentation so it runs without a network once installed. */
const VERSION = 'spark-v13-site-55';
const FILES = ["./", "index.html", "experience.html", "explore.html", "st330.html", "st270.html", "model.css", "model.js", "media/st330-angle.webp", "media/st330-front.webp", "fonts.css", "media/eu-liaa.webp", "fonts/archivo-latin-ext.woff2", "fonts/archivo-latin.woff2", "fonts/jetbrains-mono-latin-ext.woff2", "fonts/jetbrains-mono-latin.woff2", "fonts/montserrat-latin-ext.woff2", "fonts/montserrat-latin.woff2", "fonts/roboto-latin-ext.woff2", "fonts/roboto-latin.woff2", "media/stock-side.webp", "media/st330-quay.webp", "media/st330-yacht.webp", "media/st330-yacht-tall.webp", "terms-and-conditions.html", "privacy-policy.html", "media/store-angle.webp", "media/store-front.webp", "media/store-config-boat-stage.webp", "media/store-detail.webp", "media/store-config-boat2.webp", "media/store-config-boat2-stage.webp", "media/store-side.webp", "media/store-config-boat.webp", "media/store-stern.webp", "media/store-bow.webp", "media/store-back.webp", "media/store-hero.webp", "manifest.webmanifest", "icons/icon-maskable-512.png", "icons/icon-192.png", "icons/apple-touch-icon.png", "icons/icon-512.png", "media/019d561ffbf9.mp3", "media/030cbc318f83.webp", "media/104a43776cba.mp4", "media/1bf29ac3aa27.webp", "media/1f5cccf149c7.mp3", "media/211483c0705a.webp", "media/23b5f8a7fcc8.webp", "media/29c6e6a00394.jpg", "media/2ba45eb99ed0.webp", "media/39f619a60796.webp", "media/401a79a88ff2.mp3", "media/46a44292c596.png", "media/55b5f33bb1bb.webp", "media/5c265a44fedd.webp", "media/67e603636ca2.webp", "media/72d8bf0d2748.webp", "media/80cde37d7af9.jpg", "media/824c6965d55e.jpg", "media/9457037655b0.mp4", "media/9a087ea98456.webp", "media/a4dc37f823eb.mp3", "media/a6c037b86076.jpg", "media/b50d739ce105.mp3", "media/b8a2981541c1.mp3", "media/ca5abd4dc29f.jpg", "media/d6ec787da659.mp4", "media/dc337826f295.webp", "media/ef707126a519.webp", "media/f29cf3a31d65.webp", "media/f7b6c3edae60.webp"];
const RUNTIME = 'spark-runtime';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('spark-') && k !== VERSION && k !== RUNTIME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Safari plays media with Range requests; answer them from the cached full file.
async function ranged(request, response) {
  const range = request.headers.get('range');
  const m = /bytes=(\d*)-(\d*)/.exec(range || '');
  if (!m) return response;
  const blob = await response.blob(), size = blob.size;
  let start = m[1] === '' ? size - Number(m[2]) : Number(m[1]);
  let end = m[1] !== '' && m[2] !== '' ? Number(m[2]) : size - 1;
  start = Math.max(0, start); end = Math.min(end, size - 1);
  if (start > end) return new Response(null, {status: 416, headers: {'Content-Range': `bytes */${size}`}});
  return new Response(blob.slice(start, end + 1), {status: 206, statusText: 'Partial Content', headers: {
    'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
    'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes'}});
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (/^\/(CRM|api)(\/|$)/i.test(url.pathname) || url.pathname === '/crm-entry.html') return;
    // Pages, styles and scripts: network first so a new deploy shows at once; cache only when offline.
    if (req.mode === 'navigate' || /\.(html|css|js|webmanifest)$/.test(url.pathname)) {
      e.respondWith(fetch(req).then(r => { if (r.ok) caches.open(VERSION).then(c => c.put(req, r.clone())); return r; })
        .catch(async () => (await caches.match(req, {ignoreSearch: true})) || caches.match(url.origin + (url.pathname === '/' ? '/index.html' : url.pathname + '.html')) || caches.match(url.origin + '/index.html')));
      return;
    }
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      const key = req.mode === 'navigate' && url.pathname.endsWith('/') ? new Request(url.origin + url.pathname + 'index.html') : new Request(url.origin + url.pathname);
      const hit = await cache.match(key);
      if (hit) return req.headers.has('range') ? ranged(req, hit) : hit;
      return fetch(req);
    })());
  } else if (/fonts\.(googleapis|gstatic)\.com|unpkg\.com/.test(url.hostname)) {
    e.respondWith((async () => {
      const cache = await caches.open(RUNTIME);
      const hit = await cache.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') cache.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })());
  }
});
