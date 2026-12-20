const CACHE_NAME = 'fuel-hub-v8';
const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/maroon-logo.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL_URLS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function cacheResponse(request, response) {
  if (!response || response.status !== 200) return;
  if (response.type !== 'basic' && response.type !== 'cors') return;
  const copy = response.clone();
  caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  const isSameOrigin = url.origin === self.location.origin;
  const isOcrAsset =
    url.hostname.includes('jsdelivr.net') || url.hostname.includes('unpkg.com');

  // Only cache HTTP(S) requests from same-origin app shell/assets & Tesseract OCR runtime assets
  if (!isSameOrigin && !isOcrAsset) return;

  // Navigation requests: Cache-First app shell with background refresh + offline fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match('/index.html').then((cachedShell) => {
        const networkFetch = fetch(request)
          .then((networkResp) => {
            cacheResponse('/index.html', networkResp);
            cacheResponse(request, networkResp);
            return networkResp;
          })
          .catch(() => null);

        if (cachedShell) {
          event.waitUntil(networkFetch);
          return cachedShell;
        }

        return networkFetch.then(
          (resp) => resp || caches.match('/') || Response.error()
        );
      })
    );
    return;
  }

  // Built JS, CSS, font, image & static asset requests: Cache-First with background update
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((networkResp) => {
          cacheResponse(request, networkResp);
          return networkResp;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(networkFetch);
        return cached;
      }

      return networkFetch.then((resp) => resp || Response.error());
    })
  );
});
