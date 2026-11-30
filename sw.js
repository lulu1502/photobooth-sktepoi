// Offline support: the app shell and frames are cached on the first visit.
const CACHE = 'sktepoi-photobooth-v1';
const ASSETS = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'config.js',
  'manifest.webmanifest',
  'frames/frames.json',
  'frames/bingkai_1_potret.png',
  'frames/bingkai_2_landskap.png',
  'frames/bingkai_3_potret.png',
  'frames/bingkai_4_landskap.png',
  'frames/bingkai_5_potret.png',
  'frames/bingkai_6_landskap.png',
  'frames/bingkai_7_potret.png',
  'frames/bingkai_8_landskap.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/logo.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;            // uploads always go straight to the network
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Google Apps Script etc.

  // Network first (so updates arrive), fall back to the cached copy when offline.
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('index.html')))
  );
});
