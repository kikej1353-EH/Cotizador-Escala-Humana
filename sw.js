const CACHE_NAME = 'faro-cotizador-v76';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();

    await Promise.all(
      names
        .filter(name =>
          name.startsWith('escala-humana-cotizador-') ||
          name.startsWith('faro-cotizador-')
        )
        .filter(name => name !== CACHE_NAME)
        .map(name => caches.delete(name))
    );

    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;

  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);

        if (fresh.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./index.html', fresh.clone());
        }

        return fresh;
      } catch (_) {
        return (await caches.match(req)) ||
               (await caches.match('./index.html'));
      }
    })());

    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      (async () => (await caches.match(req)) || fetch(req))()
    );
  } else {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const fresh = await fetch(req);

        if (fresh && (fresh.ok || fresh.type === 'opaque')) {
          cache.put(req, fresh.clone()).catch(() => {});
        }

        return fresh;
      } catch (_) {
        return (await cache.match(req)) || Response.error();
      }
    })());
  }
});
