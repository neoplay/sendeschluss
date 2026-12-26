// Renders all songs and sound effects ahead of time and measures loudness, peaks and silence. Usage: node test/sound.cjs [folder for WAV files]
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto('file://' + path.resolve(__dirname, '../dist/index.html')); await p.waitForFunction(() => window.sendeschluss);
  const res = await p.evaluate(async want => {
    const { SONGS, Synth } = sendeschluss, R = 22050, list = [], measure = (name, buf) => { const d = buf.getChannelData(0); let peak = 0, sum = 0, quiet = 0, run = 0; for (const v of d) { peak = Math.max(peak, Math.abs(v)); sum += v * v; if (Math.abs(v) < 0.002) { run++; quiet = Math.max(quiet, run); } else run = 0; }
      const r = { name, seconds: +(d.length / R).toFixed(1), rms: +Math.sqrt(sum / d.length).toFixed(3), peak: +peak.toFixed(2), pause: +(quiet / R).toFixed(2) }; if (want) r.pcm = Array.from(d, v => Math.round(Math.max(-1, Math.min(1, v)) * 32767)); return r; };
    for (const [n, s] of Object.entries(SONGS)) { const len = 240 / s.bpm * 16, c = new OfflineAudioContext(1, Math.ceil((len + 0.5) * R), R), y = new Synth(c, c.destination, c.destination); for (let i = 0; i < 16; i++) y.bar(s, i, i * 240 / s.bpm + 0.05, c.destination); list.push(measure('music_' + n, await c.startRendering())); }
    for (const n of ['click', 'ok', 'error', 'till', 'pen', 'build', 'grab', 'clack', 'step', 'door', 'ding', 'coin', 'flop', 'ticker', 'fanfare', 'gong', 'paper', 'in', 'out']) { const c = new OfflineAudioContext(1, R * 2, R), y = new Synth(c, c.destination, c.destination); y.play(n, 0.02); list.push(measure('sfx_' + n, await c.startRendering())); }
    return list;
  }, !!out);
  let bad = 0; for (const r of res) { const song = r.name.startsWith('music'), ok = r.peak > 0.03 && r.peak < 1.05 && (!song || (r.rms > 0.03 && r.pause < 0.9)); if (!ok) bad++; const { pcm, ...show } = r; console.log(ok ? 'ok  ' : 'PRÜF', Object.values(show).join(' | '));
    if (out) { const d = Buffer.from(Int16Array.from(pcm).buffer), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(22050, 24); h.writeUInt32LE(44100, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); fs.writeFileSync(path.join(out, r.name + '.wav'), Buffer.concat([h, d])); } }
  if (errs.length) console.log('Fehler', errs); await b.close(); process.exitCode = bad || errs.length ? 1 : 0;
})();
