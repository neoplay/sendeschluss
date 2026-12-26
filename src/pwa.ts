// Installable app: registers the service worker and takes over new versions without interrupting a game.
const sw = 'serviceWorker' in navigator && self === top && isSecureContext ? navigator.serviceWorker : null;
let fresh = false, known = !!sw?.controller, idle = () => false; // on the very first visit nothing is new
// Listen as soon as this loads: on a fast connection the new version arrives before the game is ready
sw?.addEventListener('controllerchange', () => { if (known) { fresh = true; update(); } known = true; });

/** ready tells whether reloading would do no harm right now. During development on localhost only with ?pwa. */
export function install(ready: () => boolean) {
  idle = ready; if (!sw || (location.hostname === 'localhost' && !location.search.includes('pwa'))) return; update();
  sw.register('sw.js', { updateViaCache: 'none' }).then(() => sw.ready).then(r => { r.active?.postMessage('refresh'); return r.update(); }).catch(() => { /* works without the app as well */ });
  if (matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) void navigator.storage?.persist?.();
}
/** New version loaded? Then restart, but only on the title screen. */
export function update() { if (fresh && idle()) { fresh = false; location.reload(); } }
