// Wird gerade mit dem Finger gespielt? Mit Maus und Tastatur bleibt alles, wie es ist.
const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches;
export const input = { touch: coarse };
/** Handy: Finger als Eingabe und zu wenig Platz für die Oberfläche */
export const tiny = () => coarse && Math.min(innerWidth, innerHeight) < 500;
/** Ruft changed auf, sobald zwischen Finger und Maus gewechselt wird. Erst nach dem Ereignis, damit der erste Tipp noch ankommt. */
export function watchInput(changed: () => void) {
  addEventListener('pointerdown', e => { const t = e.pointerType === 'touch'; if (t !== input.touch) { input.touch = t; setTimeout(changed); } }, true);
}
