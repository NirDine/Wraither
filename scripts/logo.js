// Makes the app's logo files and Windows icons from the logo to edit (`npm run icons`), then rebuild:
//   branding/logo.svg  used when it's there: a square with a background (class="bg") and the mark on top
//   branding/logo.psd  otherwise (save it from Photoshop with "Maximize compatibility" on, the default, so the file
//                      keeps a flattened copy of the image); the mark is everything lighter than the background
// Out come the app icons in src-tauri/icons (taskbar, Explorer, installer) and public/logo-mark.svg or .png: the
// mark alone, which the sidebar draws over the accent colour chosen in Settings, so the logo's own background
// colour only shows in the app icon.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { execSync } from 'node:child_process';

const SVG = 'branding/logo.svg', SRC = 'branding/logo.psd';
const ICON = 'src-tauri/icons/icon-source.png', MARK = 'public/logo-mark.png', MARK_SVG = 'public/logo-mark.svg', MARK_SIZE = 256;

// --- the PSD's flattened image (8-bit RGB, with or without transparency) → RGBA pixels
function readPsd(file) {
  const b = fs.readFileSync(file);
  if (b.toString('ascii', 0, 4) !== '8BPS') throw new Error(`${file} isn't a Photoshop file`);
  const ch = b.readUInt16BE(12), h = b.readUInt32BE(14), w = b.readUInt32BE(18), depth = b.readUInt16BE(22), mode = b.readUInt16BE(24);
  if (depth !== 8 || mode !== 3) throw new Error(`${file}: save it as 8 bits per channel, RGB colour`);
  let o = 26;
  o += 4 + b.readUInt32BE(o);   // colour mode data
  o += 4 + b.readUInt32BE(o);   // image resources
  o += 4 + b.readUInt32BE(o);   // layers (the flattened copy follows them)
  const comp = b.readUInt16BE(o); o += 2;
  const planes = [];
  if (comp === 1) {   // PackBits, row by row
    const counts = []; for (let i = 0; i < ch * h; i++) { counts.push(b.readUInt16BE(o)); o += 2; }
    for (let c = 0; c < ch; c++) {
      const p = Buffer.alloc(w * h); let k = 0;
      for (let y = 0; y < h; y++) {
        const end = o + counts[c * h + y];
        while (o < end) {
          const n = b.readInt8(o++);
          if (n >= 0) { b.copy(p, k, o, o + n + 1); k += n + 1; o += n + 1; }
          else if (n !== -128) { p.fill(b[o], k, k + 1 - n); k += 1 - n; o++; }
        }
      }
      planes.push(p);
    }
  } else if (comp === 0) {
    for (let c = 0; c < ch; c++) { planes.push(b.subarray(o, o + w * h)); o += w * h; }
  } else throw new Error(`${file}: save it with "Maximize compatibility" on`);
  const px = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    px[i * 4] = planes[0][i]; px[i * 4 + 1] = planes[1][i]; px[i * 4 + 2] = planes[2][i];
    px[i * 4 + 3] = ch > 3 ? planes[3][i] : 255;
  }
  return { w, h, px };
}

// --- smaller copies: each new pixel is the average of the pixels it covers (colour weighted by opacity)
function shrink({ w, h, px }, size) {
  const out = Buffer.alloc(size * size * 4), s = w / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const xa = x * s, xb = xa + s, ya = y * s, yb = ya + s;
    let r = 0, g = 0, bl = 0, a = 0, area = 0;
    for (let sy = Math.floor(ya); sy < Math.ceil(yb); sy++) for (let sx = Math.floor(xa); sx < Math.ceil(xb); sx++) {
      const f = (Math.min(sx + 1, xb) - Math.max(sx, xa)) * (Math.min(sy + 1, yb) - Math.max(sy, ya));
      const i = (Math.min(sy, h - 1) * w + Math.min(sx, w - 1)) * 4, al = px[i + 3] / 255 * f;
      r += px[i] * al; g += px[i + 1] * al; bl += px[i + 2] * al; a += al; area += f;
    }
    const d = (y * size + x) * 4;
    out[d] = a ? r / a : 0; out[d + 1] = a ? g / a : 0; out[d + 2] = a ? bl / a : 0; out[d + 3] = Math.round(a / area * 255);
  }
  return { w: size, h: size, px: out };
}

// --- the mark: how light each pixel is, from the logo's background colour (0) to white (255)
function markOf({ w, h, px }) {
  // the background: the most common opaque colour
  const count = new Map();
  for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] > 250) { const k = px.readUIntBE(i * 4, 3); count.set(k, (count.get(k) || 0) + 1); }
  const bg = [...count].sort((a, b) => b[1] - a[1])[0][0], bgL = lum(bg >> 16, (bg >> 8) & 255, bg & 255);
  const out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const l = lum(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
    const m = Math.max(0, Math.min(1, (l - bgL) / (255 - bgL)));
    out.fill(255, i * 4, i * 4 + 3); out[i * 4 + 3] = Math.round(m * px[i * 4 + 3]);
  }
  return { w, h, px: out };
}
function lum(r, g, b) { return 0.2126 * r + 0.7152 * g + 0.0722 * b; }

// --- PNG writer (RGBA, 8-bit)
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function crc(buf) { let c = 0xffffffff; for (const x of buf) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
}
function writePng(file, { w, h, px }) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}

// An SVG logo (branding/logo.svg) wins over the PSD: its mark is the SVG without its "bg" square, and `tauri icon`
// draws the app icons from the SVG itself, sharp at every size. A PSD is read as pixels (above).
let iconSrc, mark;
for (const f of [MARK, MARK_SVG, ICON]) fs.rmSync(f, { force: true });   // whatever the last logo left
if (fs.existsSync(SVG)) {
  const svg = fs.readFileSync(SVG, 'utf8');
  if (!/<rect[^>]*class="bg"[^>]*\/>/.test(svg)) throw new Error(`${SVG}: the background square needs class="bg"`);
  fs.writeFileSync(MARK_SVG, svg.replace(/<rect[^>]*class="bg"[^>]*\/>\s*/, '').replace(/<!--[\s\S]*?-->\s*/g, ''));
  iconSrc = SVG; mark = MARK_SVG;
} else {
  const img = readPsd(SRC);
  if (img.w !== img.h) throw new Error(`${SRC} should be square (it's ${img.w} × ${img.h})`);
  writePng(ICON, img.w > 1024 ? shrink(img, 1024) : img);
  writePng(MARK, markOf(shrink(img, MARK_SIZE)));
  iconSrc = ICON; mark = MARK;
}
// the sidebar's logo is the mark, over the accent colour
const css = 'src/styles/app.css', cssText = fs.readFileSync(css, 'utf8');
fs.writeFileSync(css, cssText.replace(/url\(\/logo-mark\.(png|svg)\)/g, `url(/${mark.replace('public/', '')})`));
console.log(`${iconSrc === SVG ? SVG : SRC} → ${mark}; app icons next`);
// the Windows icons (and only those: tauri icon also makes phone icons, which this app has no use for)
execSync(`npx tauri icon "${iconSrc}"`, { stdio: 'inherit' });
for (const d of ['android', 'ios']) fs.rmSync(`src-tauri/icons/${d}`, { recursive: true, force: true });
// The icons are built into the program file, but only when these change: mark them, so the next build uses the new ones
const now = new Date();
for (const f of ['src-tauri/build.rs', 'src-tauri/tauri.conf.json', 'src-tauri/src/main.rs']) fs.utimesSync(f, now, now);
