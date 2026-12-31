const CACHE_NAME = 'carnet-de-table-v20004';
const SHELL_ASSETS = [
  './',
  './index.html',
  './css/style.css?v=20004',
  './data/meta.js?v=20004',
  './data/recipes-classics.js?v=20004',
  './js/utils.js?v=20004',
  './js/hydrate.js?v=20004',
  './js/icons.js?v=20004',
  './js/state.js?v=20004',
  './js/atelier.js?v=20004',
  './js/app.js?v=20004',
  './images/app-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;
  // Network-first for HTML & pack so updates arrive immediately, cache fallback when offline
  event.respondWith(
    fetch(event.request)
      .then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
