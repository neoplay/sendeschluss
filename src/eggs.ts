// Kleine Überraschungen beim Anklicken: nur fürs Auge, ohne Einfluss aufs Spiel. Der Mauszeiger bleibt absichtlich der normale Pfeil.
import { Container, Graphics, Sprite, type FederatedPointerEvent, type Texture } from 'pixi.js';
import { CAST, bust, disc, tex } from './art';
import { reel } from './detail';
import { sound } from './sound';
import { INK, PAPER, YOU } from './ui';

type Draw = (g: Graphics, t: number) => void;
/** Laufende Kurzauftritte. Derselbe Auftritt beginnt bei einem neuen Klick von vorn. */
class Acts {
  private list: { id: string; g: Graphics; t: number; len: number; draw: Draw; end?: () => void }[] = [];
  play(id: string, home: Container, len: number, draw: Draw, end?: () => void) { this.stop(id); const g = new Graphics(); g.eventMode = 'none'; home.addChild(g); this.list.push({ id, g, t: 0, len, draw, end }); draw(g, 0); }
  stop(id?: string) { this.list = this.list.filter(a => { if (id !== undefined && a.id !== id) return true; a.end?.(); a.g.destroy(); return false; }); }
  update(dt: number) { for (const a of [...this.list]) { a.t += dt; if (a.t >= a.len) this.stop(a.id); else a.draw(a.g.clear(), a.t); } }
}
const area = (home: Container, x: number, y: number, w: number, h: number, fn: () => void) => {
  const g = new Graphics().rect(x, y, w, h).fill({ color: 0xffffff, alpha: 0.001 }); g.eventMode = 'static'; g.on('pointertap', (e: FederatedPointerEvent) => { if (e.button === 0) fn(); }); home.addChild(g);
};

export interface Block { layer: number; x: number; y: number; w: number }
/** Draußen: Baum, Briefkasten, Mond und die Fenster der Hochhäuser */
export class StreetEggs {
  private acts = new Acts(); private crown: Sprite; private front = new Container(); private nightcap = new Container(); private rooms = new Container(); private shakes = 0;
  constructor(house: Container, private city: Container, private moon: Sprite, private gy: number) {
    this.crown = new Sprite(tex(58, 46, c => { for (const [a, b, q] of [[12, -44, 17], [0, -34, 12], [25, -35, 12]]) { disc(c, '#316344', a + 17, b + 65, q); disc(c, '#5b9a64', a + 15, b + 62, q - 2); } })); this.crown.position.set(89, gy - 63);
    house.addChild(this.crown, this.front); area(house, 90, gy - 62, 54, 46, () => this.tree()); area(house, 782, gy - 26, 18, 24, () => this.mail());
    city.addChildAt(this.nightcap, city.getChildIndex(moon) + 1); city.addChild(this.rooms);
  }
  update(dt: number) { this.nightcap.position.copyFrom(this.moon.position); this.nightcap.alpha = this.moon.alpha; this.acts.update(dt); }
  private tree() {
    const gy = this.gy, n = ++this.shakes; sound.play('rascheln');
    this.acts.play('blaetter', this.front, 2.4, (g, t) => {
      this.crown.x = 89 + (t < 0.7 ? Math.round(Math.sin(t * 38) * 2 * (1 - t / 0.7)) : 0);
      for (let i = 0; i < 12; i++) { const q = t - i * 0.06, y = gy - 50 + (i * 17) % 26 + q * (26 + (i * 7) % 16); if (q > 0 && y < gy) g.rect(Math.round(94 + (i * 31) % 46 + Math.sin(q * 5 + i) * 4), Math.round(y), 3, 2).fill(i % 3 ? 0x5b9a64 : 0xf7b84b); }
    }, () => { this.crown.x = 89; });
    this.acts.play('vogel', this.front, 3, (g, t) => { const x = Math.round(120 + t * 62), y = Math.round(gy - 58 - t * 52 - Math.sin(t * 9) * 3), up = Math.floor(t * 12) % 2; g.rect(x, y, 7, 4).rect(x + 6, y - 2, 4, 4).rect(x - 3, y + 1, 3, 2).fill(0xd6455d).rect(x + 10, y - 1, 2, 1).fill(YOU).rect(x + 8, y - 1, 1, 1).fill(INK).rect(x + 1, up ? y - 4 : y + 3, 4, 4).fill(0x8a2f3e); });
    if (n % 5 === 0) this.acts.play('kassette', this.front, 6, (g, t) => { // jede fünfte Erschütterung
      if (t > 5 && Math.floor(t * 8) % 2) return; const f = Math.min(t, 0.75), hop = t > 0.75 && t < 1.15 ? Math.sin((t - 0.75) / 0.4 * Math.PI) * 6 : 0, x = 134, y = Math.round(Math.min(gy - 11, gy - 48 + f * f * 72) - hop); if (t > 0.72 && t < 0.8) sound.play('klack');
      g.rect(x, y, 18, 12).fill(INK).rect(x + 1, y + 1, 16, 10).fill(0x59324f).rect(x + 3, y + 2, 12, 3).fill(PAPER).rect(x + 4, y + 6, 4, 4).rect(x + 10, y + 6, 4, 4).fill(0xb8c8d0).rect(x + 5, y + 7, 2, 2).rect(x + 11, y + 7, 2, 2).fill(INK);
    });
  }
  private mail() {
    const x = 784, y = this.gy - 24; sound.play('klack');
    this.acts.play('post', this.front, 2.2, (g, t) => {
      const o = Math.round(9 * Math.min(1, t / 0.15, (2.2 - t) / 0.15)), look = t < 1 ? -1 : 1; g.rect(x + 1, y + 4, 12, o).fill(INK).rect(x + 1, y + 3, 12, 2).fill(0xfff0a0);
      if (o === 9 && !(t > 0.95 && t < 1.08)) for (const e of [2, 8]) g.rect(x + e, y + 7, 4, 4).fill(0xffffff).rect(x + e + (look > 0 ? 2 : 0), y + 8, 2, 2).fill(INK);
    }); }
  private sleepy() {
    sound.play('gaehnen');
    this.acts.play('mond', this.nightcap, 4.5, (g, t) => {
      const d = Math.round(Math.min(0, -26 + t * 90)); // Mütze fällt von oben auf den Kopf
      for (let i = 0; i < 13; i++) g.rect(8 + Math.round(i * 1.7), 6 - i + d, 24 - Math.round(i * 1.8), 2).fill(i % 4 < 2 ? 0xd6455d : 0xe8736a); g.rect(5, 6 + d, 30, 5).fill(0xffffff).rect(29, -9 + d, 6, 6).fill(0xffffff);
      g.rect(11, 18, 6, 2).rect(23, 18, 6, 2).fill(0x7a5a3a); const yawn = t > 0.4 && t < 1.9 ? Math.round(Math.sin((t - 0.4) / 1.5 * Math.PI) * 8) : 0; g.rect(17, 25, 7, 2 + yawn).fill(0x8a2f3e);
      for (let i = 0; i < 3; i++) { const q = (t - 1.9 - i * 0.5) / 1.4; if (q > 0 && q < 1) { const zx = Math.round(38 + q * 16), zy = Math.round(8 - q * 18); g.rect(zx, zy, 5, 1).rect(zx + 3, zy + 1, 1, 1).rect(zx + 2, zy + 2, 1, 1).rect(zx + 1, zy + 3, 1, 1).rect(zx, zy + 4, 5, 1).fill(0xffffff); } }
    });
  }
  private dance(i: number, x: number, y: number) {
    sound.play('greif');
    this.acts.play('fenster' + i, this.rooms, 6, (g, t) => {
      const p = Math.floor(t * 5) % 4, s = [-1, 0, 1, 0][p], X = x + s, up = p % 2; g.rect(x - 3, y - 4, 11, 14).fill(INK).rect(x - 2, y - 3, 9, 12).fill(0xffe9a0);
      g.rect(X + 1, y - 2, 3, 3).rect(X + 1, y + 1, 3, 4).rect(X + (up ? 0 : 1), y + 5, 1, 4).rect(X + (up ? 4 : 3), y + 5, 1, 4).rect(X - 1, y + (up ? -1 : 2), 2, 1).rect(X + 4, y + (up ? 2 : -1), 2, 1).fill(0x59324f);
    });
  }
  /** Trifft der Klick den Mond, setzt er die Schlafmütze auf */
  moonAt(x: number, y: number) { const hit = this.moon.alpha > 0.4 && Math.hypot(x - this.moon.x - 20, y - this.moon.y - 20) < 19; if (hit) this.sleepy(); return hit; }
  /** Klick in den Himmel oder auf ein Hochhaus. night: Es ist dunkel genug für Licht in den Fenstern. */
  sky(x: number, y: number, blocks: Block[], wins: { x: number; y: number; layer: number }[], night: boolean, tower: (x: number, y: number) => boolean) {
    const at = blocks.filter(b => x >= b.x && x < b.x + b.w && y >= b.y).sort((a, b) => b.layer - a.layer)[0], hidden = (!at || at.layer < 1) && tower(x, y);
    if (hidden) return;
    if (!at) { this.moonAt(x, y); return; }
    if (!night) return; let best = -1, near = 9;
    wins.forEach((w, i) => { const d = Math.hypot(w.x + 2.5 - x, w.y + 3 - y); if (w.layer === at.layer && w.x >= at.x && w.x < at.x + at.w && d < near) { near = d; best = i; } });
    if (best >= 0) this.dance(best, wins[best].x, wins[best].y);
  }
}

/** Drinnen: Pudding, Pokale, Drehknöpfe und Filmspulen. back liegt hinter Figuren und Knöpfen, front davor. */
export class RoomEggs {
  back = new Container(); hits = new Container(); front = new Container(); /** Die Kochmütze ist gerade in der Luft */ hat = false;
  private acts = new Acts(); private puddings: Sprite[] = []; private cups?: Texture[]; private hatTex?: Texture; private reels?: Texture[]; private poked: number[] = []; private t = 0;
  constructor() { for (const c of [this.back, this.front]) { c.scale.set(2); c.eventMode = 'none'; } this.hits.scale.set(2); }
  clear() { this.acts.stop(); this.hat = false; this.poked = []; this.puddings = []; for (const c of [this.back, this.hits, this.front]) c.removeChildren().forEach(n => n.destroy()); }
  update(dt: number) { this.t += dt; this.acts.update(dt); }
  enter(id: string, free: () => boolean) {
    this.clear(); const on = (x: number, y: number, w: number, h: number, fn: () => void) => area(this.hits, x, y, w, h, () => { if (free()) fn(); });
    if (id === 'kantine') {
      this.cups ??= ['#7cc576', '#e8736a', '#ffd23f', '#b5532f', '#f08bb8'].map(col => tex(28, 17, c => { disc(c, col, 14, 8, 13, 8); disc(c, '#ffffff', 10, 5, 3, 2); }));
      this.cups.forEach((c, i) => { const s = new Sprite(c); s.anchor.set(0.5, 1); s.position.set(44 + i * 48, 298); this.back.addChild(s); this.puddings.push(s); on(26 + i * 48, 278, 36, 26, () => this.wobble(i)); });
    } else if (id.startsWith('chef')) on(246, 94, 54, 24, () => this.party());
    else if (id === 'labor') on(16, 286, 152, 20, () => this.static());
    else if (id === 'boerse') on(12, 270, 68, 40, () => this.film());
  }
  private wobble(i: number) {
    const s = this.puddings[i]; sound.play('boing'); this.acts.play('pudding' + i, this.back, 1.6, (_, t) => { const q = Math.sin(t * 24) * 0.32 * Math.exp(-2.6 * t); s.scale.set(1 - q, 1 + q); }, () => s.scale.set(1));
    this.poked[i] = this.t; if (this.hat || this.poked.filter(p => this.t - p < 4).length < 5) return;
    // Alle fünf in vier Sekunden: Da hält es auch die Mütze nicht mehr
    this.poked = []; this.hat = true; const h = new Sprite(this.hatTex ??= tex(150, 40, c => bust(c, CAST.loeffel, 0))); h.anchor.set(0.5, 1); this.front.addChild(h);
    this.acts.play('muetze', this.front, 2, (_, t) => { const k = 1 - t / 2; h.position.set(85, 101 - Math.round(Math.abs(Math.sin(t * 8)) * 14 * k)); h.rotation = Math.round(Math.sin(t * 13) * 4 * k) / 14; }, () => { h.destroy(); this.hat = false; });
  }
  private party() {
    sound.play('funkeln'); this.acts.play('konfetti', this.front, 3.6, (g, t) => {
      for (const [i, x, y] of [[0, 259, 98], [1, 285, 103], [2, 268, 112]]) { const q = Math.floor(t * 9 + i * 2) % 5, r = [0, 2, 4, 2, 0][q]; if (t < 1.8 && r) g.rect(x - r, y, r * 2 + 1, 1).rect(x, y - r, 1, r * 2 + 1).fill(0xffffff); }
      for (let i = 0; i < 90; i++) { const q = t - (i % 15) * 0.06, y = -6 + q * (110 + (i * 13) % 70); if (q > 0 && y < 318) g.rect(Math.round((i * 73) % 636 + Math.sin(q * 4 + i) * 6), Math.round(y), Math.floor(q * 8 + i) % 2 ? 4 : 2, 3).fill([0xffd23f, 0xd6455d, 0x4fd8d2, 0x7cc576, 0xf08bb8][i % 5]); }
    });
  }
  private static() {
    sound.play('knistern'); this.acts.play('haare', this.back, 2.2, (g, t) => {
      for (let i = 0; i < 7; i++) { const x = 25 + i * 22, a = i * 2 + Math.floor(t * 14) * (i % 2 ? -0.7 : 0.7); g.circle(x, 295, 5).fill(0xb8c8d0); for (let k = 0; k < 5; k++) g.rect(Math.round(x + Math.cos(a) * k), Math.round(295 + Math.sin(a) * k), 1, 1).fill(0xd6455d); }
      const grow = Math.min(1, t / 0.12, (2.2 - t) / 0.3), j = Math.floor(t * 20) % 2; // Haarspitzen rund um den Kopf, dahinter
      for (let i = 0; i < 13; i++) { const a = Math.PI * (1.04 + i * 0.077), len = 42 + (18 + (i * 7) % 9) * grow + (i % 2 ? j : -j) * 2; for (let r = 36; r < len; r += 2) { const w = Math.max(2, 9 - Math.floor((r - 40) / 3.5)); g.rect(Math.round(85 + Math.cos(a) * r - w / 2), Math.round(157 + Math.sin(a) * r - w / 2), w, w).fill(0xf4efe6); } }
      if (j) for (const [x, y] of [[34, 112], [134, 118], [28, 150], [140, 146]]) g.rect(x, y, 5, 2).rect(x + 3, y + 2, 2, 3).rect(x, y + 5, 5, 2).fill(YOU);
    });
  }
  private film() {
    this.reels ??= [17, 12].map(r => tex(r * 2 + 3, r * 2 + 3, c => reel(c, r + 1, r + 1, r))); sound.play('schnurren');
    const s = this.reels.map((x, i) => { const q = new Sprite(x), r = [17, 12][i]; q.pivot.set(r + 1.5, r + 1.5); q.position.set([30, 66][i] + 0.5, [288, 296][i] + 0.5); return q; });
    this.acts.play('film', this.back, 3.2, (g, t) => {
      s.forEach((q, i) => { q.rotation = Math.floor(t * 14) * 0.31 * (i ? 1.4 : 1); }); const from = 72 + Math.max(0, t - 1.6) * 420, to = Math.min(640, 72 + t * 420); if (to <= from) return;
      g.rect(from, 299, to - from, 15).fill(INK); for (let x = 72 - 22 + (t * 420) % 22; x < to; x += 22) { const a = Math.max(from, x + 2), b = Math.min(to, x + 20); if (b > a) g.rect(a, 303, b - a, 7).fill([0x79b8e0, 0xf7b84b, 0xe8736a][((Math.floor((x - t * 420) / 22) % 3) + 3) % 3]); }
      for (let x = 72 + (t * 420) % 6; x < to - 2; x += 6) if (x > from) g.rect(x, 300, 2, 2).rect(x, 311, 2, 2).fill(PAPER);
    }, () => s.forEach(q => q.destroy())); this.back.addChild(...s);
  }
}
