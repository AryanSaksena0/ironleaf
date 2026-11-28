// Offline support: app shell is cached, then refreshed in the background (stale-while-revalidate).
const VERSION = 'ironleaf-v3';
const SHELL = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest',
  'js/app.js', 'js/logic.js', 'js/data.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!sameOrigin && !isFont) return;

  const key = sameOrigin && req.mode === 'navigate' ? 'index.html' : req;
  const network = fetch(req).then(async res => {
    if (res && (res.ok || res.type === 'opaque')) {
      const cache = await caches.open(VERSION);
      await cache.put(key, res.clone());
    }
    return res;
  });
  e.waitUntil(network.catch(() => {}));
  e.respondWith(
    caches.open(VERSION)
      .then(cache => cache.match(key, { ignoreSearch: sameOrigin }))
      .then(cached => cached || network)
  );
});
