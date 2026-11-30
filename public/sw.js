// AUREN Finance PWA Service Worker (Clean Pass-through)
const CACHE_NAME = 'auren-cache-v3';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(keys.map((k) => caches.delete(k)));
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', () => {
  // Allow all network requests to pass through cleanly to avoid caching clashes
  return;
});
