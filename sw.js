// Service Worker: macht Sendeschluss installierbar und offline spielbar.
// BUILD und FILES (Datei → Prüfsumme) setzt scripts/build.mjs ein, jeder andere Stand bekommt so von selbst einen neuen Speicher.
const BUILD = '0.2.0-11951bcf', FILES = {"LIZENZEN.txt":"sha256-zyrmAzK2kshaBZXawN1eDfXaddoewgkL8ojI8mBFnC0=","game.js":"sha256-SipEJ6Qn95dqojimXaaCTnQfcebKdAwy40vkjGasoWg=","icons/apple-touch-icon.png":"sha256-RiVneR5STm2VEuSXoqly+xJbkSlR9F+uHq92w82dprY=","icons/icon-192.png":"sha256-+gTSmywWzh373GDnRm8PdG5qMuZ+4GJ3+7M7jHsjygI=","icons/icon-512.png":"sha256-e24Pl8IZnmN7PkQWvzrzmBRijugr6aZMS8vilkocGnM=","icons/maskable-192.png":"sha256-tU4KI4ibCzlRGTtj2WMpdh0aEo4qDqxL2PzQEFVFyzY=","icons/maskable-512.png":"sha256-XBBSAfwQCnYPS5jytTTFIyopAdh/gDvrFBklr81xzlg=","index.html":"sha256-WOOQ7XAwlxp9a4d2yWYdqvk1H8xQgEaD1BEzVt8/AtQ=","manifest.webmanifest":"sha256-cmCMCMmPniM1zoRiSnFdT+SeSaQiwnJjeIE2Dnl3ukc="};
const PREFIX = 'sendeschluss-', CACHE = PREFIX + BUILD, at = f => new URL(f, self.registration.scope).href;

/** Holt fehlende Dateien. Die Prüfsumme verhindert, dass sich alte und neue Dateien mischen, die Adresse umgeht den Zwischenspeicher von GitHub. */
async function fill() {
  const c = await caches.open(CACHE);
  await Promise.all(Object.entries(FILES).map(async ([f, sum]) => {
    if (await c.match(at(f))) return;
    const r = await fetch(`${at(f)}?v=${BUILD}`, { cache: 'reload', integrity: sum }); if (!r.ok) throw new Error(f);
    await c.put(at(f), new Response(await r.blob(), { headers: { 'content-type': r.headers.get('content-type') ?? '' } }));
  }));
}
self.addEventListener('install', e => e.waitUntil(fill().then(() => self.skipWaiting())));
// Nur eigene alte Speicher löschen: Unter derselben Adresse liegen noch andere Spiele
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PREFIX) && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// Die Seite meldet sich bei jedem Start. Hat jemand den Speicher geleert, wird er wieder gefüllt.
self.addEventListener('message', e => { if (e.data === 'auffrischen') e.waitUntil(fill().catch(() => {})); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('v')) return;
  const f = u.origin + u.pathname === self.registration.scope ? at('index.html') : u.origin + u.pathname; if (!Object.keys(FILES).some(n => at(n) === f)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(f)).then(r => r ?? fetch(e.request)));
});
