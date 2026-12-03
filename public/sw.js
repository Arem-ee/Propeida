const CACHE = 'propeida-v4'
const ASSETS = ['/', '/offline', '/manifest.json']

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.all(ASSETS.map((a) => c.add(a).catch(() => {}))))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)

  // Only cache GET requests; never cache writes or range requests.
  if (e.request.method !== 'GET' || e.request.headers.has('range')) {
    e.respondWith(fetch(e.request))
    return
  }

  // Supabase API calls — network only, never cached. They carry account and
  // entitlement data and must not survive sign-out in Cache Storage.
  if (url.hostname.endsWith('.supabase.co')) {
    e.respondWith(fetch(e.request).catch(() => new Response('Offline', { status: 503 })))
    return
  }

  // Own API calls — network only, never cached (user-specific JSON).
  if (url.pathname.startsWith('/api/')) {
    e.respondWith(fetch(e.request).catch(() => new Response('Offline', { status: 503 })))
    return
  }

  // Navigations — network, with the offline page as fallback. HTML is not
  // stored in Cache Storage (it can embed the learner's own session data).
  if (e.request.mode === 'navigate') {
    e.respondWith(networkFirstUncached(e.request, '/offline'))
    return
  }

  // Next.js RSC payloads are page content, not static assets. A cached copy
  // can outlive a deploy and keep a button that was removed, pointing at a
  // server action that no longer exists — the UI looks current but does
  // nothing. Always go to the network for these.
  if (
    url.searchParams.has('_rsc') ||
    e.request.headers.get('RSC') === '1' ||
    e.request.headers.has('Next-Router-State-Tree')
  ) {
    e.respondWith(fetch(e.request))
    return
  }

  // The landing page's own files keep stable names (styles.css, map-scene.png)
  // but change on every deploy. The stylesheet decides the layout, so it has
  // to be network-first; images and fonts can go stale for a visit without
  // breaking anything.
  if (url.pathname === '/landing/styles.css') {
    e.respondWith(networkFirst(e.request))
    return
  }

  if (url.pathname.startsWith('/landing/')) {
    e.respondWith(staleWhileRevalidate(e.request))
    return
  }

  // Only real static files are safe to keep. Content-hashed Next.js build
  // output can be cached for good; other files carry a hash or version in
  // practice, and a stale one must never hold back a page payload.
  const isStaticFile = /\.(js|mjs|css|woff2?|ttf|png|jpe?g|gif|svg|webp|avif|ico)$/i.test(url.pathname)
  if (isStaticFile && url.origin === self.location.origin) {
    e.respondWith(cacheFirst(e.request))
    return
  }

  // Everything else — including page data — is network only.
  e.respondWith(fetch(e.request))
})

// Network-first WITHOUT writing the response to Cache Storage. Used for
// navigations so personal HTML never persists on shared devices.
async function networkFirstUncached(req, fallbackUrl) {
  try {
    return await fetch(req)
  } catch {
    if (fallbackUrl) {
      const offline = await caches.match(fallbackUrl)
      if (offline) return offline
    }
    return new Response('Offline', { status: 503 })
  }
}

async function networkFirst(req, fallbackUrl) {
  try {
    const res = await fetch(req)
    if (res.ok) {
      const cache = await caches.open(CACHE)
      cache.put(req, res.clone())
    }
    return res
  } catch {
    const cached = await caches.match(req)
    if (cached) return cached
    if (fallbackUrl) return caches.match(fallbackUrl)
    return new Response('Offline', { status: 503 })
  }
}

// Serve what is cached straight away, then pull a fresh copy for the next
// visit. A deploy becomes visible on the second load instead of never.
async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE)
  const cached = await cache.match(req)
  const network = fetch(req)
    .then((res) => {
      if (res.ok) cache.put(req, res.clone())
      return res
    })
    .catch(() => null)
  if (cached) return cached
  const fresh = await network
  if (fresh) return fresh
  return new Response('Offline', { status: 503 })
}

async function cacheFirst(req) {
  const cached = await caches.match(req)
  if (cached) return cached
  try {
    const res = await fetch(req)
    if (res.ok) {
      const cache = await caches.open(CACHE)
      cache.put(req, res.clone())
    }
    return res
  } catch {
    return new Response('Offline', { status: 503 })
  }
}
