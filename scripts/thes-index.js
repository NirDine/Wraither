// Makes a MyThes thesaurus index (.idx) from its data file (.dat), the way LibreOffice's th_gen_idx.pl does when it
// builds a dictionary extension. Some thesauri in LibreOffice's dictionary repository come without one.
//   node scripts/thes-index.js src-tauri/dicts/de/th_de_DE_v2.dat
// Writes the .idx next to the .dat: the encoding, the number of entries, then "word|byte offset" per entry, sorted.
import fs from 'node:fs';

const dat = process.argv[2];
if (!dat || !dat.endsWith('.dat')) { console.error('usage: node scripts/thes-index.js <thesaurus>.dat'); process.exit(1); }
const b = fs.readFileSync(dat);
let pos = 0;
const next = () => {
  if (pos >= b.length) return null;
  let e = b.indexOf(10, pos); if (e < 0) e = b.length;
  const s = pos; pos = e + 1;
  return [s, b.toString('latin1', s, e).replace(/\r$/, '')];   // byte for byte, whatever the encoding
};
const enc = next()[1].trim();
const entries = [];
for (let l; (l = next());) {
  const m = l[1].match(/^(.*)\|(\d+)$/); if (!m) continue;
  entries.push([m[1], l[0]]);
  for (let i = 0; i < +m[2]; i++) next();   // the entry's meanings, one per line
}
entries.sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0));
const out = dat.replace(/\.dat$/, '.idx');
fs.writeFileSync(out, Buffer.from(`${enc}\n${entries.length}\n` + entries.map(e => `${e[0]}|${e[1]}`).join('\n') + '\n', 'latin1'));
console.log(`${out}: ${enc}, ${entries.length} entries`);
