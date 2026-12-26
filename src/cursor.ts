// Mouse pointers as pixel images: # outline, o fill, - shadow.
import { input } from './touch';
import { Sprite, type Application, type Container } from 'pixi.js';
import { R, tex } from './art';
const ARROW = `
#
##
#o#
#oo#
#ooo#
#oooo#
#ooooo#
#oooooo#
#ooooooo#
#oooooooo#
#ooooooooo#
#oooooo#####
#ooo#oo#
#oo##oo-#
#o#  #oo#
##   #oo-#
#     #oo#
      #o-#
       ##`;
const HAND = `
     ##
    #oo#
    #oo#
    #oo#
    #oo#
    #oo###
    #oo#oo###
    #oo#oo#oo##
 ## #oo#oo#oo#o#
#oo##oooooooo#o#
#ooo#oooooooooo#
 #ooooooooooooo#
  #oooooooooooo#
  #ooooooooooo-#
   #oooooooooo-#
   #ooooooooo-#
    #oooooooo-#
    #ooooooo--#
    ###########`;
// One canvas pixel per art pixel; it is scaled up together with the game picture.
const draw = (map: string) => tex(18, 20, c => map.slice(1).split('\n').forEach((r, y) => [...r].forEach((p, x) => { if (p !== ' ') R(c, p === '#' ? '#1c0d26' : p === 'o' ? '#ffffff' : '#c9b8d0', x, y, 1, 1); })));

/** Pointer as part of the game picture. root has the same scale as the interface, so the pointer grows and shrinks with it. */
export function createCursor(app: Application, root: Container) {
  const arrow = draw(ARROW), hand = draw(HAND), s = new Sprite(arrow), css = app.renderer.events.cursorStyles, canvas = app.canvas;
  s.scale.set(2); s.visible = false; s.eventMode = 'none'; root.addChild(s);
  const show = (isHand: boolean) => { s.texture = isHand ? hand : arrow; s.anchor.set(isHand ? 5.5 / 18 : 0, 0); canvas.style.cursor = 'none'; };
  css.default = () => show(false); css.point = () => show(true); show(false);
  const move = (e: PointerEvent) => { if (e.pointerType === 'touch' || input.touch) { s.visible = false; return; } const r = canvas.getBoundingClientRect(); s.visible = true; s.position.copyFrom(root.toLocal({ x: e.clientX - r.left, y: e.clientY - r.top })); };
  canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerdown', move); canvas.addEventListener('pointerenter', move);
  canvas.addEventListener('pointerleave', () => { s.visible = false; });
  return s;
}
