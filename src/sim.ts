// Reine Spielsimulation: kennt weder Browser noch PixiJS. Der Zustand ist reines JSON.
// Zeiten sind Minuten seit 0 Uhr. Gesendet wird im 5-Minuten-Raster, nach Mitternacht läuft die Uhr über 1440 weiter.
import genresJson from './data/genres.json';
import groupsJson from './data/groups.json';
import programmesJson from './data/programmes.json';
import advertisersJson from './data/advertisers.json';
import topicsJson from './data/topics.json';
import reportsJson from './data/reports.json';

export type GenreId = keyof typeof genresJson;
export interface Genre { name: string; color: string; groups: number[]; hours: number[] }
export interface Programme { id: number; title: string; genre: GenreId; len: number; eps: number; quality: number; price: number }
export interface Offer { id: number; brand: string; group: number; min: number; spots: number; days: number; pay: number; penalty: number }
export interface Contract extends Offer { left: number; due: number }
export type TopicId = keyof typeof topicsJson;
/** Meldung im Ticker: text ist die Nummer in reports.json, at die Uhrzeit des Eingangs, power die Zugkraft */
export interface Report { id: number; text: number; at: number; power: number; len: number; price: number }
/** Stammpublikum: Uhrzeit und Zahl der Tage in Folge, an denen „aktuell“ zur gleichen Zeit lief */
export interface Habit { at: number; day: number; streak: number }
/** Programmpunkt: Sendung (p), Nachrichten (n) oder Werbespot (w). sum/n sammeln die Quote, paid ist das Ergebnis eines Spots. */
export interface Item { k: Kind; id: number; at: number; sum?: number; n?: number; paid?: number; brand?: string; ep?: number }
export type Kind = 'p' | 'n' | 'w';
/** Kassette im Besitz. ep: Folgen, die in diesem Durchlauf schon liefen; fans: 0 bis 1; last: Tag der letzten Folge; seen: letzte Ausstrahlung mit Quote */
export interface Owned { id: number; fresh: number; ep: number; fans: number; last: number; seen?: { day: number; at: number; viewers: number } }
/** Zustand einer Sendung zu einem Termin: Aktualität, Folge (ab 0) und Zugkraft durch Fans und Finale */
export interface Airing { fresh: number; ep: number; boost: number }
export interface Rating { viewers: number; groups: number[]; shares: number[] }
interface Air { shares: number[]; lead: number[]; base: number[]; at: number; ads: number; jit: number }
export interface Station {
  slot: number;
  name: string; cash: number; library: Owned[]; contracts: Contract[]; plan: Record<number, Item[]>;
  clips: number[]; desk: number[]; aired: Record<number, number>; habit: Habit | null;
  up: Record<UpgradeId, number>; build: UpgradeId | null;
  air: Air | null; now: Rating | null; dayLog: { ads: number; costs: number; penalties: number; bought: number; built: number; bonus: number };
}
export type UpgradeId = 'mast' | 'werbung' | 'strom' | 'lager';
/** Wer gerade wo im Haus ist, damit Neuladen niemanden zurücksetzt */
export interface House { x: number; f: number; lift: number; rivals: ({ x: number; f: number; leaving: boolean; wait: number; trip?: string } | null)[] }
export type GoalKind = 'titel' | 'schnitt' | 'spots' | 'sieg' | 'gruppe' | 'nachrichten' | 'mischung' | 'luecke';
/** Tagesziel: need ist der Zielwert, g die Zielgruppe, state das Ergebnis */
export interface Goal { kind: GoalKind; need: number; g: number; reward: number; state: 'offen' | 'geschafft' | 'verfehlt' }
/** Eine Ausgabe des Funkblatts mit allem, was darin steht; left: Tage bis zur Wertung, null im Endlosspiel */
export interface Paper { day: number; end: number; left: number | null; over: boolean; head: string; sub: string; best: { what: GenreId | 'news'; title: string; at: number; v: number } | null; avg: number[]; log: Station['dayLog']; cash: number; worth: number[]; prize: number }
/** peak: Tageshöchstwert je Zielgruppe, full: volle Nachrichten gesendet; der Rest zählt über die ganze Partie */
export interface Stats { peak: number[]; full: boolean; spots: number; wins: number; best: number; season: boolean; goals: number }
/** Was die Konkurrenz über einen vergangenen Abend von dir weiß: Anziehungskraft je halbe Stunde und Zielgruppe, Hauptfilm mit Beginn */
export interface Diary { day: number; pulls: number[][]; genre: GenreId | null; at: number }
/** Reaktion auf eine Gewohnheit: ausweichen (andere Zielgruppe) oder angreifen (gleiches Genre, früher) */
export interface Reaction { kind: 'weich' | 'angriff'; genre: GenreId; group: number; at: number }
export type AwardId = 'million' | 'quote' | 'stamm' | 'staffel' | 'ausbau' | 'werbung' | 'serie' | 'ziele';
/** Gesendetes für das Quotenlabor: what ist Genre, 'news' oder 'spot', v die Quote in Tausend */
export interface Shown { title: string; what: GenreId | 'news' | 'spot'; at: number; end: number; v: number }
/** Ein abgeschlossener Abend: Kurve wie State.curve, dazu die Sendungen je Sender */
export interface Evening { day: number; curve: number[][]; shows: Shown[][] }
export interface State {
  /** Die letzten sieben Abende und der Tagesschnitt aller Sender über die ganze Partie */
  log: Evening[]; trend: { day: number; avg: number[] }[];
  /** Kurzbilanz von gestern für die Sprüche im Haus */
  last?: { failed: number; paid: number; win: boolean };
  /** Schlagzeile von heute, damit morgen eine andere kommt */
  press?: { day: number; head: string; sub: string }; papers: Paper[];
  v: number; diary: Diary[]; pulls: number[][]; days: number; goal: Goal; stats: Stats; awards: AwardId[]; level: number; seed: number; day: number; minute: number; stations: Station[]; market: number[]; offers: Offer[]; signed: number[];
  curve: number[][]; errands: number[]; wire: Report[]; house: House | null; news: string[]; phase: 'run' | 'report' | 'over';
}

export const GENRES = genresJson as Record<GenreId, Genre>;
export const GROUPS = groupsJson;
/** Format des Spielstands. Nur erhöhen, wenn alte Stände nicht mehr passen, dann einen Umbauschritt in save.ts ergänzen. */
export const FORMAT = 1;
export const STEP = 5, OPEN = 18 * 60, LAST_START = 23 * 60 + 55, DAY_START = 12 * 60, SPOT = 5;
/** Wählbare Spieldauer in Tagen, 0 heißt endlos */
export const DURATIONS = [10, 30, 0];
export const lastDay = (s: { days: number }) => s.days || Infinity;
export const MAX_CONTRACTS = 4, BANKRUPT = -150_000;
/** Schwierigkeit: Startgeld, Sendekosten und wie sorgfältig die Konkurrenz plant (noise 0 = immer die beste Wahl). learn: wie stark dein bisheriges Programm in ihre Planung eingeht, react: Abende bis zur Reaktion, buys: Titel je Einkauf, sponsor: tägliches Sponsorengeld der Konkurrenz, grow: dessen Wachstum je Tag ab Tag 11 */
export const LEVELS = [
  { name: 'Leicht', cash: 340_000, rival: 200_000, cost: 30_000, noise: 0.9, spots: 1, learn: 0.2, react: 4, buys: 1, deals: 1, sponsor: 0, grow: 0, text: 'Mehr Startgeld, schusselige Konkurrenz' },
  { name: 'Normal', cash: 260_000, rival: 260_000, cost: 40_000, noise: 0.12, spots: 2, learn: 0.6, react: 3, buys: 2, deals: 2, sponsor: 32_000, grow: 0.01, text: 'Gleiche Chancen für alle' },
  { name: 'Schwer', cash: 200_000, rival: 360_000, cost: 50_000, noise: 0.03, spots: 2, learn: 1, react: 2, buys: 2, deals: 2, sponsor: 47_000, grow: 0.01, text: 'Knappe Kasse, reiche und schlaue Gegner' },
];
/** Konkurrenzsender. fav sind Lieblingsgenres beim Einkauf. */
/** Startausstattung: Summe der Neupreise in Tausend, Sendeminuten am Stück und Durchschnittsqualität */
export interface Start { price: number; minutes: number; quality: number }
const MY_START: Start = { price: 610, minutes: 345, quality: 56 };
export const RIVALS: { name: string; who: string; fav: GenreId[]; text: string; start: Start }[] = [
  { name: 'Tele Tusch', who: 'rivalin', fav: ['romanze', 'krimi', 'doku'], text: 'Gediegen: Romanzen, Krimis, Dokus', start: { price: 541, minutes: 300, quality: 53 } },
  { name: 'TV Zickzack', who: 'zickzack', fav: ['grusel', 'komoedie', 'abenteuer', 'show'], text: 'Laut und jung: Grusel, Komödien, Shows', start: { price: 380, minutes: 290, quality: 48 } },
];
/** Kennnummer eines Senders: 0 bist du, 1 Tele Tusch, 2 TV Zickzack. Bestimmt Farbe, Turm und Figur, egal wer mitspielt. */
export const slotOf = (st: Station) => st.slot;
/** Bei zwei Gegnern kommt jeden Tag ein anderer zuerst, der zweite 25 Minuten später. */
export const delay = (s: State, r: number) => (s.errands.length > 1 && (s.day + r) % 2 === 0 ? 25 : 0);
/** Besorgungen der Konkurrenz: Aufbruch und spätester Zeitpunkt im Schnelldurchlauf */
export const ERRANDS = [{ from: 759, at: 780, what: 'shop' }, { from: 819, at: 840, what: 'sign' }, { from: 939, at: 960, what: 'shop' }] as const;
const AIR_LOSS = 0.5, RECOVERY = 0.08, OFF = 0.42, INERTIA = 0.35, TYPICAL_RIVAL = 0.62;

export const PROGRAMMES: Programme[] = (programmesJson as [string, GenreId, number, number, number][]).map(
  ([title, genre, len, quality, eps], id) => ({ id, title, genre, len, quality, eps, price: Math.round((10 + (quality / 100) ** 2.2 * 150) * (0.5 + len / 100) * (1 + (eps - 1) * 0.09)) * 1000 }));

/**
 * Zufall ohne Kette: Jeder Wert hängt nur von Startcode und Anlass ab (z. B. 'ticker', Tag 3), nie davon, was vorher geschah.
 * Gleicher Startcode heißt gleiche Filme, Werbekunden und Meldungen am gleichen Tag, egal wie gespielt oder neu geladen wird.
 */
export function dice(s: { seed: number }, ...why: (string | number)[]): () => number {
  let h = 2166136261; for (const c of `${s.seed}|${why.join('|')}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = (h + 0x6d2b79f5) | 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
const shuffled = (n: number, r: () => number) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const emptyLog = () => ({ ads: 0, costs: 0, penalties: 0, bought: 0, built: 0, bonus: 0 });
const say = (s: State, t: string) => { s.news.unshift(t); s.news.length = Math.min(s.news.length, 12); };
export const planOf = (st: Station, day: number): Item[] => (st.plan[day] ??= []);
export const euro = (n: number) => (Math.round(n) || 0).toLocaleString('de-DE') + ' €';
export const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const NEWS_LEN = 15;
export const dur = (x: { k: Kind; id: number }) => (x.k === 'p' ? PROGRAMMES[x.id].len : x.k === 'n' ? NEWS_LEN : SPOT);
/** Name eines Programmpunkts ohne Werbung */
export const titleOf = (st: Station, x: { k: Kind; id: number; ep?: number }) => (x.k === 'n' ? NEWS : x.k === 'w' ? 'Werbung' : PROGRAMMES[x.id].title + (x.ep !== undefined && PROGRAMMES[x.id].eps > 1 ? `, Folge ${x.ep + 1}` : ''));
export const NEWS = 'Nachrichten';
export const endOf = (x: Item) => x.at + dur(x);
export const itemAt = (plan: Item[], m: number) => plan.find(x => x.at <= m && m < endOf(x));
export const average = (x: Item) => (x.n ? x.sum! / x.n : 0);

// ---------- Quoten ----------
/** Stundenwerte gelten zur halben Stunde und werden dazwischen gemischt. */
function blend(hours: number[], m: number): number {
  const x = Math.max(0, Math.min(5, (m - OPEN - 30) / 60)), i = Math.min(4, Math.floor(x));
  return hours[i] + (hours[i + 1] - hours[i]) * (x - i);
}
/**
 * Die Stadt einer Partie: Aus dem Startcode entstehen kleine Abweichungen vom üblichen Publikum, höchstens 15 %.
 * likes: Vorlieben je Genre und Gruppe, size: Größe der Gruppen in Tausend, shift: Minuten, die eine Gruppe später fernsieht.
 */
export interface City { likes: Record<GenreId, number[]>; size: number[]; shift: number[]; marks: { genre: GenreId; group: number; up: boolean }[]; more: number; less: number; late: number; talk: string[] }
export const MANY: Record<GenreId, string> = { krimi: 'Krimis', komoedie: 'Komödien', abenteuer: 'Abenteuer', doku: 'Dokus', show: 'Shows', kinder: 'Kindersendungen', romanze: 'Romanzen', grusel: 'Gruselfilme' };
const cities = new Map<number, City>();
export function cityOf(s: { seed: number }): City {
  let c = cities.get(s.seed); if (c) return c;
  const ids = Object.keys(GENRES) as GenreId[]; c = { likes: Object.fromEntries(ids.map(id => [id, [...GENRES[id].groups]])) as Record<GenreId, number[]>, size: GROUPS.map(g => g.size), shift: GROUPS.map(() => 0), marks: [], more: -1, less: -1, late: -1, talk: [] };
  const r = dice(s, 'stadt'), pairs = shuffled(ids.length * 4, r).map(n => ({ genre: ids[Math.floor(n / 4)], group: n % 4 })).filter(p => GENRES[p.genre].groups[p.group] >= 0.4), used = new Set<string>();
  for (const p of pairs) { if (c.marks.length === 6) break; if (used.has(p.genre)) continue; used.add(p.genre); const up = c.marks.length % 2 === 0; c.marks.push({ ...p, up }); c.likes[p.genre][p.group] *= up ? 1.15 : 0.85; c.talk.push(up ? `Die Gruppe ${GROUPS[p.group].name} hat eine Schwäche für ${MANY[p.genre]}.` : `Bei der Gruppe ${GROUPS[p.group].name} ziehen ${MANY[p.genre]} nicht so recht.`); }
  const [a, b, l] = shuffled(4, r); c.more = a; c.less = b; c.size[a] *= 1.12; c.size[b] *= 0.88; const total = GROUPS.reduce((n, g) => n + g.size, 0) / c.size.reduce((n, v) => n + v, 0); c.size = c.size.map(v => v * total);
  c.late = l || 1; c.shift[c.late] = 20; c.talk.push(`Hier wohnen ziemlich viele aus der Gruppe ${GROUPS[a].name}.`, `Die Gruppe ${GROUPS[c.late].name} bleibt abends gern länger wach.`);
  if (cities.size > 400) cities.clear(); cities.set(s.seed, c); return c;
}
/** Wie viele aus einer Zielgruppe (in Tausend) um diese Zeit vor dem Fernseher sitzen könnten */
export const awake = (s: State, g: number, m: number) => { const c = cityOf(s), t = m - c.shift[g]; return c.size[g] * blend(GROUPS[g].hours, t) * Math.max(0.1, Math.min(1, 1 - (t - 1410) / 150)); };
/** Attraktivität = Qualität × Genre-Passung × Uhrzeit × Aktualität × Vorprogramm */
export function attraction(s: State, prog: number, fresh: number, m: number, group: number, lead: number): number {
  const p = PROGRAMMES[prog], g = GENRES[p.genre];
  return (0.15 + p.quality / 100) * cityOf(s).likes[p.genre][group] * blend(g.hours, m) * (0.3 + 0.7 * fresh) * (0.85 + 0.5 * lead);
}
// ---------- Ziele und Auszeichnungen ----------
const newStats = (): Stats => ({ peak: [0, 0, 0, 0], full: false, spots: 0, wins: 0, best: 0, season: false, goals: 0 });
/** Tagesziel aus Startcode und Tag. Werte steigen langsam und sinken bei zwei Gegnern, weil sich das Publikum verteilt. */
export function makeGoal(s: State): Goal {
  const r = dice(s, 'ziel', s.day), kinds: GoalKind[] = ['titel', 'schnitt', 'spots', 'sieg', 'gruppe', 'nachrichten', 'mischung', 'luecke'], round = Math.floor((s.day - 1) / kinds.length);
  const kind = kinds[shuffled(kinds.length, dice(s, 'zielrunde', round))[(s.day - 1) % kinds.length]], f = (s.stations.length > 2 ? 0.78 : 1) * (1 + Math.min(0.15, s.day * 0.012)), step = (v: number) => Math.round(v * f / 5) * 5, g = Math.floor(r() * 4);
  const need = { titel: step(300 + r() * 60), schnitt: step(205 + r() * 40), spots: 4 + Math.floor(r() * 3), sieg: 1, gruppe: step([70, 95, 135, 110][g]), nachrichten: 1, mischung: 4 + Math.floor(r() * 2), luecke: 1 }[kind];
  return { kind, need, g, reward: (kind === 'sieg' || kind === 'schnitt' ? 25 : kind === 'nachrichten' || kind === 'luecke' ? 15 : 20) * 1000, state: 'offen' };
}
export function goalText(o: Goal): string {
  return { titel: `Eine Sendung mit im Schnitt ${o.need} Tsd. Zuschauern`, schnitt: `Abendschnitt von ${o.need} Tsd. Zuschauern`, spots: `${o.need} bezahlte Werbespots an einem Abend`, sieg: 'Mehr Zuschauer im Schnitt als jeder Gegner', gruppe: `${o.need} Tsd. gleichzeitig aus der Gruppe ${GROUPS[o.g].name}`,
    nachrichten: 'Nachrichten mit vollen 15 Minuten senden', mischung: `${o.need} verschiedene Genres an einem Abend`, luecke: 'Von 18 Uhr bis 23:55 kein Testbild' }[o.kind];
}
const mean = (s: State, i: number) => (s.curve.length ? s.curve.reduce((n, q) => n + q[i + 1], 0) / s.curve.length : 0);
/** Aktueller Stand des Tagesziels */
export function goalHave(s: State): number {
  const items = planOf(s.stations[0], s.day), o = s.goal;
  switch (o.kind) {
    case 'titel': return Math.round(Math.max(0, ...items.filter(x => x.k !== 'w' && x.n).map(average)));
    case 'schnitt': return Math.round(mean(s, 0));
    case 'spots': return items.filter(x => x.paid).length;
    case 'sieg': return s.curve.length && s.stations.every((_, i) => !i || mean(s, 0) > mean(s, i)) ? 1 : 0;
    case 'gruppe': return Math.round(s.stats.peak[o.g]);
    case 'nachrichten': return s.stats.full ? 1 : 0;
    case 'mischung': return new Set(items.filter(x => x.k === 'p' && x.n).map(x => PROGRAMMES[x.id].genre)).size;
    case 'luecke': return s.curve.length && s.curve.every(q => q[0] >= LAST_START || itemAt(items, q[0])) ? 1 : 0;
  }
}
/** Manche Ziele gelten sofort, Schnitt, Sieg, Lücke und Sendungsquote erst, wenn abgerechnet ist. */
function checkGoal(s: State, end: boolean) {
  const o = s.goal; if (o.state !== 'offen') return; const late = ['schnitt', 'sieg', 'luecke', 'titel'].includes(o.kind);
  if ((end || !late) && goalHave(s) >= o.need) { o.state = 'geschafft'; s.stations[0].cash += o.reward; s.stations[0].dayLog.bonus += o.reward; s.stats.goals++; say(s, `Tagesziel geschafft! ${euro(o.reward)} Prämie.`); }
  else if (end) o.state = 'verfehlt';
  if (end) s.stats.wins = s.stations.every((_, i) => !i || mean(s, 0) > mean(s, i)) ? s.stats.wins + 1 : 0;
}
export const AWARDS: Record<AwardId, { name: string; what: string; reward: number; need: number; have: (s: State) => number }> = {
  quote: { name: 'Straßenfeger', what: '450 Tsd. Zuschauer gleichzeitig', reward: 30_000, need: 450, have: s => Math.round(s.stats.best) },
  werbung: { name: 'Werbekönig', what: '30 bezahlte Spots', reward: 25_000, need: 30, have: s => s.stats.spots },
  stamm: { name: 'Pünktlich wie die Uhr', what: '5 Tage Nachrichten zur gleichen Zeit', reward: 25_000, need: 5, have: s => s.stations[0].habit?.streak ?? 0 },
  staffel: { name: 'Finale!', what: 'Eine Serie bis zum Ende zeigen', reward: 25_000, need: 1, have: s => (s.stats.season ? 1 : 0) },
  serie: { name: 'Siegesserie', what: '3 Tage in Folge vor allen Gegnern', reward: 35_000, need: 3, have: s => s.stats.wins },
  ausbau: { name: 'Hochgerüstet', what: 'Einen Bereich voll ausbauen', reward: 30_000, need: 3, have: s => Math.max(...UPGRADE_IDS.map(id => s.stations[0].up[id])) },
  ziele: { name: 'Streber', what: '7 Tagesziele geschafft', reward: 40_000, need: 7, have: s => s.stats.goals },
  million: { name: 'Millionensender', what: 'Senderwert von 1 Million Euro', reward: 50_000, need: 1_000_000, have: s => worth(s.stations[0]) },
};
export const AWARD_IDS = Object.keys(AWARDS) as AwardId[];
function checkAwards(s: State) {
  for (const id of AWARD_IDS) if (!s.awards.includes(id) && AWARDS[id].have(s) >= AWARDS[id].need) { s.awards.push(id); s.stations[0].cash += AWARDS[id].reward; s.stations[0].dayLog.bonus += AWARDS[id].reward; say(s, `Auszeichnung „${AWARDS[id].name}“: ${euro(AWARDS[id].reward)}!`); }
}

// ---------- Senderausbau ----------
export interface Upgrade { name: string; what: string; costs: number[]; effect: (level: number) => string }
export const UPGRADES: Record<UpgradeId, Upgrade> = {
  mast: { name: 'Sendemast', what: 'Mehr Haushalte empfangen dich', costs: [35_000, 55_000, 80_000], effect: l => `+${l * 8} % Zuschauer` },
  werbung: { name: 'Werbeabteilung', what: 'Neue Verträge bringen mehr Geld', costs: [40_000, 65_000, 95_000], effect: l => `+${l * 6} % je Spot` },
  strom: { name: 'Stromsparen', what: 'Der Sendebetrieb wird günstiger', costs: [30_000, 45_000, 65_000], effect: l => `-${l * 15} % Sendekosten` },
  lager: { name: 'Klimaraum', what: 'Kassetten erholen sich schneller', costs: [25_000, 40_000, 55_000], effect: l => `+${8 + l * 6} % Aktualität am Tag` },
};
export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];
const reachOf = (st: Station) => 1 + st.up.mast * 0.08, recovery = (st: Station) => RECOVERY + st.up.lager * 0.06;
/** Honorar je Spot, wenn dieser Sender jetzt unterschreibt */
export const payFor = (st: Station, o: Offer) => Math.round(o.pay * (1 + st.up.werbung * 0.06) / 500) * 500;
export const dailyCost = (s: State, st: Station) => Math.round(LEVELS[s.level].cost * (1 - st.up.strom * 0.15));
export function order(st: Station, id: UpgradeId): string | null {
  const cost = UPGRADES[id].costs[st.up[id]];
  if (cost === undefined) return 'Da geht nichts mehr, das ist die höchste Stufe.';
  if (st.build) return `Eins nach dem anderen! Erst wird „${UPGRADES[st.build].name}“ fertig.`;
  if (st.cash < cost) return `Dafür fehlen dir ${euro(cost - st.cash)}.`;
  st.cash -= cost; st.dayLog.built += cost; st.build = id; return null;
}
const invested = (st: Station) => UPGRADE_IDS.reduce((n, id) => n + UPGRADES[id].costs.slice(0, st.up[id] + (st.build === id ? 1 : 0)).reduce((a, b) => a + b, 0), 0);
/** Die Konkurrenz baut reihum aus, solange genug Reserve bleibt und es sich bis zur Wertung noch lohnt. */
export function aiBuild(s: State, me: number) {
  const st = s.stations[me]; if (s.day > lastDay(s) - 3) return;
  const next = [...UPGRADE_IDS].filter(id => st.up[id] < 3).sort((a, b) => UPGRADES[a].costs[st.up[a]] - UPGRADES[b].costs[st.up[b]])[0];
  if (next && st.cash > UPGRADES[next].costs[st.up[next]] + (growth(s) > 1 ? 15_000 : 45_000)) order(st, next);
}

// ---------- Nachrichten ----------
export interface Topic { name: string; color: string; groups: number[] }
export const TOPICS = topicsJson as Record<TopicId, Topic>;
export const REPORTS = reportsJson as [string, TopicId][];
const NEWS_HOURS = [0.95, 1.15, 1.2, 0.95, 0.9, 0.7];
export const HABIT_WINDOW = 10, HABIT_MAX = 5;
export const topicOf = (r: Report) => TOPICS[REPORTS[r.text][1]];
/** Eingegangene Meldungen, neueste zuerst */
export const ticker = (s: State) => s.wire.filter(r => r.at <= s.minute).sort((a, b) => b.at - a.at);
export const newsUsed = (s: State, st: Station) => st.desk.reduce((n, id) => n + (s.wire.find(r => r.id === id)?.len ?? 0), 0);
/** Meldungen veralten mit den Stunden, und jede Ausstrahlung halbiert sie. */
export const reportFresh = (r: Report, m: number, aired: number) => Math.max(0.2, 1 - Math.max(0, m - r.at) / 780) * 0.5 ** aired;
/** Stammpublikum in Tagen, falls um diese Uhrzeit gesendet wird */
export function habitDays(st: Station, day: number, at: number): number { const h = st.habit; return h && day - h.day <= 1 && Math.abs(h.at - at) <= HABIT_WINDOW ? Math.min(HABIT_MAX, h.streak) : 0; }
/** Attraktivität der Nachrichten: Meldungen nach Sendeminuten gewichtet, der Aufmacher zählt mehr, leere Minuten zählen nichts. */
export function newsPull(s: State, st: Station, day: number, m: number, g: number, lead: number, x: { at: number }): number {
  let score = 0.42; // für morgen: Annahme einer ordentlichen Ausgabe
  if (day === s.day) {
    const before = planOf(st, day).filter(y => y.k === 'n' && y.at < x.at && endOf(y) > s.minute).length;
    score = st.desk.reduce((n, id, i) => { const r = s.wire.find(q => q.id === id); return r ? n + r.len / NEWS_LEN * r.power / 100 * reportFresh(r, m, (st.aired[id] ?? 0) + before) * topicOf(r).groups[g] * (i ? 1 : 1.3) : n; }, 0);
  }
  return (0.06 + score * 1.6) * blend(NEWS_HOURS, m) * (1 + habitDays(st, day, x.at) * 0.08) * (0.85 + 0.5 * lead);
}
export function buyReport(s: State, st: Station, id: number): string | null {
  const r = s.wire.find(q => q.id === id && q.at <= s.minute);
  if (!r) return 'Die Meldung ist nicht mehr zu haben.';
  if (st.clips.includes(id)) return null;
  if (st.cash < r.price) return `Dafür fehlen dir ${euro(r.price - st.cash)}.`;
  st.cash -= r.price; st.dayLog.bought += r.price; st.clips.push(id); return null;
}
/** Meldung in die Sendung nehmen oder wieder herausnehmen */
export function toggleReport(s: State, st: Station, id: number): string | null {
  const x = itemAt(planOf(st, s.day), s.minute); if (st.now && x?.k === 'n') return 'Wir sind auf Sendung! Danach gern.';
  if (st.desk.includes(id)) { st.desk = st.desk.filter(q => q !== id); return null; }
  const r = s.wire.find(q => q.id === id); if (!r || !st.clips.includes(id)) return 'Die Meldung musst du erst kaufen.';
  const free = NEWS_LEN - newsUsed(s, st); if (r.len > free) return free ? `Zu lang: Es ${free === 1 ? 'ist nur noch 1 Minute' : `sind nur noch ${free} Minuten`} frei.` : 'Die 15 Minuten sind schon voll.';
  st.desk.push(id); return null;
}
function fillWire(s: State) {
  const r = dice(s, 'ticker', s.day), round = Math.floor((s.day - 1) * 12 / REPORTS.length), order = shuffled(REPORTS.length, dice(s, 'meldungen', round));
  s.wire = [720, 720, 720, 790, 860, 930, 1000, 1060, 1110, 1170, 1240, 1310].map((t, i) => {
    const power = 35 + Math.floor(r() * 61), late = Math.floor(r() * 9) * 5, len = 3 + Math.floor(r() * 6);
    return { id: s.day * 100 + i, text: order[((s.day - 1) * 12 + i) % REPORTS.length], at: t === 720 ? t : t + late, power, len, price: Math.round(1 + (power / 100) ** 2 * 4) * 1000 };
  });
}
/** Die Konkurrenz füllt ihre 15 Minuten mit den stärksten Meldungen pro Minute Sendezeit. */
function aiNews(s: State, me: number, noise: number) {
  const st = s.stations[me], score = new Map(ticker(s).map(r => [r, r.power * reportFresh(r, 1185, 0) * (1 - noise / 2 + dice(s, 'redaktion', slotOf(st), s.day, r.id)() * noise)]));
  for (const r of [...score.keys()].sort((a, b) => score.get(b)! - score.get(a)!)) if (r.len <= NEWS_LEN - newsUsed(s, st) && st.cash > 40_000 && !buyReport(s, st, r.id)) toggleReport(s, st, r.id);
}

/** Anziehungskraft eines Senders im aktuellen 5-Minuten-Takt. Spots verlieren Zuschauer, mehrere am Stück immer mehr. */
function pull(plan: Item[], air: Air | null, m: number, worth: (x: Item, g: number, lead: number) => number, jit: () => number): { attr: number[]; air: Air } {
  const a: Air = air ?? { shares: [], lead: GROUPS.map(() => 0.3), base: GROUPS.map(() => 0.02), at: -1, ads: 0, jit: 1 }, x = itemAt(plan, m);
  if (!x) { a.at = -1; a.ads = 0; a.base = GROUPS.map(() => 0.02); return { attr: a.base, air: a }; }
  const isNew = a.at !== x.at; a.at = x.at;
  if (x.k === 'w') { if (isNew) a.ads++; const f = [0.8, 0.5, 0.25][Math.min(2, a.ads - 1)]; return { attr: a.base.map(b => b * f), air: a }; }
  if (isNew) { a.ads = 0; a.jit = jit(); if (a.shares.length) a.lead = [...a.shares]; }
  a.base = GROUPS.map((_, g) => worth(x, g, a.lead[g]) * a.jit);
  return { attr: a.base, air: a };
}
/** Marktanteil = eigene Attraktivität / (alle Sender + „Fernseher aus“). Zuschauer wechseln träge: Wer früher anfängt, hat sie schon. */
function settle(s: State, air: Air, mine: number[], others: number[][], m: number, reach: number): Rating {
  const goal = mine.map((x, g) => x ** 1.4 / (x ** 1.4 + others.reduce((n, o) => n + o[g] ** 1.4, 0) + OFF));
  air.shares = air.shares.length ? air.shares.map((x, g) => x + (goal[g] - x) * INERTIA) : goal;
  const groups = air.shares.map((x, g) => x * awake(s, g, m) * reach);
  return { shares: [...air.shares], groups, viewers: groups.reduce((a, b) => a + b, 0) };
}
/** Abnutzung je Ausstrahlung: neue Folgen kosten wenig, Einzelfilme und das Staffelende die Hälfte */
const wear = (eps: number, ep: number) => (ep >= eps - 1 ? AIR_LOSS : 0.93);
const NEW = { fresh: 1, ep: 0, fans: 0, last: 0 };
/**
 * Was zu einem Termin läuft, alle früher geplanten Ausstrahlungen mitgerechnet. Einzelfilme nutzen sich bei jeder Sendung stark ab,
 * Serien nur wenig, solange noch neue Folgen kommen. Mehrere Folgen am selben Tag ermüden etwas, Fans und Finale ziehen zusätzlich.
 */
export function airing(s: State, st: Station, prog: number, day: number, at: number): Airing {
  const own = st.library.find(o => o.id === prog), { eps } = PROGRAMMES[prog]; if (!own) return { fresh: 0, ep: 0, boost: 1 };
  let { fresh, ep } = own, today = 0;
  for (let d = s.day; d <= day; d++) {
    today = 0; if (d > s.day) fresh = Math.min(1, fresh + recovery(st));
    for (const x of planOf(st, d)) if (x.k === 'p' && x.id === prog && (d < day || x.at < at)) {
      today++; if (d === s.day && x.ep !== undefined && endOf(x) <= s.minute) continue; // schon verbucht
      fresh *= wear(eps, ep); if (++ep >= eps) ep = 0;
    }
  }
  if (eps > 1) fresh *= 0.72 ** today;
  return { fresh, ep, boost: eps > 1 ? (1 + 0.3 * own.fans) * (ep === eps - 1 ? 1.15 : 1) : 1 };
}
/** Bucht eine gelaufene Sendung: nächste Folge, neue Fans, Abnutzung nach dem Ende der Staffel */
function aired(s: State, o: Owned) {
  const { eps } = PROGRAMMES[o.id];
  if (eps > 1 && o.last !== s.day) { o.fans += (1 - o.fans) * (!o.last || s.day - o.last <= 2 ? 0.3 : 0.15); o.last = s.day; }
  o.fresh *= wear(eps, o.ep); if (++o.ep >= eps) o.ep = 0;
}
/** Prognose je Programmpunkt gegen eine durchschnittliche Konkurrenz: der echte Gegner kann besser oder schlechter sein. */
export function forecast(s: State, st: Station, day: number): Map<Item, Rating> {
  const plan = planOf(st, day), out = new Map<Item, Rating>(), fr = new Map(plan.map(x => [x, x.k === 'p' ? airing(s, st, x.id, day, x.at) : null]));
  let air: Air | null = null; const typical = s.stations.slice(1).map(() => GROUPS.map(() => TYPICAL_RIVAL)), end = Math.max(OPEN, ...plan.map(endOf));
  for (let m = OPEN; m < end; m += STEP) {
    const p = pull(plan, air, m, (x, g, l) => (x.k === 'n' ? newsPull(s, st, day, m, g, l, x) : attraction(s, x.id, fr.get(x)!.fresh, m, g, l) * fr.get(x)!.boost), () => 1); air = p.air; const r = settle(s, air, p.attr, typical, m, reachOf(st)), x = itemAt(plan, m);
    if (!x) continue; const o = out.get(x), w = STEP / dur(x);
    if (o) { o.viewers += r.viewers * w; o.groups = o.groups.map((v, g) => v + r.groups[g] * w); } else out.set(x, { shares: r.shares, viewers: r.viewers * w, groups: r.groups.map(v => v * w) });
  }
  return out;
}
/** Startzeit mit den meisten erwarteten Zuschauern: Genre, Länge, Zielgruppen und Publikumsgröße deiner Stadt zusammen */
export function bestStart(s: State, prog: number): number {
  const p = PROGRAMMES[prog], rivals = (s.stations.length - 1) * TYPICAL_RIVAL ** 1.4; let best = OPEN, top = -1;
  for (let at = OPEN; at <= 1410; at += 15) { let v = 0; for (let m = at; m < at + p.len; m += STEP) for (let g = 0; g < 4; g++) { const a = attraction(s, prog, 1, m, g, 0.3) ** 1.4; v += a / (a + rivals + OFF) * awake(s, g, m); } v /= p.len; if (v > top + 0.5) { top = v; best = at; } }
  return best;
}
export const reached = (c: Offer, r: Rating) => (c.group < 0 ? r.viewers : r.groups[c.group]);
/** Wie sicher ein geplanter Spot seine Mindestquote schafft: sicher erst ab 15 % Luft, denn die Prognose kennt den echten Gegner nicht. */
export const spotOdds = (c: Offer, r: Rating): 'sicher' | 'knapp' | 'zu wenig' => { const v = reached(c, r); return v >= c.min * 1.15 ? 'sicher' : v >= c.min ? 'knapp' : 'zu wenig'; };

// ---------- Programmplanung ----------
export const locked = (s: State, day: number, x: Item) => day < s.day || (day === s.day && x.at <= s.minute);
/** Frühester noch möglicher Beginn */
export const earliest = (s: State, day: number) => (day > s.day || s.minute < OPEN ? OPEN : (Math.floor(s.minute / STEP) + 1) * STEP);
export function remove(s: State, st: Station, day: number, x: Item): boolean {
  if (locked(s, day, x)) return false;
  st.plan[day] = planOf(st, day).filter(o => o !== x); return true;
}
export function plannedSpots(s: State, st: Station, contract: number): number {
  return Object.entries(st.plan).reduce((n, [d, plan]) => n + (+d < s.day ? 0 : plan.filter(x => x.k === 'w' && x.id === contract && x.paid === undefined).length), 0);
}
/**
 * Setzt einen Programmpunkt auf eine beliebige 5-Minuten-Marke. Liegt dort schon etwas, rastet er an dessen Anfang
 * oder Ende ein und schiebt alles Folgende nach hinten. Liefert eine Fehlermeldung oder null.
 */
export function place(s: State, st: Station, day: number, k: Kind, id: number, want: number, out: { item?: Item } = {}): string | null {
  if (k === 'p' && !st.library.some(o => o.id === id)) return 'Dieser Titel gehört dir nicht.';
  if (k === 'w') {
    const c = st.contracts.find(o => o.id === id);
    if (!c) return 'Diesen Vertrag gibt es nicht mehr.';
    if (day > c.due) return `Der Vertrag mit ${c.brand} endet schon an Tag ${c.due}.`;
    if (plannedSpots(s, st, id) >= c.left) return `Für ${c.brand} sind schon alle offenen Spots eingeplant.`;
  }
  const first = earliest(s, day); let at = Math.round(want / STEP) * STEP;
  if (at < first) at = first;
  const old = planOf(st, day), plan = old.map(x => ({ ...x })), hit = itemAt(plan, at);
  if (hit && hit.at < at) at = locked(s, day, hit) || at - hit.at >= dur(hit) / 2 ? endOf(hit) : hit.at;
  if (at > LAST_START) return 'Der letzte Programmpunkt muss spätestens um 23:55 beginnen.';
  let free = at + dur({ k, id });
  for (const x of plan) if (x.at >= at && !locked(s, day, x)) {
    if (x.at >= free) break;
    x.at = free; free = endOf(x);
    if (x.at > LAST_START) return 'Das passt nicht: Ein späterer Programmpunkt würde erst nach 23:55 beginnen.';
  }
  plan.push(out.item = { k, id, at }); plan.sort((a, b) => a.at - b.at); st.plan[day] = plan;
  return null;
}
/** Was wäre, wenn? Plant probeweise ein und liefert die wirkliche Beginnzeit mit Prognose, danach steht der alte Plan wieder da. */
export function preview(s: State, st: Station, day: number, k: Kind, id: number, want: number): { at: number; r: Rating } | null {
  const old = planOf(st, day), out: { item?: Item } = {}; if (place(s, st, day, k, id, want, out)) return null;
  const r = forecast(s, st, day).get(out.item!); st.plan[day] = old; return r ? { at: out.item!.at, r } : null;
}
/** Verschiebt einen Programmpunkt um Minuten; Folgendes rückt bei Bedarf nach hinten. */
export function shift(s: State, st: Station, day: number, x: Item, by: number): string | null {
  if (locked(s, day, x)) return 'Das läuft schon oder ist vorbei.';
  const old = planOf(st, day), at = x.at + by, before = old[old.indexOf(x) - 1];
  if (at < earliest(s, day) || (before && endOf(before) > at)) return 'Davor ist kein Platz.';
  remove(s, st, day, x); const err = place(s, st, day, x.k, x.id, at); if (err) st.plan[day] = old;
  return err;
}

// ---------- Handel ----------
export function buy(s: State, st: Station, prog: number): string | null {
  const p = PROGRAMMES[prog], i = s.market.indexOf(prog);
  if (i < 0) return 'Den Titel hat dir jemand weggeschnappt.';
  if (st.cash < p.price) return `Dafür fehlen dir ${euro(p.price - st.cash)}.`;
  s.market.splice(i, 1); st.cash -= p.price; st.dayLog.bought += p.price; st.library.push({ id: prog, ...NEW });
  return null;
}
export const resale = (o: Owned) => Math.round(PROGRAMMES[o.id].price * 0.5 * (0.4 + 0.6 * o.fresh * (1 - 0.5 * o.ep / PROGRAMMES[o.id].eps)) / 1000) * 1000;
/** Senderwert: Kontostand, Wiederverkaufswert der Kassetten und die Hälfte aller Ausbaukosten. Danach wird am Ende gewertet. */
export const worth = (st: Station) => st.cash + invested(st) / 2 + st.library.reduce((n, o) => n + resale(o), 0);
export function sell(s: State, st: Station, prog: number): string | null {
  const o = st.library.find(q => q.id === prog);
  if (!o) return 'Dieser Titel gehört dir nicht.';
  const on = itemAt(planOf(st, s.day), s.minute); if (on?.k === 'p' && on.id === prog) return 'Der Titel läuft gerade.';
  for (const d of Object.keys(st.plan)) st.plan[+d] = st.plan[+d].filter(x => x.k !== 'p' || x.id !== prog || locked(s, +d, x));
  st.library = st.library.filter(q => q !== o); const v = resale(o); st.cash += v; st.dayLog.bought -= v;
  return null;
}
export function sign(s: State, st: Station, offer: number): string | null {
  const o = s.offers.find(q => q.id === offer);
  if (!o) return 'Der Werbekunde hat schon woanders unterschrieben.';
  if (st.contracts.length >= MAX_CONTRACTS) return `Mehr als ${MAX_CONTRACTS} Verträge gleichzeitig schafft deine Werbeabteilung nicht.`;
  s.offers = s.offers.filter(q => q !== o); s.signed.push(o.id); st.contracts.push({ ...o, pay: payFor(st, o), left: o.spots, due: s.day + o.days - 1 });
  return null;
}

/** Mit mehr Sendern verteilt sich das Publikum, also verlangen Werbekunden weniger Zuschauer. */
const crowding = (s: State) => (s.stations.length > 2 ? 0.75 : 1);
// ---------- Markt ----------
/** Filmbörse: eine feste Lieferreihenfolge je Startcode. Jeden Tag rückt das Regal fünf Titel weiter, Verkauftes wird übersprungen. */
function fillMarket(s: State) {
  const own = new Set(s.stations.flatMap(st => st.library.map(o => o.id))), order = shuffled(PROGRAMMES.length, dice(s, 'lieferung'));
  s.market = order.map((_, i) => order[(i + (s.day - 1) * DAILY_NEW) % order.length]).filter(id => !own.has(id)).slice(0, 8);
}
/** Werbekunde Nummer n: für einen Startcode immer derselbe */
function makeOffer(s: State, n: number): Offer {
  const list = advertisersJson as [string, number][], r = dice(s, 'werbung', n), [brand, group] = list[shuffled(list.length, dice(s, 'kunden', Math.floor(n / list.length)))[n % list.length]];
  const level = n % 3 === 0 ? 0.2 + r() * 0.25 : 0.4 + r() * 0.6, top = (group < 0 ? 330 : [62, 110, 130, 115][group]) * crowding(s);
  const more = 1 + Math.min(0.3, Math.max(0, Math.floor(n / DAILY_NEW) - 12) * 0.015); // anspruchsvoller und spendabler, je später der Kunde kommt
  const min = Math.round(top * level * more / 5) * 5, spots = 2 + Math.floor(r() * 3), pay = Math.round((7 + 38 * level ** 1.3) * (group < 0 ? 1 : 1.12) * (0.88 + r() * 0.24) * more) * 1000;
  return { id: OFFER_ID + n, brand, group, min, spots, days: Math.ceil(spots / 2) + 1 + Math.floor(r() * 2), pay, penalty: Math.round(pay * 0.4 / 1000) * 1000 };
}
const OFFER_ID = 10_000, DAILY_NEW = 5;
function fillOffers(s: State) {
  s.offers = []; for (let n = (s.day - 1) * DAILY_NEW; s.offers.length < 7; n++) if (!s.signed.includes(OFFER_ID + n)) s.offers.push(makeOffer(s, n));
}

// ---------- Gegner ----------
/** In langen Partien wachsen die Gegner mit, denn Prämien und Auszeichnungen bekommst nur du. Zwei Gegner teilen sich das Wachstum. */
export const growth = (s: State) => 1 + Math.min(30, Math.max(0, s.day - 10)) * LEVELS[s.level].grow * (s.stations.length > 2 ? 0.55 : 1);
/** Schreibt den Abend ins Notizbuch der Konkurrenz. Der Plan für heute oder morgen steht dort nie. */
function note(s: State) {
  const main = planOf(s.stations[0], s.day).filter(x => x.k === 'p' && x.n && x.at >= 1155 && x.at <= 1290).sort((a, b) => average(b) - average(a))[0];
  s.diary = [...s.diary, { day: s.day, pulls: s.pulls, genre: main ? PROGRAMMES[main.id].genre : null, at: main?.at ?? 0 }].slice(-4); s.pulls = [];
}
/** Hast du mehrere Abende in Folge zur besten Zeit dasselbe Genre gezeigt, stellt sich Gegner me darauf ein. */
export function reaction(s: State, me: number): Reaction | null {
  const n = LEVELS[s.level].react, last = s.diary.slice(-n), genre = last[0]?.genre;
  if (last.length < n || !genre || last.some(d => d.genre !== genre)) return null;
  const pull = (g: number) => last.reduce((v, d) => v + [3, 4, 5, 6].reduce((w, i) => w + (d.pulls[i]?.[g] ?? 0), 0) / 4, 0) / n, weak = GROUPS.map((_, g) => awake(s, g, 1230) / (pull(g) + 0.4));
  return { kind: slotOf(s.stations[me]) === 1 ? 'weich' : 'angriff', genre, group: weak.indexOf(Math.max(...weak)), at: Math.min(...last.map(d => d.at)) };
}
/** Vorliebe durch die Reaktion, gilt für Einkauf und Hauptsendezeit */
const taste = (s: State, r: Reaction | null, g: GenreId) => (!r ? 1 : r.kind === 'angriff' ? (g === r.genre ? 1.45 : 1) : (g === r.genre ? 0.7 : 0.75 + 0.35 * cityOf(s).likes[g][r.group]));
/** Erwartete Anziehungskraft deines Senders um diese Zeit, gelernt aus den letzten Abenden */
function expected(s: State, m: number, g: number): number {
  const seen = s.diary.map(d => d.pulls[Math.min(11, Math.max(0, Math.floor((m - OPEN) / 30)))]?.[g]).filter((v): v is number => v !== undefined), w = LEVELS[s.level].learn * Math.min(1, seen.length / 3);
  return seen.length ? TYPICAL_RIVAL * (1 - w) + w * seen.reduce((a, b) => a + b, 0) / seen.length : TYPICAL_RIVAL;
}
/** Welchen Titel ein Sender als Nächstes kaufen würde (auch Futter für Kantinengerüchte). */
export function aiWant(s: State, me: number): number | undefined {
  const st = s.stations[me];
  if (st.library.length >= (s.stations.length > 2 ? 11 : 14)) return undefined;
  const re = me ? reaction(s, me) : null, worth = (id: number) => taste(s, re, PROGRAMMES[id].genre) * PROGRAMMES[id].quality * (st.library.some(o => PROGRAMMES[o.id].genre === PROGRAMMES[id].genre) ? 0.9 : 1.1) * (RIVALS[slotOf(st) - 1]?.fav.includes(PROGRAMMES[id].genre) ? 1.2 : 1) * (1 + Math.min(12, PROGRAMMES[id].eps - 1) * 0.015);
  return s.market.filter(id => PROGRAMMES[id].price < st.cash - 90_000).sort((a, b) => worth(b) - worth(a))[0];
}
export function aiShop(s: State, me: number) {
  const st = s.stations[me];
  // Volles Regal: Abgenutztes und Schwaches geht zurück an die Filmbörse, wichtig in langen Partien
  if (st.library.length >= 11) { const o = [...st.library].sort((a, b) => PROGRAMMES[a.id].quality * a.fresh - PROGRAMMES[b.id].quality * b.fresh)[0]; if (PROGRAMMES[o.id].quality * o.fresh < 24) sell(s, st, o.id); }
  for (let n = me ? LEVELS[s.level].buys : 1; n > 0; n--) {
  const best = aiWant(s, me);
  if (best !== undefined && buy(s, st, best) === null)
    say(s, `${st.name} kauft „${PROGRAMMES[best].title}“.`);
  }
}
/** Was ein Gegner heute Abend je Zielgruppe und insgesamt (letzter Wert) erreichen dürfte: Er plant den Abend probeweise und rechnet mit einer mittleren Sendung. */
function expects(s: State, me: number): number[] {
  const c = structuredClone(s), st = c.stations[me]; st.contracts = []; st.plan[c.day] = []; aiPlan(c, me, c.day);
  const shows = [...forecast(c, st, c.day)].filter(([x]) => x.k !== 'w').map(([, r]) => [...r.groups, r.viewers]);
  return [0, 1, 2, 3, 4].map(g => shows.map(v => v[g]).sort((a, b) => b - a)[Math.min(shows.length - 1, g < 4 ? 1 : 2)] * 0.85);
}
/** Verträge aussuchen: das bestbezahlte zuerst, was zur eigenen Quote passt. Gegner lassen am Brett immer drei Angebote hängen. */
export function aiSign(s: State, me: number) {
  const st = s.stations[me], crowd = crowding(s), caps = me ? expects(s, me) : [31, 62, 80, 75, 200].map(v => v * crowd);
  const ok = s.offers.filter(o => o.min <= caps[o.group < 0 ? 4 : o.group]).sort((a, b) => b.pay - a.pay);
  for (const o of ok) {
    if (me && s.offers.length <= 3) return;
    if (st.contracts.reduce((n, c) => n + c.left, 0) + o.spots > 12) continue;
    if (st.contracts.length < (me ? LEVELS[s.level].deals : 3)) sign(s, st, o.id);
  }
}
/** Füllt den Abend lückenlos: die zwei stärksten Titel ab etwa 20 Uhr, nach jeder Sendung bis zu zwei Spots. */
export function aiPlan(s: State, me: number, day: number) {
  const st = s.stations[me], { noise, spots } = me ? LEVELS[s.level] : LEVELS[1];
  const re = me ? reaction(s, me) : null, prime = re?.kind === 'angriff' ? Math.max(1140, re.at - 10) : 1185;
  const others = (m: number, g: number) => (me ? expected(s, m, g) ** 1.4 + (s.stations.length - 2) * TYPICAL_RIVAL ** 1.4 : (s.stations.length - 1) * TYPICAL_RIVAL ** 1.4);
  const value = (o: Owned, m: number, now = airing(s, st, o.id, day, m)) => GROUPS.reduce((n, _, g) => { const a = (attraction(s, o.id, now.fresh, m + PROGRAMMES[o.id].len / 2, g, 0.3) * now.boost) ** 1.4; return n + a / (a + others(m, g) + OFF) * awake(s, g, m); }, 0) * (m >= 1140 && m <= 1320 ? taste(s, re, PROGRAMMES[o.id].genre) : 1);
  const stars = [...st.library].sort((a, b) => value(b, 1200) - value(a, 1200)).slice(0, 2).map(o => o.id);
  let m = Math.max(earliest(s, day), ...planOf(st, day).map(endOf)), news = planOf(st, day).some(x => x.k === 'n');
  if (!news && day === s.day) aiNews(s, me, noise);
  while (m <= LAST_START) {
    if (!news && m >= (re?.kind === 'angriff' ? prime - 20 : 1140) && st.desk.length) { news = true; if (place(s, st, day, 'n', 0, m)) return; m += NEWS_LEN; continue; }
    const pool = st.library.filter(o => m >= prime - 5 || !stars.includes(o.id)), score = new Map(pool.map(o => [o, value(o, m) * (re?.kind === 'angriff' && m < prime - 5 && m + PROGRAMMES[o.id].len > prime + 5 ? 0.35 : 1) * (1 - noise / 2 + dice(s, 'planung', slotOf(st), day, m, o.id)() * noise)]));
    const best = pool.sort((a, b) => score.get(b)! - score.get(a)!)[0];
    if (!best || place(s, st, day, 'p', best.id, m)) return;
    const x = planOf(st, day)[planOf(st, day).length - 1], r = forecast(s, st, day).get(x)!; m = endOf(x);
    let f = 0.86, left = spots;
    for (const c of [...st.contracts].sort((a, b) => b.pay - a.pay)) if (left > 0 && m <= LAST_START && reached(c, r) * f >= c.min && !place(s, st, day, 'w', c.id, m)) { m += SPOT; f -= 0.16; left--; }
  }
}
/** Erledigt die nächste Besorgung des Konkurrenten r (0 oder 1). */
export function runErrand(s: State, r: number) { const e = ERRANDS[s.errands[r]++]; if (e?.what === 'shop') aiShop(s, r + 1); else if (e) aiSign(s, r + 1); }

/**
 * Sieben Startkassetten aus dem Startcode. Vorn steht ein guter Film für 20 Uhr, dazu kommen eine starke Serie und fünf mittlere Titel.
 * Gezogen wird, bis Wert, Sendezeit und Qualität nah an der Vorgabe liegen, damit jeder Code gleich gute Chancen bietet.
 */
function starters(seed: number, slot: number, goal: Start, used: Set<number>, fav: GenreId[] = []): number[] {
  const r = dice({ seed }, 'startkassetten', slot), free = PROGRAMMES.filter(p => !used.has(p.id)), film = (p: Programme) => p.eps === 1, good = (p: Programme) => p.quality >= 64 && p.quality <= 77;
  const stars = free.filter(p => film(p) && good(p) && p.len >= 80 && (fav.length ? fav.includes(p.genre) : GENRES[p.genre].hours[2] >= 0.8)), hits = free.filter(p => !film(p) && good(p)), rest = free.filter(p => p.quality >= 33 && p.quality <= 62);
  const one = (list: Programme[]) => list[Math.floor(r() * list.length)]; let best: Programme[] = [], miss = Infinity;
  for (let n = 0; n < 4000 && miss > 1; n++) {
    const set = [one(stars), one(hits)]; for (let k = 0; set.length < 7 && k < 40; k++) { const p = one(rest); if (!set.some(q => q.genre === p.genre)) set.push(p); }
    if (set.length < 7 || new Set(set.map(p => p.genre)).size < 7) continue; const series = set.filter(p => !film(p)).length; if (series < 4 || series > 6 || fav.some(g => !set.some(p => p.genre === g))) continue;
    const off = (v: number, want: number, ok: number) => Math.abs(v - want) / ok, sum = (f: (p: Programme) => number) => set.reduce((a, p) => a + f(p), 0);
    const m = Math.max(off(sum(p => p.price) / 1000, goal.price, 25), off(sum(p => p.len), goal.minutes, 30), off(sum(p => p.quality) / 7, goal.quality, 2.5)); if (m < miss) { miss = m; best = set; }
  }
  best.forEach(p => used.add(p.id)); return best.map(p => p.id);
}
// ---------- Ablauf ----------
export function newGame(seed: number, level = 1, rivals: number[] = [0], days = 10, name = 'Kanal Kurbel'): State {
  const used = new Set<number>(), mk = (slot: number, n: string, cash: number, tapes: number[]): Station => ({
    slot, name: n, cash, library: tapes.map(id => ({ id, ...NEW })), contracts: [], plan: {}, clips: [], desk: [], aired: {}, habit: null, up: { mast: 0, werbung: 0, strom: 0, lager: 0 }, build: null, air: null, now: null, dayLog: emptyLog(),
  });
  const s: State = {
    v: FORMAT, log: [], trend: [], papers: [], diary: [], pulls: [], days, goal: null as unknown as Goal, stats: newStats(), awards: [], level, seed, day: 1, minute: DAY_START, market: [], offers: [], signed: [], curve: [], errands: rivals.map(() => 0), wire: [], house: null, news: [], phase: 'run',
    stations: [
      mk(0, name, LEVELS[level].cash, starters(seed, 0, MY_START, used)),
      ...rivals.map(i => mk(i + 1, RIVALS[i].name, LEVELS[level].rival, starters(seed, i + 1, RIVALS[i].start, used, RIVALS[i].fav))),
    ],
  };
  fillMarket(s); fillOffers(s); fillWire(s); s.goal = makeGoal(s);
  place(s, s.stations[0], 1, 'p', s.stations[0].library[0].id, 1200);
  say(s, 'Willkommen im Sender! Um 18 Uhr geht es auf Sendung.');
  return s;
}
/** Alles, was im 5-Minuten-Takt m passiert: erst endet der vorige Takt, dann beginnt der neue. */
function onAir(s: State, m: number) {
  s.stations.forEach((st, i) => {
    for (const x of planOf(st, s.day)) if (endOf(x) === m) {
      if (x.k === 'p') { const o = st.library.find(q => q.id === x.id); if (o) { if (i === 0 && PROGRAMMES[o.id].eps > 1 && o.ep === PROGRAMMES[o.id].eps - 1) s.stats.season = true; aired(s, o); o.seen = { day: s.day, at: x.at, viewers: Math.round(average(x)) }; } continue; }
      if (x.k === 'n') {
        if (i === 0 && newsUsed(s, st) === NEWS_LEN) s.stats.full = true;
        for (const id of st.desk) st.aired[id] = (st.aired[id] ?? 0) + 1;
        if (st.habit?.day !== s.day) st.habit = { at: x.at, day: s.day, streak: habitDays(st, s.day, x.at) + 1 };
        continue;
      }
      const c = st.contracts.find(q => q.id === x.id); if (!c) continue;
      const ok = reached(c, st.now!) >= c.min; x.brand = c.brand; x.paid = ok ? c.pay : 0;
      if (ok) { c.left--; st.cash += c.pay; st.dayLog.ads += c.pay; if (i === 0) s.stats.spots++; }
      if (i === 0) say(s, ok ? `${c.brand} zahlt ${euro(c.pay)}.` : `Zu wenig Zuschauer: ${c.brand} zahlt nicht.`);
      if (c.left <= 0) { st.contracts = st.contracts.filter(q => q !== c); if (i === 0) say(s, `Vertrag mit ${c.brand} erfüllt.`); }
    }
  });
  const live = s.stations.map(st => { const x = itemAt(planOf(st, s.day), m); if (x?.k !== 'p') return null; const a = airing(s, st, x.id, s.day, x.at); x.ep = a.ep; return a; });
  const on = s.stations.map((st, i) => pull(planOf(st, s.day), st.air, m, (x, g, l) => (x.k === 'n' ? newsPull(s, st, s.day, m, g, l, x) : attraction(s, x.id, live[i]!.fresh, m, g, l) * live[i]!.boost), () => 0.94 + dice(s, 'sendung', slotOf(st), s.day, m, itemAt(planOf(st, s.day), m)?.id ?? 0)() * 0.12));
  if ((m - OPEN) % 30 === 0 && m < 1440) s.pulls.push(on[0].attr.map(v => Math.round(v * 1000) / 1000));
  s.stations.forEach((st, i) => {
    st.air = on[i].air; st.now = settle(s, st.air, on[i].attr, on.filter((_, j) => j !== i).map(o => o.attr), m, reachOf(st));
    const x = itemAt(planOf(st, s.day), m); if (x) { x.sum = (x.sum ?? 0) + st.now.viewers; x.n = (x.n ?? 0) + 1; }
  });
  s.stations[0].now!.groups.forEach((v, g) => { s.stats.peak[g] = Math.max(s.stats.peak[g], v); }); s.stats.best = Math.max(s.stats.best, s.stations[0].now!.viewers);
  s.curve.push([m, ...s.stations.map(st => Math.round(st.now!.viewers))]);
}
const onAirAfter = (s: State, i: number, m: number) => planOf(s.stations[i], s.day).some(x => endOf(x) > m);
/** Was ein Sender bis Minute m gezeigt hat; Künftiges bleibt geheim. */
export const shownBy = (s: State, st: Station, m: number): Shown[] => planOf(st, s.day).filter(x => x.at <= m && x.n).map(x => ({ title: x.k === 'w' ? x.brand ?? st.contracts.find(c => c.id === x.id)?.brand ?? 'Werbung' : titleOf(st, x), what: x.k === 'w' ? 'spot' : x.k === 'n' ? 'news' : PROGRAMMES[x.id].genre, at: x.at, end: endOf(x), v: Math.round(average(x)) }));
function archive(s: State) {
  s.log = [...s.log, { day: s.day, curve: s.curve, shows: s.stations.map(st => shownBy(s, st, Infinity)) }].slice(-7);
  s.trend = [...s.trend, { day: s.day, avg: s.stations.map((_, i) => Math.round(mean(s, i))) }];
}
function endDay(s: State) {
  s.stations.forEach((st, i) => {
    if (i) st.cash += LEVELS[s.level].sponsor * (s.stations.length > 2 ? 1.5 : 1) * growth(s);
    const cost = dailyCost(s, st); st.cash -= cost; st.dayLog.costs += cost; st.now = null; st.air = null;
    for (const c of st.contracts.filter(o => o.due <= s.day)) {
      const fine = c.left * c.penalty; st.cash -= fine; st.dayLog.penalties += fine;
      if (i === 0) say(s, `Vertrag mit ${c.brand} geplatzt: ${euro(fine)} Strafe.`);
    }
    st.contracts = st.contracts.filter(o => o.due > s.day);
  });
  archive(s); checkAwards(s); note(s); const own = planOf(s.stations[0], s.day); s.last = { failed: own.filter(x => x.paid === 0).length, paid: own.filter(x => x.paid).length, win: s.stats.wins > 0 };
  s.phase = s.day >= lastDay(s) || s.stations[0].cash < BANKRUPT ? 'over' : 'report';
}
export function nextDay(s: State) {
  if (s.phase !== 'report') return;
  s.phase = 'run'; s.day++; s.minute = DAY_START; s.curve = []; s.errands = s.errands.map(() => 0); let built = '';
  for (const st of s.stations) {
    if (st.build) { st.up[st.build]++; if (st === s.stations[0]) built = UPGRADES[st.build].name; st.build = null; }
    st.dayLog = emptyLog(); st.clips = []; st.desk = []; st.aired = {}; st.library.forEach(o => { o.fresh = Math.min(1, o.fresh + recovery(st)); if (o.last && s.day - o.last > 2) o.fans *= 0.6; });
    for (const d of Object.keys(st.plan)) if (+d < s.day) delete st.plan[+d]; else st.plan[+d] = st.plan[+d].filter(x => x.k !== 'w' || st.contracts.some(c => c.id === x.id));
  }
  fillMarket(s); fillOffers(s); fillWire(s); s.house = null; s.goal = makeGoal(s); s.stats.peak = [0, 0, 0, 0]; s.stats.full = false;
  say(s, `Tag ${s.day}: neue Filme und Werbekunden sind da.`);
  if (s.day === 11 && LEVELS[s.level].grow) say(s, 'Die Konkurrenz ist gut im Geschäft und schnappt sich auch große Werbekunden.');
  if (built) say(s, `Fertig ausgebaut: ${built}!`);
}
/** Eine Spielminute weiter; true, wenn sich Sichtbares geändert hat. Mit walked erledigt die Hausansicht die Besorgungen. */
export function tick(s: State, walked = false): boolean {
  if (s.phase !== 'run') return false;
  const m = ++s.minute; let ch = false;
  s.errands.forEach((n, r) => { if (!walked && n < ERRANDS.length && m >= ERRANDS[n].at + delay(s, r)) { runErrand(s, r); ch = true; } });
  for (const r of s.wire) if (r.at === m) { say(s, `Neue Meldung: ${REPORTS[r.text][0]}.`); ch = true; }
  if (m === 17 * 60 + 50) s.errands.forEach((_, r) => { aiPlan(s, r + 1, s.day); aiBuild(s, r + 1); });
  if (m < OPEN || m % STEP) return ch;
  onAir(s, m); checkGoal(s, false);
  // Sendeschluss: ab 23:55 kann nichts mehr beginnen; Schluss ist, wenn der eigene letzte Programmpunkt zu Ende ist.
  if (m > LAST_START - 1 && !onAirAfter(s, 0, m)) {
    const shown = s.curve.length; for (let q = m + STEP; s.errands.some((_, r) => onAirAfter(s, r + 1, q - STEP)); q += STEP) onAir(s, q);
    s.curve.length = shown; checkGoal(s, true); endDay(s);
  }
  return true;
}
