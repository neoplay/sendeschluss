// Installierbare App: meldet den Service Worker an und übernimmt neue Fassungen, ohne eine Partie zu unterbrechen.
const sw = 'serviceWorker' in navigator && self === top && isSecureContext ? navigator.serviceWorker : null;
let fresh = false, known = !!sw?.controller, idle = () => false; // beim allerersten Besuch ist nichts neu
// Gleich beim Laden lauschen: Bei schneller Verbindung ist die neue Fassung da, bevor das Spiel bereit ist
sw?.addEventListener('controllerchange', () => { if (known) { fresh = true; update(); } known = true; });

/** ready sagt, ob gerade ohne Schaden neu geladen werden darf. Beim Entwickeln auf localhost nur mit ?pwa. */
export function install(ready: () => boolean) {
  idle = ready; if (!sw || (location.hostname === 'localhost' && !location.search.includes('pwa'))) return; update();
  sw.register('sw.js', { updateViaCache: 'none' }).then(() => sw.ready).then(r => { r.active?.postMessage('auffrischen'); return r.update(); }).catch(() => { /* ohne App geht es auch */ });
  if (matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) void navigator.storage?.persist?.();
}
/** Neue Fassung geladen? Dann neu starten, aber nur auf dem Titelbild. */
export function update() { if (fresh && idle()) { fresh = false; location.reload(); } }
