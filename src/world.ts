// The house view: cross-section of the broadcasting house, lift, city and characters. Calculates in art pixels (1 = 2 screen pixels).
import { Container, Graphics, Rectangle, RenderTexture, Sprite, Texture, type Renderer, type Text } from 'pixi.js';
import * as S from './sim';
import { CAST, R, RH, RW, ROOM_ART, box, disc, dither, line, person, tex } from './art';
import { drawShow } from './shows';
import { finishHouse, finishRoom } from './detail';
import { StreetEggs, type Block } from './eggs';
import { sound } from './sound';
import { detour } from './texts';
import { input } from './touch';
import { COLORS, INK, PAPER, RIV, YOU, text } from './ui';

export const VW = 640, VH = 320, WW = 960, FLOOR = 88, TOP = 130, WH = TOP + 4 * FLOOR + 28;
export interface Room { id: string; name: string; f: number; x: number; hot: number; who: string }
const L = 206, Rr = 516, SHAFT = 480, NAMES = ['E', '1', '2', '3', 'D'];
export const ROOMS: Room[] = [
  { id: 'exchange', name: 'Filmbörse', f: 0, x: L, hot: 120, who: 'rollo' }, { id: 'foyer', name: 'Foyer', f: 0, x: Rr, hot: 121, who: 'porter' },
  { id: 'ads', name: 'Werbeagentur', f: 1, x: L, hot: 134, who: 'dita' }, { id: 'canteen', name: 'Kantine', f: 1, x: Rr, hot: 116, who: 'loeffel' },
  { id: 'newsroom', name: 'Redaktion', f: 2, x: L, hot: 134, who: 'band' }, { id: 'lab', name: 'Quotenlabor', f: 2, x: Rr, hot: 136, who: 'prozent' },
  { id: 'planning', name: 'Programmbüro', f: 3, x: L, hot: 138, who: '' }, { id: 'office', name: 'Dein Büro', f: 3, x: Rr, hot: 115, who: '' },
];
/** The roof has no walls, only Toni and the transmitter mast. */
export const ROOF: Room = { id: 'roof', name: 'Sendemast', f: 4, x: 590, hot: 98, who: 'toni' };
export const floorY = (f: number) => TOP + (4 - f) * FLOOR - 4;
/** Minutes a buyer needs from the door to a counter at normal speed */
const WAY = 10;
type Dir = 1 | -1;
/** Someone in the house. walk: walking, queue: lift is taken, call: has called it, lift: stands in the cabin */
export interface Person { who: string; x: number; f: number; face: Dir; mode: 'walk' | 'queue' | 'call' | 'lift'; step: number; moving: boolean; wish: number | null; goal: { f: number; x: number; act?: () => void } | null; turn?: number }
const newPerson = (who: string, x: number, f = 0): Person => ({ who, x, f, face: -1, mode: 'walk', step: 0, moving: false, wish: null, goal: null });

export class World {
  root = new Container(); lives: RenderTexture[] = []; covers = {} as Record<S.GenreId | 'news' | 'none', RenderTexture>;
  p = newPerson('you', 712); rivals: (Person | null)[] = [null, null];
  /** One cabin, one person: user is whoever called it or stands inside. */
  lift = { y: 0, door: 0, user: null as Person | null, idle: 0 };
  private city = new Container(); private house = new Container(); private cam = { x: 160, y: WH - VH };
  private frames: Record<string, Texture[]> = {}; private bodies = new Map<string, Sprite>(); private car = new Container(); private riders = new Container(); private walkers = new Container(); private carDoors: Sprite[] = []; private gates: { l: Sprite; r: Sprite; lamp: Graphics; sign: Text }[] = []; private rivalWait = [0, 0]; private trips: ({ room: string; line: string; on: boolean } | null)[] = [null, null]; private words: string[] = ['', '']; private balloons: Container[] = []; private turns = 0; private tower1 = new Container(); private tower2 = new Container(); private hint: Text; private npcs: Sprite[] = [];
  private sky: Sprite[] = []; private wins: { s: Sprite; to: number; x: number; y: number; layer: number }[] = []; private blocks: Block[] = []; private eggs!: StreetEggs; private queue: number[] = []; private order: number[] = [];
  private t = 0; private shot = 0; private waves = new Graphics(); private mast = new Graphics(); private toni!: Sprite; private sign = text('', 600, TOP - 35, 17, YOU, { title: true, center: true }); private stars: Sprite; private moon: Sprite; private prompt = new Container(); private showG = new Graphics(); private showC = new Container();
  private clouds: Sprite[] = []; private cars: Sprite[] = []; private fx = new Graphics();
  onRoom: (id: string) => void = () => {};

  constructor(private r: Renderer) {
    for (const [k, l] of Object.entries(CAST)) this.frames[k] = [0, 1, 2, 3, 4].map(f => tex(26, 44, c => person(c, l, f)));
    this.showC.addChild(this.showG); this.showG.scale.set(0.5);
    const rt = () => { const t = RenderTexture.create({ width: 100, height: 56, antialias: false }); t.source.scaleMode = 'nearest'; return t; };
    this.lives = [rt(), rt(), rt()];
    for (const g of [...Object.keys(S.GENRES), 'news', 'none'] as (S.GenreId | 'news' | 'none')[]) { this.covers[g] = rt(); this.snap(this.covers[g], g === 'none' ? null : g, 1.1); }
    // Sky in hard bands of colour
    const sky = (cols: string[]) => tex(8, 420, c => cols.forEach((col, i) => { const h = 420 / cols.length; R(c, col, 0, i * h, 8, h + 1); if (i) dither(c, cols[i - 1], 0, Math.round(i * h), 8, 5); }));
    this.sky = [sky(['#4a9fc9', '#62b3d6', '#7cc5de', '#9bd6e2', '#bfe4e0', '#e6ecc9', '#ffe3b0']), sky(['#4b2a66', '#6b3b78', '#94497c', '#c25a76', '#e56b6f', '#f59367', '#ffc07a']), sky(['#150a26', '#1f1033', '#2a1640', '#381c4c', '#4a2457', '#632f60', '#80395f'])].map(t => { const s = new Sprite(t); s.width = 800; return s; });
    this.stars = new Sprite(tex(800, 240, c => { for (let i = 0; i < 130; i++) R(c, i % 4 ? '#e3c5d6' : '#ffffff', (i * 197) % 800, (i * 83) % 230, i % 9 ? 1 : 2, i % 9 ? 1 : 2); }));
    this.moon = new Sprite(tex(40, 40, c => { disc(c, '#fff0c9', 20, 20, 17); disc(c, '#e6cd98', 14, 15, 4); disc(c, '#e6cd98', 25, 25, 3); disc(c, '#e6cd98', 24, 11, 2); }));
    this.city.addChild(...this.sky, this.stars, this.moon);
    const cloud = tex(70, 22, c => { disc(c, '#e6d3e0', 22, 14, 18, 6); disc(c, '#e6d3e0', 46, 14, 20, 7); disc(c, '#ffffff', 22, 11, 16, 6); disc(c, '#ffffff', 42, 9, 17, 8); disc(c, '#ffffff', 32, 6, 9, 6); });
    for (let i = 0; i < 4; i++) { const s = new Sprite(cloud); s.position.set(i * 230, 18 + (i * 47) % 90); s.scale.x = i % 2 ? -1 : 1; this.clouds.push(s); this.city.addChild(s); } this.buildCity(); this.buildHouse();
    this.eggs = new StreetEggs(this.house, this.city, this.moon, floorY(0)); this.city.eventMode = 'static'; this.city.hitArea = new Rectangle(0, 0, 800, 420);
    this.city.on('pointertap', e => {
      const h = e.getLocalPosition(this.house), c = e.getLocalPosition(this.city); if (e.button || h.y > floorY(0) || (h.x > 190 && h.x < 770 && h.y > TOP - 8)) return; // behind the wall or the street
      this.eggs.sky(c.x, c.y, this.blocks, this.wins, this.sky[2].alpha > 0.3, (x, y) => (this.tower1.visible && x > 660 && x < 775 && y > 116) || (this.tower2.visible && x > 60 && x < 184 && y > 40));
    });
    for (const who of ['zickzack', 'tusch', 'you']) { const b = new Sprite(this.frames[who][0]); b.anchor.set(0.5, 1); this.bodies.set(who, b); this.walkers.addChild(b); }
    this.hint = text('', 0, 0, 16, INK, { center: true });
    ['#d6455d', '#7cc576'].forEach((col, i) => { const s = new Sprite(tex(58, 24, c => { R(c, col, 0, 10, 58, 9); R(c, 'rgba(255,255,255,0.35)', 0, 10, 58, 1); for (let k = 0; k < 10; k++) R(c, col, 13 - k * 0.5, k, 28 + k, 1); R(c, '#cfe6ee', 14, 3, 11, 7); R(c, '#cfe6ee', 28, 3, 10, 7); R(c, '#fff4e6', 55, 12, 3, 3); R(c, '#8a2f3e', 0, 12, 2, 3); for (const x of [13, 45]) { disc(c, '#1c0d26', x, 19, 5); disc(c, '#9fb2bb', x, 19, 2); } })); s.anchor.set(0.5, 1); s.scale.x = i ? -1 : 1; s.y = floorY(0) + (i ? 20 : 30); this.cars.push(s); });
    this.house.addChild(this.fx, this.walkers, ...this.cars.reverse(), this.prompt); this.cars.reverse(); this.root.addChild(this.city, this.house); this.root.scale.set(2);
  }
  private snap(target: RenderTexture, g: S.GenreId | 'ads' | 'news' | null, t: number) { drawShow(this.showG, g, t); this.r.render({ container: this.showC, target }); }

  private buildCity() {
    let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    [{ y: 190, v: 60, w: 34, c: '#8d4c72', d: '#7b3f66' }, { y: 238, v: 60, w: 44, c: '#653558', d: '#54294b' }, { y: 300, v: 50, w: 54, c: '#432148', d: '#35183b' }].forEach((l, li) => {
      const spots: [number, number][] = [];
      const layer = new Sprite(tex(800, 420, c => { for (let x = -6; x < 800;) {
        const w = Math.round(l.w * (0.7 + r() * 0.7)), y = Math.round(l.y + (r() - 0.5) * l.v), k = r();
        this.blocks.push({ layer: li, x, y, w }); R(c, l.c, x, y, w, 420); R(c, l.d, x + w - 5, y, 5, 420); R(c, l.d, x, y, w, 1);
        if (k < 0.3) for (let i = 0; i < 9; i++) R(c, l.d, x + i * w / 18, y - i, w - i * w / 9, 1);
        else if (k < 0.55) { R(c, l.d, x + 6, y - 11, 12, 8); R(c, l.d, x + 7, y - 3, 2, 3); R(c, l.d, x + 15, y - 3, 2, 3); } else if (k < 0.8) R(c, l.d, x + w / 2, y - 16, 1, 16);
        for (let wy = y + 7; wy < 415; wy += 11) for (let wx = x + 5; wx < x + w - 9; wx += 9) spots.push([wx, wy]);
        if (li) { R(c, l.d, x, y + 3, w, 1); for (let i = 0; i < 7; i++) R(c, l.d, x + 3 + (i * 13) % Math.max(4, w - 10), y + 12 + (i * 37) % 120, 4, 1); if (k > 0.85) { for (let fy = y + 16; fy < 400; fy += 22) { R(c, '#1c0d26', x + w - 13, fy, 9, 1); line(c, '#1c0d26', x + w - 13, fy, x + w - 6, fy + 21); } } } else for (let i = 0; i < 60; i++) R(c, l.d, x + 4 + (i % 4) * 7, y + 8 + Math.floor(i / 4) * 12, 3, 5);
        x += w + (li ? 2 : 0);
      } }));
      this.city.addChild(layer);
      if (li === 1) this.buildRival();
      for (const [x, y] of spots) { const s = new Sprite(Texture.WHITE); s.width = 5; s.height = 6; s.position.set(x, y); s.tint = 0x24122f; this.city.addChild(s); this.wins.push({ s, to: 0x24122f, x, y, layer: li }); }
    });
    this.order = this.wins.map((_, i) => i); for (let i = this.order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [this.order[i], this.order[j]] = [this.order[j], this.order[i]]; }
  }
  private buildRival() { // rival station: glass tower with a video wall on the horizon
    const s = new Sprite(tex(130, 340, c => {
      R(c, '#1d5f6e', 10, 80, 104, 260); R(c, '#2a8088', 10, 80, 82, 260); for (let y = 160; y < 340; y += 9) R(c, '#174a58', 10, y, 104, 3); for (let x = 22; x < 110; x += 14) R(c, '#3da3a5', x, 152, 2, 188);
      R(c, '#4fd8d2', 6, 76, 112, 5); line(c, '#d9eef0', 62, 76, 62, 14, 2); for (let y = 24; y < 72; y += 10) R(c, '#d9eef0', 56, y, 14, 1); disc(c, '#e8736a', 63, 13, 3); R(c, '#1c0d26', 10, 86, 104, 62);
    }));
    s.position.set(655, 40); const live = new Sprite(this.lives[1]); live.position.set(667, 129); this.tower1.addChild(s, live); this.city.addChild(this.tower1);
    const t = text('TELE TUSCH', 717, 194, 16, RIV, { title: true, center: true }); this.tower1.addChild(t);
    // TV Zickzack: stepped tower with a jagged crown on the other side of the city
    const z = new Sprite(tex(130, 420, c => {
      R(c, '#5c1f4d', 4, 82, 116, 338); R(c, '#7d2f68', 4, 82, 92, 338); R(c, '#5c1f4d', 24, 52, 76, 30); R(c, '#7d2f68', 24, 52, 58, 30);
      for (let i = 0; i < 6; i++) for (let k = 0; k < 12; k++) R(c, i % 2 ? '#ffb3d6' : '#ff86c0', 24 + i * 12.6 + k / 2, 52 - k, 12.6 - k, 1);
      for (let y = 172; y < 416; y += 14) for (let x = 12; x < 112; x += 14) { R(c, '#3d1236', x, y, 9, 8); R(c, '#a8488a', x, y + 8, 9, 1); }
      for (let i = 0; i < 9; i++) line(c, '#ff86c0', 8 + i * 12, i % 2 ? 160 : 166, 20 + i * 12, i % 2 ? 166 : 160, 2);
      R(c, '#ff86c0', 0, 80, 124, 4); R(c, '#1c0d26', 10, 88, 104, 62); line(c, '#ffd6ea', 62, 40, 62, 12, 2); disc(c, '#ffe14d', 63, 11, 3);
    }));
    const zl = new Sprite(this.lives[2]); zl.position.set(12, 91); this.tower2.position.set(60, 0); this.tower2.addChild(z, zl, text('TV ZICKZACK', 62, 60, 15, 0xffd6ea, { title: true, center: true })); this.city.addChild(this.tower2);
  }
  private buildHouse() {
    const T = TOP, H = WH, bx = 194, bw = 572;
    this.house.addChild(new Sprite(tex(WW, WH, c => {
      // Street and pavement
      const gy = floorY(0); R(c, '#6d5a70', 0, gy, WW, 6); R(c, '#a08aa0', 0, gy, WW, 1); for (let x = 0; x < WW; x += 24) R(c, '#574560', x, gy, 1, 6); R(c, '#2b2033', 0, gy + 6, WW, 40); for (let x = 10; x < WW; x += 50) R(c, '#d9cdb8', x, gy + 17, 24, 2);
      for (const x of [60, 150, 830, 910]) { R(c, '#1c0d26', x, gy - 74, 3, 74); R(c, '#1c0d26', x - 8, gy - 76, 19, 3); R(c, '#ffe9a0', x - 7, gy - 73, 7, 5); R(c, '#ffe9a0', x + 3, gy - 73, 7, 5); }
      for (const x of [105, 870]) { R(c, '#6b4630', x + 10, gy - 24, 5, 24); for (const [a, b, q] of [[12, -44, 17], [0, -34, 12], [25, -35, 12]]) { if (x === 105) continue; disc(c, '#316344', x + a + 1, gy + b + 2, q); disc(c, '#5b9a64', x + a - 1, gy + b - 1, q - 2); } } // the left treetop can move, see eggs.ts
      // Facade
      R(c, '#7d2f3c', bx, T - 4, bw, H - T - 24); for (let y = T; y < gy; y += 5) for (let x = bx + ((y / 5) % 2) * 5; x < bx + bw; x += 10) if (x < 206 || x > 752) R(c, '#9c4450', x, y, 8, 3);
      R(c, '#e3b98a', bx - 6, T - 8, bw + 12, 6); R(c, '#a9764f', bx - 6, T - 3, bw + 12, 2);
      for (let f = 0; f < 4; f++) { const y = floorY(f); R(c, '#4a2030', 200, y, 560, 4); R(c, '#c98f68', 200, y, 560, 1); }
      // Lift shaft with guide rails and machine room
      R(c, '#2a1a30', 446, T - 70, 68, gy - T + 70); R(c, '#3a2742', 450, T - 66, 60, gy - T + 66); for (const x of [453, 505]) R(c, '#6d5a70', x, T - 66, 2, gy - T + 66); for (let y = T - 60; y < gy; y += 22) R(c, '#2a1a30', 450, y, 60, 2);
      R(c, '#e3b98a', 438, T - 76, 84, 6); R(c, '#7d2f3c', 438, T - 70, 8, 66); R(c, '#7d2f3c', 514, T - 70, 8, 66); R(c, '#51303f', 458, T - 90, 44, 14); disc(c, '#8d7c92', 480, T - 83, 5); disc(c, '#1c0d26', 480, T - 83, 2);
      // Roof: railing, video wall, mast
      for (let x = 200; x < 440; x += 10) R(c, '#1c0d26', x, T - 20, 1, 12); R(c, '#1c0d26', 200, T - 21, 240, 2); for (let x = 522; x < 760; x += 10) R(c, '#1c0d26', x, T - 20, 1, 12); R(c, '#1c0d26', 522, T - 21, 238, 2);
      R(c, '#51303f', 256, T - 24, 4, 18); R(c, '#51303f', 340, T - 24, 4, 18); box(c, 244, T - 86, 112, 66, '#1c0d26', '#8d7c92', '#0d0613');
      line(c, '#e8dcc8', 690, T - 8, 703, 8, 2); line(c, '#e8dcc8', 718, T - 8, 705, 8, 2); for (let i = 0; i < 6; i++) { const w = 26 - i * 4; R(c, '#e8dcc8', 704 - w / 2, T - 16 - i * 18, w, 1); line(c, '#b8a898', 704 - w / 2, T - 16 - i * 18, 704 + w / 2 - 2, T - 33 - i * 18); } disc(c, '#ffe14d', 704, 7, 4);
      R(c, '#1c0d26', 536, T - 36, 128, 20); R(c, '#1c0d26', 546, T - 16, 3, 10); R(c, '#1c0d26', 650, T - 16, 3, 10);
      finishHouse(c, gy, T);
    })));
    const live = new Sprite(this.lives[0]); live.position.set(250, T - 81); this.waves.position.set(704, 7);
    this.house.addChild(live, this.waves, this.sign);
    for (const m of ROOMS) {
      const y = floorY(m.f) - RH, s = new Sprite(tex(RW, RH, c => { ROOM_ART[m.id](c); finishRoom(m.id, c); })); s.position.set(m.x, y); s.eventMode = 'static'; s.cursor = 'point';
      s.on('pointerover', () => { if (!input.touch) s.tint = 0xffeecb; }); s.on('pointerout', () => { s.tint = 0xffffff; });
      s.on('pointertap', e => { if (e.button === 0) { sound.play('click'); this.go(m.f, m.x + m.hot, () => this.onRoom(m.id)); } });
      this.house.addChild(s);
      const label = text(m.name, 0, 0, 15, PAPER), w = Math.ceil(label.width) + 10, bg = new Graphics().rect(0, 0, w, 14).fill(INK); label.position.set(5, 0);
      const sign = new Container(); sign.addChild(bg, label); sign.position.set(m.x < 480 ? m.x + RW - w : m.x, y); this.house.addChild(sign);
      if (m.who) { const n = new Sprite(this.frames[m.who][0]); n.anchor.set(0.5, 1); n.scale.x = -1; n.position.set(m.x + m.hot, floorY(m.f) - 8); this.house.addChild(n); this.npcs.push(n); const mask = new Graphics().rect(m.x, y, RW, 57).fill(0xffffff); this.house.addChild(mask); n.mask = mask; }
    }
    // Cabin: back wall, passenger, doors. In front of it, glass doors with an indicator on every floor.
    const shaft = new Container(), mask = new Graphics().rect(446, TOP - 70, 68, floorY(0) - TOP + 70).fill(0xffffff); this.house.addChild(mask, shaft); shaft.mask = mask;
    const back = new Sprite(tex(48, 62, c => { box(c, 0, 0, 48, 62, '#b8a898', '#f1e6cf', '#7d6a70'); R(c, '#8a2f3e', 4, 5, 40, 53); for (let x = 8; x < 44; x += 8) R(c, '#9c4450', x, 5, 3, 40); R(c, '#e3b98a', 4, 36, 40, 2); R(c, '#4a2030', 4, 55, 40, 4); R(c, '#ffe9a0', 14, 3, 20, 3); R(c, '#1c0d26', 37, 24, 5, 10); R(c, '#ffe14d', 38, 25, 1, 1); R(c, '#ffe14d', 40, 27, 1, 1); R(c, '#e8736a', 38, 29, 1, 1); })); back.position.set(-24, -60);
    const cable = new Graphics().rect(-4, -520, 1, 460).rect(3, -520, 1, 460).fill(0x8d7c92); this.car.addChild(cable, back, this.riders); shaft.addChild(this.car);
    const leaf = tex(20, 53, c => { box(c, 0, 0, 20, 53, '#9fb2bb', '#dfe9ec', '#66777f'); R(c, '#74888f', 4, 8, 12, 20); c.clearRect(5, 9, 10, 18); c.fillStyle = 'rgba(207,230,238,0.3)'; c.fillRect(5, 9, 10, 18); R(c, '#ffffff', 6, 10, 1, 8); });
    for (const k of [0, 1]) { const d = new Sprite(leaf); d.anchor.set(k, 0); d.position.set(k ? 20 : -20, -56); this.car.addChild(d); this.carDoors.push(d); }
    const pane = tex(26, 58, c => { R(c, '#d8b27a', 0, 0, 26, 58); c.clearRect(2, 2, 22, 54); c.fillStyle = 'rgba(190,225,235,0.28)'; c.fillRect(2, 2, 22, 54); R(c, '#d8b27a', 2, 28, 22, 1); });
    for (let f = 0; f <= 4; f++) { const y = floorY(f), l = new Sprite(pane), r = new Sprite(pane); l.position.set(454, y - 58); r.anchor.x = 1; r.position.set(506, y - 58); const light = new Graphics(), sign = text('', SHAFT, y - 79, 16, 0xff7a5c, { center: true });
      this.house.addChild(l, r, new Graphics().rect(464, y - 78, 32, 14).fill(INK), sign, light); light.position.set(510, y - 34); this.gates.push({ l, r, lamp: light, sign }); }
    // Click area over the shaft, the floor under the mouse lights up
    const glow = new Graphics(), hit = new Graphics().rect(446, TOP - 70, 68, floorY(0) - TOP + 70).fill({ color: 0xffffff, alpha: 0.001 }); hit.eventMode = 'static'; hit.cursor = 'point'; this.house.addChild(glow, hit);
    const level = (y: number) => { let f = 0; while (f < 4 && y <= floorY(f) - FLOOR) f++; return f; };
    hit.on('pointermove', e => { if (input.touch) return; const y = floorY(level(e.getLocalPosition(this.house).y)); glow.clear().rect(454, y - 58, 52, 58).fill({ color: 0xffe9a0, alpha: 0.22 }).stroke({ width: 1, color: YOU, alignment: 1 }); }); hit.on('pointerout', () => glow.clear());
    hit.on('pointertap', e => { if (e.button === 0) { sound.play('click'); this.clickLift(level(e.getLocalPosition(this.house).y)); } });
    const roof = new Graphics().rect(200, TOP - 60, 560, 56).fill({ color: 0xffffff, alpha: 0.001 }); roof.eventMode = 'static'; roof.on('pointertap', e => { const h = e.getLocalPosition(this.house), c = e.getLocalPosition(this.city); if ((h.x < 244 || h.x > 356 || h.y > TOP - 20) && this.eggs.moonAt(c.x, c.y)) return; this.go(4, h.x); }); this.house.addChildAt(roof, 1);
    // Transmitter mast: grows with every upgrade level, Toni waits in front of it
    const reachIn = new Graphics().rect(672, 0, 90, TOP - 4).fill({ color: 0xffffff, alpha: 0.001 }); reachIn.eventMode = 'static'; reachIn.cursor = 'point'; reachIn.on('pointertap', e => { if (e.button === 0) this.go(4, ROOF.x + ROOF.hot, () => this.onRoom('roof')); });
    this.toni = new Sprite(this.frames.toni[0]); this.toni.anchor.set(0.5, 1); this.toni.position.set(728, floorY(4)); const tag = new Container(), tl = text(ROOF.name, 5, 0, 15, PAPER); tag.addChild(new Graphics().rect(0, 0, Math.ceil(tl.width) + 10, 14).fill(INK), tl); tag.position.set(722, TOP - 66);
    this.house.addChild(this.mast, this.toni, tag, reachIn);
    const ground = new Graphics().rect(0, floorY(0) - 60, WW, 88).fill({ color: 0xffffff, alpha: 0.001 }); ground.eventMode = 'static'; ground.on('pointertap', e => this.go(0, e.getLocalPosition(this.house).x)); this.house.addChildAt(ground, 1);
  }

  go(f: number, x: number, act?: () => void) { this.p.goal = { f, x: this.clampX(f, x), act }; if (this.p.mode === 'queue') this.p.mode = 'walk'; if (this.p.mode === 'lift') this.p.wish = f === this.lift.y ? null : f; else if (this.p.mode === 'call') this.p.wish = null; }
  /** Click on the shaft: another floor means go there, your own floor means get in (or out if you are already inside) */
  clickLift(f: number) {
    const p = this.p; if (p.mode === 'lift' || f !== p.f) { this.go(f, SHAFT); return; }
    if (p.mode === 'walk') this.go(f, SHAFT, () => { p.mode = 'queue'; p.wish = null; });
  }
  private clampX(f: number, x: number) { return f === 0 ? Math.max(20, Math.min(WW - 20, x)) : Math.max(214, Math.min(746, x)); }
  near(): Room | undefined { return this.p.mode === 'walk' ? [...ROOMS, ROOF].find(m => m.f === this.p.f && Math.abs(m.x + m.hot - this.p.x) < 26) : undefined; }
  atLift() { return Math.abs(this.p.x - SHAFT) < 34; }
  /** Number key or click on the cabin buttons */
  press(f: number) { if (this.p.mode === 'lift' || this.atLift()) { this.p.goal = null; if (f === this.p.f && this.p.mode !== 'lift') return; this.p.wish = f; if (this.p.mode === 'walk') this.p.mode = 'queue'; } }
  reset() { this.p = newPerson('you', 712); this.rivals = [null, null]; this.trips = [null, null]; this.words = ['', '']; this.lift.user = null; this.look = 0; }

  /** Positions for the save. Whoever is riding the lift stands on the nearest floor after loading. */
  store(): S.House {
    const f = (p: Person) => (p.mode === 'lift' ? Math.round(this.lift.y) : p.f), r1 = Math.round;
    return { x: r1(this.p.x), f: f(this.p), lift: r1(this.lift.y), rivals: this.rivals.map((r, i) => r && { x: r1(r.x), f: f(r), leaving: !r.goal || r.goal.x === 940 || !!this.trips[i]?.on, wait: this.trips[i]?.on ? 0 : this.rivalWait[i], trip: this.trips[i]?.room }) };
  }
  load(s: S.State) {
    this.reset(); const h = s.house; if (!h) return; this.p.x = h.x; this.p.f = h.f; this.lift.y = h.lift; this.lift.door = 0;
    this.rivals = s.errands.map((_, i) => { const r = h.rivals[i]; if (!r) return null; const q = this.visitor(s, i); q.x = r.x; q.f = r.f; this.rivalWait[i] = r.wait; if (r.leaving) { q.goal = null; if (r.trip) this.trips[i] = { ...detour(s, i, Math.max(0, s.errands[i] - 1)), on: false }; } return q; });
  }
  /** Buyer of rival i, heading for their next errand */
  private visitor(s: S.State, i: number): Person {
    const e = S.ERRANDS[s.errands[i]], q = newPerson(S.RIVALS[S.slotOf(s.stations[i + 1]) - 1].who, 940); if (!e) return q;
    q.goal = this.errand(s, i); return q;
  }
  private spot(id: string, i: number) { const m = ROOMS.find(q => q.id === id)!; return { f: m.f, x: m.x + m.hot + 24 + i * 22 }; }
  /** Way to the next errand. Afterwards they stroll to another room if there is time. */
  private errand(s: S.State, i: number): Person['goal'] {
    const n = s.errands[i]; return { ...this.spot(S.ERRANDS[n].what === 'shop' ? 'exchange' : 'ads', i), act: () => { S.runErrand(s, i); this.rivalWait[i] = 2.5; this.fresh = true; if (s.minute < 1030) this.trips[i] = { ...detour(s, i, n), on: false }; } };
  }
  /** Done standing around: first an errand that is due, then the detour, otherwise home */
  private onward(s: S.State, i: number): Person['goal'] {
    const e = S.ERRANDS[s.errands[i]], trip = this.trips[i]; this.words[i] = '';
    if (e && s.minute >= this.leaves(e) + S.delay(s, i) && s.minute < 1070) { this.trips[i] = null; return this.errand(s, i); }
    if (trip) { trip.on = true; return { ...this.spot(trip.room, i), act: () => { this.trips[i] = null; this.words[i] = trip.line; this.rivalWait[i] = 4; } }; }
    return { f: 0, x: 940, act: () => { this.rivals[i] = null; } };
  }
  private fresh = false; private look = 0; silent = false;
  /** Move the view up (negative) or down; it stays there until the character moves. */
  peek(by: number) { const base = this.camBase(); this.look = Math.max(-base, Math.min(WH - VH - base, this.look + by)); }
  private camBase() { const y = this.p.mode === 'lift' ? floorY(0) - this.lift.y * FLOOR : floorY(this.p.f); return Math.max(0, Math.min(WH - VH, y - 190)); }
  /** Game speed relative to normal. Walking takes more minutes on a faster clock, so buyers leave earlier and arrive at the same time of day. */
  pace = 1;
  private leaves(e: { from: number }) { return e.from - Math.round(WAY * (this.pace - 1)); }
  /** ax, ay: key axes (-1, 0, 1). Calculates in small steps so that fast-forwarding is correct too. */
  update(dt: number, simDt: number, s: S.State, ax: number, ay: number, active: boolean): boolean {
    let changed = false;
    for (let left = simDt; left > 0; left -= 0.05) changed = this.live(Math.min(0.05, left), s, ax, ay, active) || changed;
    this.paint(dt, s, active); return changed;
  }
  private live(dt: number, s: S.State, ax: number, ay: number, active: boolean): boolean {
    let changed = false; const p = this.p;
    if (active) {
      const lifting = p.mode !== 'walk' || this.atLift(); // at the lift the arrows ride, otherwise they look around
      if (ax || (ay && lifting)) p.goal = null;
      if (ay && !lifting) this.peek(-ay * dt * 300);
      if (ay && p.mode === 'walk' && this.atLift() && p.f + ay >= 0 && p.f + ay <= 4) { p.mode = 'queue'; p.wish = p.f + ay; }
    }
    this.move(p, dt, active ? ax : 0, active ? ay : 0, active);
    if (p.moving || p.mode !== 'walk') this.look = 0;
    // The rivals' buyers come on foot and share the single lift with you
    s.errands.forEach((n, i) => {
      const e = S.ERRANDS[n], r = this.rivals[i];
      if (!r) {
        if (!e || s.minute < this.leaves(e) + S.delay(s, i) || s.minute >= 1070) return;
this.rivals[i] = this.visitor(s, i); return;
      }
      this.move(r, dt, 0, 0, true);
      if (!r.goal && r.mode === 'walk' && (this.rivalWait[i] -= dt) <= 0) r.goal = this.onward(s, i);
    });
    this.runLift(dt, active ? ax : 0, active ? ay : 0); if (this.fresh) { this.fresh = false; changed = true; } return changed;
  }
  private move(p: Person, dt: number, ax: number, ay: number, on: boolean) {
    p.moving = false; const L = this.lift;
    if (p.mode === 'queue') { if (ax || (!on && p.who === 'you')) { p.mode = 'walk'; p.wish = null; } else { p.turn ??= ++this.turns; if (!L.user && this.first(p)) { L.user = p; p.mode = 'call'; } } }
    if (p.mode !== 'queue') p.turn = undefined;
    if (p.mode === 'call' && ax) { L.user = null; p.mode = 'walk'; p.wish = null; }
    if (p.mode !== 'walk' || !on) return;
    let dx = ax; const g = p.goal;
    if (g) {
      const tx = g.f === p.f ? g.x : SHAFT + (p.who === 'you' ? 0 : p.who === 'tusch' ? -20 : 20), d = tx - p.x;
      if (Math.abs(d) < 5) { p.x = tx; if (g.f !== p.f) { p.wish = g.f; p.mode = 'queue'; } else { p.goal = null; g.act?.(); } } else dx = Math.sign(d);
    }
    if (dx) { p.face = dx as Dir; p.moving = true; p.x = this.clampX(p.f, p.x + dx * dt * (p.who === 'you' ? 125 : 90)); const foot = Math.floor(p.step / 2); p.step += dt * 9; if (p.who === 'you' && !this.silent && Math.floor(p.step / 2) !== foot) sound.play('step'); }
  }
  /** First at the lift, first served */
  private first(p: Person) { return ![this.p, ...this.rivals].some(q => q && q !== p && q.mode === 'queue' && q.turn !== undefined && q.turn < p.turn!); }
  private runLift(dt: number, ax: number, ay: number) {
    const L = this.lift, u = L.user, door = (to: number) => { if (to === 1 && L.door === 0 && u?.who === 'you' && !this.silent) { sound.play('ding'); sound.play('door'); } L.door = to > L.door ? Math.min(to, L.door + dt * 3) : Math.max(to, L.door - dt * 3); };
    const drive = (to: number) => { if (L.door > 0) { door(0); return false; } const d = to - L.y, v = dt * 1.05; if (Math.abs(d) <= v) { L.y = to; return true; } L.y += Math.sign(d) * v; return false; };
    if (!u) { if (Number.isInteger(L.y)) door(0); return; }
    if (u.mode === 'call') { if (L.y !== u.f) drive(u.f); else { door(1); if (L.door === 1) { u.mode = 'lift'; u.x = SHAFT; L.idle = 0; } } return; }
    if (u.goal && u.wish === null && u.goal.f !== u.f) u.wish = u.goal.f;
    if (u.wish !== null && (u.wish !== L.y)) { L.idle = 0; if (!drive(u.wish)) return; const n = u.wish + ay; u.f = u.wish; u.wish = u.who === 'you' && !u.goal && ay && n >= 0 && n <= 4 ? n : null; return; }
    u.wish = null; u.f = Math.round(L.y); door(1); if (L.door < 1) return; L.idle += dt;
    if (u.who === 'you' && ay && u.f + ay >= 0 && u.f + ay <= 4) { u.wish = u.f + ay; return; }
    if (ax || u.goal || L.idle > 5) { u.mode = 'walk'; if (!u.goal && !ax) u.x = SHAFT + 38; L.user = null; }
  }
  private paint(dt: number, s: S.State, active: boolean) {
    this.t += dt; const p = this.p, m = s.minute, L = this.lift, liftY = floorY(0) - L.y * FLOOR; let y = floorY(p.f);
    for (const who of ['zickzack', 'tusch', 'you']) {
      const q = who === 'you' ? p : this.rivals.find(r => r?.who === who), b = this.bodies.get(who)!; b.visible = !!q; if (!q) continue;
      const inside = q.mode === 'lift', home = inside ? this.riders : this.walkers; if (b.parent !== home) home.addChild(b);
      b.texture = this.frames[who][q.moving ? 1 + Math.floor(q.step) % 4 : 0]; b.scale.x = q.face; b.position.set(inside ? 0 : Math.round(q.x), inside ? -4 : floorY(q.f)); if (inside && who === 'you') y = liftY;
    }
    this.car.position.set(SHAFT, Math.round(liftY)); this.carDoors.forEach(d => { d.scale.x = Math.max(0.12, 1 - L.door); });
    this.gates.forEach((g, f) => { const o = L.y === f ? L.door : 0; g.l.scale.x = g.r.scale.x = Math.max(0.1, 1 - o); const v = NAMES[Math.round(L.y)]; if (g.sign.text !== v) g.sign.text = v; g.lamp.clear().rect(0, 0, 7, 12).fill(INK).rect(2, 2, 3, 8).fill(L.user ? 0xff5a4a : 0x9be08f); });
    this.npcs.forEach((n, i) => { n.y = floorY(ROOMS.filter(q => q.who)[i].f) - 8 + (Math.sin(this.t * 2 + i) > 0.4 ? 1 : 0); n.scale.x = p.x < n.x ? -1 : 1; });
    this.toni.scale.x = p.x < 728 ? -1 : 1; this.toni.y = floorY(4) - (Math.sin(this.t * 2.3) > 0.5 ? 1 : 0);
    // Little things that move: clouds, cars, lab lights, steam, wall clock, mast light
    this.clouds.forEach((c, i) => { c.x += dt * (3 + i); if (c.x > 880) c.x = -80; c.alpha = 0.85 - 0.6 * this.sky[2].alpha; });
    this.cars.forEach((c, i) => { const q = (this.t * 70 + i * 900) % 2100; c.x = i ? 1100 - q : q - 100; });
    const F = this.fx.clear(), lx = Rr, ly = floorY(2) - RH, kx = Rr, ky = floorY(1) - RH, px = ROOMS[6].x, py = floorY(3) - RH, tick = Math.floor(this.t * 3);
    for (let i = 0; i < 9; i++) F.rect(lx + 14 + (i % 3) * 27 + ((i * 7 + tick) % 4) * 5, ly + 42 + ((i * 5 + tick * 2) % 5) * 6, 3, 3).fill([0xffffff, 0x9be08f, 0xff7a5c][(i + tick) % 3]);
    for (let i = 0; i < 4; i++) { const q = (this.t * 0.5 + i / 4) % 1; F.rect(kx + 90 + Math.round(Math.sin(q * 7 + i) * 3), ky + 42 - Math.round(q * 22), 3, 3).fill({ color: 0xffffff, alpha: 0.7 * (1 - q) }); }
    const hr = m / 720 * 6.283, mi = m / 60 * 6.283; F.rect(px + 188, py + 14, 24, 24).fill({ color: 0xfff4e6, alpha: 0.001 }); F.circle(px + 200, py + 26, 10).fill(0xfff4e6).moveTo(px + 200, py + 26).lineTo(px + 200 + Math.sin(hr) * 5, py + 26 - Math.cos(hr) * 5).stroke({ width: 2, color: INK }).moveTo(px + 200, py + 26).lineTo(px + 200 + Math.sin(mi) * 8, py + 26 - Math.cos(mi) * 8).stroke({ width: 1, color: 0xd6455d });
    if (tick % 4 < 2) F.circle(704, 7, 5).fill(0xff5a4a);
    const near = active ? this.near() : undefined, msg = !active ? '' : p.mode === 'queue' ? 'Besetzt!' : p.mode === 'call' ? 'Kommt ...' : p.mode === 'lift' ? (L.door === 1 ? (input.touch ? 'Stockwerk antippen' : 'Hoch/Runter, 0-4') : '') : near ? (input.touch ? 'Antippen' : 'Enter') : this.atLift() ? (input.touch ? 'Stockwerk antippen' : 'Hoch/Runter') : '';
    this.prompt.visible = !!msg; if (msg) { if (this.hint.text !== msg || !this.prompt.children.length) { this.hint.text = msg; this.prompt.removeChildren(); const wd = Math.ceil(this.hint.width) + 12; this.hint.position.set(0, 1); this.prompt.addChild(new Graphics().rect(-wd / 2, 0, wd, 17).fill(INK).rect(-wd / 2 + 2, 2, wd - 4, 13).fill(p.mode === 'queue' ? 0xffb3a8 : PAPER), this.hint); } this.prompt.position.set(p.x, y - 66 + Math.round(Math.sin(this.t * 5))); }
    // Speech bubbles of the buyers
    this.rivals.forEach((r, i) => {
      const say = r && !r.goal && r.mode === 'walk' && !this.silent && this.rivalWait[i] > 0.4 ? this.words[i] : '', b = this.balloons[i] ??= this.house.addChild(new Container()); b.visible = !!say; if (!say || !r) return;
      if (b.label !== say) { b.label = say; b.removeChildren().forEach(q => q.destroy()); const l = text(say, 0, 1, 16, INK, { center: true }), w = Math.ceil(l.width) + 12; b.addChild(new Graphics().rect(-w / 2, 0, w, 20).rect(-3, 20, 6, 3).fill(INK).rect(-w / 2 + 2, 2, w - 4, 16).rect(-1, 18, 2, 3).fill(0xffffff), l); }
      const o = i ? this.rivals[0] : null, both = o && this.balloons[0]?.visible && o.f === r.f && Math.abs(o.x - r.x) < 150; b.position.set(Math.round(r.x), floorY(r.f) - (both ? 91 : 69));
    });
    // Camera
    const cx = Math.max(0, Math.min(WW - VW, p.x < 200 ? p.x - 320 : p.x > 780 ? p.x - 320 : 160)), cy = Math.max(0, Math.min(WH - VH, this.camBase() + this.look)), k = Math.min(1, dt * 5);
    this.cam.x += (cx - this.cam.x) * k; this.cam.y += (cy - this.cam.y) * k; const X = Math.round(this.cam.x), Y = Math.round(this.cam.y); this.house.position.set(-X, -Y); this.city.position.set(-Math.round(X / 2), -Math.round(Y / 2));
    // Time of day
    const h = m / 60, cl = (n: number) => Math.max(0, Math.min(1, n)); this.sky[1].alpha = cl((h - 15.5) / 3); this.sky[2].alpha = cl((h - 18.5) / 2.5); this.stars.alpha = this.sky[2].alpha; this.moon.alpha = cl(h - 18); this.moon.position.set(Math.round(90 + (h - 18) * 45), Math.round(120 - cl((h - 18) / 5) * 70));
    this.eggs.update(dt);
    for (let n = Math.ceil(this.queue.length * dt * 3); n > 0 && this.queue.length; n--) { const w = this.wins[this.queue.pop()!]; w.s.tint = w.to; }
    this.shot -= dt; if (this.shot <= 0) { this.shot = 0.14; s.stations.forEach((st, i) => this.snap(this.lives[S.slotOf(st)], this.genre(s, i), this.t + i * 2)); }
    this.waves.clear(); if (s.stations[0].now) for (let i = 0; i < 3 + s.stations[0].up.mast; i++) { const q = (this.t * 0.4 + i / (3 + s.stations[0].up.mast)) % 1; this.waves.circle(0, 0, 6 + Math.round(q * 12) * 5).stroke({ width: 2, color: YOU, alpha: 1 - q }); }
  }
  genre(s: S.State, i: number): S.GenreId | 'ads' | 'news' | null { const st = s.stations[i], x = st.now && S.itemAt(S.planOf(st, s.day), s.minute); return !x ? null : x.k === 'w' ? 'ads' : x.k === 'n' ? 'news' : S.PROGRAMMES[x.id].genre; }
  sync(s: S.State) {
    const n = this.wins.length, v = s.stations.map(st => st.now?.viewers ?? 0), scale = Math.min(1.5, 950 / Math.max(1, v.reduce((x, y) => x + y, 0))), a = v.map(x => Math.round(x / 1000 * scale * n)); const slots = s.stations.map(S.slotOf), col = slots.map(q => COLORS[q]); this.tower1.visible = slots.includes(1); this.tower2.visible = slots.includes(2);
    this.order.forEach((w, i) => { this.wins[w].to = i < a[0] ? col[0] : i >= n - a[1] ? col[1] : i >= n - a[1] - (a[2] ?? 0) ? col[2] : 0x24122f; });
    const nm = s.stations[0].name.toUpperCase(); if (this.sign.text !== nm) { this.sign.scale.set(1); this.sign.text = nm; this.sign.scale.set(Math.min(1, 118 / this.sign.width)); }
    const g = this.mast.clear(), l = s.stations[0].up.mast, B = s.stations[0].build === 'mast';
    if (l > 0) for (const [x, y, d] of [[688, 72, -1], [721, 58, 1]]) g.circle(x, y, 7).fill(0xdfe9ec).circle(x + d * 2, y, 5).fill(0x9fb2bb).circle(x + d * 7, y, 2).fill(0xd6455d);
    if (l > 1) for (let i = 0; i < 4; i++) { const w = 9 + i * 4; g.rect(704 - w / 2, 26 + i * 18, w, 6).fill(i % 2 ? 0xfff4e6 : 0xd6455d); }
    if (l > 2) for (const y of [16, 34, 50]) g.rect(684, y, 41, 2).fill(0xe8dcc8).rect(682, y - 4, 3, 10).rect(724, y - 4, 3, 10).fill(0xffe14d);
    if (B) for (let y = 60; y < TOP - 8; y += 14) g.rect(682, y, 45, 2).fill(0xc98a52).rect(682, y, 2, 14).rect(725, y, 2, 14).fill(0x8d5a34);
    this.queue = this.order.filter(w => this.wins[w].s.tint !== this.wins[w].to).sort((a, b) => (a * 7919) % 1009 - (b * 7919) % 1009);
  }
}
