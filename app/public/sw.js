// Safe, minimal Service Worker for SpendIQ web demo.
// - Never touches /v1/*, /health, /get*, or non-GET requests.
// - Serves navigation HTML stale-while-revalidate so visit 2+ opens without waiting on Europe,
//   and is never more than one visit behind a new publish.
// - Serves content-hashed app assets and commit-pinned jsDelivr files cache-first so visit 2+
//   works even on a bad or offline connection, while SRI continues to check every CDN script.
// Kill switch: set ENABLED = false and deploy (or open /?nosw=1 for a single browser).
const ENABLED = true;
const SHELL = 'spendiq-sw-shell-v1';
const ASSETS = 'spendiq-sw-assets-v1';
const KEEP = new Set([SHELL, ASSETS]);
const MAX_ASSETS = 90;

const JSDELIVR_PINNED = /^\/gh\/sakshi-dhenge\/SpendIQ@[0-9a-f]{40}\//;
const STATIC_OWN = /^\/(?:_expo\/static\/|assets\/|manifest\.json$|touch-icon\.png$|favicon\.ico$|icon-512\.png$)/;
const SWR_OWN = /^\/people\/[^/]+\.json$/;
const FILE_EXT = /\.(?:js|css|ttf|woff2|webp|png|svg|json)$/i;

function isValidAsset(url, res) {
  if (!res || !res.ok || res.status !== 200) return false;
  if (res.type !== 'basic' && res.type !== 'cors') return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  // Never store an HTML fallback page under a script, font, image or JSON URL.
  if (FILE_EXT.test(url.pathname) && ct.includes('text/html')) return false;
  return true;
}

function isValidHtml(res) {
  return !!res && res.ok && res.status === 200 && res.type === 'basic' && (res.headers.get('content-type') || '').toLowerCase().includes('text/html');
}

async function prune(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_ASSETS) return;
  await Promise.all(keys.slice(0, keys.length - MAX_ASSETS + 20).map((k) => cache.delete(k)));
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  if (!ENABLED) return;
  event.waitUntil(
    caches.open(SHELL).then((c) =>
      fetch('/', { cache: 'no-cache' })
        .then((res) => (isValidHtml(res) ? c.put('/', res) : undefined))
        .catch(() => {})
    )
  );
});

self.addEventListener('activate', (event) => {
  if (!ENABLED) {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('spendiq-sw-')).map((k) => caches.delete(k))))
        .then(() => self.registration.unregister())
    );
    return;
  }
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('spendiq-sw-') && !KEEP.has(k)).map((k) => caches.delete(k))))
  );
});

self.addEventListener('message', (event) => {
  if (!ENABLED || !event.data || event.data.type !== 'warm' || !Array.isArray(event.data.urls)) return;
  event.waitUntil((async () => {
    const cache = await caches.open(ASSETS);
    for (const raw of event.data.urls) {
      try {
        const u = new URL(raw, self.location.origin);
        const okOwn = u.origin === self.location.origin && (STATIC_OWN.test(u.pathname) || SWR_OWN.test(u.pathname));
        const okCdn = u.origin === 'https://cdn.jsdelivr.net' && JSDELIVR_PINNED.test(u.pathname);
        if (!okOwn && !okCdn) continue;
        if (await cache.match(u.href)) continue;
        // Read from the browser's HTTP cache when already downloaded on visit 1, avoiding duplicate network bytes.
        const res = await fetch(u.href, { cache: 'force-cache', mode: okCdn ? 'cors' : 'same-origin', credentials: okCdn ? 'omit' : 'same-origin' });
        if (isValidAsset(u, res)) await cache.put(u.href, res);
      } catch {}
    }
    await prune(cache);
  })());
});

self.addEventListener('fetch', (event) => {
  if (!ENABLED) return;
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // Never intercept API calls, health checks, APK download redirects, SW script, or kill-switch URLs.
  if (sameOrigin && (url.searchParams.has('nosw') || url.pathname.startsWith('/v1/') || url.pathname === '/health' || url.pathname === '/sw.js' || url.pathname === '/get' || url.pathname === '/get.html')) {
    return;
  }

  // SPA navigation HTML: stale-while-revalidate on canonical '/' key.
  if (sameOrigin && req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(SHELL);
      const cached = await cache.match('/');
      const fresh = fetch('/', { cache: 'no-cache' })
        .then((res) => {
          if (isValidHtml(res)) cache.put('/', res.clone()).catch(() => {});
          return res;
        })
        .catch(() => undefined);
      if (cached) {
        event.waitUntil(fresh);
        return cached;
      }
      const net = await fresh;
      return net || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
    })());
    return;
  }

  // Mutable JSON under /people/*.json: stale-while-revalidate.
  if (sameOrigin && SWR_OWN.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(ASSETS);
      const cached = await cache.match(url.href);
      const fresh = fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (isValidAsset(url, res)) cache.put(url.href, res.clone()).catch(() => {});
          return res;
        })
        .catch(() => undefined);
      if (cached) {
        event.waitUntil(fresh);
        return cached;
      }
      return (await fresh) || fetch(req);
    })());
    return;
  }

  // Content-hashed own assets and commit-pinned jsDelivr files: cache-first.
  const isImmutableOwn = sameOrigin && STATIC_OWN.test(url.pathname);
  const isImmutableCdn = url.origin === 'https://cdn.jsdelivr.net' && JSDELIVR_PINNED.test(url.pathname);
  if (isImmutableOwn || isImmutableCdn) {
    event.respondWith((async () => {
      const cache = await caches.open(ASSETS);
      const cached = await cache.match(url.href);
      if (cached) return cached;
      const res = await fetch(req);
      if (isValidAsset(url, res)) {
        event.waitUntil(cache.put(url.href, res.clone()).then(() => prune(cache)).catch(() => {}));
      }
      return res;
    })());
  }
});
