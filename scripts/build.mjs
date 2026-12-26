// Builds the finished game into dist/: bundle, page, app files, licence texts and the service worker with checksums.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { licenses } from './licenses.mjs';

const { version } = JSON.parse(fs.readFileSync('package.json', 'utf8'));
fs.rmSync('dist', { recursive: true, force: true }); fs.mkdirSync('dist');
const { metafile } = await build({ entryPoints: ['src/main.ts'], bundle: true, format: 'iife', target: 'es2022', minifySyntax: true, minifyWhitespace: true, loader: { '.woff2': 'dataurl' }, define: { VERSION: JSON.stringify(version) }, outfile: 'dist/game.js', metafile: true });
fs.copyFileSync('src/index.html', 'dist/index.html'); fs.cpSync('src/pwa', 'dist', { recursive: true }); fs.writeFileSync('dist/LICENSES.txt', licenses(metafile));

const files = fs.readdirSync('dist', { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => f !== 'sw.js' && fs.statSync('dist/' + f).isFile()).sort();
const sums = Object.fromEntries(files.map(f => [f, 'sha256-' + createHash('sha256').update(fs.readFileSync('dist/' + f)).digest('base64')]));
const id = `${version}-${createHash('sha256').update(JSON.stringify(sums)).digest('hex').slice(0, 8)}`;
fs.writeFileSync('dist/sw.js', fs.readFileSync('src/pwa/sw.js', 'utf8').replace('__BUILD__', id).replace('__FILES__', JSON.stringify(sums)));
console.log(`Sendeschluss ${id}: ${files.length + 1} Dateien, Spiel ${Math.round(fs.statSync('dist/game.js').size / 1024)} KB`);
