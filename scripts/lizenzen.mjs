// Sammelt die Lizenztexte aller Bibliotheken und Schriften, die im gebauten Spiel stecken.
import fs from 'node:fs';
export function licenses(meta) {
const inputs = Object.values(meta.outputs)[0].inputs;
const names = [...new Set(Object.entries(inputs).filter(([k, v]) => k.includes('node_modules/') && v.bytesInOutput).map(([k]) => /node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(k)[1]))].sort();
const parts = names.map(n => {
  const dir = `node_modules/${n}/`, p = JSON.parse(fs.readFileSync(dir + 'package.json', 'utf8')), file = fs.readdirSync(dir).find(f => /^licen[sc]e/i.test(f));
  if (!file) throw new Error(`Kein Lizenztext bei ${n}`); return `${n} ${p.version} (${p.license})\n\n${fs.readFileSync(dir + file, 'utf8').trim()}`;
});
return `Sendeschluss verwendet diese freien Bibliotheken und Schriften:\n${names.map(n => `- ${n}`).join('\n')}\n\n${'='.repeat(72)}\n\n${parts.join(`\n\n${'='.repeat(72)}\n\n`)}\n`;
}
