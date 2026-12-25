// Wie schwer sind lange Partien? Bot gegen Gegner, Zwischenstand an Tag 10, 20 und 30. Aufruf: npx tsx test/lang.ts <Stufe 0-2>
import * as S from '../src/sim';
const level = Number(process.argv[2] ?? 1), N = 16;
for (const riv of [[0], [0, 1]]) {
  const win = [0, 0, 0], gap = [0, 0, 0], view = [0, 0, 0]; let broke = 0;
  for (let i = 0; i < N; i++) { const s = S.newGame(i * 7919 + 1, level, riv, 30);
    while (s.phase !== 'over') { if (s.phase === 'report') { S.nextDay(s); continue; }
      if (s.minute === 750 || s.minute === 900) S.aiShop(s, 0); if (s.minute === 760) S.aiSign(s, 0); if (s.minute === 1020) { S.aiPlan(s, 0, s.day); S.aiBuild(s, 0); } S.tick(s);
      if ((s.phase as string) !== 'run' && s.day % 10 === 0) { const k = s.day / 10 - 1, w = s.stations.map(S.worth), f = Math.max(...w.slice(1)); if (w[0] > f) win[k]++; gap[k] += w[0] / f / N; const a = s.stations.map((_, q) => s.curve.reduce((n, c) => n + c[q + 1], 0)); if (a[0] > Math.max(...a.slice(1))) view[k]++; } }
    if (s.day < 30) broke++; }
  console.log(S.LEVELS[level].name.padEnd(7), riv.length, 'Gegner | vorn an Tag 10/20/30:', win.map(v => Math.round(v / N * 100) + '%').join(' / '), '| Vermögen im Vergleich:', gap.map(v => v.toFixed(2) + 'x').join(' / '), '| Tagessieg Quote:', view.map(v => Math.round(v / N * 100) + '%').join(' / '), '| pleite', broke);
}
