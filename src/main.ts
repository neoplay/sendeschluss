import 'pixi.js/unsafe-eval';
import { Application, Container, Graphics, Rectangle, Sprite, TextureSource } from 'pixi.js';
import vt from '@fontsource/vt323/files/vt323-latin-400-normal.woff2';
import px from '@fontsource/pixelify-sans/files/pixelify-sans-latin-700-normal.woff2';
import * as S from './sim';
import * as pwa from './pwa';
import * as disk from './save';
import * as records from './records';
import { input, tiny, watchInput } from './touch';
import { TAGLINES, finaleOf, keepPaper, paperOf, type Finale } from './texts';
import { sound, SONGS, Synth, type Sfx } from './sound';
import { World } from './world';
import { Rooms, type Host } from './rooms';
import { COLORS, INK, PAPER, YOU, bevel, button, fit as fitText, hot, tab, text } from './ui';
import { CAST, R, box, bust, disc, tex } from './art';
import { createCursor } from './cursor';
import { Family } from './family';

const NAME = /^[\p{L}\p{N} .!&-]$/u; // characters allowed in the station name
declare const VERSION: string; // from package.json, see scripts/build.mjs
const W = 1280, H = 720;
/** Game minutes per second. Characters and the lift always move in real time in the house, however fast the clock runs. */
const TEMPO = { house: 1.5, room: 0.75, nap: 60 };
/** Selectable game speeds. Like the sound levels the choice belongs to the browser, not to the saved game. */
const SPEEDS = [{ name: 'Normal', house: 1.5, room: 0.75 }, { name: 'Schnell', house: 2, room: 1 }, { name: 'Gemütlich', house: 1, room: 0.5 }], SPEED_KEY = 'sendeschluss-speed';
const newCode = () => 1 + Math.floor(Math.random() * 999_999); // only the start code itself is truly random
const fresh = (level = 1, rivals = [0], code = newCode(), days = 10, name = 'Kanal Kurbel') => S.newGame(code, level, rivals, days, name);

async function boot(d: { s?: S.State }) {
  await Promise.all([new FontFace('VT323', `url(${vt})`), new FontFace('Pixelify Sans', `url(${px})`, { weight: '700' })].map(async f => { await f.load(); document.fonts.add(f); }));
  TextureSource.defaultOptions.scaleMode = 'nearest';
  const app = new Application(); await app.init({ resizeTo: window, antialias: false, resolution: devicePixelRatio, autoDensity: true, backgroundColor: 0x0d0613, roundPixels: true });
  document.getElementById('wait')?.remove(); document.body.append(app.canvas); app.canvas.setAttribute('aria-label', 'Sendeschluss, Spiel für Tastatur und Maus');
  addEventListener('contextmenu', e => e.preventDefault());

  const handed = d?.s && d.s.phase !== 'over' ? disk.check(d.s) : null, found = handed ? { s: handed, lost: false } : disk.load(); let saved = found.s, lost = found.lost;
  let page: 'start' | 'setup' = 'start', level = saved?.level ?? 1, rivals = saved ? saved.stations.slice(1).map(st => S.slotOf(st) - 1) : [0], hint = '', code = String(newCode()), typing: '' | 'code' | 'name' = '', days = saved?.days ?? 10, name = saved?.stations[0].name ?? 'Kanal Kurbel'; // choices before the game starts
  let mode: 'title' | 'game' | 'pause' = 'title', acc = 0, until = 0, moved = false, t = 0;
  let tagline = ''; const nextLine = () => { const l = TAGLINES.filter(t2 => t2 !== tagline); return l[Math.floor(Math.random() * l.length)]; }; tagline = nextLine(); // a different one on every title screen
  const stage = new Container(); const pointerLayer = new Container(); app.stage.addChild(stage, pointerLayer); // the pointer lies above everything, including the black borders
  const fit = () => { const z = Math.min(app.screen.width / W, app.screen.height / H); stage.scale.set(z); pointerLayer.scale.set(z); stage.position.set(Math.round((app.screen.width - W * z) / 2), Math.round((app.screen.height - H * z) / 2)); }; fit(); app.renderer.on('resize', fit);
  const world = new World(app.renderer), view = new Container(), clip = new Graphics().rect(0, 0, W, H).fill(0xffffff), hud = new Container(), top = new Container(); stage.addChild(clip); stage.mask = clip;
  const save = () => { if (mode === 'title') return; if (g.s.phase === 'run') g.s.house = world.store(); disk.store(g.s); };
  /** Play a sound for new messages on the console */
  let heard: S.State | null = null, top1: string | undefined;
  const NEWS_SFX: [RegExp, Sfx][] = [[/^Tagesziel geschafft|^Auszeichnung/, 'fanfare'], [/zahlt nicht|geplatzt/, 'flop'], [/ zahlt /, 'coin'], [/^Neue Meldung/, 'ticker'], [/^Fertig ausgebaut/, 'build']];
  function listen() {
    const s = g.s, end = heard === s ? s.news.indexOf(top1 ?? '') : 0, fresh2 = s.news.slice(0, end < 0 ? 3 : end); heard = s; top1 = s.news[0];
    for (const [re, sfx] of NEWS_SFX) if (fresh2.some(n => re.test(n))) sound.play(sfx);
  }
  /** The finished game with its place on the best list; open: the special edition is on the table */
  let ended: { s: S.State; f: Finale; record: records.Record; place: number; open: boolean } | null = null, shelf = 10;
  const g: Host = {
    s: saved ?? fresh(), world,
    changed() { listen(); if (g.s.phase === 'over' && ended?.s !== g.s) { const f = finaleOf(g.s); ended = { s: g.s, f, ...records.enter(g.s, f), open: false }; } save(); world.sync(g.s); if (rooms.open) rooms.render(); drawHud(); },
    close() { until = 0; rooms.leave(); },
    sleep(m) { until = m; drawTop(); },
    records() { sound.play('paper'); shelf = g.s.days; open('records'); },
    papers() { issue = g.s.papers.length - 1; if (issue >= 0) { sound.play('paper'); open('paper'); } },
  };
  const rooms = new Rooms(g), note = new Container(); view.addChild(world.root, note, rooms.root); stage.addChild(view, hud);
  const family = new Family(world, () => g.s, () => family.hide()); view.addChild(family.root);
  /** Look into the living room of a station, another click on the same TV closes it again */
  function watch(i: number) { if (mode !== 'game' || until || sheet || g.s.phase !== 'run' || !g.s.stations[i].now) return; if (family.open && family.station === i) { family.hide(); return; } rooms.cancel(); family.show(i); }
  // Pause button for fingers, top right in the house
  const pad = new Container(); pad.position.set(1204, 14); pad.addChild(bevel(new Graphics(), 0, 0, 62, 62, 0xffd23f, 0xfff0a0, 0xb87a14).rect(20, 16, 8, 30).rect(34, 16, 8, 30).fill(INK)); hot(pad, e => { e.stopPropagation(); pause(); }); pad.visible = false; stage.addChild(pad, top);
  world.onRoom = id => { if (!until) rooms.enter(id); };

  // ---------- Console at the bottom ----------
  const clock = text('12:00', 66, 6, 42, 0xff7a5c, { center: true }), day = text('', 204, 14, 21, 0x9be08f, { right: true }), dayB = text('', 204, 32, 21, 0x9be08f, { right: true }), cash = text('', 110, 47, 26, 0x9be08f, { center: true }), news = text('', 954, 13, 21, PAPER, { w: 306 }), panels = new Container();
  hud.eventMode = 'static'; hud.hitArea = new Rectangle(0, 0, W, 80); // catches clicks so nothing behind it reacts, only the TV sets do something
  hud.position.set(0, 640); hud.addChild(panels, clock, day, dayB, cash, news);
  // Live monitors: one screen per station with picture, title, time left and rating. During the evening a click shows the family in front of it.
  interface Monitor { x: number; chars: number; set: Container; rest: ReturnType<typeof text>; title: ReturnType<typeof text>; num: ReturnType<typeof text> }
  let mon: Monitor[] = [];
  function buildHud() {
    const n = g.s.stations.length, small = n > 2, gap = small ? 242 : 362; panels.removeChildren().forEach(q => q.destroy({ children: true }));
    const desk = new Sprite(tex(640, 40, c => {
      R(c, '#1c0d26', 0, 0, 640, 40); R(c, '#8d5a34', 0, 1, 640, 39); R(c, '#c98a52', 0, 1, 640, 2); for (let y = 5; y < 40; y += 3) for (let x = (y * 31) % 23; x < 640; x += 19 + (y * 7) % 13) R(c, y % 2 ? '#7d4d2a' : '#9c6a3e', x, y, 9 + (x % 7), 1);
      for (const [x, w] of [[5, 100], ...g.s.stations.map((_, i) => [110 + i * gap / 2, gap / 2 - 5]), [472, 162]]) { box(c, x, 4, w, 34, '#10201c', '#4a2f22', '#c98a52'); R(c, '#1b3029', x + 2, 6, w - 4, 1); for (const q of [x - 2, x + w]) disc(c, '#e3b98a', q + 1, 6, 1); }
      g.s.stations.forEach((_, i) => box(c, 112 + i * gap / 2, 5, 54, 32, '#1c0d26', '#8d7c92', '#0d0613'));
    })); desk.scale.set(2); panels.addChild(desk);
    mon = g.s.stations.map((st, i) => {
      const x = 226 + i * gap, pic = new Sprite(world.lives[S.slotOf(st)]), col = COLORS[S.slotOf(st)]; pic.position.set(x + 2, 13);
      const o: Monitor = { x, chars: small ? 13 : 26, set: new Container(), rest: text('', x + gap - 22, 10, 19, 0x9be08f, { right: true }), title: text('', x + 110, 26, 22, PAPER), num: text('', x + 110, 48, 27, col) };
      panels.addChild(pic, text(small ? st.name.trim().split(' ').pop()!.toUpperCase().slice(0, 8) : st.name.toUpperCase(), x + 110, 10, 19, col), o.rest, o.title, o.num);
      // The whole panel is the button, a little sofa shows that somebody is at home
      const sofa = new Sprite(tex(20, 11, c => { R(c, '#1c0d26', 1, 0, 18, 9); R(c, '#1c0d26', 0, 3, 20, 7); R(c, '#d0708a', 2, 1, 16, 5); R(c, '#b04a64', 1, 4, 3, 5); R(c, '#b04a64', 16, 4, 3, 5); R(c, '#dc829a', 4, 6, 12, 3); R(c, '#1c0d26', 2, 10, 2, 1); R(c, '#1c0d26', 16, 10, 2, 1); R(c, '#1c0d26', 10, 1, 1, 7); }));
      sofa.scale.set(2); sofa.position.set(x + gap - 64, 52); o.set.addChild(new Graphics().rect(x - 6, 8, gap - 10, 68).fill({ color: 0xffffff, alpha: 0.001 }), sofa); o.set.visible = false; hot(o.set, () => watch(i)); panels.addChild(o.set);
      return o;
    });
  }
  const setText = (t2: { text: string }, v: string) => { if (t2.text !== v) t2.text = v; }, roll = (v: string, n: number) => { if (v.length <= n) return v; const w = v + '   ', i = Math.floor(t * 3) % w.length; return (w + w).slice(i, i + n); }; // long titles scroll through
  const setClock = () => {
    setText(clock, S.clock(g.s.minute));
    g.s.stations.forEach((st, n) => {
      const plan = S.planOf(st, g.s.day), x = st.now ? S.itemAt(plan, g.s.minute) : undefined, next = plan.find(q => q.at > g.s.minute);
      setText(mon[n].title, roll(x ? (x.k !== 'w' ? S.titleOf(st, x) : `Werbung: ${st.contracts.find(c => c.id === x.id)?.brand ?? x.brand ?? 'Reklame'}`) : st.now ? 'Testbild' : n || !next ? 'Sendepause' : `${S.clock(next.at)} ${S.titleOf(st, next)}`, mon[n].chars));
      setText(mon[n].rest, x ? `${mon.length > 2 ? '' : 'noch '}${S.endOf(x) - g.s.minute} Min` : '');
    });
  };
  function drawHud() {
    const [a] = g.s.stations; setClock(); day.text = `Tag ${g.s.day}`; dayB.text = g.s.days ? `von ${g.s.days}` : ''; drawGoal(); cash.text = S.euro(a.cash); cash.style.fill = a.cash < 0 ? 0xff7a5c : 0x9be08f; fitText(news, g.s.news[0] ?? '', { lines: 3 });
    g.s.stations.forEach((st, n) => { mon[n].num.text = st.now ? `${Math.round(st.now.viewers)}${mon.length > 2 ? '' : ' Tsd.'}` : '---'; mon[n].set.visible = !!st.now && g.s.phase === 'run'; });
  }
  /** Note at the top left of the house: the daily goal and its current progress */
  let noteKey = '';
  function drawGoal() {
    const o = g.s.goal, have = S.goalHave(g.s); note.visible = moved && mode !== 'title'; const line2 = o.state === 'done' ? `Geschafft! +${S.euro(o.reward)}` : o.state === 'missed' ? 'Verfehlt' : `${o.need > 1 ? `${have} von ${o.need}, ` : ''}Prämie ${S.euro(o.reward)}`, key = S.goalText(o) + line2; if (key === noteKey) return; noteKey = key;
    note.removeChildren().forEach(n => n.destroy({ children: true })); const a = text(`Tagesziel: ${S.goalText(o)}`, 14, 7, 22, INK), b = text(line2, 14, 28, 22, o.state === 'done' ? 0x2f6431 : o.state === 'missed' ? 0xb03a48 : 0x59324f), w2 = Math.max(a.width, b.width) + 28;
    note.position.set(12, 12); note.addChild(new Graphics().rect(4, 5, w2, 54).fill({ color: INK, alpha: 0.5 }).rect(0, 0, w2, 54).fill(INK).rect(3, 3, w2 - 6, 48).fill(o.state === 'done' ? 0xd9f0c0 : 0xfff0a0).rect(w2 / 2 - 20, -5, 40, 10).fill(0xd6455d), a, b);
  }
  // ---------- Overlays: title, pause, sleep, newspaper ----------
  const shade = (a: number) => { const n = new Graphics().rect(0, 0, W, H).fill({ color: INK, alpha: a }); n.eventMode = 'static'; return n; };
  const begin = (s: S.State) => { g.s = s; mode = 'game'; moved = s.minute > S.DAY_START || s.day > 1; world.load(s); buildHud(); g.changed(); drawTop(); };
  function pause() { if (mode === 'title') return; mode = mode === 'pause' ? 'game' : 'pause'; drawTop(); }
  /** Leave the game: save it and return to the title screen */
  function leave(to: typeof page = 'start') { save(); saved = g.s.phase === 'over' ? null : g.s; until = 0; rooms.leave(); mode = 'title'; page = to; tagline = nextLine(); hint = ''; typing = ''; code = String(newCode()); note.visible = false; drawTop(); if (to === 'start') pwa.update(); }
  /** Sheet on top of the title screen or pause menu */
  let sheet: '' | 'options' | 'help' | 'paper' | 'records' | 'small' = tiny() ? 'small' : '';
  function open(which: typeof sheet) { sheet = which; drawTop(); }
  let speed = 0;
  /** Only the clock changes: characters keep their walking speed, the rivals' buyers set out earlier instead */
  function setSpeed(i: number, keep = true) { speed = i; TEMPO.house = SPEEDS[i].house; TEMPO.room = SPEEDS[i].room; world.pace = TEMPO.house / SPEEDS[0].house; if (keep) try { localStorage.setItem(SPEED_KEY, String(i)); } catch { /* carry on without saving */ } }
  try { const i = Number(localStorage.getItem(SPEED_KEY)); if (SPEEDS[i]) setSpeed(i, false); } catch { /* storage is blocked, stay on normal */ }
  function options() {
    const on = !!document.fullscreenElement;
    top.addChild(shade(0.86), text('OPTIONEN', 640, 96, 72, YOU, { title: true, center: true }), button('Zurück (Esc)', 500, 580, 280, () => open('')));
    const row = (i: number, label: string) => top.addChild(bevel(new Graphics(), 340, 190 + i * 92, 600, 82, 0x3a2544, 0x6d4a78, 0x24122f), text(label, 370, 212 + i * 92, 32, PAPER));
    row(0, 'Vollbild'); top.addChild(button(on ? 'An (F)' : 'Aus (F)', 760, 209, 150, full));
    row(1, 'Spieltempo'); ([[2, 528, 130], [0, 666, 118], [1, 792, 118]] as const).forEach(([i, x, w]) => top.addChild(tab(button(SPEEDS[i].name, x, 301, w, () => { setSpeed(i); drawTop(); }), i === speed))); // slow to fast, the stored numbers stay as they are
    (['music', 'sounds'] as const).forEach((k, i) => {
      const y = 374 + i * 92, v = sound.level[k], set = (by: number) => { sound.change(k, by); drawTop(); }, bars = new Graphics(); row(i + 2, k === 'music' ? 'Musik' : 'Töne');
      for (let n = 0; n < 5; n++) bars.rect(664 + n * 34, y + 62 - (14 + n * 7), 26, 14 + n * 7).fill(n < v ? YOU : 0x54305a);
      top.addChild(button('-', 596, y + 19, 50, () => set(-1), v > 0), bars, button('+', 860, y + 19, 50, () => set(1), v < 5));
    });
  }
  /** Friendly notice on phones, large enough to read */
  function small() {
    const go = button('Trotzdem spielen', 0, 0, 260, () => open('')); go.scale.set(2.2); go.position.set(354, 540);
    top.addChild(shade(0.92), text('Hallo!', 640, 60, 110, YOU, { title: true, center: true }), text('Sendeschluss braucht einen größeren Bildschirm.', 640, 210, 66, PAPER, { center: true, w: 1100 }), text('Am schönsten spielt es sich am Computer oder auf einem Tablet im Querformat.', 640, 370, 52, 0xe3c5d6, { center: true, w: 1100 }), go);
  }
  /** Compact help window: its size follows from the content. */
  function help() {
    const box2 = new Container(), back = new Graphics(), pad = 24, rowH = 46, split = 150; box2.addChild(back, text('HILFE', pad, 14, 36, YOU, { title: true }));
    const arrow: Record<string, number[]> = { '>left': [25, 11, 25, 27, 12, 19], '>right': [14, 11, 14, 27, 27, 19], '>up': [11, 24, 28, 24, 19, 12], '>down': [11, 14, 28, 14, 19, 26] };
    const cap = (k: string, x: number, y: number) => {
      const w = arrow[k] ? 38 : Math.max(38, 20 + k.length * 11), c2 = new Container(), g2 = bevel(new Graphics(), 0, 0, w, 38, 0xfff4e6, 0xffffff, 0xb8a898, 3); c2.position.set(x, y); c2.addChild(g2);
      if (arrow[k]) g2.poly(arrow[k]).fill(INK); else c2.addChild(text(k, w / 2, 5, 25, INK, { center: true })); box2.addChild(c2); return w;
    };
    const rows: [string[], string][] = input.touch ? [[['Tippen'], 'hingehen, bedienen, Infos zeigen'], [['Halten'], 'Infos zeigen, bis du loslässt'], [['Ziehen'], 'Sendung oder Spot einplanen'], [['Herausziehen'], 'aus dem Plan nehmen'], [['Wischen'], 'im Haus hoch und runter umsehen']] : [[['>left', '>right'], 'laufen'], [['>up', '>down'], 'umsehen, am Aufzug fahren'], [['0 bis 4'], 'Aufzug direkt zum Stockwerk'], [['Enter'], 'Raum betreten'], [['Esc'], 'Raum verlassen, Pause'], [['F'], 'Vollbild'],
      [['Klick'], 'hingehen und bedienen'], [['Ziehen'], 'Sendung oder Spot einplanen'], [['Rechtsklick'], 'aus dem Plan nehmen'], [['Mausrad'], 'umsehen']];
    let wide = 0; rows.forEach(([keys, what], r) => { const y = 62 + r * rowH; let x = pad; for (const k of keys) x += cap(k, x, y) + 6; const l = text(what, pad + split + 14, y + 7, 26, PAPER); box2.addChild(l); wide = Math.max(wide, l.x + l.width); });
    const w = Math.ceil(wide + pad), h = 62 + rows.length * rowH + 14; bevel(back, 0, 0, w, h, 0x3a2544, 0x6d4a78, 0x24122f); box2.addChild(button('X (Esc)', w - 118, 14, 100, () => open(''), true, 38)); box2.position.set(Math.round((W - w) / 2), Math.round((H - h) / 2)); top.addChild(shade(0.6), box2);
  }
  let escAt = 0;
  /** Esc: leave the room first, otherwise toggle pause */
  function escape() { if (performance.now() - escAt < 250) return; escAt = performance.now(); if (sheet) { open(''); return; } if (mode === 'title') return; if (mode === 'game' && family.open) { family.hide(); return; } if (mode === 'game' && rooms.open && !until && g.s.phase === 'run') g.close(); else pause(); }
  function drawTop() {
    top.removeChildren().forEach(n => n.destroy({ children: true })); hud.visible = mode !== 'title'; view.y = mode === 'title' ? 40 : 0; const s = g.s;
    if (sheet) { if (sheet === 'help') help(); else if (sheet === 'paper') archive(); else if (sheet === 'records') bestList(); else if (sheet === 'small') small(); else options(); return; }
    if (mode === 'title' && page === 'setup') setup();
    else if (mode === 'title') {
      top.addChild(shade(0.55), new Graphics().rect(0, 0, W, 40).rect(0, 680, W, 40).fill(INK)); const x = 640;
      for (const [o, c] of [[8, INK], [4, 0xd6455d], [0, YOU]]) top.addChild(text('SENDESCHLUSS', x + o, 130 + o, 128, c, { title: true, center: true }));
      top.addChild(text(tagline, x, 286, 38, PAPER, { center: true }));
      top.addChild(text(`v${VERSION}`, x, 688, 20, 0x9a7fa3, { center: true }));
      let y = 370; const sv = saved; if (sv) { top.addChild(button(`Weiterspielen, Tag ${sv.day}`, 460, y, 360, () => begin(sv))); y += 58; }
      top.addChild(button('Neues Spiel', 460, y, 360, () => { page = 'setup'; hint = ''; code = String(newCode()); typing = ''; drawTop(); }), button('Optionen', 460, y + 58, 308, () => open('options')), button('?', 776, y + 58, 44, () => open('help')));
      if (lost) top.addChild(text('Dein letzter Spielstand passt nicht mehr zu dieser Fassung. Bitte beginne ein neues Spiel.', x, y + 122, 26, 0xffb3a8, { center: true }));
    } else if (mode === 'pause') {
      top.addChild(shade(0.78), text('SENDEPAUSE', 640, 130, 96, YOU, { title: true, center: true }), text(`${S.LEVELS[s.level].name}, ${s.stations.slice(1).map(q => q.name).join(' und ')}, Startcode ${s.seed}`, 640, 244, 28, PAPER, { center: true }),
        button('Weiter (Esc)', 460, 290, 360, pause), button('Optionen', 460, 348, 308, () => open('options')), button('?', 776, 348, 44, () => open('help')), button('Beenden', 460, 406, 360, leave),
        text('Dein Spielstand ist gespeichert. Beenden führt zum Titelbild, dort geht es jederzeit weiter.', 640, 474, 25, 0xe3c5d6, { center: true }));
    }
    else if (ended?.s === s && ended.open) finale(ended.f, ended.place);
    else if (s.phase !== 'run') { paper(paperOf(s)); top.addChild(button(s.phase === 'over' ? 'Zur Sonderausgabe' : `Tag ${s.day + 1} beginnen`, 500, 612, 280, morning)); }
    else if (until) top.addChild(new Graphics().rect(0, 0, W, 640).fill({ color: INK, alpha: 0.7 }), text('Zzz ...', 640, 230, 100, PAPER, { title: true, center: true }), button('Aufwachen', 540, 380, 200, () => { until = 0; drawTop(); }));
    else if (!moved) top.addChild(new Graphics().rect(170, 16, 940, 80).fill(INK).rect(174, 20, 932, 72).fill(PAPER), text(`Willkommen im Funkhaus! Die Uhr startet, sobald du losläufst. ${input.touch ? 'Oben rechts: Pause' : 'Esc: Pause und Hilfe'}\nTipp: Zuerst links in die Filmbörse, bevor die Konkurrenz dort einkauft.`, 640, 30, 28, INK, { center: true }));
  }
  /** Switches a rival on or off; at least one always stays in. */
  function toggle(i: number) { const next = rivals.includes(i) ? rivals.filter(r => r !== i) : [...rivals, i].sort(); hint = next.length ? '' : 'Mindestens ein Gegner muss mitspielen.'; if (next.length) rivals = next; drawTop(); }
  /** Choices before the game: rivals and difficulty */
  function endTyping() { if (typing === 'name' && !name.trim()) name = 'Kanal Kurbel'; if (typing === 'code' && !code) code = String(newCode()); typing = ''; }
  function setup() {
    const back = shade(0.78); back.on('pointerdown', () => { if (typing) { endTyping(); drawTop(); } }); // clicking elsewhere ends the input
    top.addChild(back, text('NEUES SPIEL', 150, 10, 50, YOU, { title: true }), text(hint || 'Gegen wen trittst du an?', 640, 72, 30, hint ? 0xffb3a8 : PAPER, { center: true }));
    const card = (x: number, y: number, w: number, h: number, on: boolean, fn: () => void) => { const c = new Container(); c.position.set(x, y); c.addChild(bevel(new Graphics(), 0, 0, w, h, on ? 0x7b3f6b : 0x3a2544, on ? YOU : 0x6d4a78, on ? YOU : 0x24122f, on ? 5 : 3)); hot(c, () => { endTyping(); fn(); }); top.addChild(c); return c; };
    S.RIVALS.forEach((r, i) => {
      const on = rivals.includes(i), c = card(150 + i * 500, 106, 480, 168, on, () => toggle(i)), f = new Sprite(tex(150, 100, q => bust(q, CAST[r.who], 0))); f.scale.set(1.35); f.position.set(16, 16); if (!on) { f.tint = 0x77667f; }
      const g2 = new Graphics().rect(16, 16, 202, 135).fill(on ? (i ? 0x5c1f4d : 0x1d5f6e) : 0x24122f).rect(234, 114, 230, 38).fill(INK).rect(240, 119, 28, 28).fill(PAPER); if (on) g2.rect(244, 131, 6, 6).rect(248, 136, 6, 6).rect(253, 130, 6, 6).rect(258, 124, 6, 6).fill(0x3d7148);
      c.addChild(g2, f, text(r.name, 236, 14, 32, on ? COLORS[i + 1] : 0x9a7fa3, { title: true }), text(r.text, 236, 56, 23, on ? PAPER : 0x9a7fa3, { w: 230 }), text(on ? 'Spielt mit' : 'Spielt nicht mit', 280, 120, 26, on ? 0x9be08f : 0x9a7fa3));
    });
    const nameBox = new Container(); nameBox.position.set(650, 12); nameBox.addChild(new Graphics().rect(0, 0, 480, 50).fill(typing === 'name' ? YOU : INK).rect(4, 4, 472, 42).fill(0x10201c), text('Dein Sender', 14, 12, 24, 0xc9a6c4), text(name + (typing === 'name' ? '_' : ''), 150, 8, 30, YOU)); hot(nameBox, () => { const was = typing; endTyping(); if (was !== 'name') typing = 'name'; drawTop(); }); top.addChild(nameBox);
    top.addChild(text('Wie schwer soll es werden?', 640, 284, 30, PAPER, { center: true }));
    S.LEVELS.forEach((l, i) => { const c = card(150 + i * 330, 318, 320, 146, level === i, () => { level = i; drawTop(); }); c.addChild(text(l.name, 160, 10, 32, PAPER, { title: true, center: true }), text(l.text, 160, 50, 23, 0xe3c5d6, { center: true, w: 292 }), text(`Startgeld ${S.euro(l.cash)}`, 160, 94, 23, 0x9be08f, { center: true }), text(`Sendekosten ${S.euro(l.cost)} am Tag`, 160, 114, 21, 0xffb3a8, { center: true })); });
    top.addChild(text('Wie lange willst du spielen?', 640, 474, 30, PAPER, { center: true }));
    S.DURATIONS.forEach((d, i) => { const c = card(150 + i * 330, 508, 320, 76, days === d, () => { days = d; drawTop(); }); c.addChild(text(d ? `${d} Tage` : 'Endlos', 160, 8, 28, PAPER, { title: true, center: true }), text(['Eine schnelle Partie', 'Für große Pläne', 'Bis zur Pleite'][i], 160, 42, 23, 0xe3c5d6, { center: true })); });
    const field = new Container(); field.position.set(370, 612); field.addChild(new Graphics().rect(0, 0, 290, 52).fill(typing === 'code' ? YOU : INK).rect(4, 4, 282, 44).fill(0x10201c), text('Startcode', 14, 12, 24, 0xc9a6c4), text(code + (typing === 'code' ? '_' : ''), 130, 9, 30, 0x9be08f)); hot(field, () => { const was = typing; endTyping(); if (was !== 'code') { typing = 'code'; code = ''; } drawTop(); });
    top.addChild(field, button('Würfeln', 670, 612, 140, () => { code = String(newCode()); typing = ''; drawTop(); }, true, 52));
    top.addChild(button('Zurück', 150, 612, 200, () => { page = 'start'; drawTop(); }, true, 52), button('Auf Sendung!', 830, 612, 300, () => begin(fresh(level, rivals, Number(code) || newCode(), days, name.trim() || 'Kanal Kurbel')), true, 52));
  }
  /** The newspaper: closes the day in the evening, later available from the archive in the office */
  function paper(p: S.Paper) {
    const s = g.s, me = s.stations[0], l = p.log, top2 = text(p.head, 640, 152, 46, INK, { title: true, center: true, w: 690, lines: 2 });
    const X = 270; top.addChild(shade(0.72), new Graphics().rect(X + 10, 40, 740, 650).fill(0x0d0613).rect(X, 30, 740, 650).fill(0xf1e6cf).rect(X + 24, 112, 692, 4).rect(X + 24, 142, 692, 2).rect(X + 365, 420, 2, 186).fill(INK), text('Das Funkblatt', 640, 42, 62, INK, { title: true, center: true }), text(`Tag ${p.day}     Sendeschluss ${S.clock(p.end)}     Preis: zwei Knöpfe`, 640, 118, 24, INK, { center: true }), top2); if (top2.height < 70) top.addChild(text(p.sub, 640, 210, 28, 0x59324f, { center: true, max: 690 }));
    const b = p.best; if (b) { const pic = new Sprite(world.covers[b.what]); pic.scale.set(2.4); pic.position.set(X + 30, 266); top.addChild(new Graphics().rect(X + 26, 262, 248, 142).fill(INK), pic); }
    top.addChild(text(b ? `Meistgesehen bei ${me.name}: „${b.title.length > 26 ? b.title.slice(0, 25).trimEnd() + '...' : b.title}“ um ${S.clock(b.at)} Uhr mit ${b.v} Tsd. Zuschauern.` : `Zuschauer ratlos: ${me.name} zeigte den ganzen Abend nur das Testbild.`, X + 296, 266, 30, INK, { w: 420 }), text(`Im Schnitt: ${s.stations.map((st, i) => `${st.name} ${p.avg[i]} Tsd.`).join(', ')}`, X + 296, 358, 26, 0x59324f, { w: 420 }));
    const row = (t2: string, v: number, x: number, y: number) => top.addChild(text(t2, x, y, 26, INK), text(S.euro(v), x + 320, y, 26, v < 0 ? 0xb03a48 : INK, { right: true }));
    ([['Werbeeinnahmen', l.ads], ['Sendekosten', -l.costs], ['Strafen', -l.penalties], ['Filme und Meldungen', -l.bought], ['Ausbau', -l.built], ['Prämien', l.bonus]] as [string, number][]).forEach(([t2, v], i) => row(t2, v, X + 26, 414 + i * 22)); row('Kontostand', p.cash, X + 26, 582);
    // The sum below a line: did the day end in the black or in the red?
    const sum = S.balanceOf(l), tone = sum < 0 ? 0xb03a48 : 0x2f6431; top.addChild(new Graphics().rect(X + 26, 553, 320, 2).fill(INK), text('Tagesergebnis', X + 26, 557, 26, tone), text((sum > 0 ? '+' : '') + S.euro(sum), X + 346, 557, 26, tone, { right: true }));
    s.stations.forEach((st, i) => row(st.name, p.worth[i], X + 390, 454 + i * 30)); top.addChild(text('Senderwert', X + 390, 424, 26, 0x59324f), text(p.over ? 'Das war die letzte Ausgabe.' : p.left === null ? 'Endlosspiel, weiter geht es!' : `Noch ${p.left} ${p.left === 1 ? 'Tag' : 'Tage'} bis zur Wertung.`, X + 390, 566, 24, 0x59324f));
    top.addChild(text(p.prize ? `Tagesziel geschafft, +${S.euro(p.prize)}` : 'Tagesziel verfehlt', X + 390, 540, 24, p.prize ? 0x2f6431 : 0xb03a48));
  }
  let issue = 0;
  /** Newspaper archive in the office: browse all issues while the clock stands still */
  function archive() {
    const all = g.s.papers, turn = (by: number) => { issue += by; sound.play('paper'); drawTop(); }; paper(all[issue]);
    top.addChild(button('<', 296, 616, 46, () => turn(-1), issue > 0), text(`${issue + 1} von ${all.length}`, 425, 624, 26, INK, { center: true }), button('>', 508, 616, 46, () => turn(1), issue < all.length - 1), button('Weglegen (Esc)', 764, 616, 220, () => open('')));
  }
  /** Special edition after the last day: honorary title, ranking and the highlights of the whole game */
  function finale(f: Finale, place: number) {
    const s = g.s, X = 230, Y = 24, R0 = X + 796, cutTitle = (v: string) => `„${v.length > 30 ? v.slice(0, 29).trimEnd() + '...' : v}“`;
    top.addChild(shade(0.78)); if (f.won) top.addChild(confetti = new Graphics());
    const sheet2 = new Graphics().rect(X + 10, Y + 10, 820, 660).fill(0x0d0613).rect(X, Y, 820, 660).fill(0xf1e6cf).rect(X + 24, Y + 74, 772, 34).fill(f.won ? 0xb03a48 : INK).rect(X + 24, Y + 226, 772, 4).rect(X + 408, Y + 246, 2, 336).fill(INK); top.addChild(sheet2);
    top.addChild(text('Das Funkblatt', 640, Y + 8, 58, INK, { title: true, center: true }), text(`SONDERAUSGABE ZUM FINALE     ${s.day} ${s.day === 1 ? 'Tag' : 'Tage'}, ${S.LEVELS[s.level].name}`, 640, Y + 76, 27, PAPER, { center: true }),
      text(f.title, 640, Y + 118, 56, INK, { title: true, center: true, max: 770 }), text(`Ehrentitel für ${s.stations[0].name}`, 640, Y + 174, 24, 0x7a5a72, { center: true }), text(f.why, 640, Y + 196, 28, 0x59324f, { center: true, max: 770 }));
    const rich = Math.max(1, ...f.ranking.map(r => r.worth)), L = X + 26; top.addChild(text('Senderwert am Ende', L, Y + 240, 26, 0x59324f));
    f.ranking.forEach((r, i) => {
      const y = Y + 270 + i * 56, n = Math.round(Math.max(0, r.worth) / rich * 23); sheet2.rect(L, y + 2, 30, 30).fill(i ? 0x8d7c92 : 0xb87a14); for (let k = 0; k < 24; k++) sheet2.rect(L + 40 + k * 13, y + 30, 11, 12).fill(k <= n && r.worth > 0 ? [0xd99a1f, 0x2f9c97, 0xd0508f][r.slot] : 0xd8c9ae);
      top.addChild(text(String(i + 1), L + 15, y - 1, 30, PAPER, { center: true }), text(r.name, L + 40, y - 1, 27, INK), text(S.euro(r.worth), X + 390, y - 1, 27, r.slot ? INK : 0x8a3f00, { right: true }));
    });
    const facts: [string, string][] = [['Abende gewonnen', `${f.evenings} von ${s.trend.length}`], ['Tagesziele geschafft', String(s.stats.goals)], ['Bezahlte Werbespots', String(s.stats.spots)], ['Auszeichnungen', `${s.awards.length} von ${S.AWARD_IDS.length}`]];
    facts.forEach(([a, b], i) => top.addChild(text(a, L, Y + 454 + i * 30, 26, INK), text(b, X + 390, Y + 454 + i * 30, 26, INK, { right: true })));
    const M = X + 428, line = (label: string, v: { title: string; day: number; v: number } | null, y: number, none: string) => top.addChild(text(label, M, y, 26, 0x59324f), text(v ? cutTitle(v.title) : none, M, y + 25, 28, INK, { max: R0 - M }), text(v ? `Tag ${v.day}, im Schnitt ${v.v} Tsd. Zuschauer` : '', M, y + 51, 24, 0x59324f));
    { const pic = new Sprite(world.covers[f.hit?.what ?? 'none']); pic.scale.set(2.4); pic.position.set(M + 64, Y + 252); sheet2.rect(M + 60, Y + 248, 248, 142).fill(INK); top.addChild(pic); }
    line('Größter Erfolg', f.hit, Y + 394, 'Das Testbild'); line('Größter Flop', f.flop, Y + 474, f.hit ? 'Keiner. Alle Achtung!' : 'Siehe oben.');
    top.addChild(text(place ? `Platz ${place} auf deiner Bestenliste!` : 'Für die Bestenliste hat es diesmal nicht gereicht.', M, Y + 556, 26, place ? 0x2f6431 : 0xb03a48));
    top.addChild(button('Bestenliste', X + 26, Y + 602, 250, () => { shelf = s.days; open('records'); }), button('Neues Spiel', R0 - 250, Y + 602, 250, () => leave('setup')));
  }
  let confetti: Graphics | null = null;
  /** Falling pixels beside the special edition for a win, calculated from the time alone */
  function rain() {
    if (!confetti || confetti.destroyed) { confetti = null; return; } confetti.clear();
    for (let i = 0; i < 90; i++) { const x = (i * 137) % 1280, y = ((i * 211) % 760 + t * (40 + (i * 29) % 50)) % 760 - 20; confetti.rect(Math.round((x + Math.sin(t * 2 + i) * 10) / 2) * 2, Math.round(y / 2) * 2, i % 3 ? 8 : 6, i % 2 ? 4 : 8).fill([YOU, 0xd6455d, 0x4fd8d2, 0x9be08f, 0xff86c0][i % 5]); }
  }
  /** The best list: one board per length of game, every entry can be played again with the same start code */
  function bestList() {
    const list = records.board(shelf), X = 90, mine = ended?.record; top.addChild(shade(0.86), bevel(new Graphics(), X, 20, 1100, 680, 0x2f4a42, 0x9c5a34, 0x5f3320, 10), text('BESTENLISTE', X + 30, 40, 44, YOU, { title: true }));
    S.DURATIONS.forEach((d, i) => top.addChild(tab(button(d ? `${d} Tage` : 'Endlos', X + 500 + i * 190, 42, 180, () => { shelf = d; drawTop(); }), d === shelf)));
    const g2 = new Graphics(); top.addChild(g2);
    for (let i = 0; i < records.PLACES; i++) {
      const r = list[i], y = 106 + i * 64; g2.rect(X + 28, y, 1044, 58).fill(r && r === mine ? 0x4a6b3a : 0x24382f); top.addChild(text(`${i + 1}.`, X + 72, y + 9, 34, r ? YOU : 0x54605a, { right: true })); if (!r) continue;
      top.addChild(text(r.name, X + 92, y + 5, 28, PAPER), text(`${S.LEVELS[r.level].name}, gegen ${r.rivals.map(q => S.RIVALS[q].name).join(' und ')}`, X + 92, y + 31, 22, 0xcfe3d2), text(r.title, X + 500, y + 5, 26, r.won ? YOU : 0xcfe3d2), text(`Startcode ${r.seed}`, X + 500, y + 31, 22, 0x9be08f),
        text(r.days ? S.euro(r.worth) : `${r.day} ${r.day === 1 ? 'Tag' : 'Tage'}`, X + 916, y + 11, 30, r.worth < 0 && r.days ? 0xffb3a8 : PAPER, { right: true }), button('Nochmal', X + 936, y + 8, 124, () => replay(r), true, 42));
    }
    if (!list.length) top.addChild(text('Hier hängt noch nichts. Spiel eine Partie zu Ende!', 640, 330, 32, PAPER, { center: true })); top.addChild(button('Schließen (Esc)', 530, 636, 220, () => open('')));
  }
  /** Back to the setup with the choices of an old game; a running one stays saved until the new one starts */
  function replay(r: records.Record) { sheet = ''; leave('setup'); code = String(r.seed); level = r.level; rivals = [...r.rivals]; days = r.days; name = r.name; drawTop(); }
  function morning() { if (g.s.phase === 'over') { if (ended) { ended.open = true; sound.play(ended.f.won ? 'fanfare' : 'paper'); drawTop(); } return; } keepPaper(g.s); S.nextDay(g.s); until = 0; rooms.leave(); world.reset(); g.changed(); drawTop(); }
  /** Fullscreen: Esc should pause there. Where the browser allows it, Esc is left to the game, otherwise leaving fullscreen counts as Esc. */
  let byKey = false;
  function full() {
    if (document.fullscreenElement) { byKey = true; document.exitFullscreen().catch(() => {}); return; }
    document.documentElement.requestFullscreen().then(() => (navigator as any).keyboard?.lock?.(['Escape'])).catch(() => {});
  }
  document.addEventListener('fullscreenchange', () => { if (sheet === 'options') drawTop(); if (document.fullscreenElement) return; (navigator as any).keyboard?.unlock?.(); if (!byKey && mode === 'game') escape(); byKey = false; });

  // ---------- Fingers: swipe to look around, on-screen keyboard for name and start code ----------
  watchInput(() => { drawTop(); if (rooms.open) rooms.render(); });
  let swipe: { id: number; y: number; on: boolean } | null = null; const inHouse = () => mode === 'game' && g.s.phase === 'run' && !rooms.open && !until && !sheet && !family.open;
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !swipe && inHouse()) swipe = { id: e.pointerId, y: e.clientY, on: false }; }, true);
  addEventListener('pointermove', e => {
    if (!swipe || e.pointerId !== swipe.id) return; const d = (e.clientY - swipe.y) / stage.scale.y; if (!swipe.on && Math.abs(d) < 16) return;
    swipe.on = true; world.root.interactiveChildren = false; swipe.y = e.clientY; if (inHouse()) world.peek(-d / 2); // a swipe is not a tap
  }, true);
  const lifted = (e: PointerEvent) => { if (swipe?.id !== e.pointerId) return; swipe = null; setTimeout(() => { world.root.interactiveChildren = true; }); }; addEventListener('pointerup', lifted, true); addEventListener('pointercancel', lifted, true);
  const kb = document.createElement('input'); kb.autocomplete = 'off'; kb.spellcheck = false; kb.tabIndex = -1; kb.setAttribute('aria-hidden', 'true'); kb.style.cssText = 'position:fixed;opacity:0;pointer-events:none;border:0;padding:0;font-size:16px'; document.body.append(kb);
  addEventListener('click', () => { // tablets only allow the keyboard on click
    if (!input.touch || !typing || mode !== 'title' || page !== 'setup') { kb.blur(); return; }
    const [x, y, w] = typing === 'name' ? [650, 12, 480] : [370, 612, 290], z = stage.scale.x; kb.style.left = `${stage.x + x * z}px`; kb.style.top = `${stage.y + y * z}px`; kb.style.width = `${w * z}px`; kb.style.height = `${50 * z}px`; kb.inputMode = typing === 'name' ? 'text' : 'numeric'; kb.value = typing === 'name' ? name : code; kb.focus();
  });
  kb.addEventListener('input', () => { if (typing === 'name') name = kb.value = [...kb.value].filter(q => NAME.test(q)).slice(0, 14).join(''); else if (typing === 'code') code = kb.value = kb.value.replace(/[^0-9]/g, '').slice(0, 6); drawTop(); });
  kb.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { endTyping(); kb.blur(); drawTop(); } });

  // ---------- Keyboard and main loop ----------
  const down = new Set<string>();
  addEventListener('keydown', e => {
    // Only keys the game also shows: arrows, Enter, 0 to 4, Esc and F
    if (/^Arrow/.test(e.code)) e.preventDefault(); if (e.repeat) return; down.add(e.code); const key = e.key.toLowerCase();
    if (mode === 'title' && page === 'setup' && typing === 'name') { // station name: letters belong to the input field
      if (key === 'backspace') name = name.slice(0, -1); else if (NAME.test(e.key) && name.length < 14) name += e.key; else return; e.preventDefault(); drawTop(); return;
    }
    if (key === 'f') { full(); return; }
    if (sheet) { if (key === 'escape') escape(); return; }
    if (mode === 'title') {
      if (page !== 'setup') return;
      if (typing === 'code' && /^[0-9]$/.test(key)) { if (code.length < 6) code += key; drawTop(); return; }
      if (typing === 'code' && key === 'backspace') { code = code.slice(0, -1); drawTop(); return; }
      return;
    }
    if (key === 'escape') { escape(); return; }
    if (mode === 'pause' || g.s.phase !== 'run' || until) return;
    if (rooms.open || family.open) return;
    if (/^[0-4]$/.test(key)) world.press(Number(key));
    else if (key === 'enter') { const n = world.near(); if (n) { world.p.goal = null; rooms.enter(n.id); } }
  });
  addEventListener('wheel', e => { e.preventDefault(); if (mode === 'game' && g.s.phase === 'run' && rooms.open && !family.open && !until && !sheet && e.deltaY) rooms.wheel(Math.sign(e.deltaY)); if (mode === 'game' && g.s.phase === 'run' && !rooms.open && !family.open && !until) world.peek(Math.sign(e.deltaY) * Math.min(60, Math.abs(e.deltaY) * 0.5)); }, { passive: false });
  addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
  const axis = (a: string[], b: string[]) => Number(b.some(k => down.has(k))) - Number(a.some(k => down.has(k)));
  app.ticker.add(tk => {
    const dt = Math.min(0.1, tk.deltaMS / 1000); t += dt; const s = g.s, run = mode === 'game' && s.phase === 'run' && sheet !== 'paper' && sheet !== 'records'; rain();
    const ax = axis(['ArrowLeft'], ['ArrowRight']), ay = axis(['ArrowDown'], ['ArrowUp']);
    const rate = until ? TEMPO.nap : rooms.open || family.open ? TEMPO.room : TEMPO.house;
    world.silent = !!until; sound.mood(mode === 'title' ? 'title' : s.phase !== 'run' ? 'paper' : s.minute >= S.OPEN ? 'evening' : 'day', mode === 'pause' || !!until || !!sheet && sheet !== 'paper' && sheet !== 'records' && mode !== 'title');
    if (mode !== 'pause' && world.update(dt, run ? dt * rate / TEMPO.house : 0, s, run ? ax : 0, run ? ay : 0, run && !rooms.open && !family.open && !until)) g.changed();
    if (run && !moved && (world.p.moving || world.p.mode !== 'walk' || rooms.open)) { moved = true; drawTop(); drawGoal(); }
    rooms.update(dt); if (family.open && (mode === 'title' || until || s.phase !== 'run')) family.hide(); if (mode !== 'pause') family.update(dt); pad.visible = input.touch && inHouse();
    if (run && moved) {
      acc += dt * rate; let ch = false;
      while (acc >= 1 && s.phase === 'run') { acc--; ch = S.tick(s, true) || ch; if (s.minute === S.OPEN) sound.play('gong'); if (until && s.minute >= until) { until = 0; acc = 0; ch = true; drawTop(); if (rooms.open) rooms.render(); break; } }
      setClock(); if (ch) { g.changed(); if (s.phase as string !== 'run') { sound.play('paper'); until = 0; rooms.cancel(); family.hide(); drawTop(); } }
    }
  });
  buildHud(); world.sync(g.s); drawHud(); drawTop(); pwa.install(() => mode === 'title' && page === 'start' && !sheet);
  // Save continuously and on closing: reloading must neither give time back nor move anyone
  setInterval(() => { if (mode === 'game' && moved && g.s.phase === 'run') save(); }, 1000); addEventListener('pagehide', save); document.addEventListener('visibilitychange', save);
  const h = (window as any).claude?.hot; h?.snapshot?.(() => { if (mode === 'title') return {}; if (g.s.phase === 'run') g.s.house = world.store(); return { s: g.s }; });
  const pointer = createCursor(app, pointerLayer);
  (window as any).sendeschluss = { TEMPO, morning, sound, SONGS, Synth, S, sheet: open, top, hud, note, pointer, g, world, rooms, family, stage, begin };
}
const hotApi = (window as any).claude?.hot;
/** Last safety net: if the game does not start, the save may be the cause. Reload without it, otherwise show an explanation instead of a black screen. */
const start = (d: { s?: S.State }) => boot(d).catch(e => {
  console.error(e); if (disk.setAside()) { location.reload(); return; }
  document.querySelector('canvas')?.remove(); const p = document.getElementById('wait') ?? document.body.appendChild(document.createElement('p')); p.id = 'wait'; p.textContent = 'Sendeschluss konnte nicht starten. Bitte lade die Seite neu oder versuche einen aktuellen Browser.';
});
hotApi?.ready ? hotApi.ready(start) : start(hotApi?.data ?? {});
