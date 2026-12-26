/**
 * Measures the chances of winning with a computer player in your place and compares two versions with the same start codes.
 *   npx tsx test/measure.ts                          current state against the last commit
 *   npx tsx test/measure.ts --old v --games 300      v: any commit or branch, "none" only measures the current state
 *   --days 10|30   --levels 0,1,2   --rivals 0,1,01   --from 0 (first start code)   --ads 760 (minute at which the player goes to the agency, 870 means late)
 */
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const arg = (n: string, d: string) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, root = path.resolve(__dirname, '..');

/** One chunk of games in a process of its own */
async function work(dir: string, rivals: string, level: number, games: number, from: number, days: number, ads: number) {
  const m = await import(path.join(dir, 'src/sim.ts')), S = m.newGame ? m : m.default; let win = 0, me = 0, foe = 0, paid = 0, spots = 0;
  for (let i = from; i < from + games; i++) {
    const s = S.newGame(i * 7919 + 1, level, [...rivals].map(Number), days);
    while (s.phase !== 'over') {
      if (s.phase === 'report') { S.nextDay(s); continue; }
      if (s.minute === 750 || s.minute === 900) S.aiShop(s, 0); if (s.minute === ads) S.aiSign(s, 0); if (s.minute === 1020) { S.aiPlan(s, 0, s.day); S.aiBuild(s, 0); }
      S.tick(s); if (s.phase !== 'run') for (const x of (S.spotsOf ?? ((p: any[]) => p.filter(q => q.k === 'w')))(s.stations[0].plan[s.day] ?? [])) { spots++; if (x.paid) paid++; }
    }
    const w = s.stations.map(S.worth); if (w[0] === Math.max(...w)) win++; me += w[0]; foe += Math.max(...w.slice(1));
  }
  console.log(JSON.stringify({ games, win, me, foe, paid, spots }));
}

async function main() {
  const old = arg('old', 'HEAD'), games = +arg('games', '300'), days = +arg('days', '10'), from = +arg('from', '0'), ads = +arg('ads', '760'), versions: [string, string][] = [['jetzt', root]]; let tmp = '';
  if (old !== 'none') { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'measure-')); execFileSync('tar', ['-x', '-C', tmp], { input: execFileSync('git', ['archive', old, 'src', 'package.json', 'tsconfig.json'], { cwd: root, maxBuffer: 1e9 }) }); fs.symlinkSync(path.join(root, 'node_modules'), path.join(tmp, 'node_modules')); versions.unshift(['alt', tmp]); }
  const names = ['Tele Tusch', 'TV Zickzack'], levels = ['Leicht', 'Normal', 'Schwer'], rows = arg('levels', '1,2').split(',').flatMap(l => arg('rivals', '0,1,01').split(',').map(r => ({ l: +l, r }))), sum = new Map<string, any>(), jobs: (() => Promise<void>)[] = [], part = 25;
  for (const { l, r } of rows) for (const [v, dir] of versions) for (let i = 0; i < games; i += part) jobs.push(() => new Promise((ok, no) => {
    const p = spawn(path.join(root, 'node_modules/.bin/tsx'), [__filename, 'chunk', dir, r, String(l), String(Math.min(part, games - i)), String(from + i), String(days), String(ads)]); let out = '', err = ''; p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; });
    p.on('close', c => { if (c) { no(new Error(err)); return; } const q = JSON.parse(out), k = `${l}${r}${v}`, a = sum.get(k) ?? { games: 0, win: 0, me: 0, foe: 0, paid: 0, spots: 0 }; for (const f in a) a[f] += q[f]; sum.set(k, a); ok(); });
  }));
  await Promise.all(Array.from({ length: Math.max(1, os.cpus().length) }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j(); }));
  console.log(`${games} Partien je Zeile, ${days} Tage. Zufällige Schwankung der Siege: etwa ±${Math.round(98 / Math.sqrt(games))} Punkte.`);
  for (const { l, r } of rows) for (const [v] of versions) { const a = sum.get(`${l}${r}${v}`), n = a.games; console.log(`${levels[l]}, ${r.length > 1 ? 'beide' : names[+r]}`.padEnd(22), v.padEnd(6), `Siege ${Math.round(a.win / n * 100)} %`.padEnd(12), `Du ${Math.round(a.me / n / 1000)}k, bester Gegner ${Math.round(a.foe / n / 1000)}k`.padEnd(36), `Spots bezahlt ${Math.round(a.paid / a.spots * 100)} %`); }
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
}
const q = process.argv; (q[2] === 'chunk' ? work(q[3], q[4], +q[5], +q[6], +q[7], +q[8], +q[9]) : main()).catch(e => { console.error(e); process.exit(1); });
