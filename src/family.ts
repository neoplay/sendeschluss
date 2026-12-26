// The family in front of the TV: one person per audience group, their mood follows the share of the group that is watching.
import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { R, box, disc, dither, line, paper, planks, tex, type C } from './art';
import { GROUP_COLOR, groupFaces, poster } from './detail';
import * as S from './sim';
import { COLORS, INK, PAPER, bevel, button, text } from './ui';
import type { World } from './world';

const X = 120, Y = 22, AW = 520, AH = 298, K = '#1c0d26', W = '#fff4e6', FLOOR = 206, SEAT = 204, RUG = 250; // frame in screen pixels, scene in art pixels: back edge of the floor, seat of the sofa, people on the rug
const COLUMN = [184, 263, 342, 421]; // captions below, independent of where somebody sits
const WORD: Record<S.Mood, string> = { great: 'begeistert', content: 'zufrieden', bored: 'gelangweilt', away: 'weg', asleep: 'im Bett' };

type Pose = 'sit' | 'crossed' | 'tucked' | 'lounge' | 'rug';
type Place = { x: number; pose: Pose; chair?: boolean };
/** Who sits where, a different arrangement every evening. Order of the people: child, teenager, parent, grandparent. */
const SEATINGS: { places: Place[]; cat: [number, number] }[] = [
  { places: [{ x: 232, pose: 'rug' }, { x: 298, pose: 'lounge' }, { x: 364, pose: 'crossed' }, { x: 462, pose: 'sit', chair: true }], cat: [236, 157] },
  { places: [{ x: 339, pose: 'sit' }, { x: 247, pose: 'tucked' }, { x: 374, pose: 'sit' }, { x: 462, pose: 'crossed', chair: true }], cat: [290, 251] },
  { places: [{ x: 283, pose: 'tucked' }, { x: 398, pose: 'rug' }, { x: 462, pose: 'crossed', chair: true }, { x: 250, pose: 'sit' }], cat: [352, 154] },
  { places: [{ x: 330, pose: 'rug' }, { x: 462, pose: 'tucked', chair: true }, { x: 246, pose: 'crossed' }, { x: 367, pose: 'sit' }], cat: [304, 154] },
  { places: [{ x: 382, pose: 'tucked' }, { x: 240, pose: 'rug' }, { x: 296, pose: 'lounge' }, { x: 462, pose: 'sit', chair: true }], cat: [346, 251] },
];

interface Body { skin: string; shade: string; coat: string; coat2: string; legs: string; shoe: string; head: number; top: number; half: number; feet: number }
/** Child, teenager, parent and grandparent, dressed like the four faces. head: middle of the head, top: shoulders, half: half the width, feet: end of the legs */
const BODY: Body[] = [
  { skin: '#f3c9a6', shade: '#d39a76', coat: '#ffd93b', coat2: '#d99a1f', legs: '#3f6ea8', shoe: '#d6455d', head: 37, top: 50, half: 11, feet: 90 },
  { skin: '#8d5a44', shade: '#6d4030', coat: '#7cc576', coat2: '#4d8f4e', legs: '#33264f', shoe: '#fff4e6', head: 23, top: 38, half: 13, feet: 101 },
  { skin: '#f0bd92', shade: '#cf9069', coat: '#79b8e0', coat2: '#4d86b0', legs: '#3f4a7d', shoe: '#5f3320', head: 19, top: 34, half: 15, feet: 102 },
  { skin: '#f3c9a6', shade: '#d39a76', coat: '#b98ad0', coat2: '#8a5fa3', legs: '#6b4a5e', shoe: '#e0518a', head: 24, top: 39, half: 14, feet: 100 },
];
const PW = 130, ROOF = 30, PH = 112 + ROOF, M = 80, BOTTOM = 75; // canvas of a person with room for jumping on top, their middle and the line they sit on
const DIM = 'rgba(28,13,38,0.26)', LIT = 'rgba(255,255,255,0.2)', LIP = '#8d3444';
/** Someone seen from the front, looking left at the TV. Painted like the portraits: no outlines, light from the left, shadow on the right.
 * frame 1 is the second pose of the mood, a cheering person gets up from the rug. */
function person(c: C, g: number, mood: 'great' | 'content' | 'bored', frame: number, pose: Pose) {
  const b = BODY[g], jump = pose === 'rug' && mood === 'great', tilt = mood === 'bored' ? [3, 1, 2, 4][g] : pose === 'lounge' ? 3 : 0, m = M, dy = jump ? -22 : 0; c.save(); c.translate(0, ROOF + dy);
  const doze = g === 3 && mood === 'bored', hy = b.head + (mood === 'bored' ? 2 : 0) + (doze && frame ? 2 : 0), hx = m + tilt, foot = (x: number, y: number) => { R(c, b.shoe, x, y, 13, 4); R(c, DIM, x, y + 3, 13, 1); R(c, LIT, x + 1, y, 6, 1); };
  const arm = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, col: string) => { line(c, DIM, x0 + 1, y0 + 2, x1 + 1, y1 + 2, 5); line(c, b.coat2, x0 + 1, y0, x1 + 1, y1, 5); line(c, b.coat2, x1 + 1, y1 + 1, x2 + 1, y2 + 1, 5); line(c, col, x0, y0, x1, y1, 5); line(c, col, x1, y1, x2, y2, 5); disc(c, b.shade, x2 + 3, y2 + 3, 4); disc(c, b.skin, x2 + 2, y2 + 2, 4); };
  const thigh = (x: number, y: number, rx: number, ry: number) => { disc(c, b.legs, x, y, rx, ry); disc(c, DIM, x + 1, y + 2, rx - 1, ry - 2); disc(c, b.legs, x - 1, y - 1, rx - 1, ry - 1); disc(c, LIT, x - 2, y - 3, rx - 4, Math.max(1, ry - 5)); }, shin = (x: number, y0: number, y1: number) => { R(c, b.legs, x, y0, 10, y1 - y0); R(c, DIM, x, y0, 10, 3); R(c, DIM, x + 7, y0, 3, y1 - y0); };
  if (jump) { for (const x of [m - 12, m + 2]) shin(x, 68, 93 + (frame && x > m ? -4 : 0)); foot(m - 16, 92); foot(m + 1, 92 - (frame ? 4 : 0)); }
  else if (pose === 'lounge') { for (const [y, l] of [[73, 50], [66, 44]]) { disc(c, b.legs, m - l, y, 5, 5); R(c, b.legs, m - l, y - 5, l + 6, 10); R(c, LIT, m - l, y - 5, l + 4, 1); R(c, DIM, m - l, y + 2, l + 6, 3); R(c, b.shoe, m - l - 7, y - 10, 7, 14); R(c, DIM, m - l - 2, y - 10, 2, 14); } }
  else if (pose === 'tucked' || pose === 'rug') { thigh(m - 13, 72, 13, 6); thigh(m + 13, 72, 13, 6); foot(m - 13, 75); foot(m + 2, 75); }
  else if (pose === 'crossed') { shin(m + 4, 76, b.feet - 4); foot(m + 1, b.feet - 5); thigh(m + 9, 73, 8, 7); const y = 74; R(c, b.legs, m - 16, y, 24, 9); R(c, LIT, m - 14, y, 20, 1); R(c, DIM, m - 16, y + 7, 24, 2); R(c, b.shoe, m - 23, y + (frame ? -2 : 0), 7, 13); R(c, DIM, m - 18, y + (frame ? -2 : 0), 2, 13); thigh(m - 8, 72, 9, 7); }
  else { const w = g === 0 ? 0 : 2; shin(m - 14 - w, 76, b.feet - 4); shin(m + 4 + w, 76, b.feet - 4); foot(m - 17 - w, b.feet - 5); foot(m + 2 + w, b.feet - 5); thigh(m - 9 - w / 2, 73, 8, 7); thigh(m + 9 + w / 2, 73, 8, 7); }
  // Body, the shoulders follow the head a little
  for (let y = b.top - 2; y < 72; y++) { const k = (y - b.top) / (72 - b.top), sx = Math.round(tilt * 0.6 * (1 - k)), h = b.half - (y < b.top ? 3 - (y - b.top + 2) : 0) - (k > 0.35 && k < 0.8 ? 1 : 0); R(c, b.coat, m + sx - h, y, h * 2, 1); R(c, b.coat2, m + sx + h - 5, y, 5, 1); if (y > b.top + 1) R(c, LIT, m + sx - h, y, 1, 1); } dither(c, b.coat2, m + b.half - 8, b.top + 4, 3, 66 - b.top);
  if (g === 0) for (let y = b.top + 5; y < 68; y += 6) R(c, '#f0803c', m - b.half + 2, y, b.half * 2 - 7, 2); if (g === 1) { R(c, b.coat2, m - 6, 57, 12, 8); R(c, W, m - 3, b.top + 1, 1, 7); R(c, W, m + 4, b.top + 1, 1, 7); }
  if (g === 2) { for (let k = 0; k < 7; k++) R(c, W, m - 4 + k / 2 + 1, b.top - 1 + k, 9 - k, 1); R(c, '#d6455d', m - 1, b.top + 1, 4, 3); for (let k = 0; k < 18; k++) R(c, '#d6455d', m - k / 12, b.top + 4 + k, 3 + k / 9, 1); } if (g === 3) { for (let k = 0; k < 6; k++) R(c, W, m - 5 + k / 2 + 2, b.top - 1 + k, 10 - k, 1); for (let y = b.top + 9; y < 66; y += 7) R(c, W, m + 2, y, 2, 2); }
  // Head with ears, brow and nose as in the portraits
  R(c, b.shade, hx - 5, hy + 9, 10, 8); R(c, b.skin, hx - 5, hy + 9, 6, 7); if (g === 3) { disc(c, '#cfc6cc', hx + 3, hy - 15, 6); disc(c, '#f4efe6', hx + 2, hy - 15, 5); }
  disc(c, b.shade, hx + 13, hy + 1, 2, 4); disc(c, b.shade, hx - 12, hy + 1, 3, 4); disc(c, b.skin, hx - 13, hy + 1, 2, 3); disc(c, b.shade, hx, hy, 12, 15); disc(c, b.skin, hx - 1, hy, 11, 14); dither(c, b.shade, hx + 7, hy - 7, 3, 15);
  if (g === 0) { disc(c, '#e3b04b', hx + 9, hy - 2, 4, 5); R(c, '#e3b04b', hx - 12, hy - 4, 3, 6); for (let y = -15; y < -3; y++) { const h = 13 * Math.sqrt(Math.max(0, 1 - ((y + 3) / 13) ** 2)); R(c, '#d6455d', hx - h, hy + y, h * 2, 1); R(c, '#a93a4c', hx + h - 4, hy + y, 4, 1); } R(c, '#a93a4c', hx - 18, hy - 4, 24, 2); R(c, LIT, hx - 7, hy - 13, 6, 1); }
  if (g === 1) { for (let y = -15; y < -5; y++) { const h = 13 * Math.sqrt(Math.max(0, 1 - ((y + 2) / 15) ** 2)); R(c, '#2a1636', hx - h, hy + y, h * 2, 1); } R(c, '#2a1636', hx - 12, hy - 6, 3, 6); R(c, '#2a1636', hx + 9, hy - 6, 4, 9); for (let i = 0; i < 6; i++) R(c, i % 2 ? 'rgba(255,255,255,0.16)' : DIM, hx - 9 + i * 3, hy - 13 + Math.abs(i - 3), 1, 4); R(c, '#e0518a', hx - 11, hy - 17, 22, 2); R(c, '#e0518a', hx - 14, hy - 15, 3, 11); R(c, '#a93266', hx + 11, hy - 15, 3, 11); R(c, '#ff86c0', hx - 16, hy - 4, 5, 9); R(c, '#e0518a', hx + 11, hy - 4, 6, 9); }
  if (g === 2) { for (let y = -16; y < -6; y++) { const h = 13 * Math.sqrt(Math.max(0, 1 - ((y + 2) / 16) ** 2)); R(c, '#6b3f2a', hx - h, hy + y, h * 2, 1); } R(c, '#6b3f2a', hx - 13, hy - 7, 3, 7); R(c, '#6b3f2a', hx + 9, hy - 7, 4, 7); for (let i = 0; i < 6; i++) R(c, i % 2 ? 'rgba(255,255,255,0.16)' : DIM, hx - 9 + i * 3, hy - 13 + Math.abs(i - 3), 1, 4); }
  if (g === 3) { for (let y = -15; y < -6; y++) { const h = 13 * Math.sqrt(Math.max(0, 1 - ((y + 2) / 15) ** 2)); R(c, '#f4efe6', hx - h, hy + y, h * 2, 1); } R(c, '#f4efe6', hx - 13, hy - 7, 3, 11); R(c, '#e9e2da', hx + 9, hy - 7, 5, 13); for (let i = 0; i < 6; i++) R(c, i % 2 ? 'rgba(255,255,255,0.4)' : 'rgba(28,13,38,0.12)', hx - 9 + i * 3, hy - 12 + Math.abs(i - 3), 1, 4); }
  // Face: eyes on the TV, on the phone or closed
  const e = hy + 1, brow = ['#b8862f', '#2a1636', '#6b3f2a', '#cfc6cc'][g], yawn = mood === 'bored' && frame === 1 && (g === 0 || g === 2), shut = yawn || doze, phone = g === 1 && mood === 'bored', drink = g === 1 && mood === 'content' && frame === 1;
  disc(c, '#e8736a', hx - 8, e + 6, 2, 1); disc(c, '#e8736a', hx + 6, e + 6, 2, 1); R(c, b.shade, hx - 1, e + 1, 2, 4); R(c, b.shade, hx - 3, e + 4, 3, 1);
  for (const x of [hx - 6, hx + 5]) {
    if (shut) R(c, K, x - 2, e + 1, 5, 1); else { disc(c, '#ffffff', x, e, 3, mood === 'great' ? 3 : 2); if (phone) R(c, K, x - 1, e + 1, 2, 2); else if (mood === 'great') { R(c, K, x - 2, e - 2, 3, 4); R(c, '#ffffff', x - 1, e - 2, 1, 1); } else { R(c, K, x - 2, e - 1, 2, 3); R(c, '#ffffff', x - 2, e - 1, 1, 1); } if (mood === 'bored') { R(c, b.shade, x - 3, e - 2, 6, 2); R(c, K, x - 3, e, 6, 1); } }
    if (g !== 0 || mood !== 'bored') R(c, brow, x - 3, e - (mood === 'great' ? 5 : 4), 5, 1);
  }
  if (g === 3) { for (const x of [hx - 10, hx + 1]) { R(c, K, x, e - 3, 9, 1); R(c, K, x, e + 4, 9, 1); R(c, K, x, e - 3, 1, 8); R(c, K, x + 8, e - 3, 1, 8); } R(c, K, hx - 1, e - 1, 2, 1); }
  if (mood === 'great') { R(c, LIP, hx - 6, e + 6, 1, 2); R(c, LIP, hx + 4, e + 6, 1, 2); R(c, '#6d2134', hx - 5, e + 7, 9, 2); R(c, '#6d2134', hx - 4, e + 9, 7, 2); R(c, '#6d2134', hx - 3, e + 11, 5, 1); R(c, '#ffffff', hx - 5, e + 7, 9, 1); R(c, '#e8736a', hx - 2, e + 10, 4, 1); }
  else if (yawn) disc(c, '#6d2134', hx - 1, e + 9, 3, 3); else if (doze) disc(c, '#6d2134', hx - 1, e + 9, 2, 1 + frame); else if (mood === 'bored') { R(c, LIP, hx - 4, e + 9, 7, 1); R(c, LIP, hx + 2, e + 10, 2, 1); } else { R(c, LIP, hx - 4, e + 9, 7, 1); R(c, LIP, hx - 5, e + 8, 1, 1); R(c, LIP, hx + 3, e + 8, 1, 1); }
  // Arms: everybody has their own habits
  const L = m - b.half - 1, T = b.top + 4, A = m + b.half - 4, lap = 60;
  if (mood === 'great') {
    if (g === 0) { arm(L, T, L - 7, T - 6, L - 6, hy - 14 + frame * 9, b.coat); arm(A, T, A + 8, T - 6, A + 6, hy - 14 + frame * 9, b.coat2); }
    if (g === 1) { arm(L, T, L - 8, T - 4, L - 9, hy - 16 + frame * 7, b.coat); arm(A, T, A + 6, 58, m + 10, lap, b.coat2); }
    if (g === 2) { arm(L, T, L - 6, T + 12, m - 6 - frame * 8, T + 8 - frame * 3, b.coat); arm(A, T, A + 7, T + 12, m + 1 + frame * 8, T + 8 - frame * 3, b.coat2); }
    if (g === 3) { arm(L, T, L - 4, 57, m - 12, lap, b.coat); arm(A, T, A + 9, T - 3, A + 9 - frame * 4, hy - 13 + frame * 4, b.coat2); }
  } else if (mood === 'content') {
    if (g === 0 || g === 2) { R(c, DIM, m - 11, 58, 24, 12); for (let i = 0; i < 6; i++) R(c, i % 2 ? W : '#d6455d', m - 12 + i * 4, 59, 4, 10); R(c, DIM, m + 9, 59, 3, 10); for (let i = 0; i < 9; i++) disc(c, i % 3 ? '#fff0a0' : '#ffd93b', m - 10 + i * 2.4, 57 - (i * 5) % 3, 2); arm(L, T, L - 2, 58, m - 16, lap, b.coat); if (frame) arm(A, T, A + 8, T + 10, hx + 4, e + 9, b.coat2); else arm(A, T, A + 5, 58, m + 7, 56, b.coat2); }
    if (g === 1) { arm(A, T, A + 6, 60, m + 8, lap + 2, b.coat2); const x = drink ? hx - 16 : m - 18, y = drink ? e + 9 : 52; line(c, '#d6455d', x + 6, y + 2, x + (drink ? 10 : 8), y - 6, 2); R(c, '#2f9c97', x, y, 11, 15); R(c, '#4fd8d2', x, y, 8, 15); R(c, W, x, y, 11, 2); arm(L, T, L - 5, T + 11, x + 3, y + 7, b.coat); }
    if (g === 3) { const k = frame ? 3 : 0; for (let y = 0; y < 14; y++) R(c, y % 4 < 2 ? '#4fd8d2' : '#2fb3ad', m - 9 + (y % 2), 60 + y, 17, 1); arm(L, T, L - 3, 57, m - 13, 55 + k, b.coat); arm(A, T, A + 5, 57, m + 8, 58 - k, b.coat2); line(c, '#d8dde3', m - 14, 50 + k, m + 6, 62); line(c, '#d8dde3', m + 14, 50 + 3 - k, m - 6, 62); }
  } else {
    if (g === 0) { arm(L, T, L - 3, 62, hx - 12, e + 9, b.coat); if (yawn) arm(A, T, A + 9, T + 8, hx + 2, e + 9, b.coat2); else arm(A, T, A + 5, 62, hx + 8, e + 9, b.coat2); }
    if (g === 1) { arm(L, T, L - 3, 59, m - 10, 55, b.coat); arm(A, T, A + 5, 60, m + 3, 57 - frame, b.coat2); R(c, '#33264f', m - 7, 47 - frame, 9, 14); R(c, K, m, 47 - frame, 2, 14); R(c, '#bff0ee', m - 7, 47 - frame, 7, 2); }
    if (g === 2) { arm(L, T, L - 2, 60, m - 8, 63, b.coat); if (yawn) arm(A, T, A + 9, T + 8, hx + 2, e + 9, b.coat2); else arm(A, T, A + 7, 62, hx + 11, e + 7, b.coat2); }
    if (g === 3) { arm(L, T, L - 2, 58, m - 9, 63, b.coat); arm(A, T, A + 4, 58, m + 4, 63, b.coat2); }
  }
  c.restore();
}
/** What stays behind on an empty place: a dent in the cushion and something of theirs */
function left(c: C, g: number, bed: boolean, rug: boolean) {
  const m = M; c.save(); c.translate(0, ROOF + 9); if (rug) { disc(c, DIM, m + 1, 65, 21, 5); disc(c, '#2f9c97', m, 63, 20, 5); disc(c, '#4fd8d2', m - 1, 62, 18, 4); } else { disc(c, DIM, m, 64, 19, 4); disc(c, DIM, m, 65, 12, 2); }
  if (bed) { R(c, '#4d86b0', m - 18, 52, 36, 12); R(c, '#79b8e0', m - 18, 52, 33, 10); R(c, '#a9d8f0', m - 18, 52, 33, 1); R(c, W, m - 18, 56, 36, 2); R(c, W, m - 10, 52, 2, 12); R(c, W, m + 8, 52, 2, 12); }
  else if (g === 0) { for (const x of [m - 6, m + 6]) disc(c, '#a9713f', x, 42, 3); disc(c, '#a9713f', m + 1, 47, 8, 7); disc(c, '#c98a52', m, 47, 7, 6); disc(c, '#a9713f', m + 1, 58, 9, 7); disc(c, '#c98a52', m, 58, 8, 7); disc(c, '#e3b98a', m, 59, 5, 4); R(c, K, m - 4, 46, 2, 2); R(c, K, m + 2, 46, 2, 2); R(c, K, m - 1, 49, 2, 1); }
  else if (g === 1) { R(c, '#e0518a', m - 10, 50, 20, 3); R(c, '#e0518a', m - 11, 52, 3, 8); R(c, '#a93266', m + 8, 52, 3, 8); R(c, '#ff86c0', m - 13, 57, 7, 7); R(c, '#e0518a', m + 6, 57, 7, 7); }
  else if (g === 2) { R(c, '#cbbfc4', m - 10, 54, 21, 10); R(c, W, m - 10, 53, 20, 10); for (let y = 56; y < 62; y += 2) R(c, '#8d7c92', m - 8, y, 16, 1); R(c, '#d6455d', m - 8, 55, 7, 3); }
  else { disc(c, '#8a5fa3', m - 1, 57, 8, 7); disc(c, '#b98ad0', m - 2, 57, 7, 6); for (let i = -4; i < 5; i += 3) line(c, '#8a5fa3', m - 4 + i, 53, m + i, 61); line(c, '#d8dde3', m - 8, 44, m + 6, 62); line(c, '#d8dde3', m + 8, 45, m - 8, 61); }
  c.restore();
}
/** Upholstery with round corners: light edge on top, shadow below and on the right */
function soft(c: C, x: number, y: number, w: number, h: number, r: number, base: string, hi: string, lo: string) {
  for (let k = 0; k < h; k++) { const d = k < r ? r - k : k > h - 1 - r ? k - (h - 1 - r) : 0, q = Math.round(r - Math.sqrt(Math.max(0, r * r - d * d))), a = x + q, n = w - q * 2; R(c, k < 2 ? hi : k > h - 4 ? lo : base, a, y + k, n, 1); if (k >= 2) R(c, lo, a + n - 3, y + k, 3, 1); }
}
/** Sofa and armchair: plump cushions, rolled arms, a crocheted blanket and pillows thrown on at random */
function seats(c: C) {
  disc(c, 'rgba(0,0,0,0.25)', 312, 236, 122, 6); disc(c, 'rgba(0,0,0,0.25)', 462, 236, 46, 5); for (const x of [214, 402, 434, 484]) { R(c, '#5f3320', x, 226, 7, 11); R(c, '#8a5a34', x, 226, 4, 11); }
  // Backrest with a curved top
  for (let i = 0; i < 206; i++) { const u = (i - 103) / 103, y = Math.round(150 + 5 * u * u + (Math.abs(u) > 0.9 ? ((Math.abs(u) - 0.9) * 10) ** 2 * 13 : 0)); R(c, '#c25a74', 209 + i, y, 1, 2); R(c, i > 198 ? '#7d2f47' : '#a8445e', 209 + i, y + 2, 1, 209 - y); }
  for (let i = 0; i < 6; i++) { const x = 232 + i * 32, y = 171 + (i % 2) * 11; R(c, '#7d2f47', x, y, 2, 2); R(c, '#c25a74', x - 5, y - 4, 4, 1); R(c, '#933a54', x + 2, y + 3, 5, 1); }
  R(c, '#8f3a52', 214, 203, 196, 18); R(c, '#2f6454', 438, 204, 48, 17);
  soft(c, 206, 200, 105, 20, 7, '#b04a64', '#d0708a', '#8f3a52'); soft(c, 311, 201, 105, 19, 7, '#b04a64', '#d0708a', '#8f3a52'); R(c, '#943a54', 206, 219, 212, 12); R(c, '#7d2f47', 206, 228, 212, 3);
  for (const x of [194, 407]) { soft(c, x, 174, 23, 56, 9, '#a8445e', '#d0708a', '#7d2f47'); disc(c, '#7d2f47', x + 11, 186, 6); disc(c, '#c25a74', x + 10, 185, 5); disc(c, '#a8445e', x + 10, 185, 3); }
  // Blanket over the backrest, slightly crooked
  for (let y = 0; y < 34; y++) for (let x = 0; x < 44; x += 4) R(c, ['#ffd93b', '#4fd8d2', '#fff4e6', '#f0803c'][(Math.floor(x / 4) + Math.floor(y / 5)) % 4], 316 + x + Math.round(y * 0.2), 149 + y, 4, 1); for (let x = 0; x < 44; x += 3) R(c, W, 323 + x, 183, 1, 2 + x % 2); for (let y = 0; y < 34; y++) R(c, DIM, 357 + Math.round(y * 0.2), 149 + y, 3, 1);
  const pillow = (x: number, y: number, a: string, b2: string, lean: number) => { for (let k = 0; k < 24; k++) { const q = Math.round(2.5 * Math.sin(k / 23 * Math.PI)), s2 = Math.round((12 - k) * lean); R(c, k > 21 ? b2 : a, x + s2 + q, y + k, 25 - q * 2, 1); R(c, b2, x + s2 + 20 - q, y + k, 5, 1); if (k % 6 === 3) for (let i = 4; i < 18; i += 6) R(c, b2, x + s2 + i, y + k, 2, 1); } }; pillow(219, 178, '#ffd23f', '#d99a1f', -0.3); pillow(380, 180, '#4fd8d2', '#2f9c97', 0.35);
  // Armchair in the green of the sofa in the office
  for (let i = 0; i < 74; i++) { const u = (i - 37) / 37, y = Math.round(140 + 14 * u ** 4 + (Math.abs(u) > 0.88 ? 8 : 0)); R(c, '#5aa58c', 425 + i, y, 1, 2); R(c, i > 68 ? '#2f6454' : '#3f7d6a', 425 + i, y + 2, 1, 209 - y); } for (const [x, y] of [[446, 162], [462, 172], [478, 162]]) R(c, '#2f6454', x, y, 2, 2); soft(c, 434, 201, 56, 19, 7, '#4f9580', '#6bb89d', '#2f6454'); R(c, '#3a7060', 434, 219, 56, 12); R(c, '#2f6454', 434, 228, 56, 3);
  for (const x of [420, 486]) soft(c, x, 180, 18, 50, 7, '#3f7d6a', '#5aa58c', '#2f6454'); for (let i = 0; i < 9; i++) R(c, i % 2 ? '#fff4e6' : '#e3c5d6', 444 + i * 4, 142, 4, 13); for (let i = 0; i < 9; i++) R(c, '#e3c5d6', 445 + i * 4, 155, 1, 2);
}
/** The living room, 520 × 298, from the same wallpaper, boards and window as the rooms of the house. Every station has its own colour. */
function room(c: C, slot: number) {
  const [a, b] = [['#a97b45', '#9d713e'], ['#3f8088', '#38757d'], ['#8a4672', '#7f3f68']][slot]; paper(c, a, b, FLOOR); planks(c, '#8a5a34', '#64401f', FLOOR); R(c, '#5f3320', 0, FLOOR - 7, AW, 7); R(c, '#c97c4a', 0, FLOOR - 7, AW, 1);
  // Window with the city at night, as in the office, with curtains
  R(c, '#e3b98a', 296, 36, 94, 72); R(c, '#1f1033', 301, 41, 84, 62); for (let i = 0; i < 22; i++) R(c, '#e3c5d6', 302 + (i * i * 31) % 82, 42 + (i * 47 + i * i) % 34, 1, 1); disc(c, '#fff0c9', 368, 54, 6); for (let i = 0; i < 7; i++) { const h = 14 + (i * 17) % 26; R(c, '#54294b', 301 + i * 12, 103 - h, 11, h); R(c, i % 3 ? '#ffe14d' : '#4fd8d2', 304 + i * 12, 107 - h, 2, 3); } R(c, '#e3b98a', 341, 36, 4, 72); R(c, '#c98a52', 294, 107, 98, 3);
  for (const x of [286, 384]) for (let y = 0; y < 80; y++) { const q = Math.round(2 * Math.sin(y / 9)) + (y > 40 ? 1 : 0), l = x - (x < 300 ? 0 : q); R(c, '#b03a48', l, 34 + y, 16 + q, 1); for (let i = 3; i < 15; i += 5) R(c, '#8a2c3a', x + i, 34 + y, 2, 1); R(c, '#d6455d', l, 34 + y, 1, 1); } R(c, '#5f3320', 280, 31, 126, 4); R(c, '#c97c4a', 280, 31, 126, 1);
  // Posters and the door to the bedrooms
  poster(c, 212, 46, 30, 42, '#79b8e0', W, '#3d7148'); poster(c, 252, 56, 24, 32, '#f7b84b', '#d6455d', '#5f3320'); poster(c, 422, 46, 34, 42, '#7cc576', '#ffe14d', '#3d7148');
  R(c, '#5f3320', 146, 72, 50, 134); R(c, '#c97c4a', 146, 72, 50, 1); R(c, '#160a22', 150, 76, 42, 130); R(c, '#9c5a34', 150, 76, 14, 130); R(c, '#c97c4a', 150, 76, 1, 130); R(c, '#7d4d2a', 162, 76, 2, 130); for (const y of [84, 144]) { R(c, '#7d4d2a', 153, y, 7, 50); R(c, '#8a4f2e', 154, y + 1, 6, 49); } R(c, '#ffd23f', 158, 139, 3, 3);
  // Low cabinet with the TV on top
  disc(c, 'rgba(0,0,0,0.25)', 74, 252, 72, 5); box(c, 8, 206, 132, 40, '#8d5a34', '#c98a52', '#5f3320'); for (const x of [12, 76]) { R(c, '#7d4d2a', x, 211, 60, 28); R(c, '#9c6a3e', x, 211, 60, 1); R(c, '#5f3320', x, 238, 60, 1); } R(c, '#ffd23f', 66, 224, 3, 4); R(c, '#ffd23f', 79, 224, 3, 4); for (const x of [14, 128]) R(c, '#4a2f22', x, 246, 6, 6);
  line(c, '#d9eef0', 72, 128, 46, 96, 2); line(c, '#d9eef0', 76, 128, 104, 100, 2); disc(c, '#d6455d', 46, 96, 3); disc(c, '#d6455d', 105, 100, 3); box(c, 10, 128, 128, 78, '#c97c4a', '#e3a56b', '#8a5a34'); R(c, K, 15, 134, 106, 66); R(c, '#ffe14d', 125, 138, 9, 9); R(c, '#b87a14', 129, 140, 2, 5); R(c, '#ffe14d', 125, 151, 9, 9); R(c, '#b87a14', 127, 155, 5, 2); for (let y = 168; y < 196; y += 4) R(c, W, 125, y, 9, 2);
  // Rug as in the office, floor lamp, sofa and armchair
  disc(c, '#5e2338', 300, 248, 172, 21); for (let i = 0; i < 44; i++) { const q = i / 44 * 6.283; R(c, '#c25060', 300 + Math.cos(q) * 156, 247 + Math.sin(q) * 16, 5, 2); }
  R(c, '#5f3320', 507, 96, 3, 142); disc(c, '#5f3320', 508, 238, 10, 3); for (let i = 0; i < 26; i++) { const x = 502 - i * 0.45, w = 14 + i * 0.9; R(c, i > 23 ? '#d99a1f' : '#ffe14d', x, 72 + i, w, 1); R(c, '#fff0a0', x, 72 + i, 3, 1); }
  seats(c); dither(c, K, 0, 0, AW, 5);
}
/** The cat, 44 × 26: curled up, frame 1 with the tail up */
function cat(c: C, frame: number) {
  const F = '#5b4a63', H = '#8d7c92', D = '#43354b'; if (frame) line(c, D, 37, 18, 42, 7, 3); else line(c, D, 34, 21, 41, 24, 3);
  disc(c, D, 26, 18, 14, 7); disc(c, F, 25, 17, 14, 7); disc(c, H, 22, 12, 8, 1); for (const x of [6, 14]) { R(c, F, x, 4, 3, 7); R(c, '#e8736a', x + 1, 6, 1, 3); } disc(c, D, 12, 16, 8, 7); disc(c, F, 11, 15, 8, 7); R(c, '#ffe14d', 6, 13, 3, frame ? 3 : 1); R(c, '#ffe14d', 12, 13, 3, frame ? 3 : 1); if (frame) { R(c, K, 7, 13, 1, 3); R(c, K, 13, 13, 1, 3); } R(c, '#e8736a', 9, 17, 2, 1); disc(c, W, 17, 23, 3, 1);
}
/** Light of the lamp and the flickering TV, painted over everything */
const glow = (c: C) => { for (let i = 0; i < 9; i++) disc(c, 'rgba(255,225,140,0.022)', 508, 100, 40 + i * 13, 34 + i * 12); for (let i = 0; i < 8; i++) disc(c, 'rgba(150,210,255,0.022)', 90, 176, 74 + i * 14, 50 + i * 9); };

type Part = { sprite: Sprite; place: Place; word: ReturnType<typeof text>; value: ReturnType<typeof text>; bars: Graphics };
export class Family {
  root = new Container(); private cache = new Map<string, Texture>(); private t = 0; private index = 0; private parts: Part[] = []; private head: ReturnType<typeof text>[] = []; private zzz: ReturnType<typeof text>[] = []; private cat: Sprite | null = null;
  constructor(private world: World, private state: () => S.State, private close: () => void) { this.root.visible = false; this.root.eventMode = 'static'; }
  get open() { return this.root.visible; } get station() { return this.index; }
  private art(key: string, w: number, h: number, paint: (c: C) => void) { let v = this.cache.get(key); if (!v) this.cache.set(key, v = tex(w, h, paint)); return v; }
  show(i: number) {
    const s = this.state(), st = s.stations[i], slot = S.slotOf(st), seating = SEATINGS[(s.seed + s.day * 2 + slot) % SEATINGS.length]; this.index = i; this.root.visible = true; this.root.removeChildren().forEach(n => n.destroy({ children: true }));
    const back = new Graphics().rect(0, 0, 1280, 640).fill({ color: INK, alpha: 0.72 }).rect(X - 10, Y - 10, AW * 2 + 20, AH * 2 + 20).fill(INK).rect(X - 6, Y - 6, AW * 2 + 12, AH * 2 + 12).fill(0x9c5a34).rect(X - 2, Y - 2, AW * 2 + 4, AH * 2 + 4).fill(INK); this.root.addChild(back);
    const put = (t: Texture, x: number, y: number) => { const n = new Sprite(t); n.scale.set(2); n.position.set(X + x * 2, Y + y * 2); this.root.addChild(n); return n; };
    put(this.art('room' + slot, AW, AH, c => room(c, slot)), 0, 0); put(this.world.lives[slot], 18, 139);
    this.zzz = [0, 1, 2].map(k => { const z = text(k === 1 ? 'Z' : 'z', 0, 0, 24 + k * 6, PAPER, { title: true }); this.root.addChild(z); return z; });
    const onRug = seating.cat[1] > 200, addCat = () => { this.cat = put(this.art('cat0', 44, 26, c => cat(c, 0)), seating.cat[0] - 22, seating.cat[1] - 24); }; if (!onRug) addCat();
    // Sofa first, then the rug in front of it
    const people: Sprite[] = []; for (const g of [2, 3, 1, 0].sort((p, q) => Number(seating.places[p].pose === 'rug') - Number(seating.places[q].pose === 'rug'))) people[g] = put(this.art(`gap${g}`, PW, PH, c => left(c, g, false, false)), 0, 0); if (onRug) addCat(); put(this.art('glow', AW, AH, glow), 0, 0);
    // Plate with station, programme and rating on top, values of the four groups below
    this.root.addChild(new Graphics().rect(X, Y, AW * 2, 56).fill(0x10201c).rect(X, Y + 56, AW * 2, 3).fill(INK).rect(X, Y + AH * 2 - 80, AW * 2, 80).fill(INK).rect(X, Y + AH * 2 - 80, AW * 2, 3).fill(0x9c5a34));
    this.head = [text(st.name, X + 20, Y + 13, 30, COLORS[slot], { title: true }), text('', X + 352, Y + 15, 28, PAPER), text('', X + AW * 2 - 136, Y + 15, 28, 0x9be08f, { right: true })]; this.root.addChild(...this.head, button('X (Esc)', X + AW * 2 - 112, Y + 9, 100, () => this.close(), true, 38));
    this.parts = S.GROUPS.map((_, g) => {
      const x = X + COLUMN[g] * 2, y = Y + AH * 2 - 72, f = new Sprite(groupFaces()[g]), bars = new Graphics(), word = text('', x + 36, y + 2, 25, PAPER), value = text('', x + 148, y + 42, 23, PAPER, { right: true }); f.scale.set(2); f.position.set(x, y + 1); this.root.addChild(f, bars, word, value); bars.position.set(x, y + 34); return { sprite: people[g], place: seating.places[g], bars, word, value };
    });
    this.root.addChild(text('Die Familie', X + 24, Y + AH * 2 - 70, 25, 0xe3c5d6), text(`vor ${i ? st.name : 'deinem Programm'}`, X + 24, Y + AH * 2 - 44, 23, 0xb99ac0, { max: 310 })); this.update(0);
  }
  hide() { this.root.visible = false; }
  update(dt: number) {
    if (!this.open) return; this.t += dt; const s = this.state(), st = s.stations[this.index], t = this.t; if (!st?.now) { this.close(); return; }
    const x = S.itemAt(S.planOf(st, s.day), s.minute), set = (n: { text: string }, v: string) => { if (n.text !== v) n.text = v; }, name = !x ? 'Testbild' : x.k === 'w' ? `Werbung: ${st.contracts.find(c => c.id === x.id)?.brand ?? x.brand ?? 'Reklame'}` : S.titleOf(st, x);
    set(this.head[1], name.length > 36 ? name.slice(0, 35).trimEnd() + '...' : name); set(this.head[2], `${Math.round(st.now.viewers)} Tsd.`); let bed = false;
    this.parts.forEach((p, g) => {
      // Everybody moves at their own pace, so nothing happens in step
      const mood = S.moodOf(s, st, g), share = st.now!.shares[g], pace = [1.25, 0.85, 1, 0.7][g], beat = t * pace + g * 2.3, pose = p.place.pose, rug = pose === 'rug'; bed ||= mood === 'asleep'; let key: string, paint: (c: C) => void, dx = 0, hop = 0;
      if (mood === 'asleep' || mood === 'away') { const b = mood === 'asleep'; key = `${b ? 'bed' : 'gap'}${g}${rug}`; paint = c => left(c, g, b, rug); }
      else { const frame = mood === 'great' ? Math.floor(beat * 3) % 2 : mood === 'content' ? (g === 3 ? Math.floor(beat * 3.4) % 2 : Number(beat % 5.3 < 1.1)) : g === 3 ? Number(beat % 3 < 1.5) : g === 1 ? Number(beat % 0.9 < 0.2) : Number(beat % 7 < 1.4);
        key = mood + g + frame + pose; paint = c => person(c, g, mood, frame, pose); if (mood === 'great') { hop = Math.round(Math.abs(Math.sin(beat * 4.7)) * (rug ? 9 : 3)); dx = Math.round(Math.sin(beat * 2.1) * 1.5); } else { hop = Math.sin(beat * 1.6) > 0.6 ? 1 : 0; dx = Math.round(Math.sin(beat * 0.37) * 1.6); } }
      p.sprite.texture = this.art(key, PW, PH, paint); p.sprite.position.set(X + (p.place.x - M + dx) * 2, Y + ((rug ? RUG - 2 : SEAT + 1) - ROOF - BOTTOM - hop) * 2); set(p.word, WORD[mood]); p.word.style.fill = { great: 0x9be08f, content: PAPER, bored: 0xffd9a0, away: 0xff9d93, asleep: 0xa9d8f0 }[mood]; set(p.value, `${Math.round(st.now!.groups[g])} Tsd.`);
      p.bars.clear(); for (let k = 0; k < 7; k++) p.bars.rect(k * 10, 14, 8, 12).fill(share * 100 > k * 10 + 3 ? GROUP_COLOR[g] : 0x4a3557);
    });
    if (this.cat) { const f = Number(t % 6.5 < 1.2); this.cat.texture = this.art('cat' + f, 44, 26, c => cat(c, f)); }
    this.zzz.forEach((z, k) => { const q = (t * 0.35 + k / 3) % 1; z.visible = bed; z.alpha = 1 - q; z.position.set(X + 340 + Math.round(Math.sin(q * 6 + k) * 4) * 2, Y + 310 - Math.round(q * 55) * 2); });
  }
}
