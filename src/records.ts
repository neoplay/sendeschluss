// Best list: the strongest finished games per length, kept in the browser independently of the saved game.
import type * as S from './sim';
import type { Finale } from './texts';

const KEY = 'sendeschluss-records'; export const PLACES = 8;
/** One finished game. days: chosen length (0 endless), day: last day reached, worth: final station value; seed, level and rivals are enough to play it again. */
export interface Record { days: number; day: number; seed: number; level: number; rivals: number[]; name: string; worth: number; won: boolean; title: string }

const valid = (r: any): r is Record => !!r && [r.days, r.day, r.seed, r.level, r.worth].every(Number.isFinite) && r.level >= 0 && r.level <= 2 && Array.isArray(r.rivals) && r.rivals.length > 0 && r.rivals.every((q: unknown) => q === 0 || q === 1) && typeof r.name === 'string' && typeof r.title === 'string';
let kept: Record[] | null = null;
function all(): Record[] { if (!kept) { try { const a = JSON.parse(localStorage.getItem(KEY) ?? '[]'); kept = Array.isArray(a) ? a.filter(valid) : []; } catch { kept = []; } } return kept; }
/** Endless games always end in bankruptcy, so there the number of days counts. */
const better = (a: Record, b: Record) => (a.days ? b.worth - a.worth : b.day - a.day || b.worth - a.worth);
export const board = (days: number) => all().filter(r => r.days === days).sort(better);
export const any = () => all().length > 0;
/** Enters a finished game and returns its record together with the place, 0 if it did not make the list. */
export function enter(s: S.State, f: Finale): { record: Record; place: number } {
  const me = s.stations[0], record: Record = { days: s.days, day: s.day, seed: s.seed, level: s.level, rivals: s.stations.slice(1).map(st => st.slot - 1), name: me.name, worth: Math.round(f.ranking.find(r => r.slot === 0)!.worth), won: f.won, title: f.title };
  kept = [...all().filter(r => r.days !== s.days), ...[...board(s.days), record].sort(better).slice(0, PLACES)];
  try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* carry on without saving */ }
  return { record, place: board(s.days).indexOf(record) + 1 };
}
