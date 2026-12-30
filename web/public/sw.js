const OFFLINE_CACHE = 'nortly-offline-v1';
const ASSET_CACHE = 'nortly-assets-v1';
const OFFLINE_URL = '/offline.html';
const MAX_ASSETS = 200;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(OFFLINE_CACHE)
      .then((cache) =>
        cache.addAll(
          [OFFLINE_URL, '/icons/icon-192.png'].map((url) => new Request(url, { cache: 'reload' })),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  const current = [OFFLINE_CACHE, ASSET_CACHE];
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith('nortly-') && !current.includes(name))
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isCacheable(response) {
  const type = response.headers.get('content-type') ?? '';
  return response.ok && !type.includes('text/html');
}

async function storeAsset(request, response) {
  const cache = await caches.open(ASSET_CACHE);
  await cache.put(request, response);
  const keys = await cache.keys();
  await Promise.all(
    keys.slice(0, Math.max(0, keys.length - MAX_ASSETS)).map((key) => cache.delete(key)),
  );
}

async function respondWithAsset(event) {
  const cached = await caches.match(event.request, { cacheName: ASSET_CACHE });
  if (cached) return cached;
  const response = await fetch(event.request);
  if (isCacheable(response)) {
    event.waitUntil(storeAsset(event.request, response.clone()).catch(() => undefined));
  }
  return response;
}

async function respondWithPage(request) {
  try {
    return await fetch(request);
  } catch {
    return (await caches.match(OFFLINE_URL)) ?? Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(respondWithPage(request));
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(respondWithAsset(event));
  } else if (url.pathname === '/icons/icon-192.png') {
    event.respondWith(caches.match(request).then((cached) => cached ?? fetch(request)));
  }
});
