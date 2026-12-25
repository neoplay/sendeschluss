// Lohnt sich der Ausbau? Bot baut eine feste Reihenfolge, Tele Tusch spielt immer gleich.
import * as S from '../src/sim';
const plans: Record<string, S.UpgradeId[]> = { nichts: [], mast: ['mast', 'mast', 'mast'], werbung: ['werbung', 'werbung', 'werbung'], strom: ['strom', 'strom', 'strom'], lager: ['lager', 'lager', 'lager'], gemischt: ['strom', 'werbung', 'mast', 'strom', 'werbung'] };
for (const [name, plan] of Object.entries(plans)) {
  let me = 0, win = 0, up = 0; const N = 50;
  for (let i = 0; i < N; i++) {
    const s = S.newGame(i * 7919 + 1, 1, [0]), todo = [...plan];
    while (s.phase !== 'over') { if (s.phase === 'report') { S.nextDay(s); continue; }
      if (s.minute === 725 && todo.length && !S.order(s.stations[0], todo[0])) { todo.shift(); up++; }
      if (s.minute === 750 || s.minute === 900) S.aiShop(s, 0); if (s.minute === 760) S.aiSign(s, 0); if (s.minute === 1020) S.aiPlan(s, 0, s.day); S.tick(s); }
    const w = s.stations.map(S.worth); me += w[0] / N; if (w[0] > w[1]) win++;
  }
  console.log(name.padEnd(9), S.euro(me), 'Siege', win / N * 100 + '%', 'Stufen', (up / N).toFixed(1));
}
