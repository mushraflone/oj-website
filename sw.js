/**
 * OJ — Orb Nexus JobNst Service Worker v2.0.0
 * Network-first for HTML/CSS/JS so updates appear immediately on a single normal reload,
 * falling back cleanly to cache when offline.
 */
const OJ_CACHE_NAME = 'oj-pwa-v3.0.0';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/data.js',
  './js/charts.js',
  './js/api.js',
  './js/pwa.js',
  './js/cropper.js',
  './js/storefront.js',
  './js/storefront-v3.js',
  './js/app.js',
  './js/modules-core.js',
  './js/modules-ops.js',
  './js/modules-mgmt.js',
  './icons/logo.svg',
  './icons/favicon-64.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(OJ_CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== OJ_CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.hostname.includes('script.google.com') ||
      url.hostname.includes('script.googleusercontent.com') ||
      url.hostname.includes('drive.google.com') ||
      url.hostname.includes('nominatim.openstreetmap.org')) {
    event.respondWith(fetch(req).catch(() => caches.match(req)));
    return;
  }

  // Same-origin: network-first for fresh updates on normal reload, cache fallback offline
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(OJ_CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((c) => c || caches.match('./index.html')))
    );
  }
});
