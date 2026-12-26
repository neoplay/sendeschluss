// Pixel art: everything is painted in code on small canvases and scaled up without smoothing.
import { Texture } from 'pixi.js';
export type C = CanvasRenderingContext2D;
export function tex(w: number, h: number, paint: (c: C) => void): Texture {
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  paint(el.getContext('2d')!);
  const t = Texture.from(el); t.source.scaleMode = 'nearest'; return t;
}
export const R = (c: C, col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export function disc(c: C, col: string, cx: number, cy: number, rx: number, ry = rx) {
  for (let y = -Math.round(ry); y <= ry; y++) { const h = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.3)) ** 2))); if (h) R(c, col, cx - h, cy + y, h * 2, 1); }
}
export function dither(c: C, col: string, x: number, y: number, w: number, h: number, step = 2) {
  c.fillStyle = col; for (let j = 0; j < h; j++) for (let i = j % step; i < w; i += step) c.fillRect(x + i, y + j, 1, 1);
}
export function line(c: C, col: string, x0: number, y0: number, x1: number, y1: number, w = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) R(c, col, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, w);
}
/** Box lit from the top left with a shadow at the bottom right */
export function box(c: C, x: number, y: number, w: number, h: number, base: string, hi: string, lo: string) {
  R(c, lo, x, y, w, h); R(c, hi, x, y, w - 1, h - 1); R(c, base, x + 1, y + 1, w - 2, h - 2);
}

/** Floorboards and striped wallpaper for all rooms seen from the inside, 640 wide */
export const planks = (c: C, a: string, b: string, y0: number) => { R(c, a, 0, y0, 640, 320); for (let y = y0; y < 320; y += 14) { R(c, b, 0, y, 640, 1); for (let x = (y * 7) % 90; x < 640; x += 90) R(c, b, x, y, 1, 14); } };
export const paper = (c: C, a: string, b: string, h = 320) => { R(c, a, 0, 0, 640, h); for (let x = 0; x < 640; x += 24) R(c, b, x, 0, 10, h); for (let y = 12; y < h; y += 30) for (let x = 16; x < 640; x += 24) R(c, b, x, y, 3, 3); dither(c, '#1c0d26', 0, 0, 640, 5); };

// ---------- Characters ----------
export interface Look { skin: string; shade: string; hair: string; coat: string; coat2: string; legs: string; style: 'short' | 'bun' | 'bald' | 'curls' | 'long'; hat?: string; glasses?: boolean; apron?: boolean; beard?: boolean; tie?: string }
export const CAST: Record<string, Look> = {
  you:       { skin: '#f0bd92', shade: '#cf9069', hair: '#b5492f', coat: '#ffd23f', coat2: '#d99a1f', legs: '#3f4a7d', style: 'curls', tie: '#d6455d' },
  rollo:    { skin: '#c98a62', shade: '#9f6544', hair: '#2b1a22', coat: '#5b9a64', coat2: '#3d7148', legs: '#4a2f3c', style: 'bald', beard: true, hat: '#d6455d' },
  dita:     { skin: '#8d5a44', shade: '#6d4030', hair: '#2a1636', coat: '#e0518a', coat2: '#a93266', legs: '#2a1636', style: 'bun', glasses: true },
  loeffel:  { skin: '#f3c9a6', shade: '#d39a76', hair: '#e9e2da', coat: '#f4efe6', coat2: '#c9c0b8', legs: '#54606e', style: 'short', apron: true, hat: '#ffffff' },
  prozent:  { skin: '#e9b48c', shade: '#c48661', hair: '#f4efe6', coat: '#d9eef0', coat2: '#9fc3c8', legs: '#59324f', style: 'curls', glasses: true },
  band:     { skin: '#f0bd92', shade: '#cf9069', hair: '#3a2430', coat: '#7a5bb0', coat2: '#573d86', legs: '#33264f', style: 'long' },
  porter:  { skin: '#c98a62', shade: '#9f6544', hair: '#7d7480', coat: '#b03a48', coat2: '#7d2434', legs: '#2a1636', style: 'short', hat: '#b03a48', beard: true },
  zickzack: { skin: '#8d5a44', shade: '#6d4030', hair: '#ff86c0', coat: '#e0518a', coat2: '#8f2f63', legs: '#2a1636', style: 'curls', tie: '#4fd8d2' },
  toni:     { skin: '#e9b48c', shade: '#c48661', hair: '#5f3320', coat: '#f0803c', coat2: '#b5532f', legs: '#3f4a7d', style: 'long', hat: '#ffd23f' },
  tusch:  { skin: '#f3c9a6', shade: '#d39a76', hair: '#e8e0f0', coat: '#2fb3ad', coat2: '#1d7f7c', legs: '#173f4a', style: 'long', glasses: true },
};
const K2 = '#1c0d26';
/** Standing or walking character, 26 × 44. Frame 0 stands, 1 to 4 walk. */
export function person(c: C, l: Look, frame: number) {
  const step = [0, 5, 1, -5, -1][frame], bob = frame === 2 || frame === 4 ? 0 : frame ? 1 : 0, X = 13;
  R(c, l.legs, X - 5 - step * 0.6, 29, 5, 11); R(c, l.legs, X + step * 0.6, 29, 5, 11);
  R(c, '#1c0d26', X - 5 - step * 0.8, 40 - (step < 0 ? 1 : 0), 7, 3); R(c, '#1c0d26', X + step * 0.8, 40 - (step > 0 ? 1 : 0), 7, 3);
  const y = bob;
  R(c, l.coat2, X - 7, 16 + y, 14, 15); R(c, l.coat, X - 7, 16 + y, 11, 15); R(c, l.coat, X - 5, 15 + y, 10, 1);
  if (l.apron) R(c, '#8fb7c9', X - 4, 21 + y, 9, 11);
  if (l.tie) { R(c, '#fff4e6', X, 16 + y, 5, 5); R(c, l.tie, X + 2, 17 + y, 2, 8); }
  R(c, l.coat2, X - 4 + step * 0.7, 18 + y, 4, 10); R(c, l.skin, X - 4 + step * 0.7, 28 + y, 4, 3);
  R(c, K2, X - 7, 29 + y, 14, 2); R(c, '#ffe14d', X + 1, 29 + y, 2, 2); R(c, l.coat2, X + 3, 23 + y, 3, 1); R(c, '#fff4e6', X - 1, 15 + y, 4, 2); R(c, 'rgba(255,255,255,0.22)', X - 6, 16 + y, 1, 12);
  R(c, l.shade, X - 2, 13 + y, 5, 3);
  R(c, l.shade, X - 6, 3 + y, 13, 11); R(c, l.skin, X - 5, 3 + y, 12, 10); R(c, l.skin, X + 7, 8 + y, 2, 2);
  R(c, '#1c0d26', X + 3, 7 + y, 2, 2); R(c, l.shade, X + 3, 11 + y, 3, 1);
  if (l.beard) { R(c, l.hair, X - 3, 11 + y, 10, 4); R(c, l.shade, X + 3, 12 + y, 3, 1); }
  if (l.style !== 'bald') { R(c, l.hair, X - 7, 1 + y, 13, 4); R(c, l.hair, X - 7, 3 + y, 5, l.style === 'long' ? 15 : 7); }
  if (l.style === 'curls') { R(c, l.hair, X - 8, -0 + y, 4, 5); R(c, l.hair, X - 3, -1 + y, 5, 3); R(c, l.hair, X + 3, 0 + y, 5, 4); }
  if (l.style === 'bun') R(c, l.hair, X - 10, 0 + y, 6, 6);
  if (l.style !== 'bald') { R(c, 'rgba(255,255,255,0.25)', X - 3, 2 + y, 5, 1); R(c, l.hair, X + 2, 5 + y, 4, 1); } R(c, 'rgba(232,115,106,0.6)', X + 1, 10 + y, 2, 1);
  if (l.glasses) { R(c, '#1c0d26', X + 1, 6 + y, 6, 1); R(c, '#d8f3ff', X + 2, 7 + y, 4, 2); R(c, '#1c0d26', X + 4, 7 + y, 1, 2); }
  if (l.hat) { R(c, l.hat, X - 7, 0 + y, 14, 4); if (l.apron) R(c, l.hat, X - 8, -1 + y, 16, 3); else R(c, '#1c0d26', X + 2, 3 + y, 8, 1); }
}
/** Large portrait for conversations, 150 × 200. mood 0 is calm, 1 talks, 2 blinks. */
export function bust(c: C, l: Look, mood: number) {
  const X = 75, ink = '#1c0d26';
  if (l.style === 'long') { disc(c, l.hair, X, 78, 44, 50); R(c, l.hair, X - 44, 78, 88, 56); }
  if (l.style === 'bun') disc(c, l.hair, X, 14, 16, 14);
  disc(c, l.coat2, X, 172, 66, 50); disc(c, l.coat, X - 5, 173, 60, 48); R(c, l.coat, X - 65, 172, 122, 30); R(c, l.coat2, X + 57, 172, 9, 30);
  R(c, l.shade, X - 13, 98, 27, 32); R(c, l.skin, X - 13, 98, 17, 30);
  if (l.apron) { R(c, '#8fb7c9', X - 30, 146, 60, 54); R(c, '#6f98ab', X + 22, 146, 8, 54); line(c, '#8fb7c9', X - 30, 146, X - 18, 124, 4); line(c, '#8fb7c9', X + 26, 146, X + 16, 124, 4); }
  else { for (let i = 0; i < 22; i++) { R(c, '#fff4e6', X - 13 + i / 2, 124 + i, 26 - i, 1); } R(c, l.coat2, X - 1, 146, 2, 54); for (let y = 156; y < 200; y += 16) R(c, '#fff4e6', X + 6, y, 4, 4); }
  if (l.tie) { R(c, l.tie, X - 5, 126, 11, 9); for (let i = 0; i < 40; i++) R(c, l.tie, X - 3 - i / 9, 135 + i, 7 + i / 4.5, 1); }
  disc(c, l.shade, X - 35, 74, 7, 10); disc(c, l.shade, X + 35, 74, 7, 10); disc(c, l.skin, X - 36, 73, 5, 8);
  disc(c, l.shade, X, 70, 36, 44); disc(c, l.skin, X - 4, 69, 32, 42); dither(c, l.shade, X + 22, 50, 6, 44);
  disc(c, '#e8736a', X - 21, 86, 6, 3); disc(c, '#e8736a', X + 16, 86, 6, 3);
  for (const e of [-15, 13]) {
    if (mood === 2) R(c, ink, X + e - 6, 68, 13, 2);
    else { disc(c, '#ffffff', X + e, 67, 7, 6); disc(c, ink, X + e + 2, 68, 3, 4); R(c, '#ffffff', X + e + 2, 65, 2, 2); }
    R(c, l.style === 'bald' ? ink : l.hair, X + e - 8, 54, 15, 4);
  }
  if (l.glasses) for (const e of [-15, 13]) { for (const [a, b, w, h] of [[-10, -9, 21, 2], [-10, 9, 21, 2], [-11, -8, 2, 18], [10, -8, 2, 18]]) R(c, ink, X + e + a, 67 + b, w, h); }
  if (l.glasses) R(c, ink, X - 4, 64, 6, 2);
  if (mood !== 2) for (const e of [-15, 13]) { R(c, l.shade, X + e - 7, 61, 14, 1); R(c, l.shade, X + e - 5, 75, 11, 1); }
  R(c, 'rgba(255,255,255,0.3)', X - 24, 48, 9, 2); R(c, 'rgba(255,255,255,0.35)', X - 2, 74, 1, 7); if (l.glasses) for (const e of [-15, 13]) line(c, '#ffffff', X + e - 7, 66, X + e - 3, 61);
  R(c, l.shade, X - 1, 72, 4, 12); R(c, l.shade, X - 5, 82, 9, 4);
  if (l.beard) { disc(c, l.hair, X, 102, 25, 15); disc(c, l.hair, X, 91, 17, 4); }
  if (mood === 1) { disc(c, '#6d2134', X, 97, 10, 6); R(c, '#ffffff', X - 7, 92, 14, 3); disc(c, '#e8736a', X, 101, 6, 2); }
  else { R(c, '#8d3444', X - 9, 96, 18, 3); R(c, '#8d3444', X - 11, 94, 3, 3); R(c, '#8d3444', X + 8, 94, 3, 3); }
  const cap = () => { for (let y = 22; y < 48; y++) { const h = 38 * Math.sqrt(Math.max(0, 1 - ((y - 70) / 50) ** 2)); R(c, l.hair, X - h, y, h * 2, 1); } };
  if (l.style === 'short' || l.style === 'bun' || l.style === 'long') { cap(); R(c, l.hair, X - 38, 44, 9, 24); R(c, l.hair, X + 29, 44, 9, 20); }
  if (l.style === 'curls') for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.02 + i * 0.096); disc(c, l.hair, X + Math.cos(a) * 36, 60 + Math.sin(a) * 38, 13, 12); }
  if (l.style !== 'bald') for (let i = 0; i < 9; i++) { const x = X - 30 + i * 7; R(c, i % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(28,13,38,0.2)', x, 30 + Math.abs(i - 4) * 2, 2, 9); }
  if (!l.apron) { for (let i = 0; i < 20; i++) { R(c, l.coat2, X - 15 - i * 0.2 + i * 0.5, 126 + i, 3, 1); R(c, l.coat2, X + 14 + i * 0.2 - i * 0.5, 126 + i, 3, 1); } R(c, l.coat2, X - 42, 158, 24, 2); R(c, '#fff4e6', X - 38, 150, 3, 9); R(c, '#d6455d', X - 33, 152, 2, 7); } for (let i = 0; i < 26; i++) R(c, 'rgba(255,255,255,0.13)', X - 58 + (i * 23) % 100, 140 + (i * 13) % 58, 3, 1);
  if (l.hat) {
    if (l.apron) { for (const x of [-26, 0, 26]) disc(c, l.hat, X + x, 14, 19, 14); R(c, l.hat, X - 33, 16, 66, 24); R(c, '#c9c0b8', X - 33, 35, 66, 4); R(c, '#c9c0b8', X - 12, 16, 2, 18); R(c, '#c9c0b8', X + 12, 16, 2, 18); }
    else { disc(c, l.hat, X, 30, 40, 22); R(c, ink, X - 42, 36, 86, 7); disc(c, ink, X + 16, 42, 34, 5); R(c, '#ffe14d', X - 6, 18, 12, 10); }
  }
}

// ---------- Rooms in the house view (238 × 84 each) ----------
export const RW = 238, RH = 84;
const wall = (c: C, a: string, b: string, floor: string, floor2: string) => {
  R(c, a, 0, 0, RW, RH); for (let x = 6; x < RW; x += 14) R(c, b, x, 0, 5, 58); R(c, floor2, 0, 58, RW, 3); R(c, b, 0, 61, RW, 14);
  R(c, floor, 0, 75, RW, 9); for (let x = 0; x < RW; x += 22) R(c, floor2, x, 75, 1, 9); R(c, floor2, 0, 75, RW, 1); dither(c, '#1c0d26', 0, 0, RW, 3);
};
const lamp = (c: C, x: number, col = '#ffe14d') => { R(c, '#1c0d26', x, 0, 1, 11); R(c, col, x - 7, 11, 15, 3); R(c, col, x - 5, 9, 11, 2); R(c, '#fff4e6', x - 4, 14, 9, 2); };
const plant = (c: C, x: number) => { R(c, '#b5532f', x, 67, 11, 9); R(c, '#d9744a', x, 67, 11, 2); for (const [a, b] of [[-5, 50], [5, 44], [14, 51], [0, 56], [10, 57]]) { line(c, '#3d7148', x + 5, 67, x + a + 1, b + 3); disc(c, '#5b9a64', x + a + 1, b, 4, 5); } };
const desk = (c: C, x: number, w: number, col = '#9c5a34', hi = '#c97c4a') => { R(c, hi, x, 57, w, 3); R(c, col, x + 2, 60, w - 4, 16); R(c, '#5f3320', x + w - 8, 60, 6, 16); R(c, hi, x + 6, 64, w - 20, 1); };
const TAPE = ['#e8736a', '#f7b84b', '#7cc576', '#79b8e0', '#f08bb8', '#d6a3e8', '#a3a0d8', '#ffd93b'];
const shelf = (c: C, x: number, y: number, w: number, rows: number) => { R(c, '#5f3320', x, y, w, rows * 15 + 2); for (let r = 0; r < rows; r++) { R(c, '#3a1d22', x + 2, y + 2 + r * 15, w - 4, 13); for (let i = 0; i * 5 < w - 9; i++) if ((i * 7 + r * 5) % 11) R(c, TAPE[(i * 3 + r) % 8], x + 3 + i * 5, y + 4 + r * 15 + (i % 3 === 0 ? 1 : 0), 4, 11 - (i % 3 === 0 ? 1 : 0)); } };
const frame = (c: C, x: number, y: number, w: number, h: number, col: string) => { R(c, '#7d5a24', x, y, w, h); R(c, col, x + 2, y + 2, w - 4, h - 4); };
export const ROOM_ART: Record<string, (c: C) => void> = {
  exchange: c => { wall(c, '#6fa58c', '#629680', '#a56b4a', '#7d4a34'); shelf(c, 8, 16, 62, 4); shelf(c, 168, 16, 62, 4); lamp(c, 118); R(c, '#d6455d', 82, 20, 76, 15); for (let i = 0; i < 8; i++) R(c, i % 2 ? '#fff4e6' : '#d6455d', 78 + i * 11, 35, 11, 6); desk(c, 88, 64, '#7a4a8a', '#a06fb0'); R(c, '#e8736a', 94, 51, 14, 6); R(c, '#79b8e0', 110, 53, 14, 4); R(c, '#f7b84b', 140, 49, 8, 8); },
  foyer: c => { wall(c, '#d9a066', '#cc9058', '#e6d5c0', '#b39a86'); for (let x = 0; x < RW; x += 16) R(c, '#3a1d3f', x, 77, 8, 7); lamp(c, 60); lamp(c, 150); desk(c, 92, 58, '#8a2f3e', '#c25060'); R(c, '#1c0d26', 98, 49, 12, 8); R(c, '#4fd8d2', 100, 51, 8, 4); frame(c, 20, 18, 34, 26, '#79b8e0'); disc(c, '#ffe14d', 36, 28, 5); R(c, '#5b9a64', 22, 34, 30, 8); plant(c, 22); plant(c, 64); R(c, '#59324f', 186, 18, 46, 58); R(c, '#a9dce4', 190, 22, 18, 54); R(c, '#a9dce4', 211, 22, 17, 54); R(c, '#fff4e6', 192, 24, 3, 40); R(c, '#ffe14d', 206, 48, 2, 7); R(c, '#ffe14d', 211, 48, 2, 7); },
  ads: c => { wall(c, '#e79ab0', '#db88a2', '#8d5a7a', '#6b3f5c'); frame(c, 10, 14, 74, 40, '#c98a52'); for (const [x, y, k] of [[16, 19, 0], [32, 22, 1], [50, 18, 3], [66, 24, 4], [22, 37, 6], [44, 38, 7], [62, 40, 2]]) { R(c, '#fff4e6', x, y, 12, 13); R(c, TAPE[k], x + 2, y + 2, 8, 5); } desk(c, 104, 60, '#f4efe6', '#ffffff'); R(c, '#d6455d', 110, 52, 12, 5); lamp(c, 134, '#4fd8d2'); frame(c, 178, 16, 46, 32, '#ffe14d'); disc(c, '#e0518a', 194, 32, 9); R(c, '#3a1d3f', 208, 24, 10, 16); plant(c, 210); R(c, '#e0518a', 14, 64, 44, 8); R(c, '#a93266', 14, 58, 6, 17); R(c, '#a93266', 52, 58, 6, 17); },
  canteen: c => { wall(c, '#f2d58a', '#e8c572', '#7fa7a0', '#5d8580'); for (let y = 30; y < 58; y += 7) for (let x = (y / 7 % 2) * 7; x < 110; x += 14) R(c, '#fff4e6', x, y, 12, 5); lamp(c, 60, '#e8736a'); lamp(c, 180, '#e8736a'); desk(c, 74, 84, '#9fb2bb', '#dfe9ec'); R(c, '#54606e', 82, 46, 20, 11); R(c, '#dfe9ec', 80, 44, 24, 3); R(c, '#e8736a', 130, 50, 16, 7); for (const x of [174, 206]) { R(c, '#b5532f', x, 58, 24, 3); R(c, '#5f3320', x + 10, 61, 4, 15); R(c, '#fff4e6', x + 8, 53, 8, 5); } R(c, '#2f4a42', 112, 14, 50, 24); for (let i = 0; i < 4; i++) R(c, '#cfe3d2', 117, 18 + i * 5, 26 + (i * 13) % 14, 1); },
  newsroom: c => { wall(c, '#8fa3c4', '#8296b8', '#6b5a70', '#4a3c50'); for (let i = 0; i < 3; i++) { disc(c, '#1c0d26', 20 + i * 24, 20, 8); disc(c, '#fff4e6', 20 + i * 24, 20, 7); line(c, '#1c0d26', 20 + i * 24, 20, 20 + i * 24 + (i - 1) * 3, 15); line(c, '#1c0d26', 20 + i * 24, 20, 24 + i * 24, 21 + i); } frame(c, 8, 32, 76, 26, '#79b8e0'); for (const [x, y, w] of [[14, 38, 16], [34, 42, 12], [52, 37, 22], [40, 50, 8]]) R(c, '#7cc576', x, y, w, 6); desk(c, 104, 60, '#9c5a34', '#c97c4a'); R(c, '#1c0d26', 110, 45, 17, 12); R(c, '#79b8e0', 112, 47, 13, 8); R(c, '#fff4e6', 146, 53, 14, 4); lamp(c, 134); R(c, '#54606e', 176, 44, 26, 31); R(c, '#8d7c92', 176, 44, 26, 4); R(c, '#fff4e6', 181, 30, 16, 15); for (let i = 0; i < 4; i++) R(c, '#54606e', 183, 33 + i * 3, 11, 1); plant(c, 214); },
  lab: c => { wall(c, '#bcd8d6', '#a9cac8', '#54606e', '#3d4854'); for (let i = 0; i < 3; i++) { R(c, '#3d4854', 10 + i * 27, 16, 25, 58); for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) R(c, ['#e8736a', '#ffe14d', '#4fd8d2', '#2b3440'][(x * 3 + y * 5 + i) % 4], 14 + i * 27 + x * 5, 42 + y * 6, 3, 3); disc(c, '#fff4e6', 22 + i * 27, 28, 8); line(c, '#d6455d', 22 + i * 27, 28, 26 + i * 27, 23 + i); } desk(c, 108, 56, '#8fb0b8', '#d9eef0'); R(c, '#7cc576', 114, 47, 5, 10); R(c, '#e0518a', 122, 50, 5, 7); R(c, '#fff4e6', 178, 14, 50, 34); line(c, '#d6455d', 182, 42, 192, 30, 2); line(c, '#d6455d', 192, 30, 204, 36, 2); line(c, '#d6455d', 204, 36, 222, 18, 2); lamp(c, 140); },
  planning: c => { wall(c, '#5d8fb5', '#5183a9', '#8a5a34', '#64401f'); frame(c, 10, 12, 88, 44, '#2a1636'); for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) if ((x + y * 2) % 5) R(c, TAPE[(x * 5 + y * 3) % 8], 15 + x * 20, 16 + y * 8, 18, 6); desk(c, 108, 60); R(c, '#1c0d26', 114, 45, 18, 12); R(c, '#7cc576', 116, 47, 14, 8); R(c, '#fff4e6', 142, 54, 16, 3); lamp(c, 138); disc(c, '#fff4e6', 200, 26, 12); disc(c, '#1c0d26', 200, 26, 1); line(c, '#1c0d26', 200, 26, 200, 17); line(c, '#1c0d26', 200, 26, 206, 29); plant(c, 212); },
  office: c => { wall(c, '#8f3f54', '#82354a', '#6b3f2a', '#4a2a1c'); frame(c, 24, 10, 40, 34, '#4a254f'); disc(c, '#ffe14d', 44, 24, 8, 10); R(c, '#ffe14d', 34, 34, 20, 8); lamp(c, 120); R(c, '#3f7d6a', 78, 50, 74, 14); R(c, '#5aa58c', 78, 50, 74, 3); R(c, '#4f9580', 74, 60, 82, 11); R(c, '#2f6454', 74, 56, 8, 18); R(c, '#2f6454', 148, 56, 8, 18); R(c, '#ffd23f', 86, 54, 14, 9); desk(c, 172, 54); R(c, '#1c0d26', 180, 50, 13, 7); R(c, '#d6455d', 204, 52, 14, 5); shelf(c, 176, 12, 48, 2); plant(c, 10); },
};
