/* Service Worker Cantum OnePay (PWA v1).
   Kebijakan ketat F&B:
   - HANYA cache aset statis (/assets/*) dan halaman offline (/offline.html).
   - JANGAN PERNAH cache API, webhook, pembayaran, autentikasi, atau mutasi POST/PUT/DELETE. */
const CACHE_NAME = 'onepay-static-v1';
const PRECACHE = [
  '/offline.html',
  '/assets/app.css',
  '/assets/ui.css',
  '/assets/ui.js',
  '/assets/pwa-icon.svg',
];

const NEVER_CACHE_PREFIXES = [
  '/staff/api/',
  '/api/',
  '/kasera-webhook',
  '/order',
  '/promo/',
  '/pay/',
  '/staff/login',
  '/staff/logout',
  '/staff/branch/',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (NEVER_CACHE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return;

  // Aset statis (/assets/*): cache-first dengan pembaruan latar belakang (stale-while-revalidate).
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const fetched = fetch(request).then((res) => {
          if (res.ok) cache.put(request, res.clone());
          return res;
        }).catch(() => cached);
        return cached || fetched;
      })
    );
    return;
  }

  // Navigasi halaman: selalu coba jaringan dulu, fallback ke /offline.html bila koneksi putus.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match('/offline.html')) || Response.error();
      })
    );
  }
});
