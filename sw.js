const CACHE_VERSION = 'formlab-v3.1.0';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/app.js',
  './js/biomechanics-core.js',
  './js/pose-engine.js',
  './js/renderer.js',
  './js/video-tools.js',
  './js/demo-generator.js',
  './js/guides-data.js',
  './js/sports/cricket.js',
  './js/sports/basketball.js',
  './js/sports/volleyball.js',
  './js/sports/soccer.js',
  './assets/guides/cricket-form.jpg',
  './assets/guides/basketball-form.jpg',
  './assets/guides/volleyball-form.jpg',
  './assets/guides/soccer-form.jpg',
  './vendor/mediapipe/vision_bundle.mjs',
  './icons/icon-192.svg',
  './icons/icon-512.svg',
  './icons/og-thumbnail.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Cache-first for MediaPipe CDN & model assets so offline mode works after first load
  const isMediaPipeAsset =
    url.hostname.includes('unpkg.com') ||
    url.hostname.includes('cdn.jsdelivr.net') ||
    url.hostname.includes('storage.googleapis.com') ||
    url.pathname.includes('/vendor/mediapipe/');

  if (isMediaPipeAsset) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && (response.ok || response.type === 'opaque')) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  // Network-first with cache fallback for local app shell files
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
  }
});
