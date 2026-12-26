// Service worker: makes Sendeschluss installable and playable offline.
// BUILD and FILES (file → checksum) are filled in by scripts/build.mjs, so every different build gets a new cache by itself.
const BUILD = '__BUILD__', FILES = __FILES__;
const PREFIX = 'sendeschluss-', CACHE = PREFIX + BUILD, at = f => new URL(f, self.registration.scope).href;

/** Fetches missing files. The checksum keeps old and new files from mixing, the address bypasses GitHub's cache. */
async function fill() {
  const c = await caches.open(CACHE);
  await Promise.all(Object.entries(FILES).map(async ([f, sum]) => {
    if (await c.match(at(f))) return;
    const r = await fetch(`${at(f)}?v=${BUILD}`, { cache: 'reload', integrity: sum }); if (!r.ok) throw new Error(f);
    await c.put(at(f), new Response(await r.blob(), { headers: { 'content-type': r.headers.get('content-type') ?? '' } }));
  }));
}
self.addEventListener('install', e => e.waitUntil(fill().then(() => self.skipWaiting())));
// Only delete our own old caches: other games live under the same address
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PREFIX) && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// The page checks in on every start. If someone cleared the storage, it is filled again.
self.addEventListener('message', e => { if (e.data === 'refresh') e.waitUntil(fill().catch(() => {})); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('v')) return;
  const f = u.origin + u.pathname === self.registration.scope ? at('index.html') : u.origin + u.pathname; if (!Object.keys(FILES).some(n => at(n) === f)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(f)).then(r => r ?? fetch(e.request)));
});
