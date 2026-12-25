// Spielstand im Browser: laden, prüfen, sichern. Ein unpassender Stand darf das Spiel nie am Starten hindern.
import * as S from './sim';
import { paperOf, rumours } from './texts';

const KEY = 'sendeschluss', ASIDE = 'sendeschluss-alt';
/**
 * Umbauschritte: STEPS[0] macht aus Format 1 das Format 2 und so weiter, S.FORMAT zählt mit.
 * Nur nötig, wenn sich der Aufbau von State so ändert, dass alte Stände nicht mehr passen. Stände ohne Nummer sind Format 1.
 */
const STEPS: ((o: any) => void)[] = [];

/** Bringt einen Stand auf das aktuelle Format und spielt auf einer Kopie einen ganzen Tag durch. Klappt das nicht, gibt es null. */
export function check(raw: unknown): S.State | null {
  try {
    const o = structuredClone(raw) as any; if (!Array.isArray(o.stations) || o.stations.length < 2) return null;
    for (o.v ??= 1; o.v < S.FORMAT; o.v++) STEPS[o.v - 1](o); if (o.v !== S.FORMAT) return null; // auch neuere Stände ablehnen
    const c = structuredClone(o) as S.State; c.log.length; c.trend.length; c.papers.length; rumours(c); c.stations.forEach(S.slotOf);
    if (c.phase === 'report') S.nextDay(c); for (let n = 0; n < 2000 && c.phase === 'run'; n++) S.tick(c);
    paperOf(c); if (c.phase === 'run' || !c.stations.every(st => Number.isFinite(S.worth(st)) && Number.isFinite(st.now?.viewers ?? 0))) return null;
    return o;
  } catch { return null; }
}
/** Liest den Stand. lost heißt: Es gab einen, aber er passt nicht mehr. Er wird beiseitegelegt, nicht gelöscht. */
export function load(): { s: S.State | null; lost: boolean } {
  try {
    const t = localStorage.getItem(KEY); if (!t) return { s: null, lost: false }; let raw: any; try { raw = JSON.parse(t); } catch { /* beschädigt */ }
    if (raw?.phase === 'over') return { s: null, lost: false }; const s = check(raw); if (!s) setAside(); return { s, lost: !s };
  } catch { return { s: null, lost: false }; } // Speicher gesperrt
}
export function setAside(): boolean { try { const t = localStorage.getItem(KEY); if (!t) return false; localStorage.setItem(ASIDE, t); localStorage.removeItem(KEY); return true; } catch { return false; } }
export function store(s: S.State) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ohne Speichern weiter */ } }
