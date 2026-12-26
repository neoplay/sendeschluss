// Is the game being played with a finger right now? With mouse and keyboard everything stays as it is.
const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches;
export const input = { touch: coarse };
/** Phone: finger input and too little room for the interface */
export const tiny = () => coarse && Math.min(innerWidth, innerHeight) < 500;
/** Calls changed as soon as input switches between finger and mouse. Only after the event, so the first tap still gets through. */
export function watchInput(changed: () => void) {
  addEventListener('pointerdown', e => { const t = e.pointerType === 'touch'; if (t !== input.touch) { input.touch = t; setTimeout(changed); } }, true);
}
