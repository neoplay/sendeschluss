// Startet das Spiel mit guten, alten und kaputten Spielständen. Aufruf nach npm run build: node test/start.cjs [Seite, die einen älteren Stand erzeugt]
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), http = require('http');
// Eigener kleiner Webserver: Nur so verhält sich der Browserspeicher wie auf der echten Seite
const server = http.createServer((q, r) => { const f = path.join(__dirname, '../dist', q.url === '/' ? 'index.html' : path.basename(q.url)); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d); }); }); let U = '';
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); U = `http://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch(), bad = [], say = (n, ok, x = '') => { console.log(ok ? 'ok   ' : 'FEHLT', n, x); if (!ok) bad.push(n); };
  // Spielt von einer Seite aus ein paar Tage und liefert den gespeicherten Stand
  const make = async (url, days, end) => { const c = await b.newContext(), p = await c.newPage(); await p.goto(url); await p.waitForFunction(() => window.sendeschluss); const s = await p.evaluate(([days, end]) => { const { S } = sendeschluss, s = S.newGame(815, 1, [0, 1], 30); for (let d = 0; d < days; d++) { for (let i = 0; i < 3; i++) { S.aiShop(s, i); S.aiSign(s, i); S.aiPlan(s, i, s.day); } while (s.phase === 'run') S.tick(s); if (d < days - 1 || !end) S.nextDay(s); } if (!end) while (s.minute < 1260) S.tick(s); s.papers ??= []; return JSON.stringify(s); }, [days, end]); await c.close(); return s; };
  const start = async (name, save, want) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 720 }, storageState: { cookies: [], origins: save === null ? [] : [{ origin: U.slice(0, -1), localStorage: [{ name: 'sendeschluss', value: save }] }] } }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    const see = async () => { await p.waitForFunction(() => window.sendeschluss, null, { timeout: 8000 }); await p.waitForTimeout(200); return p.evaluate(() => { const o = []; const k = n => { if (n.style && n.text) o.push(n.text); n.children?.forEach(k); }; k(sendeschluss.top); return { weiter: o.some(t => /^Weiterspielen/.test(t)), hinweis: o.some(t => /passt nicht mehr/.test(t)), alt: localStorage.getItem('sendeschluss-alt') !== null }; }); };
    try {
      await p.goto(U); const r = await see(); say(name, r.weiter === want.weiter && r.hinweis === want.hinweis && r.alt === want.hinweis && !errs.length, errs[0] ?? '');
      if (want.weiter) { const day = JSON.parse(save).day; await p.mouse.click(640, 392); await p.waitForTimeout(400); say('  geht am selben Tag weiter', await p.evaluate(d => sendeschluss.g.s.day === d, day)); for (const id of ['boerse', 'programm', 'labor', 'werbung', 'redaktion', 'kantine', 'chef', 'foyer', 'dach']) await p.evaluate(i => { sendeschluss.rooms.enter(i); }, id); say('  alle Räume öffnen', !errs.length, errs[0] ?? ''); }
      else { await p.reload(); const q = await see(); say('  Neuladen danach sauber: ' + name, !q.hinweis && !errs.length, q.hinweis ? 'Hinweis noch da' : errs[0] ?? ''); }
    } catch (e) { say(name, false, errs[0] ?? e.message.slice(0, 100)); } await c.close();
  };
  const good = await make(U, 2, false), report = await make(U, 2, true), edit = f => { const o = JSON.parse(good); f(o); return JSON.stringify(o); }, yes = { weiter: true, hinweis: false }, no = { weiter: false, hinweis: true };
  await Promise.all([start('ohne Stand', null, { weiter: false, hinweis: false }), start('laufender Abend', good, yes), start('Zeitung offen', report, yes), start('ohne Formatnummer (Fassung 0.1.0)', edit(o => { delete o.v; }), yes)]);
  await Promise.all([start('neueres Format', edit(o => { o.v = 999; }), no), start('kein JSON', '{kaputt', no), start('leeres Objekt', '{}', no), start('Sender ohne Ausbau', edit(o => { delete o.stations[0].up; }), no)]);
  await Promise.all([start('ohne Zeitungen', edit(o => { delete o.papers; }), no), start('unbekannter Film', edit(o => { o.stations[0].library[0].id = 9999; }), no), start('Geld ist keine Zahl', edit(o => { o.stations[0].cash = null; o.stations[0].dayLog = null; }), no), start('beendete Partie', edit(o => { o.phase = 'over'; }), { weiter: false, hinweis: false })]);
  if (process.argv[2]) for (const [d, e] of [[1, false], [3, false], [2, true]]) await start(`Stand von ${process.argv[2]}, ${d} Tage`, await make(process.argv[2], d, e), yes);
  // Letztes Netz: Das Spiel kann überhaupt nicht starten
  const c = await b.newContext(), p = await c.newPage(); await p.addInitScript(() => { FontFace.prototype.load = () => Promise.reject(new Error('Test')); }); await p.goto(U); await p.waitForTimeout(800); say('Erklärung statt schwarzem Bild', /konnte nicht starten/.test(await p.evaluate(() => document.body.innerText)));
  await b.close(); server.close(); console.log(bad.length ? `${bad.length} Fehler` : 'Start ok'); if (bad.length) process.exit(1);
})().catch(e => { console.log('FEHLER', e.message); process.exit(1); });
