// Rooms from the inside: painted sets with things to operate (1280 × 640).
import { Container, Graphics, Rectangle, Sprite, Texture, type FederatedPointerEvent } from 'pixi.js';
import * as S from './sim';
import type { Item } from './sim';
import * as T from './texts';
import { CAST, R, bust, disc, dither, paper, planks, tex, type C } from './art';
import { GROUP_COLOR, GROUP_SHORT, finishScene, groupFaces } from './detail';
import { RoomEggs } from './eggs';
import { sound, type Sfx } from './sound';
import { input } from './touch';
import type { World } from './world';
import { COLORS, INK, NIGHT_BLUE, NIGHT_TEXT, PAPER, YOU, bevel, bubble, button, hot, moon, tab, text } from './ui';
import * as records from './records';

export interface Host { s: S.State; world: World; changed(): void; close(): void; sleep(until: number): void; papers(): void; records(): void }
interface Carry { kind: S.Kind; id: number; from: Item | null; node: Container; sx: number; sy: number; sticky: boolean; key?: string; guess?: { at: number; r: S.Rating } | null; no?: string }
/** start returns the best start time of a programme in this city */
type Sort = readonly [string, (a: S.Owned, b: S.Owned, start: (id: number) => number) => number];
/** Sort orders for the tapes, the same ones in the planning office and when selling */
const SORTS = {
  strong: ['Stärkste zuerst', (a: S.Owned, b: S.Owned) => S.PROGRAMMES[b.id].quality * b.fresh - S.PROGRAMMES[a.id].quality * a.fresh],
  weak: ['Schwächste zuerst', (a: S.Owned, b: S.Owned) => S.PROGRAMMES[a.id].quality * a.fresh - S.PROGRAMMES[b.id].quality * b.fresh],
  start: ['Beste Startzeit', (a: S.Owned, b: S.Owned, start: (id: number) => number) => start(a.id) - start(b.id) || S.PROGRAMMES[b.id].quality * b.fresh - S.PROGRAMMES[a.id].quality * a.fresh],
  qual: ['Qualität', (a: S.Owned, b: S.Owned) => S.PROGRAMMES[b.id].quality - S.PROGRAMMES[a.id].quality],
  fresh: ['Aktualität', (a: S.Owned, b: S.Owned) => b.fresh - a.fresh || S.PROGRAMMES[b.id].quality - S.PROGRAMMES[a.id].quality],
  rating: ['Letzte Quote', (a: S.Owned, b: S.Owned) => (b.seen?.viewers ?? -1) - (a.seen?.viewers ?? -1)],
  long: ['Längste zuerst', (a: S.Owned, b: S.Owned) => S.PROGRAMMES[b.id].len - S.PROGRAMMES[a.id].len],
  short: ['Kürzeste zuerst', (a: S.Owned, b: S.Owned) => S.PROGRAMMES[a.id].len - S.PROGRAMMES[b.id].len],
  pricey: ['Höchster Erlös', (a: S.Owned, b: S.Owned) => S.resale(b) - S.resale(a)],
  cheap: ['Niedrigster Erlös', (a: S.Owned, b: S.Owned) => S.resale(a) - S.resale(b)],
  title: ['Titel A bis Z', (a: S.Owned, b: S.Owned) => S.PROGRAMMES[a.id].title.localeCompare(S.PROGRAMMES[b.id].title, 'de')],
} satisfies Record<string, Sort>;
const LOSS = 0xb03a48; // text about something you are about to lose
const PX = 92, PY = 98, PH = 73, CELL = 61; // grid of the schedule
const num = (c: string) => parseInt(c.slice(1), 16), cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '.' : s);
const k = (n: number) => Math.round(n) + ' Tsd.';
const counter = (c: C, y: number, a: string, hi: string, lo: string, w = 640) => { R(c, hi, 0, y, w, 6); R(c, a, 0, y + 6, w, 320); R(c, lo, 0, y + 6, w, 3); for (let x = 10; x < w; x += 70) { R(c, lo, x, y + 18, 54, 60); R(c, a, x + 2, y + 20, 52, 58); } };
const wood = (c: C, x: number, y: number, w: number, h: number) => { R(c, '#3a1d22', x, y, w, h); R(c, '#9c5a34', x + 2, y + 2, w - 4, h - 4); R(c, '#c97c4a', x + 2, y + 2, w - 4, 2); R(c, '#5f3320', x + 6, y + 6, w - 12, h - 12); };
const office = (c: C, day: boolean) => { paper(c, '#82354a', '#772d42', 220); planks(c, '#8a5a34', '#64401f', 220); R(c, '#e3b98a', 40, 24, 180, 120); R(c, day ? '#7cc5de' : '#1f1033', 46, 30, 168, 108); if (day) { for (const [x, y] of [[80, 52], [168, 44]]) { disc(c, '#ffffff', x, y, 12, 5); disc(c, '#ffffff', x + 8, y - 4, 7, 5); } } else for (let i = 0; i < 40; i++) R(c, '#e3c5d6', 48 + (i * i * 31) % 160, 32 + (i * 47 + i * i) % 70, 1, 1); for (let i = 0; i < 9; i++) { const h = 24 + (i * 17) % 40; R(c, day ? '#8d4c72' : '#54294b', 46 + i * 19, 138 - h, 17, h); R(c, day ? '#4a2457' : '#ffe14d', 51 + i * 19, 142 - h, 3, 4); } R(c, '#e3b98a', 127, 24, 5, 120); disc(c, '#5e2338', 320, 288, 250, 20); R(c, '#3f7d6a', 60, 176, 280, 60); R(c, '#5aa58c', 60, 176, 280, 6); R(c, '#4f9580', 40, 222, 320, 40); R(c, '#6bb89d', 60, 222, 280, 4); R(c, '#2f6454', 30, 200, 32, 70); R(c, '#2f6454', 338, 200, 32, 70); R(c, '#3f7d6a', 30, 200, 32, 6); R(c, '#3f7d6a', 338, 200, 32, 6); R(c, '#ffd23f', 72, 192, 50, 32); R(c, '#d99a1f', 112, 192, 10, 32); };
const roof = (c: C, day: boolean) => {
  const sky = day ? ['#4a9fc9', '#62b3d6', '#7cc5de', '#9bd6e2', '#bfe4e0'] : ['#150a26', '#1f1033', '#2a1640', '#4a2457', '#80395f'];
  sky.forEach((k2, i) => { R(c, k2, 0, i * 52, 640, 53); if (i) dither(c, sky[i - 1], 0, i * 52, 640, 5); }); if (!day) for (let i = 0; i < 90; i++) R(c, '#e3c5d6', (i * i * 37) % 640, (i * 53 + i * i) % 150, 1, 1);
  for (let i = 0; i < 26; i++) { const h = 40 + (i * 37) % 70, x = i * 26 - 8; R(c, day ? '#8d4c72' : '#432148', x, 262 - h, 24, h); R(c, day ? '#7b3f66' : '#35183b', x + 20, 262 - h, 4, h); for (let k3 = 0; k3 < 8; k3++) if ((i + k3 * 3) % 4) R(c, day ? '#54294b' : k3 % 3 ? '#ffe14d' : '#4fd8d2', x + 4 + (k3 % 2) * 8, 268 - h + Math.floor(k3 / 2) * 11, 4, 5); }
  R(c, '#a9764f', 0, 262, 640, 58); R(c, '#e3b98a', 0, 262, 640, 3); for (let x = 0; x < 640; x += 40) R(c, '#8d5a3c', x, 265, 1, 55); R(c, '#8d5a3c', 0, 290, 640, 1);
};
const SCENES: Record<string, (c: C) => void> = {
  exchange: c => { paper(c, '#5f9680', '#558a75'); wood(c, 206, 14, 424, 220); R(c, '#9c5a34', 210, 120, 416, 6); R(c, '#c97c4a', 210, 120, 416, 2); for (let i = 0; i < 9; i++) R(c, i % 2 ? '#fff4e6' : '#d6455d', i * 22, 0, 22, 24); counter(c, 250, '#7a4a8a', '#a06fb0', '#5a3268'); },
  ads: c => { paper(c, '#e79ab0', '#de8ca5'); R(c, '#5f3320', 154, 10, 480, 212); R(c, '#c98a52', 159, 15, 470, 202); dither(c, '#b57740', 159, 15, 470, 202, 5); counter(c, 226, '#f4efe6', '#ffffff', '#cbbfc4'); },
  newsroom: c => { paper(c, '#8296b8', '#788cad'); R(c, '#2b3440', 12, 14, 420, 226); R(c, '#10201c', 16, 18, 412, 218); counter(c, 244, '#9c5a34', '#c97c4a', '#5f3320'); },
  lab: c => { paper(c, '#a9cac8', '#9dc0be'); R(c, '#2b3440', 168, 8, 466, 250); R(c, '#54606e', 170, 10, 462, 246); R(c, '#2b3440', 178, 18, 446, 226); R(c, '#10201c', 182, 22, 438, 218); for (let i = 0; i < 14; i++) disc(c, ['#e8736a', '#ffe14d', '#4fd8d2'][i % 3], 200 + i * 30, 250, 3); counter(c, 262, '#8fb0b8', '#d9eef0', '#6b8e97'); },
  canteen: c => { paper(c, '#f2d58a', '#ebca78'); for (let y = 90; y < 240; y += 14) for (let x = (y / 14 % 2) * 14; x < 640; x += 28) { R(c, '#fff4e6', x, y, 26, 12); R(c, '#d9c9b0', x, y + 11, 26, 1); } R(c, '#5f3320', 330, 18, 290, 200); R(c, '#2f4a42', 336, 24, 278, 188); for (const [x, h] of [[210, 34], [262, 26]]) { R(c, '#54606e', x, 226 - h, 40, h); R(c, '#dfe9ec', x - 3, 223 - h, 46, 4); } counter(c, 226, '#9fb2bb', '#dfe9ec', '#74888f'); },
  office: c => office(c, false), officeDay: c => office(c, true),
  roof: c => roof(c, false), roofDay: c => roof(c, true),
  foyer: c => { paper(c, '#d9a066', '#d09559', 230); for (let y = 230; y < 320; y += 18) for (let x = 0; x < 640; x += 36) R(c, ((x / 36 + (y - 230) / 18) % 2) ? '#3a1d3f' : '#e6d5c0', x, y, 36, 18); R(c, '#5f3320', 330, 16, 296, 206); R(c, '#fff4e6', 336, 22, 284, 194); R(c, '#c25060', 0, 224, 300, 6); R(c, '#8a2f3e', 0, 230, 300, 90); R(c, '#61202c', 0, 230, 300, 3); },
  planning: c => { paper(c, '#5183a9', '#48789c'); R(c, '#5f3320', 10, 8, 410, 306); R(c, '#2a1636', 14, 12, 402, 298); wood(c, 428, 26, 206, 288); },
};

export class Rooms {
  root = new Container(); id = ''; private body = new Container(); private over = new Container(); private face: Sprite | null = null; private faces: Texture[] = []; private bare?: Texture[]; private eggs = new RoomEggs();
  private bg: Record<string, Texture> = {}; private busts: Record<string, Texture[]> = {}; private carry: Carry | null = null; private mode = ''; private when = 0; private day = 0; private pick: { day: number; at: number } | null = null; private press: { x: Item; sx: number; sy: number } | null = null; private ghost = new Graphics();
  private mouse = { x: -1, y: -1 }; private bubbleCard: Container | null = null; private tipKey = ''; private spots: { x: number; y: number; w: number; h: number; kind: S.Kind; id: number; key?: string; make?: () => Container }[] = [];
  /** A finger is down: item is the tape below it, shown means the card is open */
  private hold: { x: number; y: number; t: number; item: { kind: S.Kind; id: number } | null; shown: boolean } | null = null; private under: { kind: S.Kind; id: number } | null = null;
  /** What a tap does once the finger is lifted; holding shows the card instead */
  private later: (() => void) | null = null; private wait = (run: () => void) => { this.later = run; };
  /** A report in the news bar is pressed; to is its new position once it is being dragged, OUT above the bar; x and y are its top left corner */
  private slide: { id: number; sx: number; sy: number; grip: number; lift: number; x: number; y: number; to: number | null } | null = null; private slab: Container | null = null;
  private said = ''; private talk = 0; private t = 0; private sel = -1; private page = 0; private gossip: string[] | null = null;
  constructor(private g: Host) {
    this.root.visible = false; this.root.addChild(this.body, this.over); this.root.eventMode = 'static'; this.root.hitArea = new Rectangle(0, 0, 1280, 640); // a fixed area also catches taps that end before the new picture is drawn
    this.over.addChild(this.ghost);
    this.root.on('pointermove', e => {
      const q = e.getLocalPosition(this.root), b = this.press, c = this.carry, finger = e.pointerType === 'touch', h = this.hold;
      if (this.slide && this.slideTo(q.x, q.y)) { if (!finger) this.mouse = { x: q.x, y: q.y }; return; }
      if (finger && h) { // holding still explains, moving drags
        if (h.item) { if (Math.hypot(q.x - h.x, q.y - h.y) < 11) return; this.release(); this.take(h.item.kind, h.item.id, q.x, q.y, null); return; }
        if (h.shown) { this.mouse = { x: q.x, y: q.y }; this.hover(); }
      }
      if (b && Math.hypot(q.x - b.sx, q.y - b.sy) > 9) { this.press = null; const st = this.g.s.stations[0]; if (S.remove(this.g.s, st, this.date, b.x)) { this.take(b.x.k, b.x.id, q.x, q.y, b.x); this.g.changed(); } }
      else if (c) { this.beside(c.node, q.x, q.y, 105); this.aim(q.x, q.y - this.lift(e)); }
      if (!finger) { this.mouse = { x: q.x, y: q.y }; this.hover(); }
    });
    this.root.on('pointerdown', e => { if (e.button === 2) { this.cancel(); return; } if (this.carry?.sticky) { this.drop(e); return; } if (e.pointerType === 'touch') { const q = e.getLocalPosition(this.root); this.hold = { x: q.x, y: q.y, t: this.t, item: this.under, shown: false }; this.under = null; } });
    this.root.on('pointerup', e => {
      if (this.slide) { this.slideEnd(); return; }
      const h = this.hold, run = this.later; this.later = null; if (h) { this.release(); if (h.shown) return; if (run) { const q = e.getLocalPosition(this.root); if (Math.hypot(q.x - h.x, q.y - h.y) < 11) run(); return; } this.pin(h.x, h.y); if (h.item) return; }
      if (this.press) { this.pick = { day: this.date, at: this.press.x.at }; this.press = null; this.said = ''; this.render(); return; }
      const c = this.carry; if (!c || c.sticky) return; const q = e.getLocalPosition(this.root); if (Math.hypot(q.x - c.sx, q.y - c.sy) > 14) this.drop(e); else c.sticky = true;
    });
    this.root.on('pointerleave', () => { if (this.pinned) return; this.mouse = { x: -1, y: -1 }; this.hover(); });
    this.root.on('pointerupoutside', () => { if (this.slide?.to != null) { this.slideEnd(); return; } this.press = null; this.cancel(); }); addEventListener('pointercancel', () => this.cancel());
    addEventListener('pointerdown', () => { this.unpinned = this.pinned; if (this.pinned) { this.pinned = ''; this.release(); } }, true);
  }
  /** A tapped card stays open until something else is tapped. Tapping the same spot again only closes it. */
  private pinned = ''; private unpinned = '';
  private pin(x: number, y: number) { this.mouse = { x, y }; this.hover(); if (this.bubbleCard && this.tipKey !== this.unpinned) this.pinned = this.tipKey; else this.release(); }
  /** The finger is gone or dragging now: close the card */
  private release() { this.hold = null; this.mouse = { x: -1, y: -1 }; this.hover(); }
  /** When dragging with a finger, the target lies a little above it so it stays visible */
  private lift(e: FederatedPointerEvent) { return e.pointerType === 'touch' && !this.carry?.sticky ? 60 : 0; }
  get open() { return this.root.visible; }
  /** Contracts signed during this visit, until you leave they can go back to the board */
  private inked: number[] = [];
  enter(id: string) { this.id = id; this.inked = []; this.sel = -1; this.page = 0; this.mode = ''; this.when = 0; this.day = 0; this.pick = null; this.menu = ''; this.labDay = 0; this.gossip = null; this.root.visible = true; this.eggs.enter(id, () => !this.carry && this.sel !== -7); sound.play('in'); this.say(this.hello()); this.render(); }
  leave() { this.cancel(); this.eggs.clear(); this.spots = []; this.hover(); if (this.open) sound.play('out'); this.root.visible = false; this.id = ''; }
  private say(t: string) { this.said = t; this.talk = Math.min(3, t.length / 28); }
  private act(err: string | null, ok: string, sfx: Sfx = 'ok') { sound.play(err ? 'error' : sfx); this.say(err ?? ok); this.g.changed(); }
  /** Voice pitch of the characters in hertz */
  private static VOICE: Record<string, number> = { exchange: 165, foyer: 140, ads: 330, canteen: 185, newsroom: 392, lab: 247, roof: 294 };
  update(dt: number) { const beat = Math.floor(this.t * 11); this.t += dt; this.talk -= dt; const hd = this.hold; if (hd && !hd.shown && this.t - hd.t > 0.35 && !this.press && !this.carry) { this.mouse = { x: hd.x, y: hd.y }; this.hover(); if (this.bubbleCard) hd.shown = true; else this.mouse = { x: -1, y: -1 }; } if (this.open && this.face && this.talk > 0 && Math.floor(this.t * 11) !== beat) sound.talk(Rooms.VOICE[this.id] ?? 220); this.eggs.update(dt); if (this.face) this.face.texture = (this.eggs.hat ? (this.bare ??= [0, 1, 2].map(m => tex(150, 200, c => bust(c, { ...CAST.loeffel, hat: undefined }, m)))) : this.faces)[this.talk > 0 ? Math.floor(this.t * 8) % 2 : this.t % 3.4 < 0.13 ? 2 : 0]; }

  private hello() { return T.greeting(this.g.s, this.id); }
  render() {
    const egg = this.eggs; this.body.removeChild(egg.back, egg.hits, egg.front); const old = this.body.removeChildren(); old.forEach(n => n.destroy({ children: true })); this.face = null; this.spots = [];
    if (!this.id) { this.hover(); return; }
    const key = this.id + (/^(office|roof)$/.test(this.id) && this.g.s.minute < 1080 ? 'Day' : ''); this.bg[key] ??= tex(640, 320, c => { SCENES[key](c); finishScene(c, key); }); const b = new Sprite(this.bg[key]); b.scale.set(2); this.body.addChild(b, egg.back, egg.hits);
    (this as any)['r_' + this.id](); this.body.addChild(egg.front);
    this.body.addChild(button('Raus (Esc)', 1118, 590, 150, () => this.g.close())); if (this.id === 'planning' || this.id === 'exchange') this.drawMenu(); this.tipKey = '-'; this.hover();
  }
  private add(...n: Container[]) { this.body.addChild(...n); }
  private npc(who: string, y: number, w = 380) { // the portrait stands behind the counter
    this.busts[who] ??= [0, 1, 2].map(m => tex(150, 200, c => bust(c, CAST[who], m))); this.faces = this.busts[who];
    const f = this.face = new Sprite(this.faces[0]); f.scale.set(2); f.position.set(20, y - 330); const m = new Graphics().rect(0, 0, 400, y).fill(0xffffff); f.mask = m; this.add(m, f); if (this.said) this.add(bubble(this.said, 14, 14, w));
  }
  /** Face of an audience group */
  private who(g: number, x: number, y: number, z = 2) { const f = new Sprite(groupFaces()[g]); f.scale.set(z); f.position.set(x, y); return f; }

  r_exchange() {
    const s = this.g.s, st = s.stations[0], sell = this.mode === 'sell'; this.npc('rollo', 500, 384);
    const all = sell ? [...st.library].sort((a, b) => SORTS[this.sellSort][1](a, b, this.startOf)).map(o => o.id) : s.market;
    const own = (id: number) => st.library.find(o => o.id === id), price = (id: number) => (sell ? S.resale(own(id)!) : S.PROGRAMMES[id].price);
    this.pager(all.length, 8, 734, 473, 206, { x: 414, y: 28, w: 846, h: 485 }); if (sell) this.add(button('Sortieren', 1118, 473, 142, () => this.toggleMenu('sort'), true, 36));
    all.slice(this.page * 8, this.page * 8 + 8).forEach((id, i) => {
      const p = S.PROGRAMMES[id], n = new Container(), x = 430 + (i % 4) * 205, y = 42 + Math.floor(i / 4) * 214;
      n.addChild(bevel(new Graphics(), 0, 0, 190, 196, num(S.GENRES[p.genre].color), 0xfff4e6, this.sel === id ? 0xffffff : 0x59324f, this.sel === id ? 6 : 4));
      const pic = new Sprite(this.g.world.covers[p.genre]); pic.position.set(15, 14); pic.scale.set(1.6); n.addChild(pic, text(p.title, 12, 104, 22, INK, { w: 170, lines: 3 }), text(p.eps > 1 ? `${p.eps}x${p.len} Min` : `${p.len} Min`, 12, 162, p.eps > 1 ? 19 : 22, INK), text(S.euro(price(id)), 178, 160, 24, INK, { right: true }));
      if (p.eps > 1) n.addChild(new Graphics().rect(15, 14, 62, 20).fill(INK), text('Serie', 46, 15, 21, YOU, { center: true }));
      if (sell && this.sellSort === 'start') n.addChild(new Graphics().rect(117, 14, 58, 20).fill(INK), text(S.clock(this.startOf(id)), 146, 15, 21, YOU, { center: true }));
      this.spots.push({ x, y, w: 190, h: 196, kind: 'p', id });
      n.position.set(x, y); hot(n, () => { this.sel = id; this.say(T.opinion(s, id, sell)); this.render(); }); this.add(n);
    });
    this.add(button(sell ? 'Kaufen' : 'Verkaufen', 1118, 536, 150, () => { this.mode = sell ? '' : 'sell'; this.menu = ''; this.sel = -1; this.page = 0; this.say(T.reply(s, sell ? 'toBuy' : 'toSell')); this.render(); }));
    if (all.includes(this.sel)) {
      const p = S.PROGRAMMES[this.sel], next = sell ? S.nextAiring(s, st, p.id) : null; this.add(bevel(new Graphics(), 420, 516, 680, 110, 0xfff4e6, 0xffffff, 0xb8a898), text(p.title, 442, 534, 36, INK, { max: 480 }), text(`${sell ? 'Erlös' : 'Preis'} ${S.euro(price(p.id))}`, 442, 576, 28, 0x59324f),
        button(sell ? 'Weg damit' : 'Kaufen', 940, 570, 140, () => { const e = sell ? S.sell(s, st, p.id) : S.buy(s, st, p.id); if (!e) this.sel = -1; this.act(e, e ? '' : T.reply(s, sell ? 'sold' : 'bought'), 'till'); }, sell ? !next : st.cash >= p.price));
      if (next) this.spots.push({ x: 940, y: 570, w: 140, h: 44, kind: 'p', id: -1, key: 'planned', make: () => this.facts(next.day === s.day && next.at <= s.minute ? 'Läuft gerade' : 'Steht im Sendeplan', [next.day === s.day && next.at <= s.minute ? 'Verkaufen geht nach dem Ende.' : `${['Heute', 'Morgen', 'Übermorgen'][next.day - s.day]} um ${S.clock(next.at)} Uhr. Erst dort herausnehmen.`], 0xf1e6cf) });
    } else this.add(text(sell ? `${input.touch ? 'Tippe' : 'Klick'} auf eine deiner Kassetten, um sie zu verkaufen.` : `${input.touch ? 'Tippe' : 'Klick'} auf eine Hülle, um sie dir anzusehen.`, 440, 552, 28, PAPER));
  }
  /** Newsroom: the ticker on the left, the 15 minutes of airtime of the news show at the bottom */
  r_newsroom() {
    const s = this.g.s, st = s.stations[0], G = 0x9be08f, list = S.ticker(s), g = new Graphics(); this.npcRight('band');
    this.add(g, text('TICKER', 46, 44, 26, YOU, { title: true }), text('Zugkraft', 566, 50, 20, G), text('Länge', 668, 50, 20, G), text('Preis', 842, 50, 20, G, { right: true }));
    list.forEach((r, i) => {
      const y = 74 + i * 32, own = st.clips.includes(r.id), on = st.desk.includes(r.id), tp = S.topicOf(r), n = new Container(), f = S.reportFresh(r, s.minute, st.aired[r.id] ?? 0), top = tp.groups.indexOf(Math.max(...tp.groups));
      n.addChild(new Graphics().rect(0, 0, 808, 30).fill(on ? 0x3d5a2f : own ? 0x2f4a42 : 0x1b3029).rect(0, 0, 8, 30).fill(num(tp.color)).rect(530, 10, 80, 10).fill(INK).rect(530, 10, 80 * r.power / 100, 10).fill(0x5a6f66).rect(530, 10, 80 * r.power / 100 * f, 10).fill(num(tp.color)),
        text(S.clock(r.at), 16, 4, 21, G), text(S.REPORTS[r.text][0], 72, 4, 21, PAPER, { max: 418 }), this.who(top, 498, 5, 1.4), text(`${r.len} Min`, 634, 4, 21, PAPER), text(on ? 'in Sendung' : own ? 'gekauft' : S.euro(r.price), 800, 4, 21, on ? YOU : own ? G : st.cash < r.price ? 0xff9d93 : PAPER, { right: true }));
      n.position.set(38, y); hot(n, () => { const e = own ? null : S.buyReport(s, st, r.id), e2 = e ?? S.toggleReport(s, st, r.id); this.act(e2, e2 ? '' : T.reply(s, on ? 'out' : f < 0.5 ? 'stale' : r.power > 75 ? 'scoop' : 'report')); }, this.wait); this.add(n); this.reportTip(r, 38, y, 808, 30);
    });
    // The 15 minutes of airtime
    const { x: X, y: Y, m: M } = Rooms.BAR, used = S.newsUsed(s, st) - (this.slide?.to === Rooms.OUT ? s.wire.find(r => r.id === this.slide!.id)?.len ?? 0 : 0), plan = S.planOf(st, s.day).filter(x => x.k === 'n'), next = plan.find(x => x.at > s.minute) ?? plan[plan.length - 1]; let m = 0;
    this.add(text(`${S.NEWS}: ${used} von 15 Minuten gefüllt`, X, 506, 27, YOU)); const bar = new Graphics(); this.add(bar); for (let i = 0; i < 15; i++) bar.rect(X + i * M, Y, M - 2, 56).fill(0x5f3320);
    const sl = this.slide?.to != null && st.desk.includes(this.slide.id) ? this.slide : null, out = sl?.to === Rooms.OUT, order = out ? [...st.desk.filter(q => q !== sl!.id), sl!.id] : sl ? S.reordered(st.desk, sl.id, sl.to!) : st.desk; this.slab = null;
    if (out || st.desk.length > 1) this.add(text(out ? 'Loslassen nimmt heraus' : `Ziehen sortiert, ${input.touch ? 'Tippen' : 'Klick'} nimmt heraus`, X + 15 * M, 510, 21, 0xe3c5d6, { right: true }));
    order.forEach((id, i) => {
      const r = s.wire.find(q => q.id === id)!, n = new Container(), w = r.len * M - 2, held = sl?.id === id; n.addChild(bevel(new Graphics(), 0, 0, w, 56, num(S.topicOf(r).color), held ? 0xffffff : 0xfff0d8, 0x59324f, held ? 5 : 3), text(S.REPORTS[r.text][0], 8, 4, 19, INK, { w: w - 14, lines: i || held && out ? 2 : 1 }), text(i || held && out ? '' : 'Aufmacher', w - 8, 33, 18, INK, { right: true }));
      n.position.set(held ? sl!.x : X + m * M, held ? sl!.y : Y); if (held) this.slab = n; if (held && !out) { bar.rect(X + m * M, Y, w, 56).fill(INK); } m += r.len; n.eventMode = 'static'; n.cursor = 'point'; n.on('pointerover', () => { if (!input.touch && !this.slide) n.alpha = 0.86; }); n.on('pointerout', () => { n.alpha = 1; });
      n.on('pointerdown', e => { if (e.button === 2 && !this.slide) { this.act(S.toggleReport(s, st, id), 'Raus damit!'); return; } if (e.button) return; const q = e.getLocalPosition(this.root); this.slide = { id, sx: q.x, sy: q.y, grip: q.x - n.x, lift: q.y - n.y, x: n.x, y: n.y, to: null }; }); this.add(n); this.reportTip(r, n.x, Y, w, 56);
    });
    // Choose a time and schedule it right away
    const future = plan.find(x => !S.locked(s, s.day, x)); this.when ||= future?.at ?? (st.habit && s.day - st.habit.day <= 1 ? st.habit.at : 1185); this.when = Math.max(S.earliest(s, s.day), Math.min(S.LAST_START, this.when));
    const go = (by: number) => { this.when += by; this.render(); }, late = S.earliest(s, s.day) > S.LAST_START;
    this.add(button('-5', 872, 532, 60, () => go(-5), !late, 40), text(S.clock(this.when), 991, 536, 34, YOU, { center: true }), button('+5', 1050, 532, 60, () => go(5), !late, 40),
      button(future ? 'Verschieben' : 'Einplanen', 872, 584, 238, () => { const old = [...S.planOf(st, s.day)]; if (future) S.remove(s, st, s.day, future); const e = S.place(s, st, s.day, 'n', 0, this.when); if (e) st.plan[s.day] = old; else this.when = S.planOf(st, s.day).filter(x => x.k === 'n' && !S.locked(s, s.day, x)).sort((a, b) => Math.abs(a.at - this.when) - Math.abs(b.at - this.when))[0].at; this.act(e, `Steht im Sendeplan: Nachrichten um ${S.clock(this.when)} Uhr.`); }, !late && (!future || future.at !== this.when), 46));
    const days = next ? S.habitDays(st, s.day, next.at) : 0, h = st.habit;
    this.add(text(next ? `Heute um ${S.clock(next.at)} im Plan.${days ? ` Stammpublikum: ${days} ${days === 1 ? 'Tag' : 'Tage'} in Folge, +${days * 8} %.` : ''}` : `Noch nicht im Sendeplan.${h && s.day - h.day <= 1 ? ` Stammzeit ist ${S.clock(h.at)}.` : ' Immer zur gleichen Zeit senden bringt Stammpublikum.'}`, X, 612, 22, PAPER));
    if (this.slab) this.add(this.slab); // on top of everything else
  }
  private npcRight(who: string) { this.busts[who] ??= [0, 1, 2].map(m => tex(150, 200, c => bust(c, CAST[who], m))); this.faces = this.busts[who]; const f = this.face = new Sprite(this.faces[0]); f.scale.set(2); f.position.set(930, 194); const m = new Graphics().rect(880, 0, 400, 524).fill(0xffffff); f.mask = m; this.add(m, f, bubble(this.said, 890, 14, 376)); }
  private spine(n: Container, id: number, fresh: number, w: number, h: number, on = false, start = '') { // start replaces the episode while sorting by it
    const p = S.PROGRAMMES[id], tall = h > 40; n.addChild(bevel(new Graphics(), 0, 0, w, h, num(S.GENRES[p.genre].color), on ? 0xffffff : 0xfff0d8, on ? 0xffffff : 0x59324f, 3).rect(w - 66, 10, 52, 6).fill(INK).rect(w - 66, 10, 52 * p.quality / 100, 6).fill(PAPER).rect(w - 66, h - 15, 52, 6).fill(INK).rect(w - 66, h - 15, 52 * fresh, 6).fill(0x7cc576));
    const info = tall ? null : text(`${start ? `${start}  ` : p.eps > 1 ? `${(this.g.s.stations[0].library.find(o => o.id === id)?.ep ?? 0) + 1}/${p.eps}  ` : ''}${p.len} Min`, w - 76, 4, 22, INK, { right: true }); if (info) n.addChild(info);
    n.addChild(text(p.title, 10, tall ? 3 : 4, 23, INK, { max: info ? w - 98 - info.width : w - 90 })); if (tall) n.addChild(text(`${S.GENRES[p.genre].name}, ${p.len} Minuten`, 10, 23, 20, INK));
  }
  /** Left edge and width of a minute in the news bar */
  private static BAR = { x: 40, y: 548, m: 53 }; private static OUT = -1;
  /** Drag a report along the bar; returns true while it is being dragged. The others make room as soon as it is closer to another position. */
  private slideTo(x: number, y: number): boolean {
    const sl = this.slide!, s = this.g.s, st = s.stations[0], { x: X, y: Y, m: M } = Rooms.BAR, len = (id: number) => s.wire.find(r => r.id === id)?.len ?? 0;
    if (sl.to === null) { if (Math.hypot(x - sl.sx, y - sl.sy) < 11) return false; const e = S.newsLocked(s, st); if (e || !st.desk.includes(sl.id)) { this.slide = null; if (this.hold) this.release(); if (e) this.act(e, ''); return true; } sl.to = st.desk.indexOf(sl.id); if (this.hold) this.release(); this.hover(); sound.play('grab'); this.render(); }
    const out = y < Y - 30; sl.x = out ? x - sl.grip : Math.max(X, Math.min(X + (S.newsUsed(s, st) - len(sl.id)) * M, x - sl.grip)); sl.y = out ? y - sl.lift : Y - 8; let left = X, to = 0, gap = Math.abs(sl.x - X);
    if (out) to = Rooms.OUT; else st.desk.filter(id => id !== sl.id).forEach((id, i) => { left += len(id) * M; const d = Math.abs(sl.x - left); if (d < gap) { gap = d; to = i + 1; } });
    if (to !== sl.to) { sl.to = to; this.render(); } else if (this.slab) this.slab.position.set(sl.x, sl.y); return true;
  }
  /** Released: a short press or pulling it off the bar takes the report out, otherwise it stays at its new position */
  private slideEnd() {
    const sl = this.slide!, s = this.g.s, st = s.stations[0], shown = this.hold?.shown; this.slide = null; if (this.hold) this.release();
    if (sl.to === null) { if (!shown) { sound.play('click'); this.act(S.toggleReport(s, st, sl.id), 'Raus damit!'); } return; }
    if (sl.to === Rooms.OUT) { this.act(S.toggleReport(s, st, sl.id), 'Raus damit!'); return; }
    const lead = st.desk[0], same = st.desk.indexOf(sl.id) === sl.to, e = S.moveReport(s, st, sl.id, sl.to); if (same && !e) { this.render(); return; }
    this.act(e, st.desk[0] !== lead ? T.reply(s, 'lead') : this.said, 'clack');
  }
  /** Card of a report: topic, who cares most, pull now and when it was fresh */
  private reportTip(r: S.Report, x: number, y: number, w: number, h: number) {
    const s = this.g.s, tp = S.topicOf(r), n = s.stations[0].aired[r.id] ?? 0, now = Math.round(r.power * S.reportFresh(r, s.minute, n)), top = tp.groups.indexOf(Math.max(...tp.groups));
    this.spots.push({ x, y, w, h, kind: 'p', id: -1, key: `report${r.id}/${y}`, make: () => this.facts(S.REPORTS[r.text][0], [`${tp.name}, vor allem für ${S.GROUPS[top].name}`, now < r.power ? `Zugkraft ${now}, frisch waren es ${r.power}` : `Zugkraft ${now}, ganz frisch`, ...(n ? [n > 1 ? `Schon ${n}-mal gesendet, jedes Mal halbiert` : 'Schon gesendet, das halbiert die Zugkraft'] : []), ...(s.stations[0].desk[0] === r.id ? [`Aufmacher: zählt ${Math.round(S.LEAD * 100 - 100)} % mehr`] : [])], num(tp.color), 560) });
  }
  /** Four faces with bars; v between 0 and 1 */
  private crowd(x: number, y: number, v: number[], w = 56, label?: string[], z = 2) { v.forEach((q, g) => { const X = x + g * (w + 44); this.add(this.who(g, X, y, z), new Graphics().rect(X + 32, y + 4, w, 9).fill(INK).rect(X + 32, y + 4, Math.max(2, Math.min(1, q) * w), 9).fill(GROUP_COLOR[g])); if (label) this.add(text(label[g], X + 32, y + 13, 18, PAPER)); }); }
  /** Red on the last day of a contract as long as spots are still missing in the schedule */
  private dueColor(c: S.Contract, normal: number, dark = false) { const s = this.g.s; return c.due === s.day && c.left > S.plannedSpots(s, s.stations[0], c.id) ? (dark ? 0xff9d93 : LOSS) : normal; }
  private offer(o: S.Offer): string { return `ab ${k(o.min)} ${o.group < 0 ? 'Zuschauer' : S.GROUPS[o.group].name}`; }
  r_ads() {
    const s = this.g.s, st = s.stations[0]; this.npc('dita', 452, 288);
    s.offers.forEach((o, i) => {
      const n = new Container(), W = 222, dark = !!o.night, main = dark ? PAPER : INK, soft = dark ? NIGHT_TEXT : 0x59324f; n.position.set(332 + (i % 4) * 232, 42 + Math.floor(i / 4) * 198);
      n.addChild(new Graphics().rect(4, 5, W, 186).fill(0x8a5a34).rect(0, 0, W, 186).fill(dark ? NIGHT_BLUE : PAPER).rect(0, 0, W, 6).fill(dark ? 0x6673b8 : [0xe8736a, 0xf7b84b, 0x7cc576, 0x79b8e0, 0xf08bb8][i % 5]).rect(W / 2 - 5, -5, 10, 10).fill(0xd6455d),
        text(o.brand, 10, 13, 24, main, { w: W - (dark ? 40 : 16), lines: 2 }), text(this.offer(o), 10, 58, 21, soft, { w: W - 16 }), text(`${o.spots} Spots, ${o.days} Tage`, 10, 78, 21, soft), text(`Strafe ${S.euro(o.penalty)}`, 10, 97, 21, dark ? 0xff9d93 : 0xb03a48), text(`${S.euro(S.payFor(st, o))}/Spot`, 10, 116, 25, main), ...(dark ? [moon(new Graphics(), W - 26, 14), text('ab 22 Uhr', W - 8, 80, 18, YOU, { right: true })] : []),
        button('Unterschreiben', 8, 144, W - 16, () => { const e = S.sign(s, st, o.id); if (!e) this.inked.push(o.id); this.act(e, `Abgemacht! ${o.brand} freut sich. Im Programmbüro Spots einplanen.`, 'pen'); }, S.hasRoom(st, o), 36)); if (o.group >= 0) n.addChild(this.who(o.group, W - 38, 108)); this.add(n);
    });
    const normal = st.contracts.filter(c => !c.night), night = st.contracts.find(c => c.night), W = 210;
    this.add(text(`Deine Verträge, ${normal.length} von ${S.MAX_CONTRACTS}`, 24, 470, 30, INK), text('Nachtvertrag', 24 + 4 * 218, 470, 30, INK));
    [...normal.map((c, i) => [c, i] as const), ...(night ? [[night, 4] as const] : [])].forEach(([c, i]) => {
      const x = 24 + i * 218, back = this.inked.includes(c.id), dark = !!c.night, main = dark ? PAPER : INK;
      this.add(new Graphics().rect(x + 4, 508, W, 116).fill(0xcbbfc4).rect(x, 504, W, 116).fill(dark ? NIGHT_BLUE : YOU), text(c.brand, x + 10, 510, 24, main, { max: W - 20 - (c.group >= 0 ? 28 : 0) }), text(this.offer(c), x + 10, 534, 21, main), text(`noch ${c.left} ${c.left === 1 ? 'Spot' : 'Spots'} bis Tag ${c.due}`, x + 10, 554, 21, this.dueColor(c, main, dark))); if (c.group >= 0) this.add(this.who(c.group, x + W - 32, 509));
      if (back) { // just signed, so nothing is scheduled yet
        this.add(text(S.euro(c.pay), x + 10, 574, 24, main), text('je Spot', x + 10, 596, 21, main), button('Zurück', x + 104, 576, 100, () => { const e = S.unsign(s, st, c.id); if (!e) this.inked = this.inked.filter(id => id !== c.id); this.act(e, e ? '' : T.reply(s, 'unsign'), 'pen'); }, true, 40)); this.spots.push({ x: x + 104, y: 576, w: 100, h: 40, kind: 'p', id: -1, key: `unsign${c.id}`, make: () => this.facts('Zurück ans Brett', ['Geht nur, solange du hier bist.'], 0xf1e6cf) });
      } else this.add(text(`${S.plannedSpots(s, st, c.id)} eingeplant`, x + 10, 574, 21, main), text(`${S.euro(c.pay)}/Spot`, x + 10, 593, 24, main));
    });
    if (!night) { const x = 24 + 4 * 218, g = new Graphics(); g.rect(x, 504, W, 116).fill({ color: NIGHT_BLUE, alpha: 0.12 }); for (let q = 0; q < W; q += 12) g.rect(x + q, 504, 6, 2).rect(x + q, 618, 6, 2); for (let q = 0; q < 116; q += 12) g.rect(x, 504 + q, 2, 6).rect(x + W - 2, 504 + q, 2, 6); g.fill(NIGHT_BLUE); this.add(g, moon(new Graphics(), x + W / 2 - 8, 530, NIGHT_BLUE), text('Platz für einen Nachtkunden, ab 22 Uhr', x + W / 2, 556, 21, NIGHT_BLUE, { center: true, w: W - 20 })); }
    if (!normal.length) this.add(text('Noch keine. Such dir oben etwas aus, das deine Quote schafft.', 24, 520, 26, 0x59324f));
  }
  // ---------- Filtering and sorting tapes ----------
  private filter = ''; private sort: keyof typeof SORTS = 'strong'; private sellSort: keyof typeof SORTS = 'pricey'; private menu: '' | 'filter' | 'sort' = '';
  private fits(o: S.Owned, f: string) { const p = S.PROGRAMMES[o.id]; return !f || (f === 'series' ? p.eps > 1 : f === 'single' ? p.eps === 1 : p.genre === f); }
  private filterName(f: string) { return f === '' ? 'Alle' : f === 'series' ? 'Serien' : f === 'single' ? 'Einzeln' : S.GENRES[f as S.GenreId].name; }
  private pages = 1; private pageArea = { x: 0, y: 0, w: 0, h: 0 }; private wheelAt = 0;
  /** Paging through lists: arrows with a page number, plus the mouse wheel over the list */
  private pager(count: number, per: number, x: number, y: number, w: number, area: { x: number; y: number; w: number; h: number }) {
    this.pages = Math.max(1, Math.ceil(count / per)); this.page = Math.max(0, Math.min(this.pages - 1, this.page)); this.pageArea = area; if (this.pages < 2) return;
    this.add(new Graphics().rect(x + 38, y, w - 76, 36).fill(INK), button('<', x, y, 40, () => this.turn(-1), this.page > 0, 36), text(`${this.page + 1} von ${this.pages}`, x + w / 2, y + 5, 25, PAPER, { center: true }), button('>', x + w - 40, y, 40, () => this.turn(1), this.page < this.pages - 1, 36));
  }
  private turn(by: number) { const p = Math.max(0, Math.min(this.pages - 1, this.page + by)); if (p === this.page) return; this.page = p; if (this.id === 'exchange') this.sel = -1; this.render(); }
  wheel(dir: number) {
    const a = this.pageArea, { x, y } = this.mouse; if (!/^(exchange|planning)$/.test(this.id) || this.menu || this.carry || this.press || x < a.x || y < a.y || x > a.x + a.w || y > a.y + a.h) return;
    const now = performance.now(); if (now - this.wheelAt < 160) return; this.wheelAt = now; this.turn(dir); // touchpads send many small steps
  }
  private toggleMenu(m: 'filter' | 'sort') { this.menu = this.menu === m ? '' : m; this.render(); }
  /** Drop-down menu below the buttons; clicking elsewhere closes it */
  private drawMenu() {
    if (!this.menu) return; const lib = this.g.s.stations[0].library, isF = this.menu === 'filter', shop = this.id === 'exchange';
    const rows = isF ? ['', 'single', 'series', ...Object.keys(S.GENRES)].map(f => ({ id: f, name: this.filterName(f), n: lib.filter(o => this.fits(o, f)).length })).filter(r => r.n || !r.id || r.id === this.filter) : Object.entries(SORTS).map(([id, q]) => ({ id, name: q[0] as string, n: -1 }));
    const close = hot(new Graphics().rect(0, 0, 1280, 640).fill({ color: INK, alpha: 0.001 }), e => { e.stopPropagation(); this.menu = ''; this.render(); }), w = 258, x = shop ? 1002 : 998, y = shop ? 469 - rows.length * 34 - 12 : 108, box = new Container(); close.cursor = 'default'; box.position.set(x, y);
    box.addChild(bevel(new Graphics(), 0, 0, w, rows.length * 34 + 12, 0xf1e6cf, 0xffffff, 0x8d7c6a, 3));
    rows.forEach((r, i) => {
      const on = r.id === (isF ? this.filter : shop ? this.sellSort : this.sort), row = new Container(); row.position.set(6, 6 + i * 34); const g = new Graphics().rect(0, 0, w - 12, 33).fill(on ? YOU : 0xf1e6cf); if (r.id in S.GENRES) g.rect(8, 9, 14, 14).fill(INK).rect(10, 11, 10, 10).fill(num(S.GENRES[r.id as S.GenreId].color));
      row.addChild(g, text(r.name, isF ? 32 : 12, 5, 24, INK)); if (r.n >= 0) row.addChild(text(String(r.n), w - 24, 5, 24, 0x59324f, { right: true }));
      hot(row, e => { e.stopPropagation(); if (isF) this.filter = r.id; else if (shop) { this.sellSort = r.id as keyof typeof SORTS; this.sel = -1; } else this.sort = r.id as keyof typeof SORTS; this.menu = ''; this.page = 0; this.render(); }); box.addChild(row);
    });
    this.add(close, box); this.spots = [];
  }
  private get date() { return this.g.s.day + this.day; }
  /** Pixel on the schedule to broadcast minute: one hour per row, five minutes per box. */
  private minuteAt(x: number, y: number): number | null { const row = Math.floor((y - PY) / PH), col = Math.floor((x - PX) / CELL); return row >= 0 && row < 6 && col >= 0 && col < 12 && x < PX + 12 * CELL ? S.OPEN + row * 60 + col * 5 : null; }
  /** Colour blocks of a scheduled item, wrapped at full hours */
  private spans(at: number, len: number) { const out: { x: number; y: number; w: number }[] = []; for (let m = at, end = Math.min(1440, at + len); m < end;) { const row = Math.floor((m - S.OPEN) / 60), stop = Math.min(end, S.OPEN + row * 60 + 60); out.push({ x: PX + (m - S.OPEN - row * 60) / 5 * CELL, y: PY + row * PH, w: (stop - m) / 5 * CELL }); m = stop; } return out; }
  /** Ad break as a window in the tape: the show goes on above and below it. Without a colour it is still empty. */
  private slot(g: Graphics, x: number, y: number, col?: number, on = false) {
    const X = x + 2, Y = y + 7, w = 56, h = PH - 20; if (col !== undefined) { bevel(g, X, Y, w, h, col, on ? 0xffffff : 0x59324f, on ? 0xffffff : 0xfff0d8, on ? 4 : 2); return; }
    g.rect(X, Y, w, h).fill({ color: 0xffffff, alpha: 0.28 }); for (let i = 0; i < w; i += 8) g.rect(X + i, Y, 4, 2).rect(X + i, Y + h - 2, 4, 2); for (let i = 0; i < h; i += 8) g.rect(X, Y + i, 2, 4).rect(X + w - 2, Y + i, 2, 4); g.fill(0x59324f);
  }
  r_planning() {
    const s = this.g.s, st = s.stations[0]; if (this.date > S.lastDay(s)) this.day = 0;
    const day = this.date, plan = S.planOf(st, day), f = S.forecast(s, st, day), g = new Graphics();
    this.add(text('SENDEPLAN', 40, 30, 36, YOU, { title: true })); [0, 1, 2, 3].forEach(i => this.add(this.who(i, 33 + i * 13, 80, 0.8)));
    // Tabs for today and the next two days
    [['Heute', 268, 160], ['Morgen', 436, 172], ['Übermorgen', 616, 214]].forEach(([label, x, w], d) => { if (s.day + d > S.lastDay(s)) return; const on = d === this.day, b = button(`${label}, Tag ${s.day + d}`, x as number, 28, w as number, () => { this.day = d; this.pick = null; this.said = ''; this.render(); }, true, 38); this.add(tab(b, on)); });
    for (let c = 0; c < 12; c += 3) this.add(text(':' + String(c * 5).padStart(2, '0'), PX + c * CELL + 2, 74, 22, 0xc9a6c4));
    const past = day === s.day ? s.minute : 0;
    for (let row = 0; row < 6; row++) { this.add(text(String(18 + row), 58, PY + row * PH + 1, 32, PAPER, { center: true, title: true })); S.GROUPS.forEach((q, i) => { const v = S.awake(s, i, S.OPEN + row * 60 + 30) / S.cityOf(s).size[i]; g.rect(33 + i * 13, PY + row * PH + 40, 11, 26).fill(0x1c0d26).rect(33 + i * 13, PY + row * PH + 66 - v * 26, 11, v * 26).fill(GROUP_COLOR[i]); }); for (let c = 0; c < 12; c++) g.rect(PX + c * CELL, PY + row * PH, CELL - 1, PH - 6).fill(S.OPEN + row * 60 + c * 5 <= past ? 0x35203d : c % 3 ? 0x4a2a52 : 0x5b3562); }
    this.add(g);
    for (const x of S.withBreaks(plan)) {
      const host = plan.find(q => q.mid === x), lock = S.locked(s, day, host ?? x), gap = x.mid?.at ?? (lock ? null : S.breakOf(x)), all = this.spans(x.at, S.dur(x)), sp = gap === null ? all : [...this.spans(x.at, gap - x.at), ...this.spans(gap + S.SPOT, S.endOf(x) - gap - S.SPOT)], // the text of a show keeps clear of its ad break
        on = this.pick?.day === day && this.pick.at === x.at, r = f.get(x), n = new Container(); if (!all.length) continue;
      const con = x.k === 'w' ? st.contracts.find(c => c.id === x.id) : undefined, odds = S.doubled(plan, x) ? 'doppelt' : con && r ? S.spotOdds(con, r) : 'knapp';
      const empty = x.k === 'n' && x.n === undefined && day === s.day && !S.newsUsed(s, st), col = empty ? 0xffb3a8 : x.k !== 'w' ? this.tint(x.k, x.id) : x.paid !== undefined ? (x.paid ? 0x9be08f : 0xff9d93) : { sicher: 0xc4ec94, knapp: YOU, 'zu wenig': 0xffb3a8, doppelt: 0xffb3a8 }[odds], big = sp.reduce((a, b) => (b.w > a.w + 1 ? b : a)), box = new Graphics(); n.addChild(box);
      if (x.k !== 'w' || con) { const { nth, loss } = S.sameDay(plan, x), own = nth > 1 ? st.library.find(o => o.id === x.id) : undefined; all.forEach(b => this.spots.push({ x: b.x, y: b.y, w: b.w, h: PH - 6, kind: x.k, id: x.id, ...(own ? { key: `${day}/${x.at}`, make: () => this.tapeCard(x.id, own, `${nth}. Folge am selben Abend: Aktualität -${loss} %`) } : {}) })); }
      if (host) this.slot(box, big.x, big.y, col, on); else all.forEach(b => bevel(box, b.x, b.y, b.w - 1, PH - 6, col, on ? 0xffffff : 0xfff0d8, on ? 0xffffff : 0x59324f, on ? 5 : 3));
      if (gap !== null && !x.mid) { const [b] = this.spans(gap, S.SPOT); this.slot(box, b.x, b.y); n.addChild(text('Pause', b.x + 30, b.y + 14, 18, INK, { center: true }), text(S.clock(gap), b.x + 30, b.y + 32, 18, INK, { center: true })); }
      if (x.k !== 'w') {
        const ep = empty ? 'noch leer!' : this.episode(x), p = { title: S.titleOf(st, { ...x, ep: undefined }) }, v = x.n ? k(S.average(x)) : '~' + k(r?.viewers ?? 0), one = big.w < 200;
        n.addChild(text(p.title, big.x + 8, big.y + 3, 22, INK, one ? { w: big.w - 12, lines: big.w > 100 ? 1 : 2 } : { max: big.w - 16 })); n.addChild(text(one ? S.clock(x.at) + (empty && big.w > 150 ? ' noch leer!' : '') : `${S.clock(x.at)} bis ${S.clock(S.endOf(x))}${ep && ` ${ep}`}`, big.x + 8, big.y + PH - 35, 21, INK)); if (big.w > (ep ? 340 : 280)) n.addChild(text(v, big.x + big.w - 9, big.y + PH - 35, 21, INK, { right: true }));
        if (big !== sp[0] && sp[0].w >= 58) n.addChild(text(S.clock(x.at), sp[0].x + 7, sp[0].y + 5, 21, INK));
      } else n.addChild(text(cut((con?.brand ?? x.brand ?? 'Spot').split(' ')[0], 7), big.x + 30, big.y + (host ? 14 : 5), 18, INK, { center: true }), text(x.paid !== undefined ? (x.paid ? 'bezahlt' : S.doubled(plan, x) ? 'doppelt' : 'zu leer') : odds, big.x + 30, big.y + (host ? 32 : 23), (odds === 'zu wenig' || odds === 'doppelt') && !x.paid ? 17 : 18, INK, { center: true }), ...(host || (con && (con.night || con.group >= 0)) ? [] : [text(S.clock(x.at), big.x + 30, big.y + PH - 31, 18, INK, { center: true })])); if (!host && con && con.group >= 0) n.addChild(this.who(con.group, big.x + (con.night ? 32 : 20), big.y + 42, 1.4)); if (!host && con?.night) n.addChild(moon(new Graphics(), big.x + (con.group >= 0 ? 10 : 22), big.y + 44, NIGHT_BLUE)); // instead of the time, which is shown in the grid and in the selection
      if (lock) n.alpha = 0.62; n.eventMode = 'static'; n.cursor = 'point'; this.add(n);
      n.on('pointerdown', e => { if (this.carry) return; if (e.button === 2) { if (S.remove(s, st, day, x)) { this.pick = null; this.g.changed(); } return; } const q = e.getLocalPosition(this.root); if (lock) { this.pick = { day, at: x.at }; this.render(); } else this.press = { x, sx: q.x, sy: q.y }; });
    }
    if (day === s.day && s.minute >= S.OPEN && s.minute < 1440) { const q = s.minute - S.OPEN; this.add(new Graphics().rect(PX + (q % 60) / 5 * CELL, PY + Math.floor(q / 60) * PH - 3, 4, PH).fill(0xffffff)); }
    const end = Math.max(S.LAST_START, ...plan.map(S.endOf)), last = plan[plan.length - 1]; this.add(text(`${last && end > 1440 ? `Nach Mitternacht läuft „${cut(S.titleOf(st, { ...last, ep: undefined }), 18)}“ weiter.  ` : ''}Sendeschluss ${S.clock(end)}`, PX, PY + 6 * PH + 1, 24, YOU));
    const sel = this.pick?.day === day ? S.withBreaks(plan).find(x => x.at === this.pick!.at) : undefined, y = 564;
    if (sel) {
      const go = (by: number) => { const e = S.shift(s, st, day, sel, by); this.said = e ?? ''; if (!e) this.pick = { day, at: sel.at + by }; this.g.changed(); }, inside = plan.find(q => q.mid === sel), free = !S.locked(s, day, inside ?? sel), r = f.get(sel), c = st.contracts.find(q => q.id === sel.id);
      this.add(text(this.said || (sel.k !== 'w' ? `${cut(S.titleOf(st, { ...sel, ep: undefined }), 42)}\n${S.clock(sel.at)} bis ${S.clock(S.endOf(sel))}, ${this.episode(sel) && `${this.episode(sel)}, `}${sel.n ? 'gesehen ' + k(S.average(sel)) : (this.episode(sel) ? '~' : 'Prognose ') + k(r?.viewers ?? 0)}` : `Spot ${sel.brand ?? c?.brand ?? ''}\n${S.clock(sel.at)}, ${c && r ? `braucht ${k(c.min)}, Prognose ${k(S.reached(c, r))}` : sel.paid ? 'bezahlt' : 'nicht bezahlt'}`), 40, y - 7, 22, PAPER, { w: 400 })); if (r && !this.said) this.crowd(40, y + 35, r.groups.map((v, g) => v / 160), 56, undefined, 1.5);
      this.add(button('-5 Min', 450, y, 116, () => go(-5), free && !inside, 38), button('+5 Min', 572, y, 116, () => go(5), free && !inside, 38), button('Weg', 700, y, 120, () => { S.remove(s, st, day, sel); this.pick = null; this.g.changed(); }, free, 38));
    } else this.add(text(this.said || 'Kassetten und Spots auf ein 5-Minuten-Kästchen ziehen. Was im Weg ist, rückt nach hinten. ' + (input.touch ? 'Zum Entfernen herausziehen.' : 'Rechtsklick entfernt.'), 40, y - 1, 23, 0xe3c5d6, { w: 780 }));
    this.shelfTabs(st.contracts.reduce((n, c) => n + c.left - S.plannedSpots(s, st, c.id), 0));
    if (this.shelf === 'spots') this.spotShelf(s, st); else this.tapeShelf(s, st);
  }
  // ---------- Wooden board in the planning office: two compartments to switch between ----------
  private shelf: 'tapes' | 'spots' = 'tapes';
  /** Wooden tabs with brass plates; the active one blends into the board without an edge. open: spots not scheduled yet */
  private shelfTabs(open: number) {
    ([['tapes', 'Kassetten', 864], ['spots', 'Werbespots', 1064]] as const).forEach(([id, name, x]) => {
      const on = this.shelf === id, top = on ? 14 : 22, w = 196, n = new Container(), g = new Graphics(); n.addChild(g);
      g.rect(x, top, w, 54 - top).fill(0x3a1d22).rect(x + 4, top + 4, w - 8, 50 - top).fill(on ? 0x9c5a34 : 0x6e3d25).rect(x + 4, top + 4, w - 8, 4).fill(on ? 0xc97c4a : 0x8d5230);
      if (on) g.rect(x + 4, 52, w - 8, 4).fill(0x9c5a34).rect(x + 12, top + 12, w - 24, 54 - top).fill(0x5f3320);
      const y = top + (on ? 13 : 6), shield = on ? PAPER : 0xcbb49a; g.rect(x + 18, y, w - 36, 27).fill(0x3a1d22).rect(x + 18, y, w - 36, 25).fill(on ? 0xe0a83a : 0xa87a35).rect(x + 21, y + 3, w - 42, 19).fill(shield).rect(x + 24, y + 11, 3, 3).rect(x + w - 27, y + 11, 3, 3).fill(0x8a5a1c);
      n.addChild(text(id === 'spots' && open ? `${name} ${open}` : name, x + w / 2, y - 1, 24, INK, { center: true }));
      if (!on) hot(n, e => { if (this.carry) return; e.stopPropagation(); this.shelf = id; this.menu = ''; this.page = 0; this.render(); }); this.add(n);
    });
  }
  private starts = new Map<string, number>();
  /** Best start time, remembered because it depends only on the city and the number of rivals */
  private startOf = (id: number) => { const s = this.g.s, key = `${s.seed}/${s.stations.length}/${id}`; let v = this.starts.get(key); if (v === undefined) this.starts.set(key, v = S.bestStart(s, id)); return v; };
  private tapeShelf(s: S.State, st: S.Station) {
    const per = 10, lib = st.library.filter(o => this.fits(o, this.filter)).sort((a, b) => SORTS[this.sort][1](a, b, this.startOf)); this.pager(lib.length, per, 872, 572, 230, { x: 860, y: 110, w: 400, h: 450 });
    this.add(button(this.filter ? this.filterName(this.filter) : 'Filter', 872, 72, 188, () => this.toggleMenu('filter'), true, 34), button('Sortieren', 1068, 72, 188, () => this.toggleMenu('sort'), true, 34));
    const nn = new Container(), full = S.newsUsed(s, st); nn.addChild(bevel(new Graphics(), 0, 0, 384, 34, 0xff9a7a, 0xfff0d8, 0x59324f, 3), text(S.NEWS, 10, 4, 23, INK), text(this.date > s.day ? '15 Min' : `${full}/15 gefüllt  15 Min`, 374, 4, 22, INK, { right: true })); nn.position.set(872, 114); this.add(nn); this.grab(nn, 'n', 0);
    if (!lib.length) this.add(text('Keine Kassette passt zum Filter.', 876, 162, 24, 0xe3c5d6));
    lib.slice(this.page * per, this.page * per + per).forEach((o, i) => { const n = new Container(); this.spine(n, o.id, o.fresh, 384, 34, false, this.sort === 'start' ? S.clock(this.startOf(o.id)) : ''); n.position.set(872, 155 + i * 41); this.add(n); this.grab(n, 'p', o.id); });
  }
  /** Contracts as notes like on the board of the ad agency; once everything is scheduled the note fades */
  private spotShelf(s: S.State, st: S.Station) {
    this.pager(0, 1, 0, 0, 0, { x: 0, y: 0, w: 0, h: 0 }); const W = 187, H = 150; let day = 0;
    st.contracts.forEach(c => {
      const n = new Container(), planned = S.plannedSpots(s, st, c.id), left = c.left - planned, dark = !!c.night, i = dark ? 4 : day++, main = dark ? PAPER : INK, soft = dark ? NIGHT_TEXT : 0x59324f; // the night customer always hangs below the others
      n.addChild(new Graphics().rect(4, 5, W, H).fill(0x3d2015).rect(0, 0, W, H).fill(dark ? (left ? NIGHT_BLUE : 0x4d5270) : left ? PAPER : 0xb9a9a4).rect(0, 0, W, 6).fill(dark ? 0x6673b8 : left ? [0xe8736a, 0xf7b84b, 0x7cc576, 0x79b8e0][i % 4] : 0x8d7c92).rect(W / 2 - 5, -5, 10, 10).fill(0xd6455d),
        text(c.brand, 10, 10, 23, main, { max: W - (dark ? 40 : 16) }), text(this.offer(c), 10, 34, 19, soft, { max: W - 14 }), text(`${S.euro(c.pay)}/Spot`, 10, 53, 21, soft), text(`bis Tag ${c.due}`, 10, 73, 21, this.dueColor(c, soft, dark)), text(left ? `noch ${left} ${left === 1 ? 'Spot' : 'Spots'}` : 'verplant', 10, 97, 27, main), text(`${planned} eingeplant`, 10, 125, 20, soft));
      if (dark) n.addChild(moon(new Graphics(), W - 26, 12), text('ab 22 Uhr', W - 10, 74, 19, YOU, { right: true })); if (c.group >= 0) n.addChild(this.who(c.group, W - 38, dark ? 96 : 78)); n.position.set(870 + (i % 2) * 195, 78 + Math.floor(i / 2) * 162); this.add(n); if (left) this.grab(n, 'w', c.id, W, H);
    });
    const night = st.contracts.some(c => c.night); this.add(text(st.contracts.length ? `Zettel auf den Sendeplan ziehen. Ab ${S.LONG} Minuten Länge passt ein Spot mitten in die Sendung.` : 'Keine Verträge. Die gibt es bei Dita in der Werbeagentur.', night ? 1067 : 876, st.contracts.length ? 406 : 84, night ? 22 : 24, 0xe3c5d6, { w: night ? 188 : 370 }));
  }
  /** Pick up by dragging, or by clicking and clicking again. */
  private grab(n: Container, kind: S.Kind, id: number, w = 384, h = 34) { this.spots.push({ x: n.x, y: n.y, w, h, kind, id }); n.eventMode = 'static'; n.cursor = 'point'; n.on('pointerdown', e => { if (e.button || this.carry) return; if (e.pointerType === 'touch') { this.under = { kind, id }; return; } const q = e.getLocalPosition(this.root); this.take(kind, id, q.x, q.y, null); }); }
  private episode(x: Item) { if (x.k !== 'p' || S.PROGRAMMES[x.id].eps < 2) return ''; const s = this.g.s; return `Folge ${(x.ep ?? S.airing(s, s.stations[0], x.id, this.date, x.at).ep) + 1}/${S.PROGRAMMES[x.id].eps}`; }
  private tint(kind: S.Kind, id: number) { return kind === 'p' ? num(S.GENRES[S.PROGRAMMES[id].genre].color) : kind === 'n' ? 0xff9a7a : YOU; }
  /** Card for a tape, the news or a spot. Reports only count for today, so later days show no fill level. While dragging, a line with the broadcast time is added. */
  private card(kind: S.Kind, id: number, dragging: boolean): Container {
    const s = this.g.s, st = s.stations[0], node = new Container(), con = kind === 'w' ? st.contracts.find(o => o.id === id) : undefined, p = kind === 'p' ? S.PROGRAMMES[id] : undefined;
    const name = kind !== 'w' ? S.titleOf(st, { k: kind, id }) : con?.brand ?? 'Spot', back = new Graphics(); node.addChild(back); node.eventMode = 'none'; let y = 5, w = 230;
    const line = (v: string, size = 21, x = 10, label = '') => { const l = text(v, x, y, size, INK, { max: 340 }); l.label = label; node.addChild(l); w = Math.max(w, x + l.width + 12); return l; };
    line(name, 24); y += 23;
    line(p ? `Genre: ${S.GENRES[p.genre].name}${p.eps > 1 ? `, Serie mit ${p.eps} Folgen` : ''}` : kind === 'n' ? this.date > s.day ? 'Meldungen gibt es erst am Sendetag' : `${S.newsUsed(s, st)} von 15 Minuten gefüllt` : con ? this.offer(con) : 'Werbespot'); y += 21;
    if (con) { line(`${S.euro(con.pay)} je Spot, bis Tag ${con.due}`).style.fill = this.dueColor(con, INK); y += 21; if (!dragging) { line(`Strafe ${S.euro(con.penalty)} je offenem Spot`); y += 21; } if (con.night) { line('Nachtkunde, läuft ab 22 Uhr'); y += 21; } }
    if (dragging) { w = Math.max(w, 160); line('00:00 bis 00:00', 23, 10, 'time'); y += 23; line(con ? `~000 Tsd. ${con.group < 0 ? 'Zuschauer' : S.GROUPS[con.group].name}, zu wenig` : '~000 Tsd. Zuschauer', 22, 10, 'rating'); y += 22; }
    bevel(back, 0, 0, w, y + 9, this.tint(kind, id), 0xffffff, 0x59324f, 3); node.alpha = 0.95; return node;
  }
  /** Detailed card of a tape: picture, episode, values, audience groups, best time and resale value. On Rollo's shelf without own, new tapes have no history yet. note: extra line for a scheduled episode */
  private tapeCard(id: number, own?: S.Owned, note = ''): Container {
    const p = S.PROGRAMMES[id], gen = S.GENRES[p.genre], series = p.eps > 1, W = 400, SOFT = 0x59324f, node = new Container(), back = new Graphics(), g = new Graphics(); node.eventMode = 'none'; node.addChild(back, g);
    const add = (v: string, x: number, y: number, size = 21, col = INK, o = {}) => node.addChild(text(v, x, y, size, col, o));
    // Header in the genre colour with a picture
    const pic = new Sprite(this.g.world.covers[p.genre]); pic.scale.set(1.4); pic.position.set(14, 14); g.rect(5, 5, W - 10, 98).fill(num(gen.color)).rect(5, 103, W - 10, 3).fill(INK).rect(11, 11, 146, 84).fill(INK); node.addChild(pic);
    add(p.title, 168, 12, 25, INK, { w: W - 182, lines: 2 }); add(gen.name, 168, 56, 22); add(series ? `${own ? `Folge ${own.ep + 1} von ${p.eps}` : `${p.eps} Folgen`}, je ${p.len} Min` : `${p.genre === 'show' || p.genre === 'documentary' ? '' : 'Film, '}${p.len} Min${p.len >= S.LONG ? ', Werbepause' : ''}`, 168, 76, 21);
    // Values as bars, in the same colours as on the tape
    let y = 114; const bar = (label: string, v: number, shown: string, col: number) => { add(label, 16, y, 21, SOFT); g.rect(124, y + 5, 196, 12).fill(INK).rect(126, y + 7, 192 * Math.max(0, Math.min(1, v)), 8).fill(col); add(shown, W - 16, y, 21, INK, { right: true }); y += 23; };
    bar('Qualität', p.quality / 100, String(p.quality), PAPER); if (own) bar('Aktualität', own.fresh, `${Math.round(own.fresh * 100)} %`, 0x7cc576);
    if (note) { add(note, 16, y, 21, LOSS); y += 23; }
    // Who likes it?
    y += 6; g.rect(14, y - 2, W - 28, 1).fill(0xb8a898); y += 5; S.cityOf(this.g.s).likes[p.genre].forEach((v, i) => { const x = 16 + i * 94; node.addChild(this.who(i, x, y, 1.7)); g.rect(x + 29, y + 7, 54, 11).fill(INK).rect(x + 31, y + 9, 50 * Math.min(1, v / 1.7), 7).fill(GROUP_COLOR[i]); }); y += 31;
    if (own) { add(own.seen ? `Zuletzt: Tag ${own.seen.day}, ${S.clock(own.seen.at)}` : 'Bei dir noch nicht gelaufen', 16, y); if (own.seen) add(k(own.seen.viewers), W - 16, y, 21, INK, { right: true }); y += 22; }
    add(`Beste Startzeit: ${S.clock(S.bestStart(this.g.s, id))}`, 16, y, 21, SOFT); add(own ? `Wert ${S.euro(S.resale(own))}` : `Preis ${S.euro(p.price)}`, W - 16, y, 21, SOFT, { right: true });
    bevel(back, 0, 0, W, y + 32, 0xf1e6cf, 0xffffff, 0x8d7c6a, 3); return node;
  }
  /** Place the card next to the pointer without leaving the picture */
  private beside(n: Container, x: number, y: number, gap = 40) {
    const b = n.children[0] as Graphics; if (input.touch && !this.carry && this.id === 'planning' && x > 860) { n.position.set(850 - b.width, Math.max(6, Math.min(634 - b.height, y - b.height / 2))); return; } // next to the shelf so the neighbours stay visible
    if (input.touch) { const up = y - b.height - gap, side = up < 6; n.position.set(Math.max(8, Math.min(1272 - b.width, side ? (x > 640 ? x - b.width - 80 : x + 80) : x - b.width / 2)), Math.max(6, up)); return; } // above the finger, otherwise beside it
    n.position.set(x + 14 + b.width > 1272 ? x - b.width - 8 : x + 14, Math.min(y + 12, 634 - b.height)); }
  /** Shows the card for whatever is under the mouse */
  private hover() {
    const { x, y } = this.mouse, h = this.root.visible && !this.carry && !this.press && this.slide?.to == null ? [...this.spots].reverse().find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) : undefined, key = h ? h.key ?? h.kind + h.id : '';
    if (key !== this.tipKey) { const shop = this.id === 'exchange' && this.mode !== 'sell', own = shop ? undefined : this.g.s.stations[0].library.find(o => o.id === h?.id); this.bubbleCard?.destroy({ children: true }); this.bubbleCard = null; this.tipKey = key; if (h) { this.bubbleCard = h.make ? h.make() : h.kind === 'p' && (own || shop) ? this.tapeCard(h.id, own) : this.card(h.kind, h.id, false); this.over.addChild(this.bubbleCard); } }
    if (this.bubbleCard) this.beside(this.bubbleCard, x, y);
  }
  private take(kind: S.Kind, id: number, x: number, y: number, from: Item | null) {
    const node = this.card(kind, id, true); this.beside(node, x, y);
    sound.play('grab'); this.over.addChild(node); this.said = ''; this.pick = null; this.carry = { kind, id, from, node, sx: x, sy: y, sticky: false }; this.hover(); this.aim(x, y);
  }
  /** Shows which minutes would be occupied while dragging. */
  private aim(x: number, y: number) {
    const c = this.carry!, want = this.minuteAt(x, y), len = S.dur({ k: c.kind, id: c.id, mid: c.from?.mid }), s = this.g.s, st = s.stations[0]; this.ghost.clear();
    const key = `${want}/${s.minute}`; if (c.key !== key) { c.key = key; c.guess = want === null ? null : S.preview(s, st, this.date, c.kind, c.id, want, c.from?.mid); const no = want !== null && !c.guess ? S.refusal(s, st, this.date, c.kind, c.id, want, c.from?.mid) : ''; c.no = no === S.TWICE ? 'Nicht zweimal nacheinander' : no === S.TOO_EARLY ? 'Erst ab 22 Uhr' : 'Passt hier nicht'; } // only recalculate when the box changes
    const at = c.guess?.at ?? want, con = c.kind === 'w' ? st.contracts.find(q => q.id === c.id) : undefined, r = c.guess?.r;
    (c.node.getChildByLabel('rating') as any).text = want === null ? 'Auf den Sendeplan ziehen' : !r ? c.no! : con ? `~${k(S.reached(con, r))} ${con.group < 0 ? 'Zuschauer' : S.GROUPS[con.group].name}, ${S.spotOdds(con, r)}` : `~${k(r.viewers)} Zuschauer`;
    if (con?.night) for (let row = 0; row < 4; row++) this.ghost.rect(PX, PY + row * PH, 12 * CELL - 1, PH - 6).fill({ color: INK, alpha: 0.5 }); // before 22:00 is out of bounds
    if (at !== null) for (const b of this.spans(at, len)) this.ghost.rect(b.x, b.y, b.w - 1, PH - 6).fill({ color: 0xffffff, alpha: 0.25 }).stroke({ width: 3, color: 0xffffff });
    (c.node.getChildByLabel('time') as any).text = at === null ? `${len} Minuten` : `${S.clock(at)} bis ${S.clock(at + len)}`;
  }
  cancel() { const c = this.carry, sl = this.slide; this.slide = null; if (sl?.to != null) this.render(); this.ghost.clear(); this.press = null; this.under = null; this.later = null; if (this.hold || this.pinned) { this.pinned = ''; this.release(); } if (!c) return; c.node.destroy({ children: true }); this.carry = null; if (c.from) { S.place(this.g.s, this.g.s.stations[0], this.date, c.kind, c.id, c.from.at, { mid: c.from.mid }); this.g.changed(); } }
  private drop(e: FederatedPointerEvent) {
    const c = this.carry!, q = e.getLocalPosition(this.root), at = this.minuteAt(q.x, q.y - this.lift(e)), s = this.g.s, st = s.stations[0], from = c.from; c.from = null; this.cancel();
    if (at !== null) { const err = S.place(s, st, this.date, c.kind, c.id, at, { mid: from?.mid }); this.said = err ?? ''; sound.play(err ? 'error' : 'clack'); if (err && from) S.place(s, st, this.date, c.kind, c.id, from.at, { mid: from.mid }); } this.g.changed();
  }
  /** Station upgrades on the roof: four areas with three levels each */
  r_roof() {
    const s = this.g.s, st = s.stations[0]; this.npcRight('toni');
    this.add(new Graphics().rect(26, 18, 840, 48).fill(INK), text('SENDERAUSBAU', 44, 24, 34, YOU, { title: true }), text(`Dein Geld: ${S.euro(st.cash)}`, 850, 28, 28, 0x9be08f, { right: true }));
    S.UPGRADE_IDS.forEach((id, i) => {
      const u = S.UPGRADES[id], l = st.up[id], now = st.build === id, cost = u.costs[l], x = 26 + (i % 2) * 425, y = 78 + Math.floor(i / 2) * 272, n = new Container(); n.position.set(x, y);
      const g = bevel(new Graphics(), 0, 0, 415, 262, 0xfff4e6, 0xffffff, 0xb8a898); for (let k2 = 0; k2 < 3; k2++) g.rect(286 + k2 * 38, 20, 32, 20).fill(INK).rect(289 + k2 * 38, 23, 26, 14).fill(k2 < l ? 0x5b9a64 : now && k2 === l ? 0xffd23f : 0xd9cdb8);
      n.addChild(g, text(u.name, 20, 16, 30, INK, { title: true }), text(u.what, 20, 58, 25, 0x59324f, { w: 375 }), text(`Jetzt: ${l || id === 'storage' ? u.effect(l) : 'noch nichts'}`, 20, 106, 25, INK), text(cost === undefined ? 'Höchste Stufe erreicht' : `Stufe ${l + 1}: ${u.effect(l + 1)}`, 20, 134, 27, 0x2f6431));
      if (now) n.addChild(text('Im Bau, morgen früh fertig', 208, 200, 28, 0xb5532f, { center: true }));
      else if (cost !== undefined) n.addChild(button(`Ausbauen, ${S.euro(cost)}`, 20, 192, 375, () => { const e = S.order(st, id); this.act(e, e ? '' : T.reply(s, 'upgrade'), 'build'); }, !st.build && st.cash >= cost, 50));
      this.add(n);
    });
  }
  /** Info sheet: who likes what, and when do they sit in front of the TV? */
  private r_groups() {
    const s = this.g.s, c = S.cityOf(s), G = 0x9be08f, X = 560, ids = Object.keys(S.GENRES) as S.GenreId[], g = new Graphics(); this.add(g, text('Wer mag was?', 390, 54, 28, YOU), text('Wann schaut wer zu?', 390, 316, 28, YOU));
    S.GROUPS.forEach((q, i) => { const x = X + i * 165; this.add(this.who(i, x, 54), text(q.name, x + 34, 52, 22, PAPER), text(`${Math.round(c.size[i])} Tsd.`, x + 34, 68, 19, G)); });
    // Pixel arrows made of squares of 3: up means more, down means less, right means later than usual
    const ARROW = ['...#...', '..###..', '.#####.', '#######'], arrow = (x: number, y: number, dir: 'up' | 'down' | 'right') => { ARROW.forEach((line, r) => [...line].forEach((on, q) => { if (on !== '#') return; const [a, b] = dir === 'up' ? [q, r] : dir === 'down' ? [q, 3 - r] : [3 - r, q]; g.rect(x + a * 3, y + b * 3, 3, 3); })); g.fill(dir === 'down' ? 0xff9d93 : G); };
    // Explanation on hover, the whole marked spot reacts
    const tip = (key: string, x: number, y: number, w: number, h: number, title: string, line: string) => this.spots.push({ x, y, w, h, kind: 'p', id: -1, key: 'city' + key, make: () => this.facts(title, [line], 0xf1e6cf) });
    tip('more', X + c.more * 165, 50, 150, 42, `Viele ${S.GROUPS[c.more].name}`, 'Diese Gruppe ist hier größer als üblich.'); tip('less', X + c.less * 165, 50, 150, 42, `Wenige ${S.GROUPS[c.less].name}`, 'Diese Gruppe ist hier kleiner als üblich.');
    tip('late', 390, 346 + c.late * 28, 816, 26, `${S.GROUPS[c.late].name} bleiben länger wach`, `Hier etwa ${c.shift[c.late]} Minuten länger als üblich.`);
    arrow(X + c.more * 165 + 100, 76, 'up'); arrow(X + c.less * 165 + 100, 76, 'down'); arrow(X - 20, 349 + c.late * 28, 'right');
    // Five boxes; a preference of the city makes a difference of exactly one box
    const boxes = (id: S.GenreId, i: number) => { const v = S.GENRES[id].groups[i], mark = c.marks.find(m => m.genre === id && m.group === i), n = v >= 1.1 ? 5 : v >= 0.95 ? 4 : v >= 0.7 ? 3 : v >= 0.4 ? 2 : 1; return Math.max(1, Math.min(5, n + (mark ? (mark.up ? 1 : -1) : 0))); };
    ids.forEach((id, n) => { const y = 94 + n * 27; this.add(text(S.GENRES[id].name, 390, y, 23, PAPER)); g.rect(X - 14, y + 3, 9, 16).fill(num(S.GENRES[id].color)); S.GROUPS.forEach((_, i) => { const pts = boxes(id, i); for (let b = 0; b < 5; b++) g.rect(X + i * 165 + b * 25, y + 6, 21, 11).fill(b < pts ? GROUP_COLOR[i] : 0x24433a); const m = c.marks.find(q => q.genre === id && q.group === i); if (m) { arrow(X + i * 165 + 129, y + 5, m.up ? 'up' : 'down'); tip(id, X + i * 165, y, 152, 25, `${S.GROUPS[i].name} und ${S.MANY[id]}`, m.up ? 'Kommen hier besser an als üblich.' : 'Kommen hier schlechter an als üblich.'); } }); });
    S.GROUPS.forEach((q, i) => { const y = 350 + i * 28; this.add(this.who(i, 390, y - 4, 1.8), text(q.name, 424, y - 3, 23, PAPER)); for (let b = 0; b < 24; b++) { const v = S.awake(s, i, S.OPEN + b * 15 + 7) / c.size[i]; g.rect(X + b * 27, y, 24, 18).fill(0x1b3029).rect(X + b * 27, y + 18 - v * 18, 24, v * 18).fill(GROUP_COLOR[i]); } });
    for (let h = 0; h < 6; h++) this.add(text(`${18 + h} Uhr`, X + h * 108, 460, 19, G));
  }
  private labDay = 0; // 0 shows the latest evening
  r_lab() {
    const s = this.g.s, live = s.curve.length > 0 && s.phase === 'run', nights = [...s.log.filter(e => !live || e.day !== s.day), ...(live ? [{ day: s.day, curve: s.curve, shows: s.stations.map(st => S.shownBy(s, st, s.minute)) }] : [])];
    this.npc('prozent', 524, 324); let at = nights.findIndex(e => e.day === this.labDay); if (at < 0) at = nights.length - 1; const night = nights[at], view = this.sel === -5 ? 'groups' : this.sel === -6 ? 'trend' : 'evening';
    // Controls on the counter: choose evening, trend, audience groups
    const go = (d: number) => { this.labDay = at + d === nights.length - 1 ? 0 : nights[at + d].day; this.sel = -1; this.render(); }, show = (id: number, say: string) => { if (this.sel === id) return; this.sel = id; this.say(say || T.reply(s, 'evening')); this.render(); };
    if (view === 'evening') this.add(button('<', 838, 556, 46, () => go(-1), at > 0), text(!night ? 'Noch kein Abend' : night.day === s.day && live ? 'Heute, live' : night.day === s.day - 1 ? `Gestern, Tag ${night.day}` : `Tag ${night.day}`, 971, 564, 26, INK, { center: true }), button('>', 1058, 556, 46, () => go(1), at >= 0 && at < nights.length - 1));
    ([['Abend', 400, 110, 'evening', -1, ''], ['Verlauf', 518, 124, 'trend', -6, 'Ein Abend ist Zufall, eine Kurve ist Wissenschaft!'], ['Zielgruppen', 650, 160, 'groups', -5, 'Jede Stadt ist anders! Die Pfeile zeigen, was unser Publikum vom üblichen unterscheidet.']] as const).forEach(([label, x, w, v, id, say]) => this.add(tab(button(label, x, 556, w, () => show(id, say)), v === view)));
    if (view === 'groups') this.r_groups(); else if (view === 'trend') this.r_trend(); else if (!night) this.add(text('Noch keine Messwerte vorhanden. Gemessen wird ab 18 Uhr.', 390, 230, 26, 0x9be08f)); else { if (live && night.day === s.day) this.r_live(); else this.r_past(night); this.r_curve(night); }
  }
  /** Upper part during the current evening: screens and audience groups */
  private r_live() {
    const s = this.g.s, px = s.stations.length > 2 ? [390, 820, 1040] : [390, 820];
    s.stations.forEach((st, i) => { const v = new Sprite(this.g.world.lives[S.slotOf(st)]); v.scale.set(1.6); v.position.set(px[i], 116); this.add(v, text(st.name, px[i], 60, 28, COLORS[S.slotOf(st)], { max: 170 }), text(st.now ? k(st.now.viewers) : 'Sendepause', px[i], 84, 26, PAPER)); });
    if (s.stations[0].now) S.GROUPS.forEach((g, i) => { const y = 116 + i * 23, x = 690, bar = new Graphics().rect(x, y, 110, 14).fill(0x2b3440); let end = x + 110; s.stations.forEach((st, n) => { const w = 110 * st.now!.shares[i]; if (n) end -= w; bar.rect(n ? end : x, y, w, 14).fill(COLORS[S.slotOf(st)]); }); this.add(this.who(i, 564, y - 4, 1.5), text(g.name, 588, y - 3, 20, 0x9be08f), bar); });
  }
  /** Upper part for past evenings: average and strongest show per station */
  private r_past(e: S.Evening) {
    const s = this.g.s, avg = s.stations.map((_, i) => e.curve.reduce((n, q) => n + q[i + 1], 0) / Math.max(1, e.curve.length)), top = Math.max(...avg);
    s.stations.forEach((st, i) => {
      const y = 56 + i * 52, best = e.shows[i].filter(x => x.what !== 'spot').sort((a, b) => b.v - a.v)[0]; if (best) { const p = new Sprite(this.g.world.covers[best.what as S.GenreId | 'news']); p.scale.set(0.76); p.position.set(390, y); this.add(p); }
      this.add(text(st.name, 478, y + 1, 26, COLORS[S.slotOf(st)], { max: 180 }), text(`Schnitt ${k(avg[i])}${avg[i] === top ? ', vorn' : ''}`, 478, y + 22, 22, PAPER), text(best ? best.title : 'Nur Testbild', 720, y + 1, 24, PAPER, { max: 510 }), text(best ? `stärkste Sendung, ${S.clock(best.at)} Uhr, ${k(best.v)}` : '', 720, y + 22, 21, 0x9be08f));
    });
  }
  /** Rating curve of an evening, with a strip of shows per station below it */
  private r_curve(e: S.Evening) {
    const s = this.g.s, G = 0x9be08f, c = e.curve, n3 = s.stations.length > 2, end = Math.max(1440, ...c.map(q => q[0])), top = Math.max(300, ...c.flatMap(q => q.slice(1))), X = (m: number) => 430 + (m - S.OPEN) / (end - S.OPEN) * 790, Y = (v: number) => 398 - v / top * 128, g = new Graphics(); this.add(g, text('Zuschauer in Tausend', 390, 226, 22, G), text(input.touch ? 'Finger auf die Streifen halten: Was lief da?' : 'Maus auf die Streifen: Was lief da?', 1236, 226, 21, G, { right: true }));
    for (let m = S.OPEN; m <= end; m += 60) { g.rect(X(m), 262, 2, 138).fill(0x24433a); this.add(text(String(Math.floor(m / 60) % 24), X(m), 457, 20, G, { center: true })); }
    for (const v of [0, 0.5, 1]) { g.rect(430, Y(top * v), 790, 2).fill(0x24433a); this.add(text(String(Math.round(top * v)), 422, Y(top * v) - 9, 19, G, { right: true })); }
    const col = s.stations.map(st => COLORS[S.slotOf(st)]), w = X(S.OPEN + 5) - X(S.OPEN);
    s.stations.map((_, i) => i + 1).reverse().forEach(n => c.forEach((q, i) => { const p = c[i - 1]; if (q[0] < end) g.rect(X(q[0]), Y(q[n]) - 2, w + 1, 4).fill(col[n - 1]); if (p) { const a = Y(p[n]), b = Y(q[n]); g.rect(X(q[0]) - 1, Math.min(a, b) - 2, 4, Math.abs(a - b) + 4).fill(col[n - 1]); } }));
    e.shows.forEach((list, i) => {
      const y = 407 + i * (n3 ? 16 : 24), h = n3 ? 14 : 20; g.rect(412, y, 10, h).fill(col[i]); for (let m = S.OPEN; m < end; m += 5) { const l = Math.round(X(m)); g.rect(l, y, Math.round(X(m + 5)) - l - 2, h).fill(0x24433a); } // dark blocks: test card or not broadcast yet
      for (const x of list) { const x0 = X(x.at), x1 = X(Math.min(end, x.end, (c.at(-1)?.[0] ?? end) + 5)), fill = x.what === 'spot' ? PAPER : x.what === 'news' ? 0xff9a7a : num(S.GENRES[x.what].color); if (x1 <= x0) continue;
        // One block per five minutes, bright edge at the start of a show
        for (let m = x.at; m < x.end && X(m) < x1 - 1; m += 5) { const l = Math.round(X(m)), r = Math.round(X(m + 5)); g.rect(l, y, r - l - 2, h).fill(fill); if (m === x.at && x.what !== 'spot') g.rect(l, y, 3, h).fill(PAPER); }
        this.spots.push({ x: x0, y, w: x1 - x0, h, kind: 'p', id: -1, key: `${e.day}/${i}/${x.at}`, make: () => this.facts(x.title, [x.what === 'spot' ? 'Werbespot' : x.what === 'news' ? 'Nachrichten' : S.GENRES[x.what].name, `${s.stations[i].name}, ${S.clock(x.at)} bis ${S.clock(x.end)}`, `${k(x.v)} Zuschauer im Schnitt`], fill) }); }
    });
  }
  /** Daily average of all stations over the whole game */
  private r_trend() {
    const s = this.g.s, G = 0x9be08f, all = s.trend, t2 = all.slice(-30), g = new Graphics(); this.add(g, text('Tagesschnitt aller Sender, in Tausend', 390, 54, 28, YOU)); if (!t2.length) { this.add(text('Der Verlauf beginnt nach dem ersten Sendeschluss.', 390, 230, 26, G)); return; }
    const top = Math.max(200, ...t2.flatMap(q => q.avg)), n = Math.max(t2.length, 6), step = 780 / n, X = (i: number) => 440 + (i + 0.5) * step, Y = (v: number) => 420 - v / top * 270, col = s.stations.map(st => COLORS[S.slotOf(st)]), cols = Math.max(2, Math.round(step / 11)), w = step / cols, snap = (v: number) => Math.round(v / 2) * 2, wins = all.filter(q => q.avg.every((v, i) => !i || q.avg[0] > v)).length;
    this.add(text(`Du lagst an ${wins} von ${all.length} Abenden vorn`, 1236, 58, 23, PAPER, { right: true })); let lx = 390; s.stations.forEach((st, i) => { g.rect(lx, 98, 14, 14).fill(col[i]); const l = text(st.name, lx + 22, 93, 23, PAPER); this.add(l); lx += l.width + 56; });
    for (const v of [0, 0.5, 1]) { g.rect(430, Y(top * v), 800, 2).fill(0x24433a); this.add(text(String(Math.round(top * v)), 422, Y(top * v) - 9, 19, G, { right: true })); }
    s.stations.map((_, i) => i).reverse().forEach(i => t2.forEach((q, d) => { const p = t2[d - 1], y1 = snap(Y(q.avg[i]));
      // Pixel steps like in the evening curve, the daily value itself sits exactly on the square
      if (p) { let last = snap(Y(p.avg[i])); for (let j = 1; j <= cols; j++) { const y = snap(Y(p.avg[i] + (q.avg[i] - p.avg[i]) * j / cols)), x = Math.round(X(d - 1) + (j - 0.5) * w), x2 = j === cols ? Math.round(X(d)) : Math.round(X(d - 1) + (j + 0.5) * w); if (j === 1) g.rect(Math.round(X(d - 1)), last - 2, x - Math.round(X(d - 1)) + 2, 4).fill(col[i]); g.rect(x - 1, Math.min(last, y) - 2, 4, Math.abs(last - y) + 4).rect(x, y - 2, x2 - x + 2, 4).fill(col[i]); last = y; } }
      g.rect(Math.round(X(d)) - 6, y1 - 6, 12, 12).fill(col[i]); }));
    const every = Math.ceil(t2.length / 15); t2.forEach((q, d) => { if (d % every === 0) this.add(text(String(q.day), X(d), 432, 20, G, { center: true })); this.spots.push({ x: X(d) - step / 2, y: 130, w: step, h: 320, kind: 'p', id: -1, key: 'day' + q.day, make: () => this.facts(`Tag ${q.day}`, s.stations.map((st, i) => `${st.name}: ${k(q.avg[i])}`), 0xf1e6cf) }); });
    this.add(text('Tag', 422, 432, 20, G, { right: true }));
  }
  /** Plain card with a heading and lines */
  private facts(title: string, lines: string[], col: number, max = 380): Container {
    const n = new Container(), back = new Graphics(), all = [text(title, 12, 6, 24, INK, { max }), ...lines.map((l, i) => text(l, 12, 31 + i * 22, 21, INK, { max: 380 }))]; n.eventMode = 'none'; n.addChild(back, ...all); bevel(back, 0, 0, Math.max(150, ...all.map(l => l.width)) + 26, 40 + lines.length * 22, col, 0xffffff, 0x59324f, 3); return n;
  }
  r_canteen() {
    this.npc('loeffel', 452, 400); this.add(text('HEUTE', 960, 62, 36, PAPER, { center: true, title: true }));
    ['Eintopf (aus)', 'Eintopf vom Vortag', 'Kartoffelsalat, mutig', 'Pudding, wackelig', 'Gerüchte, frisch'].forEach((t, i) => this.add(text(t, 710, 118 + i * 46, 32, 0xcfe3d2)));
    this.add(button('Was erzählt man sich?', 710, 366, 300, () => { this.gossip ??= this.rumours(); const next = this.gossip.shift(); if (!next) this.gossip = null; this.say(next ?? ''); this.render(); } /* End of the round: hide the bubble, then start over */));
  }
  private rumours() { return T.rumours(this.g.s); }
  r_foyer() {
    const s = this.g.s;
    this.npc('porter', 452, 400); this.add(text('ANSCHLAG', 960, 58, 36, INK, { center: true, title: true }));
    // From top to bottom like the house, the floor is only shown with its first room
    ([['Dach', 'Sendemast', 'Den Sender ausbauen'], ['3. Stock', 'Programmbüro', 'Sendungen und Werbung planen'], ['', 'Dein Büro', 'Tagesziel, alte Zeitungen, Nickerchen'], ['2. Stock', 'Redaktion', '15 Minuten Nachrichten füllen'], ['', 'Quotenlabor', 'Wer schaut zu, und wer mag was?'], ['1. Stock', 'Werbeagentur', 'Verträge holen'], ['', 'Kantine', 'Gerüchte über die Konkurrenz'], ['Erdgeschoss', 'Filmbörse', 'Filme kaufen und verkaufen']]).forEach(([f, room, what], n) => {
      const y = 104 + n * 25; if (f && n) this.add(new Graphics().rect(692, y - 1, 528, 1).fill(0xd9c9b0)); this.add(text(f, 692, y, 20, 0x8d5a34), text(room, 794, y, 21, 0xb03a48), text(what, 916, y, 20, INK));
    });
    this.add(new Graphics().rect(692, 308, 528, 3).fill(INK), text(`Gesendet wird ab 18 Uhr.\n${s.days ? `Nach ${s.days} Tagen gewinnt der wertvollste Sender. Es zählen Geld, Filme und Ausbau.` : 'Endlosspiel: Halte dich, so lange du kannst.'}\nMit mehr als 150.000 € Schulden ist sofort Schluss.`, 692, 320, 21, INK, { w: 528 }));
  }
  r_office() {
    const s = this.g.s, on = s.phase === 'run', next = (Math.floor(s.minute / 60) + 1) * 60, board = this.sel === -7;
    if (board) this.goals(); else this.add(text('Das Sofa sieht bequem aus.', 780, 40, 36, PAPER), text('Ein Nickerchen lässt die Zeit schneller laufen. Das Geschäft geht dabei weiter.', 780, 84, 26, 0xf0c9d0, { w: 440 }));
    const x = board ? 890 : 780, w = board ? 360 : 420;
    this.add(button(board ? 'Tafel schließen' : 'Ziele und Auszeichnungen', x, 160, w, () => { this.sel = board ? -1 : -7; this.render(); }));
    const n = s.papers.length; this.add(button(n ? 'Alte Zeitungen' : 'Noch keine alten Zeitungen', x, 212, w, () => this.g.papers(), n > 0));
    this.add(button(records.any() ? 'Bestenliste' : 'Noch keine Bestenliste', x, 264, w, () => this.g.records(), records.any()));
    this.add(button(board ? 'Bis zur vollen Stunde' : 'Bis zur nächsten vollen Stunde', x, 340, w, () => this.g.sleep(next), on), button('Bis Sendebeginn um 18 Uhr', x, 392, w, () => this.g.sleep(1080), on && s.minute < 1080), button('Bis Sendeschluss', x, 444, w, () => this.g.sleep(99999), on));
  }
  /** Board with the daily goal and awards */
  private goals() {
    const s = this.g.s, o = s.goal, have = S.goalHave(s), g = bevel(new Graphics(), 24, 20, 846, 598, 0x2f4a42, 0x9c5a34, 0x5f3320, 10); this.add(g);
    g.rect(48, 88, 798, 92).fill(0x24382f); this.add(text('TAGESZIEL', 50, 44, 32, YOU, { title: true }), text(`Prämie ${S.euro(o.reward)}`, 842, 48, 28, 0x9be08f, { right: true }), text(S.goalText(o), 64, 98, 30, PAPER));
    const open = o.state === 'open', bar = Math.min(1, have / o.need); g.rect(64, 142, 500, 20).fill(INK).rect(64, 142, 500 * (o.state === 'done' ? 1 : bar), 20).fill(o.state === 'missed' ? 0x8d7c92 : YOU);
    this.add(text(open ? (o.need > 1 ? `${have} von ${o.need}` : 'noch offen') : o.state === 'done' ? 'Geschafft!' : 'Verfehlt', 830, 138, 28, o.state === 'done' ? 0x9be08f : PAPER, { right: true }));
    this.add(text('AUSZEICHNUNGEN', 50, 196, 32, YOU, { title: true }), text(`${s.awards.length} von ${S.AWARD_IDS.length}`, 842, 200, 28, PAPER, { right: true }));
    S.AWARD_IDS.forEach((id, i) => {
      const a = S.AWARDS[id], done = s.awards.includes(id), x = 48 + (i % 2) * 402, y = 240 + Math.floor(i / 2) * 90, v = Math.min(a.need, a.have(s));
      g.rect(x, y, 396, 82).fill(done ? 0x4a6b3a : 0x24382f).circle(x + 34, y + 34, 20).fill(INK).circle(x + 34, y + 34, 16).fill(done ? YOU : 0x54605a).rect(x + 26, y + 52, 6, 20).rect(x + 36, y + 52, 6, 20).fill(done ? 0xd6455d : 0x3d4a44); if (done) g.star(x + 34, y + 34, 5, 11, 5).fill(0xb87a14);
      this.add(text(a.name, x + 66, y + 5, 26, done ? YOU : PAPER), text(a.what, x + 66, y + 29, 21, 0xcfe3d2, { w: 326 }), text(done ? 'erhalten' : a.need > 1 && a.need < 1000 ? `${v} von ${a.need}` : a.need > 1000 ? `${Math.floor(v / 10_000)} %` : 'offen', x + 66, y + 55, 21, 0x9be08f), text(S.euro(a.reward), x + 386, y + 55, 21, 0x9be08f, { right: true }));
    });
  }
}
