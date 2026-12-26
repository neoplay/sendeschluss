// Plays many games without graphics: bot against bot and an idle player. Also checks the scheduling rules.
import * as S from '../src/sim';
import { check } from '../src/save';
import assert from 'node:assert';
import * as T from '../src/texts';
const N = 60;
let builds = true; // with false the bot plays without upgrades, for comparison
const run = (seed: number, bot: 'good' | 'idle', level = 1, rivals = [0]) => {
  const s = S.newGame(seed, level, rivals); let paid = 0, spots = 0; const close: number[] = [];
  while (s.phase !== 'over') {
    if (s.phase === 'report') { S.nextDay(s); continue; }
    if (bot === 'good') {
      if (s.minute === 750 || s.minute === 900) S.aiShop(s, 0);
      if (s.minute === 760) S.aiSign(s, 0);
      if (s.minute === 1020) { S.aiPlan(s, 0, s.day); if (builds) S.aiBuild(s, 0); }
    }
    S.tick(s);
    if (s.phase as string !== 'run') { close.push(s.minute); for (const x of S.spotsOf(s.stations[0].plan[s.day] ?? [])) { spots++; assert(x.paid !== undefined); if (x.paid) paid++; } }
    for (const st of s.stations) {
      assert(Number.isFinite(st.cash)); st.contracts.forEach(c => assert(c.left > 0));
      for (const plan of Object.values(st.plan)) plan.forEach((x, i) => { assert(x.at % 5 === 0 && x.at >= S.OPEN && x.at <= S.LAST_START); if (i) assert(S.endOf(plan[i - 1]) <= x.at, 'Überlappung'); });
    }
    const ids = [...s.market, ...s.stations.flatMap(st => st.library.map(o => o.id))]; assert.equal(new Set(ids).size, ids.length, 'Titel doppelt vergeben');
  }
  return { s, paid, spots, close };
};
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const report = (label: string, bot: 'good' | 'idle', level: number, rivals: number[]) => {
  const r = Array.from({ length: N }, (_, i) => run(i * 7919 + 1, bot, level, rivals)), W = (x: S.State) => x.stations.map(S.worth);
  const wins = r.filter(x => { const w = W(x.s); return w[0] === Math.max(...w); }).length / N; r.forEach(x => assert.equal(x.s.stations.length, rivals.length + 1));
  console.log(label.padEnd(24), 'Siege', `${Math.round(wins * 100)}%`.padStart(4), '| Senderwerte', r[0].s.stations.map((st, i) => `${st.name} ${S.euro(avg(r.map(x => W(x.s)[i])))}`).join(', '), '| Spots', avg(r.map(x => x.paid)).toFixed(0), '/', avg(r.map(x => x.spots)).toFixed(0), '| Markt', Math.min(...r.map(x => x.s.market.length)), '| Pleite', r.filter(x => x.s.day < 10).length);
  return wins;
};
const sets = [[0], [1], [0, 1]], only = process.argv[2]; // optionally run only one set of rivals: 0, 1 or 2
for (const rivals of only ? [sets[+only]] : sets) { const w = [0, 1, 2].map(l => report(`${S.LEVELS[l].name}, ${rivals.map(i => S.RIVALS[i].name.split(' ')[1]).join('+')}`, 'good', l, rivals)); assert(w[0] > w[1] && w[1] > w[2], 'Schwierigkeit muss steigen'); }
assert(report('untätig, Leicht', 'idle', 0, [0]) < 0.2);
// Scheduling rules
const s = S.newGame(1), me = s.stations[0], lib = me.library.map(o => o.id), at = () => S.planOf(me, 1).map(x => [x.id, x.at]);
assert.deepEqual(at(), [[lib[0], 1200]]);
assert.equal(S.place(s, me, 1, 'p', lib[1], 1085), null); assert(at().some(x => x[1] === 1085), '18:05 geht');
assert.equal(S.place(s, me, 1, 'p', lib[2], 1195), null); assert.deepEqual(at().at(-1), [lib[0], 1195 + S.PROGRAMMES[lib[2]].len], 'Folgendes rückt nach');
assert.equal(S.place(s, me, 1, 'p', lib[3], 1435), null, '23:55 geht'); assert(S.place(s, me, 1, 'p', lib[4], 1440), '0:00 geht nicht');
const last = S.planOf(me, 1).at(-1)!; assert(S.shift(s, me, 1, last, 5)); assert.equal(S.shift(s, me, 1, last, -5), null);
S.shift(s, me, 1, S.planOf(me, 1).at(-1)!, 5);
while (s.phase === 'run') S.tick(s); assert.equal(s.minute, 1435 + S.PROGRAMMES[lib[3]].len, 'Sendeschluss am Ende des letzten Programmpunkts');
const e = S.newGame(2); e.stations[0].plan = {}; while (e.phase === 'run') S.tick(e); assert.equal(e.minute, 1435, 'ohne Programm ist um 23:55 Schluss');
const w = S.newGame(3), m2 = w.stations[0]; S.sign(w, m2, w.offers.find(o => o.spots > 1)!.id); const c = m2.contracts[0].id;
assert.equal(S.place(w, m2, 1, 'w', c, 1200), null); assert.equal(S.place(w, m2, 1, 'w', c, 1205), S.TWICE); assert.equal(S.place(w, m2, 1, 'w', c, 1195), S.TWICE); assert.equal(S.place(w, m2, 1, 'w', c, 1430), null, 'Sendung dazwischen'); assert.equal(S.planOf(m2, 1).filter(x => x.k === 'w').length, 2);
// The same spot never twice in a row: another spot in between is enough, a pause is not, the next day is fine, no payment if the item in between is taken out
{ const g = S.newGame(3), q = g.stations[0], ad = (id: number) => ({ id, brand: 'Spot ' + id, group: -1, min: 0, spots: 4, days: 5, pay: 1000, penalty: 0, left: 4, due: 5 }); q.contracts.push(ad(1), ad(2)); q.plan = {}; assert.equal(S.place(g, q, 1, 'w', 1, 1100), null); assert.equal(S.place(g, q, 1, 'w', 1, 1200), S.TWICE, 'Pause zählt nicht'); assert.equal(S.refusal(g, q, 1, 'w', 1, 1200), S.TWICE);
  assert.equal(S.place(g, q, 1, 'w', 2, 1105), null); assert.equal(S.place(g, q, 1, 'w', 1, 1110), null, 'anderer Spot dazwischen'); assert.equal(S.place(g, q, 2, 'w', 1, 1080), null, 'nächster Tag'); const between = S.planOf(q, 1)[1]; assert(S.remove(g, q, 1, between)); const second = S.planOf(q, 1)[1]; assert(S.doubled(S.planOf(q, 1), second));
  while (g.phase === 'run') S.tick(g); assert.deepEqual(S.planOf(q, 1).map(x => x.paid), [1000, 0]); assert.equal(q.contracts.find(x => x.id === 1)!.left, 3); }
// Long blocks empty the living room: two spots are fine, from the third one viewers run away
{ const left = [0, 0, 0, 0]; for (let i = 0; i < 20; i++) { const g = S.newGame(i * 77 + 1), q = g.stations[0]; q.plan = {}; for (let k = 0; k < 4; k++) q.contracts.push({ id: k, brand: '', group: -1, min: 0, spots: 1, days: 1, pay: 0, penalty: 0, left: 1, due: 1 }); const film = q.library[0].id; S.place(g, q, 1, 'p', film, 1140); const end = 1140 + S.PROGRAMMES[film].len; for (let k = 0; k < 4; k++) S.place(g, q, 1, 'w', k, end + k * 5); while (g.phase === 'run') S.tick(g); const v = (m: number) => g.curve.find(p => p[0] === m)![1]; for (let k = 0; k < 4; k++) left[k] += v(end + k * 5) / v(end - 5) / 20; }
  if (only === '0') console.log('Zuschauer im Werbeblock:', left.map(v => Math.round(v * 100) + ' %').join(', ')); assert(left[0] > 0.85 && left[1] > 0.65 && left[2] < 0.45 && left[3] < 0.2); }
assert.equal(JSON.stringify(run(5, 'good').s), JSON.stringify(run(5, 'good').s), 'gleicher Seed, gleiches Spiel');
// News
const nw = S.newGame(9), a = nw.stations[0]; nw.minute = 1080; const tk = S.ticker(nw); assert(tk.length >= 8 && tk.every(r => r.at <= 1080));
const fc = () => S.forecast(nw, a, 1).get(S.planOf(a, 1).find(x => x.k === 'n')!)!.viewers; nw.minute = 1000; assert.equal(S.place(nw, a, 1, 'n', 0, 1155), null); const empty = fc();
assert(S.toggleReport(nw, a, tk[0].id), 'nur gekaufte Meldungen'); for (const r of S.ticker(nw)) { S.buyReport(nw, a, r.id); S.toggleReport(nw, a, r.id); } assert(S.newsUsed(nw, a) <= 15 && a.desk.length > 1); assert(fc() > empty * 2, 'gefüllte Nachrichten ziehen mehr');
while (nw.phase === 'run') S.tick(nw); assert.deepEqual(a.habit, { at: 1155, day: 1, streak: 1 }); S.nextDay(nw); assert.equal(a.desk.length, 0); assert.equal(S.habitDays(a, 2, 1160), 1, '5 Minuten daneben zählt noch'); assert.equal(S.habitDays(a, 2, 1200), 0);
// Goals: from the start code, reachable, every kind occurs
const tally = new Map<string, [number, number]>(); for (let i = 0; i < 25; i++) { const g = S.newGame(i * 131 + 7, 1, [i % 2]); while (g.phase !== 'over') { if (g.phase === 'report') { const v = tally.get(g.goal.kind) ?? [0, 0]; v[1]++; if (g.goal.state === 'done') v[0]++; tally.set(g.goal.kind, v); S.nextDay(g); continue; }
  if (g.minute === 750 || g.minute === 900) S.aiShop(g, 0); if (g.minute === 760) S.aiSign(g, 0); if (g.minute === 1020) S.aiPlan(g, 0, g.day); S.tick(g); } }
if (only === '0') console.log('Tagesziele geschafft:', [...tally].map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(', ')); assert.equal(tally.size, 8); assert.deepEqual(S.makeGoal(S.newGame(5)), S.newGame(5).goal);
// Length of a game
if (only !== '2') for (const len of [30, 0]) { const g = S.newGame(12, 1, [0, 1], len); while (g.phase !== 'over' && g.day < 45) { if (g.phase === 'report') { S.nextDay(g); assert(g.market.length > 0); assert.equal(g.wire.length, 12); continue; } if (g.minute === 750) S.aiShop(g, 0); if (g.minute === 760) S.aiSign(g, 0); if (g.minute === 1020) { S.aiPlan(g, 0, g.day); S.aiBuild(g, 0); } S.tick(g); }
  console.log(len ? '30 Tage' : 'Endlos', 'Tag', g.day, g.phase, g.stations.map(q => `${q.name} ${S.euro(S.worth(q))} ${q.library.length} Kassetten`).join(', '), '| Auszeichnungen', g.awards.length); assert.equal(g.day, len || 45); assert.equal(g.phase === 'over', !!len); }
// Reacting rivals: same starting conditions, once with and once without a habit in the notebook
const habit = (days: number, genre: S.GenreId) => Array.from({ length: days }, (_, d) => ({ day: d + 1, genre, at: 1200, pulls: Array.from({ length: 12 }, () => [0.05, 0.6, 1, 1.15]) }));
{ const g = S.newGame(3, 1, [0, 1]); assert.equal(S.reaction(g, 1), null); g.diary = habit(2, 'crime'); assert.equal(S.reaction(g, 1), null, 'Normal braucht drei Abende'); g.diary = habit(3, 'crime'); assert.equal(S.reaction(g, 1)!.kind, 'dodge'); assert.equal(S.reaction(g, 2)!.kind, 'attack'); g.diary[2].genre = 'show'; assert.equal(S.reaction(g, 1), null, 'Abwechslung hebt die Reaktion auf'); }
if (only !== '1') { let same = [0, 0], start = [0, 0], own = [0, 0]; const n = 80; for (let i = 0; i < n; i++) for (const on of [0, 1]) { const g = S.newGame(i * 17 + 5, 1, [0, 1]); if (on) g.diary = habit(3, 'crime'); for (const q of g.stations.slice(1)) q.library = ['crime', 'romance', 'horror', 'comedy', 'adventure'].flatMap(k => S.PROGRAMMES.filter(p => p.genre === k).sort((a, b) => Math.abs(a.quality - 72) - Math.abs(b.quality - 72)).slice(0, 2)).map(p => ({ id: p.id, fresh: 1, ep: 0 }));
    S.aiPlan(g, 1, 1); S.aiPlan(g, 2, 1); const at = (k: number) => S.itemAt(S.planOf(g.stations[k], 1), 1215), kr = (k: number) => { const x = at(k); return x?.k === 'p' && S.PROGRAMMES[x.id].genre === 'crime' ? 1 : 0; }; same[on] += kr(1); own[on] += kr(2); start[on] += S.planOf(g.stations[2], 1).some(x => x.k === 'p' && S.PROGRAMMES[x.id].genre === 'crime' && x.at >= 1175 && x.at <= 1200) ? 1 : 0; }
  console.log(`Krimi um 20:15 ohne/mit Gewohnheit: Tele Tusch ${same.join('/')}, TV Zickzack ${own.join('/')}, Zickzack startet Krimi kurz vor 20 Uhr ${start.join('/')} von ${n}`); assert(same[1] <= same[0] && own[1] > own[0]); }
{ const g = S.newGame(8, 2, [0]), plan = JSON.stringify; S.aiPlan(g, 1, 1); const x = plan(g.stations[1].plan); const h = S.newGame(8, 2, [0]); S.place(h, h.stations[0], 1, 'p', h.stations[0].library[1].id, 1085); S.aiPlan(h, 1, 1); assert.equal(plan(h.stations[1].plan), x, 'Gegner kennen den heutigen Plan nicht'); }
// The family: every mood occurs, a test card empties the sofa, children go to bed before everyone else
if (only !== '2') { const seen = [0, 1, 2, 3].map(() => new Map<S.Mood, number>()), kids: number[] = []; let blank = 0, gone = 0; for (let i = 0; i < 16; i++) { const g = S.newGame(i * 517 + 9, 1, i % 2 ? [0, 1] : [0], 10); while (g.phase !== 'over') { if (g.phase === 'report') { S.nextDay(g); continue; }
    if (g.minute === 750 || g.minute === 900) S.aiShop(g, 0); if (g.minute === 1020 && g.day % 5) S.aiPlan(g, 0, g.day); S.tick(g); if (g.phase as string !== 'run' || g.minute < 1100 || g.minute % 5) continue; const st = g.stations[0], m = [0, 1, 2, 3].map(q => S.moodOf(g, st, q)); m.forEach((v, q) => seen[q].set(v, (seen[q].get(v) ?? 0) + 1));
    if (m[0] === 'asleep') { if (kids.length < g.day) kids.push(g.minute); } else assert(g.minute > 1320 || m[3] !== 'asleep', 'Kinder zuerst ins Bett'); if (!S.itemAt(S.planOf(st, g.day), g.minute) && !S.itemAt(S.planOf(st, g.day), g.minute - 30)) { blank += 4; gone += m.filter(v => v === 'away' || v === 'asleep').length; } } }
  const all = seen.map(q => [...q.values()].reduce((a, b) => a + b)); if (only === '0') console.log('Stimmung:', seen.map((q, i) => `${S.GROUPS[i].name} ` + (['great', 'content', 'bored', 'away', 'asleep'] as const).map(v => Math.round((q.get(v) ?? 0) / all[i] * 100)).join('/')).join(', '), '| Testbild leert das Sofa:', gone, 'von', blank);
  seen.forEach((q, i) => (['great', 'content', 'bored', 'away'] as const).forEach(v => assert((q.get(v) ?? 0) / all[i] > 0.02, `${S.GROUPS[i].name} nie ${v}`))); assert(blank > 100 && gone / blank > 0.9); assert(Math.min(...kids) > 1200 && Math.max(...kids) < 1340); }
// The result of the day in the newspaper is exactly the change of the bank balance
{ const g = S.newGame(33, 1, [0], 10), q = g.stations[0]; let start = q.cash; while (g.phase !== 'over') { if (g.phase === 'report') { S.nextDay(g); start = q.cash; continue; } if (g.minute === 750) S.aiShop(g, 0); if (g.minute === 760) S.aiSign(g, 0); if (g.minute === 800 && g.day % 3 === 0) S.sell(g, q, q.library.at(-1)!.id); if (g.minute === 820) S.buyReport(g, q, S.ticker(g)[0].id); if (g.minute === 1020) { S.aiPlan(g, 0, g.day); S.aiBuild(g, 0); } S.tick(g); if ((g.phase as string) !== 'run') assert.equal(S.balanceOf(q.dayLog), q.cash - start, `Tagesergebnis Tag ${g.day}`); } }
// Finale: ranking, highlights and evenings won come from the whole game, bankruptcy always ends last
if (only !== '2') { const honours = new Set<string>(); for (let i = 0; i < 24; i++) { const g = S.newGame(i * 313 + 5, i % 3, i % 2 ? [0, 1] : [i % 4 / 2], 10); let top = 0, low = Infinity; while (g.phase !== 'over') { if (g.phase === 'run') { if (g.minute === 750 || g.minute === 900) S.aiShop(g, 0); if (g.minute === 760) S.aiSign(g, 0); if (g.minute === 1020) { S.aiPlan(g, 0, g.day); S.aiBuild(g, 0); } S.tick(g); }
    if (g.phase as string !== 'run') for (const x of S.planOf(g.stations[0], g.day)) if (x.k !== 'w' && x.n) { top = Math.max(top, Math.round(S.average(x))); low = Math.min(low, Math.round(S.average(x))); } if (g.phase as string === 'report') { T.keepPaper(g); S.nextDay(g); } }
    const f = T.finaleOf(g), w = g.stations.map(S.worth); assert.equal(f.hit!.v, top); assert.equal(f.flop!.v, low); assert.equal(f.ranking[0].worth, Math.max(...w)); assert.equal(f.won, w[0] === Math.max(...w)); assert(f.evenings <= 10 && g.trend.length === 10); honours.add(f.title); if (!i) { g.stations[0].cash = S.BANKRUPT - 1; const b = T.finaleOf(g); assert(b.broke && !b.won && b.ranking.at(-1)!.slot === 0); assert.equal(b.title, 'Meister des Testbilds'); } }
  console.log('Ehrentitel:', [...honours].join(', ')); assert(honours.size >= 4); }
// Rivals only grow from day 11, and not on easy
{ const g = S.newGame(4, 1, [0], 30); g.day = 10; assert.equal(S.growth(g), 1); g.day = 20; assert(S.growth(g) > 1); g.level = 0; assert.equal(S.growth(g), 1); g.level = 1; g.day = 400; assert(S.growth(g) < 3, 'gedeckelt für endlose Partien'); }
// Rivals and advertising: three offers stay on the board, two contracts at most (easy: one), and they still earn from it late in the game
{ let late = 0; for (let i = 0; i < 6; i++) for (const lvl of [0, 1]) { const g = S.newGame(i * 41 + 9, lvl, [0, 1], 24); g.stations[0].cash = 1e8; while (g.phase !== 'over') { if (g.phase === 'report') { S.nextDay(g); continue; } const before = g.offers.length, had = g.stations.slice(1).map(q => q.contracts.length); S.tick(g); const now = g.stations.slice(1).map(q => q.contracts.length);
    if (now.some((n, k) => n > had[k])) assert(g.offers.length >= 3 && g.offers.length < before); g.stations.slice(1).forEach(q => assert(q.contracts.filter(c => !c.night).length <= S.LEVELS[lvl].deals)); if (g.phase !== 'run' && g.day > 16 && lvl) late += g.stations[1].dayLog.ads; } } console.log('Werbung Tele Tusch ab Tag 17:', Math.round(late / 48 / 1000), 'Tsd. am Tag'); assert(late / 48 > 40_000); }
// Texts: varied, complete, tied to the start code
if (only !== '2') { const heads = new Set<string>(), greet = new Map<string, Set<string>>(); let repeat = 0, before = '', n = 0; for (let i = 0; i < 12; i++) { const g = S.newGame(i * 97 + 3, i % 3, i % 2 ? [0, 1] : [i % 4 ? 1 : 0], 10); while (g.phase !== 'over') { if (g.phase === 'report') { const h = T.headline(g); assert.deepEqual(h, T.headline(structuredClone(g))); assert(!/undefined|NaN/.test(h.head + h.sub), h.head + h.sub); heads.add(h.head); if (h.head === before) repeat++; before = h.head; n++; S.nextDay(g); continue; }
    if (g.minute % 60 === 5) { for (const r of ['exchange', 'ads', 'newsroom', 'lab', 'canteen', 'foyer', 'roof']) { const t = T.greeting(g, r); assert(t && !/undefined|NaN/.test(t), r + ': ' + t); assert(t.length <= 96, t); greet.set(r, (greet.get(r) ?? new Set()).add(t)); } T.rumours(g).forEach(t => assert(!/undefined|NaN/.test(t))); }
    if (i % 4 < 3) { if (g.minute === 750) S.aiShop(g, 0); if (g.minute === 760) S.aiSign(g, 0); if (g.minute === 1020) S.aiPlan(g, 0, g.day); } S.tick(g); } T.headline(g); before = ''; }
  console.log('Schlagzeilen', heads.size, 'verschiedene an', n, 'Abenden, direkt wiederholt', repeat, '| Begrüßungen', [...greet].map(([k, v]) => `${k} ${v.size}`).join(', ')); assert(heads.size > 15); assert(repeat === 0, 'nie zweimal dieselbe Schlagzeile hintereinander'); }
// Station upgrades
const ub = S.newGame(5), q = ub.stations[0]; assert.equal(S.dailyCost(ub, q), 40_000); assert.equal(S.order(q, 'power'), null); assert(S.order(q, 'mast'), 'nur ein Auftrag am Tag'); assert.equal(q.up.power, 0); const v0 = S.worth(q);
while (ub.phase === 'run') S.tick(ub); S.nextDay(ub); assert.equal(q.up.power, 1); assert.equal(q.build, null); assert.equal(S.dailyCost(ub, q), 32_000); assert(v0 > 0);
q.up.ads = 2; const of = ub.offers[0]; S.sign(ub, q, of.id); assert(q.contracts[0].pay > of.pay * 1.15); const fv = () => [...S.forecast(ub, q, 2).values()][0].viewers; S.place(ub, q, 2, 'p', q.library[0].id, 1200); const before = fv(); q.up.mast = 3; assert(Math.abs(fv() / before - 1.21) < 0.001); q.up.mast = 3; q.cash = 1e6; assert(S.order(q, 'mast'), 'höchstens Stufe 3');
if (only === '0') { builds = false; report('Normal ohne Ausbau', 'good', 1, [0]); builds = true; }
// Planning three days ahead: the day after tomorrow moves up and is broadcast exactly like that
{ const g = S.newGame(6), q = g.stations[0], id = q.library[1].id; S.sign(g, q, g.offers.sort((x, y) => y.days - x.days)[0].id); const c = q.contracts[0], due = c.due >= 3; assert.equal(S.place(g, q, 3, 'p', id, 1205), null); assert.equal(S.place(g, q, 3, 'w', c.id, 1235) === null, due, 'Spots nur bis Vertragsende');
  for (let d = 0; d < 2; d++) { while (g.phase === 'run') S.tick(g); S.nextDay(g); } assert.equal(g.day, 3); assert(S.planOf(q, 3).some(x => x.k === 'p' && x.id === id && x.at === 1205)); while (g.phase === 'run') S.tick(g); assert(S.planOf(q, 3).find(x => x.k === 'p')!.n! > 0, 'wurde gesendet'); }
// Ratings archive: seven evenings, trend over everything, nothing from the future
{ const g = S.newGame(21, 1, [0, 1], 30); while (g.day < 10) { if (g.phase === 'report') { S.nextDay(g); continue; } if (g.minute === 1020) S.aiPlan(g, 0, g.day); S.tick(g); if (g.minute === 1200 && g.phase === 'run') for (const st of g.stations) assert(S.shownBy(g, st, g.minute).every(x => x.at <= 1200)); }
  assert.deepEqual(g.log.map(e => e.day), [3, 4, 5, 6, 7, 8, 9]); assert.equal(g.trend.length, 9); const e = g.log[6]; assert.equal(e.shows.length, 3); assert(e.curve.length > 60 && e.curve[0].length === 4 && e.shows.every(l => l.length > 3 && l.every(x => x.v > 0 && x.title && x.end > x.at))); console.log('Spielstand mit Archiv:', Math.round(JSON.stringify(g).length / 1024), 'KB'); }
// City preferences: fixed per start code, 15 % at most, equally large audience
{ const seen = new Set<string>(); for (let i = 1; i <= 60; i++) { const g = S.newGame(i * 37), c = S.cityOf(g); assert.deepEqual(c, S.cityOf(S.newGame(i * 37, 2, [0, 1], 30))); seen.add(JSON.stringify([c.marks, c.more, c.late])); assert.equal(c.marks.length, 6); assert(Math.abs(c.size.reduce((a, v) => a + v, 0) - 1000) < 0.01); assert.equal(c.shift.filter(Boolean).length, 1); assert(c.talk.length === 8 && c.talk.every(t => !/undefined/.test(t)));
    for (const [id, v] of Object.entries(c.likes)) v.forEach((q, k) => { const r = q / S.GENRES[id as S.GenreId].groups[k]; assert(r > 0.849 && r < 1.151); }); } assert(seen.size > 55, 'Städte unterscheiden sich');
  // The best start time must also lead in the real forecast
  let near = 0, n = 0; for (let i = 0; i < 6; i++) { const g = S.newGame(i * 91 + 3), q = g.stations[0]; for (const own of [...q.library]) { const v = (at: number) => { q.plan = {}; if (S.place(g, q, 1, 'p', own.id, at)) return 0; return [...S.forecast(g, q, 1).values()][0].viewers; }, top = Math.max(...Array.from({ length: 22 }, (_, k) => v(1095 + k * 15))); n++; if (v(Math.max(1095, S.bestStart(g, own.id))) >= top * 0.95) near++; // 18:00 is left out: the audience starts there without a lead-in
 } } console.log('beste Startzeit trifft die Prognose:', near, 'von', n); assert(near >= n * 0.95); }
// Spot levels: check the limits exactly, also for audience groups
{ const o = S.newGame(1).offers[0], odds = (v: number, group = -1) => S.spotOdds({ ...o, min: 200, group }, { viewers: v, groups: [0, v, 0, 0], shares: [] }); assert.deepEqual([199, 200, 229, 230].map(v => odds(v)), ['zu wenig', 'knapp', 'knapp', 'sicher']); assert.equal(odds(230, 1), 'sicher'); assert.equal(odds(230, 2), 'zu wenig'); }
// How often do the levels hold on a real evening?
{ const hit: Record<string, [number, number]> = {}; for (let i = 0; i < 40; i++) { const g = S.newGame(i * 53 + 2, 1, [i % 2]), q = g.stations[0]; S.aiShop(g, 0); g.offers.slice(0, 4).forEach(o => S.sign(g, q, o.id)); g.minute = 1000; q.plan = {}; let m = 1080, k = 0; for (const o of [...q.library].sort((a, b) => b.id - a.id)) { if (m > 1400) break; S.place(g, q, 1, 'p', o.id, m); m = Math.max(...S.planOf(q, 1).map(S.endOf)); if (m <= 1435 && !S.place(g, q, 1, 'w', q.contracts[k++ % 4].id, m)) m += 5; }
    const f = S.forecast(g, q, 1), said = S.planOf(q, 1).filter(x => x.k === 'w').map(x => [x.at, S.spotOdds(q.contracts.find(c => c.id === x.id)!, f.get(x)!)] as const); while (g.phase === 'run') S.tick(g); for (const [at, w] of said) { const x = S.planOf(q, 1).find(y => y.k === 'w' && y.at === at)!; (hit[w] ??= [0, 0])[1]++; if (x.paid) hit[w][0]++; } }
  console.log('Spots bezahlt je Stufe:', Object.entries(hit).map(([w, [a, n]]) => `${w} ${a}/${n}`).join(', ')); const q = (w: string) => hit[w][0] / hit[w][1]; assert(q('sicher') > q('knapp') && q('knapp') > q('zu wenig')); }
// Series
// One spot in the middle of a long show
{ const g = S.newGame(3), q = g.stations[0], big = S.PROGRAMMES.find(p => p.len === 100)!, small = S.PROGRAMMES.find(p => p.eps === 1 && p.len < 90)!, own = (id: number) => ({ id, fresh: 1, ep: 0 }), plan = () => S.planOf(q, 1);
  q.library = [own(big.id), own(small.id)]; q.plan = {}; q.contracts = [1, 2].map(id => ({ id, brand: 'Spot ' + id, group: -1, min: 5, spots: 3, days: 5, pay: 1000, penalty: 0, left: 3, due: 5 }));
  S.place(g, q, 1, 'p', big.id, 1200); S.place(g, q, 1, 'p', small.id, 1300); const before = S.forecast(g, q, 1).get(plan()[0])!.viewers;
  assert.equal(S.place(g, q, 1, 'w', 1, 1230), null); assert.equal(plan().length, 2); assert.equal(plan()[0].mid!.at, 1250, 'genau in der Mitte'); assert.equal(S.endOf(plan()[0]), 1305); assert.equal(plan()[1].at, 1305, 'Folgendes rückt 5 Minuten nach');
  assert.equal(S.plannedSpots(g, q, 1), 1); const f = S.forecast(g, q, 1), v = f.get(plan()[0])!.viewers; assert(f.get(plan()[0].mid!)!.viewers > 5 && v < before && v > before * 0.85, `kleiner Verlust durch die Pause: ${before} ${v}`);
  assert.equal(S.shift(g, q, 1, plan()[0], -10), null); assert.equal(plan()[0].mid!.at, 1240, 'Pause wandert mit'); const seen = JSON.stringify(plan()); assert(S.preview(g, q, 1, 'w', 2, 1335)); assert.equal(JSON.stringify(plan()), seen, 'Vorschau ändert nichts');
  assert.equal(S.place(g, q, 1, 'w', 2, 1230), null); assert.equal(plan()[0].k, 'w', 'zweiter Spot landet davor'); assert.equal(S.place(g, q, 1, 'w', 2, 1340), null); assert(plan().every(x => x.id !== small.id || !x.mid), 'kurze Sendungen haben keine Pause');
  const film = plan().find(x => x.mid)!; assert(S.remove(g, q, 1, film.mid!)); assert.equal(S.dur(plan().find(x => x.id === big.id && x.k === 'p')!), 100); assert.equal(S.place(g, q, 1, 'w', 1, film.at + 50), null);
  while (g.phase === 'run') S.tick(g); const mid = S.spotsOf(plan()).find(x => x.id === 1)!; assert(mid.paid, 'Spot im Film wird bezahlt'); assert.equal(q.library[0].seen!.at, film.at); assert.equal(q.library[0].fresh, 0.5, 'Film nur einmal abgenutzt'); assert.equal(g.stats.spots, S.spotsOf(plan()).filter(x => x.paid).length); assert(S.shownBy(g, q, Infinity).some(x => x.what === 'spot' && x.at === mid.at)); }
// The break lies at half of the length, rounded up, and never after 23:55
{ const g = S.newGame(3), q = g.stations[0], film = S.PROGRAMMES.find(p => p.len === 115)!; q.library = [{ id: film.id, fresh: 1, ep: 0 }]; q.plan = {}; q.contracts = [{ id: 1, brand: 'Spot', group: -1, min: 5, spots: 3, days: 5, pay: 1000, penalty: 0, left: 3, due: 5 }];
  assert.equal(S.breakOf({ k: 'p', id: film.id, at: 1200 }), 1260); assert.equal(S.breakOf({ k: 'p', id: film.id, at: 1375 }), 1435); assert.equal(S.breakOf({ k: 'p', id: film.id, at: 1380 }), null); assert.equal(S.breakOf({ k: 'p', id: S.PROGRAMMES.find(p => p.len < S.LONG)!.id, at: 1200 }), null);
  S.place(g, q, 1, 'p', film.id, 1375); assert.equal(S.place(g, q, 1, 'w', 1, 1435), null); const x = S.planOf(q, 1)[0]; assert.equal(x.mid!.at, 1435); assert(S.shift(g, q, 1, x, 5)); assert.equal(S.planOf(q, 1)[0].mid!.at, 1435, 'Pause bleibt vor Mitternacht'); }
// Scheduled tapes cannot be sold, neither today nor on the next days, but again once they have been shown
{ const g = S.newGame(3), q = g.stations[0], [a, b] = q.library.map(o => o.id); q.plan = {}; S.place(g, q, 1, 'p', a, 1080); S.place(g, q, 2, 'p', b, 1200); const cash = q.cash;
  assert.equal(S.sell(g, q, a), 'Der Titel steht noch im Sendeplan.'); assert.equal(S.sell(g, q, b), 'Der Titel steht noch im Sendeplan.'); assert.equal(q.cash, cash); while (g.minute < 1085) S.tick(g); assert.equal(S.sell(g, q, a), 'Der Titel läuft gerade.');
  g.minute = 1080 + S.PROGRAMMES[a].len; assert.equal(S.sell(g, q, a), null); S.remove(g, q, 2, S.planOf(q, 2)[0]); assert.equal(S.sell(g, q, b), null); }
// A signature can be undone without a trace, but not once a spot is scheduled
{ const g = S.newGame(3, 1, [0, 1]), q = g.stations[0], before = JSON.stringify([g.offers, g.signed, q.contracts, q.cash]); q.up.ads = 2; for (const k of [0, 3, 6]) { const id = g.offers[k].id; assert.equal(S.sign(g, q, id), null); assert.equal(S.unsign(g, q, id), null); assert.equal(JSON.stringify([g.offers, g.signed, q.contracts, q.cash]), before, 'alles wie vorher'); }
  const id = g.offers[0].id; S.sign(g, q, id); q.plan = {}; S.place(g, q, 1, 'w', id, 1200); assert(S.unsign(g, q, id)); assert.equal(q.contracts.length, 1); }
// Night customers: a place of their own, only from 22:00, two in the morning and one more in the afternoon
{ const g = S.newGame(3, 1, [0, 1]), q = g.stations[0], nights = () => g.offers.filter(o => o.night); q.plan = {}; assert.equal(nights().length, 2); assert.equal(g.offers.length, 8); const plain = g.offers.filter(o => !o.night).slice(0, 5);
  for (const o of plain.slice(0, 4)) assert.equal(S.sign(g, q, o.id), null); assert(S.sign(g, q, plain[4].id), 'vier normale Verträge'); const [n1, n2] = nights(), was = JSON.stringify(g.offers); assert.equal(S.sign(g, q, n1.id), null, 'Nachtvertrag hat eigenen Platz'); assert(S.sign(g, q, n2.id), 'nur ein Nachtvertrag'); assert.equal(S.unsign(g, q, n1.id), null); assert.equal(JSON.stringify(g.offers), was); S.sign(g, q, n1.id);
  assert.equal(S.place(g, q, 1, 'w', n1.id, 1315), S.TOO_EARLY); assert.equal(S.refusal(g, q, 1, 'w', n1.id, 1315), S.TOO_EARLY); assert.equal(S.place(g, q, 1, 'w', n1.id, 1320), null); assert(S.shift(g, q, 1, S.planOf(q, 1)[0], -5)); q.plan = {};
  const film = S.PROGRAMMES.find(p => p.len === 100)!; q.library.push({ id: film.id, fresh: 1, ep: 0 }); S.place(g, q, 1, 'p', film.id, 1260); assert.equal(S.place(g, q, 1, 'w', n1.id, 1290), S.TOO_EARLY, 'Pause vor 22 Uhr'); assert.equal(S.shift(g, q, 1, S.planOf(q, 1)[0], 10), null); assert.equal(S.place(g, q, 1, 'w', n1.id, 1310), null); assert.equal(S.planOf(q, 1)[0].mid!.at, 1320);
  assert.equal(S.shift(g, q, 1, S.planOf(q, 1)[0], -5), S.TOO_EARLY, 'Film mit Nachtspot bleibt spät'); assert.equal(S.planOf(q, 1)[0].mid!.at, 1320); const n = g.offers.length; while (g.minute < 870) S.tick(g); assert(nights().length >= 1 && g.offers.length <= 8 && n > 0, 'Nachzügler am Nachmittag'); assert.equal(nights().at(-1)!.id, 50_002);
  for (const st of g.stations) assert(st.contracts.filter(c => c.night).length <= 1 && st.contracts.filter(c => !c.night).length <= 4); while (g.phase === 'run') S.tick(g); for (const st of g.stations) for (const x of S.spotsOf(S.planOf(st, 1))) assert(x.id < 50_000 || x.at >= S.NIGHT, 'auch die Gegner senden Nachtkunden erst ab 22 Uhr'); }
// Older saves: longer films must not overlap anything or run twice
{ const g = S.newGame(3), q = g.stations[0], film = S.PROGRAMMES.find(p => p.title === 'Titanickel')!, next = S.PROGRAMMES.find(p => p.eps > 1)!, own = (id: number) => ({ id, fresh: 1, ep: 0 });
  for (const minute of [1000, 1220, 1290]) { const o: any = structuredClone(g); Object.assign(o, { v: 2, minute }); o.stations[0].library = [own(film.id), own(next.id)]; o.stations[0].plan = { 1: [{ k: 'p', id: film.id, at: 1180 }, { k: 'p', id: next.id, at: 1275 }], 2: [{ k: 'p', id: film.id, at: 1200 }, { k: 'p', id: next.id, at: 1295 }] };
    const c = check(o)!; assert(c, 'alter Stand passt'); const p = c.stations[0].plan; assert.equal(p[2][1].at, 1200 + film.len); if (minute < 1275) assert.equal(p[1][1].at, 1180 + film.len); else { assert.equal(S.endOf(p[1][0]), 1275, 'schon gelaufen, endet wie zuvor'); assert.equal(p[1][1].at, 1275); } } }
const sr = S.newGame(3), z = sr.stations[0], pr = S.PROGRAMMES.find(p => p.eps === 3)!; z.library = [{ id: pr.id, fresh: 1, ep: 0 }]; z.plan = {};
assert(new Set(S.PROGRAMMES.map(p => p.eps)).size > 10, 'unterschiedlich viele Folgen'); assert(S.PROGRAMMES.some(p => p.eps === 1));
S.place(sr, z, 1, 'p', pr.id, 1080); S.place(sr, z, 1, 'p', pr.id, 1080 + pr.len); S.place(sr, z, 2, 'p', pr.id, 1080); S.place(sr, z, 2, 'p', pr.id, 1080 + pr.len);
const eps = (d: number) => S.planOf(z, d).map(x => S.airing(sr, z, pr.id, d, x.at).ep); assert.deepEqual([eps(1), eps(2)], [[0, 1], [2, 0]], 'Folgen laufen der Reihe nach, danach Wiederholung');
while (sr.minute < 1080 + pr.len + 5) S.tick(sr); assert.equal(z.library[0].ep, 1); assert.deepEqual(eps(1), [0, 1].map((_, i) => (i ? 1 : eps(1)[0]))); assert.equal(S.planOf(z, 1)[1].ep, 1);
while (sr.phase === 'run') S.tick(sr); const o1 = z.library[0]; assert.equal(o1.ep, 2); { const l = S.planOf(z, 1).filter(q => q.k === 'p').at(-1)!; assert.deepEqual(o1.seen, { day: 1, at: l.at, viewers: Math.round(S.average(l)) }, 'letzte Quote gemerkt'); } assert(Math.abs(o1.fresh - 0.85 ** 2) < 1e-9, 'jede neue Folge kostet 15 %'); { const g = structuredClone(sr), v = S.airing(g, g.stations[0], pr.id, 2, 1080).fresh, w = S.airing(g, g.stations[0], pr.id, 3, 1080); S.nextDay(g); assert.equal(g.stations[0].library[0].fresh, o1.fresh, 'keine Erholung nach einem Sendetag'); assert.equal(v, o1.fresh, 'Prognose rechnet genauso'); g.stations[0].plan = {}; while (g.phase === 'run') S.tick(g); S.nextDay(g); assert(Math.abs(g.stations[0].library[0].fresh - o1.fresh - 0.08) < 1e-9, 'Erholung nach einem freien Tag'); assert(w.fresh < 0.6); }
S.nextDay(sr); while (sr.phase === 'run') S.tick(sr); assert.equal(o1.ep, 1); assert(o1.fresh < 0.6, 'nach der letzten Folge Wiederholung');
{ const g = S.newGame(3), st = g.stations[0], view = (ep: number) => { st.library = [{ id: pr.id, fresh: 1, ep }]; st.plan = {}; S.place(g, st, 1, 'p', pr.id, 1200); return [...S.forecast(g, st, 1).values()][0].viewers; };
  assert.equal(view(2), view(0), 'die letzte Folge zählt wie jede andere'); assert(Math.abs(S.resale({ id: pr.id, fresh: 1, ep: 0 }) / pr.price - 0.75) < 0.01, 'ungespielt gibt es 75 % zurück'); }
// Start code: the offers depend only on code and day, not on the way you play
const days = (bot: boolean, seed: number) => { const g = S.newGame(seed), out: S.State[] = []; while (g.phase !== 'over') { if (g.phase === 'report') S.nextDay(g); if (g.minute === 720) out.push(structuredClone(g)); if (bot) { if (g.minute === 750) S.aiShop(g, 0); if (g.minute === 760) S.aiSign(g, 0); if (g.minute === 1020) S.aiPlan(g, 0, g.day); } S.tick(g); } return out; };
for (const seed of [1, 42, 999_999]) { const A = days(true, seed), B = days(false, seed); assert.equal(A.length, 10); A.forEach((x, d) => { const y = B[d], owned = (g: S.State) => g.stations.flatMap(q => q.library.map(o => o.id));
  assert.deepEqual(x.wire, y.wire, 'gleiche Meldungen'); for (const o of x.offers) { const p = y.offers.find(q => q.id === o.id); if (p) assert.deepEqual(p, o); } for (const o of y.offers) assert(x.offers.some(q => q.id === o.id) || x.signed.includes(o.id) || (!o.night && o.id > x.offers.filter(q => !q.night).at(-1)!.id), 'gleiche Werbekunden');
  const both = x.market.filter(i => y.market.includes(i)); assert.deepEqual(both, y.market.filter(i => x.market.includes(i)), 'gleiche Reihenfolge'); for (const i of y.market) assert(x.market.includes(i) || owned(x).includes(i) || y.market.indexOf(i) >= both.length - 1, 'gleiche Filme'); }); }
assert.notDeepEqual(S.newGame(1).market, S.newGame(2).market);
const half = S.newGame(77); while (half.minute < 1185) S.tick(half); const copy = structuredClone(half); while (half.phase === 'run') S.tick(half); while (copy.phase === 'run') S.tick(copy); assert.deepEqual(copy, half, 'nach Laden geht es identisch weiter');
console.log('Regeln ok');
