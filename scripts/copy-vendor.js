// Copies the import libraries the editor loads on demand (Word and OpenDocument import)
// from node_modules into public/vendor, so the app never fetches anything from the internet.
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'vendor');
mkdirSync(out, { recursive: true });
for (const [from, to] of [
  ['node_modules/mammoth/mammoth.browser.min.js', 'mammoth.browser.min.js'],
  ['node_modules/jszip/dist/jszip.min.js', 'jszip.min.js']
]) {
  copyFileSync(join(root, from), join(out, to));
  console.log('copied', to);
}
