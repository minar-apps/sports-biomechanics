const CACHE_VERSION = 'formlab-v4.2.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/app.js',
  './js/biomechanics-core.js',
  './js/sports/cricket.js',
  './js/sports/basketball.js',
  './js/sports/volleyball.js',
  './js/sports/soccer.js',
  './js/guides-data.js',
  './js/pose-engine.js',
  './js/renderer.js',
  './js/viewer-3d.js',
  './js/studio3d.js',
  './js/video-tools.js',
  './js/demo-generator.js',
  './icons/icon-192.svg',
  './icons/icon-512.svg',
  './icons/og-thumbnail.png',
  './assets/guides/cricket-form.jpg',
  './assets/guides/basketball-form.jpg',
  './assets/guides/volleyball-form.jpg',
  './assets/guides/soccer-form.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || fetchPromise;
    })
  );
});
