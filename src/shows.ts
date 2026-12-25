// Bewegte Bühnenbilder je Genre, werden niedrig aufgelöst zu Pixelgrafik gerendert.
import type { Graphics } from 'pixi.js';
import type { GenreId } from './sim';

/** Kleine Bühnenbilder je Genre, gezeichnet auf 200 × 112. */
export function drawShow(g: Graphics, genre: GenreId | 'werbung' | 'news' | null, t: number) {
  g.clear();
  const wob = Math.sin(t * 3), slow = Math.sin(t * 1.2);
  if (!genre) { // eigenes Testbild
    [0xfff4e6, 0xf7b84b, 0x7cc576, 0xf08bb8, 0xe8736a, 0x79b8e0].forEach((c, i) => g.rect(i * 34, 0, 34, 112).fill(c));
    g.circle(100, 56, 36).fill(0x3a1d3f).circle(88, 50, 5).circle(112, 50, 5).fill(0xfff4e6);
    g.moveTo(100 + 14 * Math.cos(Math.PI * 1.15), 78 + 14 * Math.sin(Math.PI * 1.15)).arc(100, 78, 14, Math.PI * 1.15, Math.PI * 1.85).stroke({ width: 4, color: 0xfff4e6 });
    return;
  }
  const person = (x: number, y: number, coat: number, skin = 0xf3c19a, hair = 0x4a2a22) => {
    g.roundRect(x - 17, y + 14, 34, 60, 14).fill(coat);
    g.circle(x, y, 14).fill(skin).ellipse(x, y - 10, 15, 8).fill(hair);
    g.circle(x - 5, y + 1, 1.8).circle(x + 5, y + 1, 1.8).fill(0x2a1636);
  };
  if (genre === 'werbung') { // Reklame: Wunderdose im Strahlenkranz
    g.rect(0, 0, 200, 112).fill(0x4fd8d2); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t * 0.4; g.poly([100, 58, 100 + Math.cos(a) * 150, 58 + Math.sin(a) * 150, 100 + Math.cos(a + 0.26) * 150, 58 + Math.sin(a + 0.26) * 150]).fill(0xfff4e6); }
    const y = 26 + Math.abs(wob) * -5; g.rect(74, y + 6, 52, 64).ellipse(100, y + 70, 26, 8).fill(0xd6455d).ellipse(100, y + 6, 26, 8).fill(0xffb0a0).rect(74, y + 24, 52, 24).fill(0xffe14d); g.star(100, y + 36, 5, 10, 5).fill(0xd6455d);
    g.rect(0, 98, 200, 14).fill(0x2a1636); for (let i = 0; i < 9; i++) g.rect(((i * 26 - t * 30) % 234 + 234) % 234 - 20, 103, 16, 4).fill(0xffe14d);
  } else if (genre === 'news') { // Studio: Sprecherin am Pult vor Stadtkarte und Laufband
    g.rect(0, 0, 200, 112).fill(0x2f4a7d).rect(112, 12, 74, 48).fill(0x79b8e0).poly([118, 52, 130, 26, 148, 38, 164, 20, 180, 52]).fill(0x7cc576).circle(150, 34, 4 + wob).fill(0xd6455d);
    for (let i = 0; i < 6; i++) g.rect(6 + i * 16, 8 + (i % 2) * 5, 10, 3).fill({ color: 0xffffff, alpha: 0.25 });
    person(62, 40, 0xd6455d, 0xc98a62, 0x2a1636); g.poly([62, 60, 54, 54, 70, 54]).fill(0xfff4e6); g.rect(0, 78, 200, 20).fill(0xfff4e6).rect(0, 78, 200, 3).fill(0xf7b84b).rect(78, 68, 24, 12).fill(0xffffff).rect(81, 71, 16, 1).rect(81, 74, 12, 1).fill(0x2a1636);
    g.rect(0, 98, 200, 14).fill(0xd6455d); for (let i = 0; i < 8; i++) g.rect(((i * 34 - t * 26) % 272 + 272) % 272 - 34, 103, 10 + (i * 7) % 16, 4).fill(0xffffff);
  } else if (genre === 'krimi') {
    g.rect(0, 0, 200, 112).fill(0x59324f).poly([150, 0, 60, 112, 200, 112]).fill({ color: 0xffd9a0, alpha: 0.35 }).rect(0, 92, 200, 20).fill(0x3b2036);
    person(78, 48, 0xb98a58); g.ellipse(78, 36, 25, 5).fill(0x6b4630).roundRect(65, 20, 26, 16, 5).fill(0x6b4630);
    const x = 126 + slow * 12; g.moveTo(x - 8, 74).lineTo(x - 22, 92).stroke({ width: 6, color: 0x2a1636 }).circle(x, 64, 14).fill({ color: 0xd8f3ff, alpha: 0.7 }).stroke({ width: 4, color: 0xf7b84b });
  } else if (genre === 'komoedie') {
    g.rect(0, 0, 200, 112).fill(0xf7b84b).rect(0, 88, 200, 24).fill(0xd98324);
    person(66, 46, 0x4f86c6); person(134, 46 + Math.abs(wob) * 4, 0xd6455d, 0xc98a62);
    const p = (t * 0.6) % 1; g.ellipse(80 + p * 44, 44 - Math.sin(p * Math.PI) * 32, 13, 5).fill(0xfff4e6).ellipse(80 + p * 44, 40 - Math.sin(p * Math.PI) * 32, 8, 5).fill(0xf08bb8);
  } else if (genre === 'abenteuer') {
    g.rect(0, 0, 200, 112).fill(0x8fd3e8).circle(158, 26, 13).fill(0xfff0a8).poly([0, 90, 44, 40, 92, 92]).fill(0x5b9a64).poly([60, 95, 128, 50, 200, 95]).fill(0x427d54).rect(0, 88, 200, 24).fill(0x316344);
    const y = 34 + slow * 6; g.circle(98, y, 24).fill(0xe8736a).ellipse(98, y, 9, 24).fill(0xfff4e6).moveTo(82, y + 18).lineTo(90, y + 38).moveTo(114, y + 18).lineTo(106, y + 38).stroke({ width: 2, color: 0x4a2a22 }).roundRect(88, y + 37, 20, 13, 3).fill(0x8a5a34);
  } else if (genre === 'doku') {
    g.rect(0, 0, 200, 112).fill(0x2f7fa8).rect(0, 84, 200, 28).fill(0x1f5a7d);
    for (let i = 0; i < 5; i++) { const x = ((i * 53 + t * 14) % 240) - 20, y = 22 + ((i * 37) % 56); g.ellipse(x, y, 13, 7).fill([0xf7b84b, 0xf08bb8, 0xfff4e6][i % 3]).poly([x - 11, y, x - 21, y - 7, x - 21, y + 7]).fill([0xf7b84b, 0xf08bb8, 0xfff4e6][i % 3]).circle(x + 6, y - 1, 1.6).fill(0x2a1636); }
    for (let i = 0; i < 6; i++) g.moveTo(16 + i * 34, 112).quadraticCurveTo(16 + i * 34 + wob * 7, 94, 20 + i * 34, 80).stroke({ width: 5, color: 0x5fb387 });
  } else if (genre === 'show') {
    g.rect(0, 0, 200, 112).fill(0xb83a78); for (let i = 0; i < 5; i++) g.poly([100, 112, i * 50 - 14 + wob * 6, 0, i * 50 + 14 + wob * 6, 0]).fill({ color: 0xffd1e6, alpha: 0.25 });
    g.ellipse(100, 104, 78, 13).fill(0xffe14d); person(100, 42, 0x3a1d3f, 0xc98a62, 0xfff4e6); g.poly([100, 60, 88, 54, 88, 67]).poly([100, 60, 112, 54, 112, 67]).fill(0xffe14d);
    for (let i = 0; i < 9; i++) g.circle(12 + i * 22, 8, 4).fill((i + Math.floor(t * 3)) % 2 ? 0xffe14d : 0xfff4e6);
  } else if (genre === 'kinder') {
    g.rect(0, 0, 200, 112).fill(0xffe48a).circle(30, 100, 40).circle(170, 104, 46).fill(0x86c95f);
    const y = 78 - Math.abs(Math.sin(t * 2.4)) * 16; // wuscheliges Wollknäuel mit Gummistiefeln
    for (let i = 0; i < 12; i++) g.circle(100 + Math.cos(i / 12 * 6.283) * 25, y - 18 + Math.sin(i / 12 * 6.283) * 23, 9).fill(0xf0803c);
    g.circle(100, y - 18, 27).fill(0xf59a55).circle(91, y - 24, 8).circle(110, y - 24, 8).fill(0xffffff).circle(93, y - 23, 3).circle(108, y - 23, 3).fill(0x2a1636).moveTo(100 + 9 * Math.cos(0.2), y - 14 + 9 * Math.sin(0.2)).arc(100, y - 14, 9, 0.2, 2.9).stroke({ width: 3, color: 0x2a1636 });
    g.roundRect(84, y + 9, 13, 16, 4).roundRect(104, y + 9, 13, 16, 4).fill(0x4f86c6);
  } else if (genre === 'romanze') {
    g.rect(0, 0, 200, 112).fill(0xe79ab0).circle(100, 66, 34).fill(0xffd9a0).rect(0, 78, 200, 34).fill(0xa65f9b);
    person(82, 48, 0x4d5aa8, 0xc98a62); person(118, 48, 0xfff4e6, 0xf3c19a, 0xb5532f);
    const y = 22 + wob * 3; g.circle(95, y, 6).circle(105, y, 6).poly([89.5, y + 3, 110.5, y + 3, 100, y + 15]).fill(0xd6455d);
  } else {
    g.rect(0, 0, 200, 112).fill(0x3b3566).circle(150, 28, 17).fill(0xe9e4ff).poly([20, 112, 20, 60, 45, 34, 70, 60, 70, 112]).fill(0x1f1a3d).rect(38, 66, 12, 16).fill(Math.sin(t * 9) > -0.6 ? 0xffe14d : 0x544b8c);
    const x = 122 + slow * 12, y = 66 + wob * 4; // Gespenst mit Nachtmütze
    g.circle(x, y, 20).rect(x - 20, y, 40, 26).circle(x - 13, y + 26, 7).circle(x, y + 26, 7).circle(x + 13, y + 26, 7).fill(0xf4f1ff).poly([x - 17, y - 11, x + 17, y - 11, x + 26, y - 33]).fill(0xe8736a).circle(x + 26, y - 33, 5).fill(0xfff4e6).ellipse(x - 7, y, 3, 5).ellipse(x + 7, y, 3, 5).ellipse(x, y + 12, 5, 6).fill(0x3b3566);
  }
}

