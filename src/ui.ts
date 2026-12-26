import { input } from './touch';
import { Container, Graphics, Text, type FederatedPointerEvent } from 'pixi.js';
import { sound } from './sound';
export const INK = 0x1c0d26, PAPER = 0xfff4e6, YOU = 0xffe14d, RIV = 0x4fd8d2, RIV2 = 0xff86c0;
/** Station colours: you, Tele Tusch, TV Zickzack */
export const COLORS = [YOU, RIV, RIV2];
export function text(s: string, x: number, y: number, size = 26, color = PAPER, o: { w?: number; title?: boolean; center?: boolean; right?: boolean; max?: number; lines?: number } = {}): Text {
  const t = new Text({ text: s, resolution: 2, style: { fontFamily: o.title ? 'Pixelify Sans' : 'VT323', fontWeight: o.title ? '700' : '400', fontSize: size, lineHeight: Math.round(size * (o.title ? 1.05 : 0.86)), fill: color, wordWrap: !!o.w, wordWrapWidth: o.w ?? 100, breakWords: true, align: o.center ? 'center' : 'left' } });
  fit(t, s, o);
  t.position.set(x, y); if (o.center) t.anchor.x = 0.5; if (o.right) t.anchor.x = 1; return t;
}
/** Sets the text and shortens it with "..." if necessary */
export function fit(t: Text, s: string, o: { max?: number; lines?: number }) {
  t.text = s;
  // Shorten texts that are too long by measured width (max) or number of lines (lines)
  const tooBig = () => (o.max !== undefined && t.width > o.max) || (o.lines !== undefined && t.height > o.lines * (t.style.lineHeight as number) + 6);
  if (tooBig()) { let lo = 0, hi = s.length; while (lo < hi) { const m = Math.ceil((lo + hi) / 2); t.text = s.slice(0, m).trimEnd() + '...'; if (tooBig()) hi = m - 1; else lo = m; } t.text = s.slice(0, lo).trimEnd() + '...'; }
}
export function bevel(g: Graphics, x: number, y: number, w: number, h: number, base: number, hi: number, lo: number, e = 4) {
  return g.rect(x, y, w, h).fill(INK).rect(x + 2, y + 2, w - 4, h - 4).fill(lo).rect(x + 2, y + 2, w - 4 - e, h - 4 - e).fill(hi).rect(x + 2 + e, y + 2 + e, w - 4 - 2 * e, h - 4 - 2 * e).fill(base);
}
/** Dark blue of everything that belongs to the night customers, with its lighter text colour */
export const NIGHT_BLUE = 0x2b3566, NIGHT_TEXT = 0xc3cdf2;
/** Small pixel moon, 16 × 16 */
export function moon(g: Graphics, x: number, y: number, col = YOU) { ['..###...', '.###....', '###.....', '###.....', '###....#', '.###..##', '.######.', '..####..'].forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') g.rect(x + i * 2, y + j * 2, 2, 2); })); return g.fill(col); }
/** Clickable area. later: receives the action of a finger instead of running it at once, for things that explain themselves while held */
export function hot(n: Container, fn: (e: FederatedPointerEvent) => void, later?: (run: () => void) => void) {
  n.eventMode = 'static'; n.cursor = 'point'; n.on('pointerover', () => { if (!input.touch) n.alpha = 0.86; }); n.on('pointerout', () => { n.alpha = 1; });
  n.on('pointerdown', e => { if (e.button !== 0) return; const run = () => { sound.play('click'); fn(e); }; if (later && e.pointerType === 'touch') later(run); else run(); }); return n;
}
export function button(label: string, x: number, y: number, w: number, fn: () => void, on = true, h = 44): Container {
  const [, name, key] = /^(.*?)(?: \((Esc|F)\))?$/.exec(label)!; // keyboard shortcut in brackets: small and right-aligned
  const n = new Container(); n.label = 'button'; n.position.set(x, y);
  n.addChild(bevel(new Graphics(), 0, 0, w, h, on ? 0xffd23f : 0x8d7c92, on ? 0xfff0a0 : 0xa897ac, on ? 0xb87a14 : 0x66566c), text(name, w / 2, h / 2 - 16, 27, INK, { center: true }));
  if (key && !input.touch) n.addChild(text(key, w - 12, h / 2 - 10, 19, on ? 0x7a4f0c : INK, { right: true }));
  if (on) hot(n, e => { e.stopPropagation(); fn(); }); return n;
}
/** Tabs: the active one glows, the others are paler */
export function tab(b: Container, on: boolean) { if (!on) { b.alpha = 0.55; b.on('pointerout', () => { b.alpha = 0.55; }); } return b; }
export function bubble(s: string, x: number, y: number, w: number, tail = true): Container {
  const n = new Container(), t = text(s, 18, 14, 28, INK, { w: w - 34 }), h = t.height + 28, g = new Graphics();
  g.rect(4, 0, w - 8, h).rect(0, 4, w, h - 8).fill(INK).rect(4, 4, w - 8, h - 8).fill(0xffffff);
  if (tail) for (let i = 0; i < 6; i++) g.rect(60 + i * 4, h - 4 + i * 4, 28 - i * 4, 4).fill(INK).rect(64 + i * 4, h - 4 + i * 4, Math.max(0, 20 - i * 4), 4).fill(0xffffff);
  n.addChild(g, t); n.position.set(x, y); return n;
}
