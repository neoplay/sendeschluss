// Saved game in the browser: load, check, store. A save that does not fit must never keep the game from starting.
import * as S from './sim';
import { paperOf, rumours } from './texts';

const KEY = 'sendeschluss', ASIDE = 'sendeschluss-alt';
const FORMAT_1: Record<string, string> = {
  krimi: 'crime', komoedie: 'comedy', abenteuer: 'adventure', doku: 'documentary', kinder: 'kids', romanze: 'romance', grusel: 'horror', werbung: 'ads', strom: 'power', lager: 'storage',
  titel: 'title', schnitt: 'average', sieg: 'win', gruppe: 'group', nachrichten: 'news', mischung: 'mix', luecke: 'gapless', offen: 'open', geschafft: 'done', verfehlt: 'missed',
  quote: 'rating', stamm: 'regulars', staffel: 'season', ausbau: 'upgrade', serie: 'streak', ziele: 'goals',
};
/**
 * Migration steps: STEPS[0] turns format 1 into format 2 and so on, S.FORMAT counts along.
 * Only needed when the structure of State changes so that old saves no longer fit. Saves without a number are format 1.
 */
const STEPS: ((o: any) => void)[] = [
  o => { // format 1 used German names for genres, upgrades, goals and awards
    const en = (k: any) => (Object.hasOwn(FORMAT_1, k) ? FORMAT_1[k] : k);
    for (const e of o.log) for (const list of e.shows) for (const x of list) x.what = en(x.what);
    for (const p of o.papers) if (p.best) p.best.what = en(p.best.what);
    for (const d of o.diary) d.genre = en(d.genre);
    for (const st of o.stations) { st.up = Object.fromEntries(Object.entries(st.up).map(([k, v]) => [en(k), v])); st.build = en(st.build); }
    o.goal.kind = en(o.goal.kind); o.goal.state = en(o.goal.state); o.awards = o.awards.map(en);
  },
];

/** Brings a save to the current format and plays a whole day on a copy. Returns null if that fails. */
export function check(raw: unknown): S.State | null {
  try {
    const o = structuredClone(raw) as any; if (!Array.isArray(o.stations) || o.stations.length < 2) return null;
    for (o.v ??= 1; o.v < S.FORMAT; o.v++) STEPS[o.v - 1](o); if (o.v !== S.FORMAT) return null; // also reject newer saves
    const c = structuredClone(o) as S.State; c.log.length; c.trend.length; c.papers.length; rumours(c); c.stations.forEach(S.slotOf);
    if (c.phase === 'report') S.nextDay(c); for (let n = 0; n < 2000 && c.phase === 'run'; n++) S.tick(c);
    paperOf(c); if (c.phase === 'run' || !c.stations.every(st => Number.isFinite(S.worth(st)) && Number.isFinite(st.now?.viewers ?? 0))) return null;
    return o;
  } catch { return null; }
}
/** Reads the save. lost means there was one but it no longer fits. It is set aside, not deleted. */
export function load(): { s: S.State | null; lost: boolean } {
  try {
    const t = localStorage.getItem(KEY); if (!t) return { s: null, lost: false }; let raw: any; try { raw = JSON.parse(t); } catch { /* damaged */ }
    if (raw?.phase === 'over') return { s: null, lost: false }; const s = check(raw); if (!s) setAside(); return { s, lost: !s };
  } catch { return { s: null, lost: false }; } // storage is blocked
}
export function setAside(): boolean { try { const t = localStorage.getItem(KEY); if (!t) return false; localStorage.setItem(ASIDE, t); localStorage.removeItem(KEY); return true; } catch { return false; } }
export function store(s: S.State) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* carry on without saving */ } }
