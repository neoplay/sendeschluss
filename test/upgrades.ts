// Are the four upgrades worth about the same? A bot buys only one kind, as soon as it can afford it with some reserve, the rivals always play the same.
// Usage: npx tsx test/upgrades.ts [games per line, 200] [days, 10] [level, 1] [rivals, 0] [first start code, 0]
import { spawn } from 'node:child_process';
import path from 'node:path';
import * as S from '../src/sim';
const [games, days, level] = [200, 10, 1].map((d, i) => Number(process.argv[2 + i] ?? d)), rivals = process.argv[5] ?? '0', from = Number(process.argv[6] ?? 0), only = process.argv[7];
if (!only) for (const p of ['none', ...S.UPGRADE_IDS]) spawn(path.join(__dirname, '../node_modules/.bin/tsx'), [__filename, String(games), String(days), String(level), rivals, String(from), p], { stdio: 'inherit' });
else {
  let me = 0, win = 0, up = 0;
  for (let i = from; i < from + games; i++) {
    const s = S.newGame(i * 7919 + 1, level, [...rivals].map(Number), days), st = s.stations[0];
    while (s.phase !== 'over') { if (s.phase === 'report') { S.nextDay(s); continue; }
      if (s.minute === 750 || s.minute === 900) S.aiShop(s, 0); if (s.minute === 760) S.aiSign(s, 0);
      if (s.minute === 1020) { S.aiPlan(s, 0, s.day); const id = only as S.UpgradeId, cost = only === 'none' ? undefined : S.UPGRADES[id].costs[st.up[id]]; if (cost && s.day <= days - 3 && st.cash > cost + 45_000 && !S.order(st, id)) up++; } S.tick(s); }
    const w = s.stations.map(S.worth); me += w[0] / games; if (w[0] >= Math.max(...w)) win++;
  }
  console.log(only.padEnd(9), S.euro(me).padStart(12), 'Siege', Math.round(win / games * 100) + ' %', 'Stufen', (up / games).toFixed(1));
}
