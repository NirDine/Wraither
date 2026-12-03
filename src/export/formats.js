// Export formats. Input: the blocks the Export preview shows (app.js exContent(): the document with comments and
// citations already turned into text or notes, footnotes numbered, Notes and Bibliography appended) and the options
// picked on the Export screen. Output: the file's bytes.
//
//   md · txt · html   text, written here
//   docx · odt · epub zip packages, written here (JSZip, already used by import)
//   rtf               text, written here
// PDF isn't here: it's the print layout of the preview itself (app.js exportPDF, src-tauri export.rs).

const enc = new TextEncoder();
const xml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------- the model: blocks of runs ---------- */
// block: { type: title | subtitle | h2 | h3 | h4 | p | quote | li | break | note | notesHead, list: 'ul'|'ol', listId, runs }
// run:   { t, b, i, u, s, sup, href } · { br: true } · { cmStart: n } · { cmEnd: n }
//        a note reference is { t: its number, sup: true, fn: the note's text }; the Notes section's heading has
//        fnList and its notes fnDef, so Word and OpenDocument can write real footnotes and leave that section out
function runsOf(el, f = {}, out = []) {
  for (const n of el.childNodes) {
    if (n.nodeType === 3) { const t = n.data.replace(/[\r\n\t]+/g, ' '); if (t) out.push({ ...f, t }); continue; }
    if (n.nodeType !== 1) continue;
    const tag = n.tagName;
    if (tag === 'BR') { out.push({ br: true }); continue; }
    if (n.matches('span.xcm')) { const id = +n.dataset.n; out.push({ cmStart: id }); runsOf(n, f, out); out.push({ cmEnd: id }); continue; }
    if (tag === 'SUP' && n.dataset.fn != null) { out.push({ ...f, t: n.textContent, sup: true, fn: n.dataset.fn }); continue; }
    const g = { ...f };
    if (tag === 'B' || tag === 'STRONG') g.b = true;
    else if (tag === 'I' || tag === 'EM') g.i = true;
    else if (tag === 'U') g.u = true;
    else if (tag === 'S' || tag === 'DEL' || tag === 'STRIKE') g.s = true;
    else if (tag === 'SUP') g.sup = true;
    else if (tag === 'A') g.href = n.getAttribute('href') || '';
    runsOf(n, g, out);
  }
  return out;
}
export function model(blocks) {
  const out = []; let listId = 0, inNotes = false;
  for (const b of blocks) {
    const tag = b.tagName;
    if (tag === 'UL' || tag === 'OL') {
      listId++;
      for (const li of b.querySelectorAll(':scope > li')) out.push({ type: 'li', list: tag.toLowerCase(), listId, runs: trim(runsOf(li)) });
      continue;
    }
    let type = 'p';
    if (tag === 'H1') type = 'title';
    else if (tag === 'H2') { type = 'h2'; inNotes = /^(Notes|Bibliography)$/.test(b.textContent.trim()); if (inNotes) type = 'notesHead'; }
    else if (tag === 'H3') type = 'h3';
    else if (tag === 'H4') type = 'h4';
    else if (tag === 'BLOCKQUOTE') type = 'quote';
    else if (b.classList.contains('sub')) type = 'subtitle';
    else if (b.classList.contains('xbreak')) type = 'break';
    else if (b.classList.contains('xnote')) type = 'note';
    const blk = { type, runs: type === 'break' ? [] : trim(runsOf(b)) };
    if (b.dataset.notes) blk.fnList = true; if (b.dataset.fnd) blk.fnDef = true;
    out.push(blk);
  }
  return out;
}
function trim(runs) {   // no stray spaces at a block's edges
  const txt = runs.filter(r => r.t != null);
  if (txt.length) { txt[0].t = txt[0].t.replace(/^\s+/, ''); const l = txt[txt.length - 1]; l.t = l.t.replace(/\s+$/, ''); }
  return runs.filter(r => r.t !== '');
}
const plain = runs => runs.map(r => (r.br ? '\n' : r.t || '')).join('');

/* ---------- Markdown and plain text ---------- */
function mdInline(runs) {
  let s = '';
  for (const r of runs) {
    if (r.br) { s += '  \n'; continue; }
    if (r.t == null) continue;
    if (r.sup && /^\d+$/.test(r.t)) { s += `[^${r.t}]`; continue; }
    let t = r.t.replace(/([\\`*_[\]])/g, '\\$1');
    const lead = t.match(/^\s*/)[0], tail = t.match(/\s*$/)[0]; t = t.trim();
    if (!t) { s += r.t; continue; }   // only spaces (e.g. between two spell-marked words): once, not as lead + tail
    if (r.s) t = `~~${t}~~`;
    if (r.i) t = `*${t}*`;
    if (r.b) t = `**${t}**`;
    if (r.href) t = `[${t}](${r.href})`;
    s += lead + t + tail;
  }
  return s.replace(/\*\*\*\*|\*\*(?=\*\*)/g, '');   // **a****b** → **ab**
}
export function toMarkdown(m) {
  const lines = []; let prev = null, notes = false;
  m.forEach(b => {
    const gap = !(prev && prev.type === 'li' && b.type === 'li' && prev.listId === b.listId);
    if (lines.length && gap) lines.push('');
    if (b.type === 'notesHead') notes = /Notes/.test(plain(b.runs));
    else if (b.type === 'h2' || b.type === 'h3' || b.type === 'h4') notes = false;
    const t = mdInline(b.runs);
    if (b.type === 'title') lines.push(`# ${t}`);
    else if (b.type === 'subtitle') lines.push(`*${plain(b.runs).trim()}*`);
    else if (b.type === 'h2' || b.type === 'notesHead') lines.push(`## ${t}`);
    else if (b.type === 'h3') lines.push(`### ${t}`);
    else if (b.type === 'h4') lines.push(`#### ${t}`);
    else if (b.type === 'quote') lines.push(`> ${t}`);
    else if (b.type === 'break') lines.push('* * *');
    else if (b.type === 'li') { const n = m.filter(x => x.listId === b.listId).indexOf(b) + 1; lines.push(b.list === 'ol' ? `${n}. ${t}` : `- ${t}`); }
    else if (b.type === 'note' && notes) lines.push(t.replace(/^(\d+)\.\s*/, '[^$1]: '));
    else lines.push(/^(#|>|[-*+] |\d+\. )/.test(t) ? '\\' + t : t);
    prev = b;
  });
  return enc.encode(lines.join('\n') + '\n');
}
export function toText(m) {
  const lines = []; let prev = null;
  m.forEach(b => {
    const gap = !(prev && prev.type === 'li' && b.type === 'li' && prev.listId === b.listId);
    if (lines.length && gap) lines.push('');
    const t = b.runs.map(r => (r.br ? '\n' : r.sup && /^\d+$/.test(r.t || '') ? `[${r.t}]` : r.t || '')).join('');
    if (b.type === 'title') lines.push(t.toUpperCase());
    else if (b.type === 'break') lines.push('*  *  *');
    else if (b.type === 'quote') lines.push('    ' + t);
    else if (b.type === 'li') { const n = m.filter(x => x.listId === b.listId).indexOf(b) + 1; lines.push((b.list === 'ol' ? `${n}. ` : '• ') + t); }
    else lines.push(t);
    prev = b;
  });
  return enc.encode(lines.join('\r\n').replace(/\n(?!\r)/g, '\r\n').replace(/\r\r\n/g, '\r\n') + '\r\n');
}

/* ---------- web page ---------- */
function htmlInline(runs, cm) {
  let s = '';
  for (const r of runs) {
    if (r.br) { s += '<br>'; continue; }
    if (r.cmStart) { s += `<mark class="cm" title="${xml(cm(r.cmStart))}">`; continue; }
    if (r.cmEnd) { s += '</mark>'; continue; }
    let t = xml(r.t);
    if (r.sup) t = `<sup>${t}</sup>`;
    if (r.s) t = `<s>${t}</s>`;
    if (r.u) t = `<u>${t}</u>`;
    if (r.i) t = `<em>${t}</em>`;
    if (r.b) t = `<strong>${t}</strong>`;
    if (r.href) t = `<a href="${xml(r.href)}">${t}</a>`;
    s += t;
  }
  return s;
}
function htmlBody(m, cm = () => '') {
  let h = '', open = null;
  const close = () => { if (open) { h += `</${open.list}>\n`; open = null; } };
  m.forEach(b => {
    if (b.type !== 'li' || !open || open.listId !== b.listId) close();
    const t = htmlInline(b.runs, cm);
    if (b.type === 'li') { if (!open) { open = b; h += `<${b.list}>\n`; } h += `<li>${t}</li>\n`; return; }
    h += ({ title: `<h1>${t}</h1>`, subtitle: `<p class="sub">${t}</p>`, h2: `<h2>${t}</h2>`, notesHead: `<h2 class="notes">${t}</h2>`, h3: `<h3>${t}</h3>`, h4: `<h4>${t}</h4>`,
      quote: `<blockquote>${t}</blockquote>`, break: '<p class="break">*&ensp;*&ensp;*</p>', note: `<p class="note">${t}</p>` })[b.type] ?? `<p>${t}</p>`;
    h += '\n';
  });
  close();
  return h;
}
const CSS_FONTS = { Literata: "Literata, Georgia, 'Times New Roman', serif", Georgia: "Georgia, 'Times New Roman', serif", 'Times New Roman': "'Times New Roman', Times, serif", Poppins: "Poppins, 'Segoe UI', Arial, sans-serif", Mono: "Consolas, 'Courier New', monospace" };
export function toHTML(m, o) {
  const css = `:root{color-scheme:light}
body{margin:0;background:${o.paper};color:${o.ink};font:${o.pt * 4 / 3}px/${o.lh} ${CSS_FONTS[o.font]};-webkit-font-smoothing:antialiased}
main{max-width:680px;margin:0 auto;padding:72px 28px 96px}
h1,h2,h3,h4{color:${o.head};line-height:1.25;font-weight:600}
h1{font-size:2.2em;margin:0 0 .3em}
h2{font-size:1.45em;margin:1.6em 0 .5em}
h3{font-size:1.2em;margin:1.4em 0 .4em}
h4{font-size:1em;margin:1.2em 0 .3em}
p{margin:0 0 1em}
.sub{font-style:italic;opacity:.72;font-size:1.1em;margin-bottom:2em}
blockquote{margin:1.2em 0;padding-left:1em;border-left:3px solid ${o.head};font-style:italic}
.break{text-align:center;letter-spacing:.3em;margin:1.6em 0}
.note{font-size:.88em}
sup{font-size:.7em;line-height:0}
a{color:inherit;text-underline-offset:2px}
mark.cm{background:rgba(242,182,97,.28);color:inherit}`;
  const doc = `<!doctype html>
<html lang="${o.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${xml(o.title)}</title>
<style>
${css}
</style>
</head>
<body>
<main>
${htmlBody(m, n => o.comments[n - 1] ? `${o.comments[n - 1].author}: ${o.comments[n - 1].body}` : '')}</main>
</body>
</html>
`;
  return enc.encode(doc);
}

/* ---------- EPUB 3 ---------- */
export async function toEPUB(m, o) {
  const Z = await o.zip(), z = new Z();
  const id = 'urn:uuid:' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36));
  z.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  z.file('META-INF/container.xml', `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`);
  const heads = m.filter(b => b.type === 'h2' || b.type === 'notesHead');
  let hi = 0;
  const body = htmlBody(m).replace(/<h2( class="notes")?>/g, (all, c) => `<h2 id="s${++hi}"${c || ''}>`).replace(/<br>/g, '<br/>');
  z.file('OEBPS/text.xhtml', `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${o.lang}" lang="${o.lang}">
<head><meta charset="utf-8"/><title>${xml(o.title)}</title><link rel="stylesheet" href="style.css"/></head>
<body>
${body}</body>
</html>`);
  z.file('OEBPS/nav.xhtml', `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${o.lang}" lang="${o.lang}">
<head><meta charset="utf-8"/><title>${xml(o.title)}</title></head>
<body><nav epub:type="toc" id="toc"><h1>Contents</h1><ol>
<li><a href="text.xhtml">${xml(o.title)}</a>${heads.length ? `<ol>${heads.map((h, i) => `<li><a href="text.xhtml#s${i + 1}">${xml(plain(h.runs))}</a></li>`).join('')}</ol>` : ''}</li>
</ol></nav></body>
</html>`);
  z.file('OEBPS/style.css', `body{font-family:${CSS_FONTS[o.font]};line-height:${o.lh};margin:0 5%}
h1,h2,h3,h4{line-height:1.25;font-weight:600}
h1{font-size:1.8em;margin:1em 0 .3em}
h2{font-size:1.35em;margin:1.5em 0 .5em}
h3{font-size:1.15em}
h4{font-size:1em}
p{margin:0;text-indent:1.4em}
h1+p,h2+p,h3+p,h4+p,.sub,.break+p,.note,blockquote+p{text-indent:0}
p+p.note{margin-top:.4em}
.sub{font-style:italic;margin:0 0 2em}
blockquote{margin:1em 1.5em;font-style:italic}
.break{text-align:center;text-indent:0;margin:1.2em 0}
.note{font-size:.9em}
sup{font-size:.7em;line-height:0}`);
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  z.file('OEBPS/content.opf', `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="${o.lang}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="bookid">${id}</dc:identifier>
<dc:title>${xml(o.title)}</dc:title>
<dc:language>${o.lang}</dc:language>
${o.author ? `<dc:creator>${xml(o.author)}</dc:creator>` : ''}
<meta property="dcterms:modified">${now}</meta>
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="text" href="text.xhtml" media-type="application/xhtml+xml"/>
<item id="css" href="style.css" media-type="text/css"/>
</manifest>
<spine><itemref idref="text"/></spine>
</package>`);
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE', mimeType: 'application/epub+zip' });
}

/* ---------- Rich Text ---------- */
const RTF_FONTS = { Literata: 'Literata', Georgia: 'Georgia', 'Times New Roman': 'Times New Roman', Poppins: 'Poppins', Mono: 'Consolas' };
function rtfText(s) {
  let out = '';
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (ch === '\\' || ch === '{' || ch === '}') out += '\\' + ch;
    else if (c < 128) out += ch;
    else if (c < 0x10000) out += `\\u${c > 32767 ? c - 65536 : c}?`;
    else { const hi = Math.floor((c - 0x10000) / 0x400) + 0xD800, lo = ((c - 0x10000) % 0x400) + 0xDC00; out += `\\u${hi - 65536}?\\u${lo - 65536}?`; }
  }
  return out;
}
const hexRGB = h => { const v = parseInt(h.replace('#', ''), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
export function toRTF(m, o) {
  const tw = px => Math.round(px * 15), hs = pt => Math.round(pt * 2);
  const [hr, hg, hb] = hexRGB(o.head), [ir, ig, ib] = hexRGB(o.ink);
  const sl = Math.round(240 * o.lh);
  const para = (b, rtf) => {
    const base = `\\pard\\plain\\sl${sl}\\slmult1\\sa${tw(o.pt * 4 / 3 * 0.75)}\\f0\\fs${hs(o.pt)}\\cf1 `;
    switch (b.type) {
      case 'title': return `\\pard\\plain\\sb0\\sa${tw(8)}\\f0\\fs${hs(o.pt * 2.2)}\\b\\cf2 ${rtf}\\par\n`;
      case 'subtitle': return `\\pard\\plain\\sa${tw(24)}\\f0\\fs${hs(o.pt * 1.1)}\\i\\cf1 ${rtf}\\par\n`;
      case 'h2': case 'notesHead': return `\\pard\\plain\\keepn\\sb${tw(24)}\\sa${tw(8)}\\f0\\fs${hs(o.pt * 1.45)}\\b\\cf2 ${rtf}\\par\n`;
      case 'h3': return `\\pard\\plain\\keepn\\sb${tw(18)}\\sa${tw(6)}\\f0\\fs${hs(o.pt * 1.2)}\\b\\cf2 ${rtf}\\par\n`;
      case 'h4': return `\\pard\\plain\\keepn\\sb${tw(14)}\\sa${tw(4)}\\f0\\fs${hs(o.pt)}\\b\\cf2 ${rtf}\\par\n`;
      case 'quote': return `\\pard\\plain\\li${tw(32)}\\sl${sl}\\slmult1\\sa${tw(12)}\\f0\\fs${hs(o.pt)}\\i\\cf1 ${rtf}\\par\n`;
      case 'break': return `\\pard\\plain\\qc\\sb${tw(12)}\\sa${tw(12)}\\f0\\fs${hs(o.pt)}\\cf1 *\\tab *\\tab *\\par\n`.replace(/\\tab/g, '  ');
      case 'note': return `\\pard\\plain\\sa${tw(6)}\\f0\\fs${hs(o.pt * 0.88)}\\cf1 ${rtf}\\par\n`;
      case 'li': return `\\pard\\plain\\li${tw(28)}\\fi-${tw(18)}\\sl${sl}\\slmult1\\sa${tw(4)}\\f0\\fs${hs(o.pt)}\\cf1 ${b.marker}\\tab ${rtf}\\par\n`;
      default: return base + rtf + '\\par\n';
    }
  };
  let body = '';
  m.forEach(b => {
    if (b.type === 'li') b.marker = b.list === 'ol' ? `${m.filter(x => x.listId === b.listId).indexOf(b) + 1}.` : '\\u8226?';
    const rtf = b.runs.map(r => {
      if (r.br) return '\\line ';
      if (r.t == null) return '';
      let f = '';
      if (r.b) f += '\\b'; if (r.i) f += '\\i'; if (r.u) f += '\\ul'; if (r.s) f += '\\strike'; if (r.sup) f += '\\super';
      const t = `{${f}${f ? ' ' : ''}${rtfText(r.t)}}`;
      return r.href ? `{\\field{\\*\\fldinst{HYPERLINK "${r.href.replace(/["\\{}]/g, '')}"}}{\\fldrslt{\\ul ${t}}}}` : t;
    }).join('');
    body += para(b, rtf);
  });
  const doc = `{\\rtf1\\ansi\\ansicpg1252\\deff0\\uc1
{\\fonttbl{\\f0\\froman\\fcharset0 ${RTF_FONTS[o.font]};}}
{\\colortbl;\\red${ir}\\green${ig}\\blue${ib};\\red${hr}\\green${hg}\\blue${hb};}
{\\info{\\title ${rtfText(o.title)}}}
\\paperw${tw(o.W)}\\paperh${tw(o.H)}\\margl${tw(o.M)}\\margr${tw(o.M)}\\margt${tw(o.M)}\\margb${tw(o.M)}\\widowctrl
${o.nums ? `{\\footer\\pard\\plain\\qc\\f0\\fs${hs(o.pt * 0.8)}\\chpgn\\par}` : ''}
${body}}`;
  return enc.encode(doc);
}

/* ---------- Word (.docx) ---------- */
const WORD_FONTS = { Literata: 'Literata', Georgia: 'Georgia', 'Times New Roman': 'Times New Roman', Poppins: 'Poppins', Mono: 'Consolas' };
const W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" mc:Ignorable="w14 w15"';
const wt = s => `<w:t xml:space="preserve">${xml(s)}</w:t>`;
const paraId = n => (0x10000000 + n).toString(16).toUpperCase();
export async function toDOCX(m, o) {
  const Z = await o.zip(), z = new Z();
  const tw = px => Math.round(px * 15);
  const rels = [], links = new Map();
  const relLink = href => { if (!links.has(href)) { const id = 'rL' + (links.size + 1); links.set(href, id); rels.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${xml(href)}" TargetMode="External"/>`); } return links.get(href); };
  // comments: each exported comment is a Word comment; replies are comments of their own, threaded under it (Word 2013+)
  const cms = [];   // { wid, n, author, body, parent }
  o.comments.forEach((c, i) => {
    const n = i + 1, wid = cms.length;
    cms.push({ wid, n, author: c.author, body: c.body, pid: paraId(wid) });
    (c.replies || []).forEach(r => cms.push({ wid: cms.length, n, author: r.author, body: r.body, pid: paraId(cms.length), parent: paraId(wid) }));
  });
  const byN = n => cms.filter(c => c.n === n);
  // footnotes: each note reference becomes a real Word footnote (numbered by Word, at the foot of its page)
  const fns = [];
  const run = r => {
    if (r.fn != null) { fns.push(r.fn); return `<w:r><w:rPr><w:rStyle w:val="FootnoteReference"/></w:rPr><w:footnoteReference w:id="${fns.length}"/></w:r>`; }
    if (r.br) return '<w:r><w:br/></w:r>';
    if (r.cmStart) return byN(r.cmStart).map(c => `<w:commentRangeStart w:id="${c.wid}"/>`).join('');
    if (r.cmEnd) return byN(r.cmEnd).map(c => `<w:commentRangeEnd w:id="${c.wid}"/><w:r><w:rPr><w:rStyle w:val="CommentReference"/></w:rPr><w:commentReference w:id="${c.wid}"/></w:r>`).join('');
    let p = '';
    if (r.href) p += '<w:rStyle w:val="Hyperlink"/>';
    if (r.b) p += '<w:b/>'; if (r.i) p += '<w:i/>'; if (r.s) p += '<w:strike/>'; if (r.u && !r.href) p += '<w:u w:val="single"/>';
    if (r.sup) p += '<w:vertAlign w:val="superscript"/>';
    const x = `<w:r>${p ? `<w:rPr>${p}</w:rPr>` : ''}${wt(r.t)}</w:r>`;
    return r.href ? `<w:hyperlink r:id="${relLink(r.href)}" w:history="1">${x}</w:hyperlink>` : x;
  };
  // numbering: one bullet style, one numbered style; every numbered list restarts at 1
  const olIds = [...new Set(m.filter(b => b.list === 'ol').map(b => b.listId))];
  const numOf = b => b.list === 'ul' ? 1 : 2 + olIds.indexOf(b.listId);
  const STY = { title: 'Title', subtitle: 'Subtitle', h2: 'Heading1', notesHead: 'Heading1', h3: 'Heading2', h4: 'Heading3', quote: 'Quote', note: 'NoteText', break: 'Break', li: 'ListParagraph' };
  const body = m.filter(b => !b.fnList && !b.fnDef).map(b => {   // the Notes section: its notes are footnotes now
    let pPr = `<w:pStyle w:val="${STY[b.type] || 'Normal'}"/>`;
    if (b.type === 'li') pPr += `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${numOf(b)}"/></w:numPr>`;
    const inner = b.type === 'break' ? `<w:r>${wt('*  *  *')}</w:r>` : b.runs.map(run).join('');
    return `<w:p><w:pPr>${pPr}</w:pPr>${inner}</w:p>`;
  }).join('\n');
  const head = o.head.replace('#', ''), ink = o.ink.replace('#', ''), font = WORD_FONTS[o.font];
  const sz = Math.round(o.pt * 2), line = Math.round(240 * o.lh);
  const sect = `<w:sectPr>${o.nums ? '<w:footerReference w:type="default" r:id="rFt"/>' : ''}<w:pgSz w:w="${tw(o.W)}" w:h="${tw(o.H)}"/><w:pgMar w:top="${tw(o.M)}" w:right="${tw(o.M)}" w:bottom="${tw(o.M)}" w:left="${tw(o.M)}" w:header="${tw(o.M / 2)}" w:footer="${tw(o.M / 2)}" w:gutter="0"/></w:sectPr>`;
  const bg = o.paper.toUpperCase() !== '#FFFFFF' ? `<w:background w:color="${o.paper.replace('#', '')}"/>` : '';
  z.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document ${W_NS}>${bg}<w:body>
${body}
${sect}</w:body></w:document>`);
  const pstyle = (id, name, rPr, pPr = '', extra = '') => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/>${extra}<w:qFormat/>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${rPr ? `<w:rPr>${rPr}</w:rPr>` : ''}</w:style>`;
  z.file('word/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles ${W_NS}>
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}" w:eastAsia="${font}"/><w:color w:val="${ink}"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/><w:lang w:val="${o.lang}"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="${Math.round(o.pt * 20 * 0.75)}" w:line="${line}" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
${pstyle('Title', 'Title', `<w:b/><w:color w:val="${head}"/><w:sz w:val="${Math.round(sz * 2.2)}"/><w:szCs w:val="${Math.round(sz * 2.2)}"/>`, '<w:spacing w:after="120" w:line="276" w:lineRule="auto"/>')}
${pstyle('Subtitle', 'Subtitle', `<w:i/><w:sz w:val="${Math.round(sz * 1.1)}"/>`, '<w:spacing w:after="480"/>')}
${pstyle('Heading1', 'heading 1', `<w:b/><w:color w:val="${head}"/><w:sz w:val="${Math.round(sz * 1.45)}"/><w:szCs w:val="${Math.round(sz * 1.45)}"/>`, '<w:keepNext/><w:keepLines/><w:spacing w:before="480" w:after="160" w:line="276" w:lineRule="auto"/><w:outlineLvl w:val="0"/>')}
${pstyle('Heading2', 'heading 2', `<w:b/><w:color w:val="${head}"/><w:sz w:val="${Math.round(sz * 1.2)}"/><w:szCs w:val="${Math.round(sz * 1.2)}"/>`, '<w:keepNext/><w:keepLines/><w:spacing w:before="360" w:after="120" w:line="276" w:lineRule="auto"/><w:outlineLvl w:val="1"/>')}
${pstyle('Heading3', 'heading 3', `<w:b/><w:color w:val="${head}"/><w:sz w:val="${Math.round(sz)}"/><w:szCs w:val="${Math.round(sz)}"/>`, '<w:keepNext/><w:keepLines/><w:spacing w:before="280" w:after="80" w:line="276" w:lineRule="auto"/><w:outlineLvl w:val="2"/>')}
${pstyle('Quote', 'Quote', '<w:i/>', `<w:pBdr><w:left w:val="single" w:sz="18" w:space="12" w:color="${head}"/></w:pBdr><w:ind w:left="480"/>`)}
${pstyle('NoteText', 'Note Text', `<w:sz w:val="${Math.round(sz * 0.88)}"/>`, '<w:spacing w:after="80"/>')}
${pstyle('Break', 'Section Break', '', '<w:jc w:val="center"/><w:spacing w:before="240" w:after="240"/>')}
${pstyle('ListParagraph', 'List Paragraph', '', '<w:spacing w:after="60"/><w:ind w:left="720"/><w:contextualSpacing/>')}
<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="${head === ink ? '2F5DAA' : head}"/><w:u w:val="single"/></w:rPr></w:style>
<w:style w:type="character" w:styleId="CommentReference"><w:name w:val="annotation reference"/><w:rPr><w:sz w:val="16"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="CommentText"><w:name w:val="annotation text"/><w:basedOn w:val="Normal"/><w:rPr><w:sz w:val="20"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="FootnoteText"><w:name w:val="footnote text"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:sz w:val="${Math.round(sz * 0.8)}"/><w:szCs w:val="${Math.round(sz * 0.8)}"/></w:rPr></w:style>
<w:style w:type="character" w:styleId="FootnoteReference"><w:name w:val="footnote reference"/><w:rPr><w:vertAlign w:val="superscript"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/><w:spacing w:after="0"/></w:pPr><w:rPr><w:sz w:val="${Math.round(sz * 0.8)}"/></w:rPr></w:style>
</w:styles>`);
  const lvl = ol => `<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${ol ? 'decimal' : 'bullet'}"/><w:lvlText w:val="${ol ? '%1.' : '•'}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl>`;
  z.file('word/numbering.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering ${W_NS}>
<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/>${lvl(false)}</w:abstractNum>
<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="singleLevel"/>${lvl(true)}</w:abstractNum>
<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
${olIds.map((_, i) => `<w:num w:numId="${2 + i}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join('\n')}
</w:numbering>`);
  const types = [
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>',
    '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>',
    '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>',
    '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>',
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
  ];
  rels.push('<Relationship Id="rSt" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>');
  rels.push('<Relationship Id="rNm" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>');
  rels.push('<Relationship Id="rSe" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>');
  z.file('word/settings.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings ${W_NS}>${bg ? '<w:displayBackgroundShape/>' : ''}<w:defaultTabStop w:val="720"/>${fns.length ? '<w:footnotePr><w:footnote w:id="-1"/><w:footnote w:id="0"/></w:footnotePr>' : ''}<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);
  if (o.nums) {
    z.file('word/footer1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr ${W_NS}><w:p><w:pPr><w:pStyle w:val="Footer"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`);
    rels.push('<Relationship Id="rFt" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>');
    types.push('<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>');
  }
  if (fns.length) {
    z.file('word/footnotes.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:footnotes ${W_NS}><w:footnote w:type="separator" w:id="-1"><w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:r><w:separator/></w:r></w:p></w:footnote><w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>
${fns.map((t, i) => `<w:footnote w:id="${i + 1}"><w:p><w:pPr><w:pStyle w:val="FootnoteText"/></w:pPr><w:r><w:rPr><w:rStyle w:val="FootnoteReference"/></w:rPr><w:footnoteRef/></w:r><w:r>${wt(' ' + t)}</w:r></w:p></w:footnote>`).join('')}</w:footnotes>`);
    rels.push('<Relationship Id="rFn" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footnotes" Target="footnotes.xml"/>');
    types.push('<Override PartName="/word/footnotes.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml"/>');
  }
  if (cms.length) {
    const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    const ini = a => a.split(/\s+/).map(w => w[0] || '').join('').slice(0, 3).toUpperCase();
    z.file('word/comments.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:comments ${W_NS}>${cms.map(c => `<w:comment w:id="${c.wid}" w:author="${xml(c.author)}" w:date="${now}" w:initials="${xml(ini(c.author))}">${String(c.body).split('\n').map((l, i, a) => `<w:p${i === a.length - 1 ? ` w14:paraId="${c.pid}" w14:textId="77777777"` : ''}><w:pPr><w:pStyle w:val="CommentText"/></w:pPr>${i === 0 ? '<w:r><w:rPr><w:rStyle w:val="CommentReference"/></w:rPr><w:annotationRef/></w:r>' : ''}<w:r>${wt(l)}</w:r></w:p>`).join('')}</w:comment>`).join('\n')}</w:comments>`);
    z.file('word/commentsExtended.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w15:commentsEx ${W_NS}>${cms.map(c => `<w15:commentEx w15:paraId="${c.pid}"${c.parent ? ` w15:paraIdParent="${c.parent}"` : ''} w15:done="0"/>`).join('')}</w15:commentsEx>`);
    rels.push('<Relationship Id="rCm" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments" Target="comments.xml"/>');
    rels.push('<Relationship Id="rCx" Type="http://schemas.microsoft.com/office/2011/relationships/commentsExtended" Target="commentsExtended.xml"/>');
    types.push('<Override PartName="/word/comments.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"/>');
    types.push('<Override PartName="/word/commentsExtended.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.commentsExtended+xml"/>');
  }
  z.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>`);
  z.file('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xml(o.title)}</dc:title>${o.author ? `<dc:creator>${xml(o.author)}</dc:creator>` : ''}<dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</dcterms:created></cp:coreProperties>`);
  z.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
  z.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${types.join('')}</Types>`);
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

/* ---------- OpenDocument (.odt) ---------- */
const ODF_NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" xmlns:loext="urn:org:documentfoundation:names:experimental:office:xmlns:loext:1.0" office:version="1.3"';
export async function toODT(m, o) {
  const Z = await o.zip(), z = new Z();
  const inch = px => (px / 96).toFixed(4) + 'in';
  // one automatic text style per combination of bold / italic / underline / strike / superscript
  const tstyles = new Map();
  const tstyle = r => {
    const k = ['b', 'i', 'u', 's', 'sup'].filter(x => r[x]).join('');
    if (!k) return null;
    if (!tstyles.has(k)) {
      const p = (r.b ? ' fo:font-weight="bold"' : '') + (r.i ? ' fo:font-style="italic"' : '') + (r.u ? ' style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color"' : '') + (r.s ? ' style:text-line-through-style="solid"' : '') + (r.sup ? ' style:text-position="super 58%"' : '');
      tstyles.set(k, { name: 'T' + (tstyles.size + 1), p });
    }
    return tstyles.get(k).name;
  };
  const now = new Date().toISOString().replace(/\.\d+Z$/, '');
  const cmXML = (c, name, parent) => `<office:annotation office:name="${name}"${parent ? ` loext:parent-name="${parent}"` : ''}><dc:creator>${xml(c.author)}</dc:creator><dc:date>${now}</dc:date>${String(c.body).split('\n').map(l => `<text:p>${xml(l)}</text:p>`).join('')}</office:annotation>`;
  let fnN = 0;   // footnotes: each note reference becomes a real footnote, numbered by LibreOffice
  const inl = runs => runs.map(r => {
    if (r.fn != null) { fnN++; return `<text:note text:id="ftn${fnN}" text:note-class="footnote"><text:note-citation>${fnN}</text:note-citation><text:note-body><text:p text:style-name="Footnote">${xml(r.fn)}</text:p></text:note-body></text:note>`; }
    if (r.br) return '<text:line-break/>';
    if (r.cmStart) {
      const c = o.comments[r.cmStart - 1]; if (!c) return '';
      return cmXML(c, `c${r.cmStart}`) + (c.replies || []).map((x, i) => cmXML(x, `c${r.cmStart}r${i}`, `c${r.cmStart}`)).join('');
    }
    if (r.cmEnd) { const c = o.comments[r.cmEnd - 1]; return c ? `<office:annotation-end office:name="c${r.cmEnd}"/>` + (c.replies || []).map((x, i) => `<office:annotation-end office:name="c${r.cmEnd}r${i}"/>`).join('') : ''; }
    let t = xml(r.t).replace(/ {2,}/g, s => ' ' + `<text:s text:c="${s.length - 1}"/>`);
    const st = tstyle(r); if (st) t = `<text:span text:style-name="${st}">${t}</text:span>`;
    if (r.href) t = `<text:a xlink:type="simple" xlink:href="${xml(r.href)}">${t}</text:a>`;
    return t;
  }).join('');
  const P = { title: 'Title', subtitle: 'Subtitle', quote: 'Quotations', note: 'Note', break: 'Break', p: 'Text_20_body' };
  let body = '', open = null;
  const close = () => { if (open) { body += '</text:list>\n'; open = null; } };
  m.filter(b => !b.fnList && !b.fnDef).forEach(b => {   // the Notes section: its notes are footnotes now
    if (b.type !== 'li' || !open || open.listId !== b.listId) close();
    const t = inl(b.runs);
    if (b.type === 'li') {
      if (!open) { open = b; body += `<text:list text:style-name="${b.list === 'ol' ? 'LNum' : 'LBul'}"${b.list === 'ol' ? ' text:continue-numbering="false"' : ''}>`; }
      body += `<text:list-item><text:p text:style-name="List_20_Item">${t}</text:p></text:list-item>`; return;
    }
    if (b.type === 'h2' || b.type === 'notesHead') body += `<text:h text:style-name="Heading_20_1" text:outline-level="1">${t}</text:h>\n`;
    else if (b.type === 'h3') body += `<text:h text:style-name="Heading_20_2" text:outline-level="2">${t}</text:h>\n`;
    else if (b.type === 'h4') body += `<text:h text:style-name="Heading_20_3" text:outline-level="3">${t}</text:h>\n`;
    else body += `<text:p text:style-name="${P[b.type] || 'Text_20_body'}">${b.type === 'break' ? '*  *  *' : t}</text:p>\n`;
  });
  close();
  z.file('mimetype', 'application/vnd.oasis.opendocument.text', { compression: 'STORE' });
  z.file('content.xml', `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content ${ODF_NS}>
<office:font-face-decls><style:font-face style:name="${WORD_FONTS[o.font]}" svg:font-family="'${WORD_FONTS[o.font]}'"/></office:font-face-decls>
<office:automatic-styles>${[...tstyles.values()].map(s => `<style:style style:name="${s.name}" style:family="text"><style:text-properties${s.p}/></style:style>`).join('')}</office:automatic-styles>
<office:body><office:text>
${body}</office:text></office:body></office:document-content>`);
  const pt = n => (o.pt * n).toFixed(1) + 'pt', lh = Math.round(o.lh * 100) + '%';
  const ps = (name, display, props, text = '', parent = 'Standard', next = 'Text_20_body', extra = '') => `<style:style style:name="${name}" style:display-name="${display}" style:family="paragraph" style:parent-style-name="${parent}" style:next-style-name="${next}"${extra}><style:paragraph-properties${props}/>${text ? `<style:text-properties${text}/>` : ''}</style:style>`;
  z.file('styles.xml', `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles ${ODF_NS}>
<office:font-face-decls><style:font-face style:name="${WORD_FONTS[o.font]}" svg:font-family="'${WORD_FONTS[o.font]}'"/></office:font-face-decls>
<office:styles>
<style:default-style style:family="paragraph"><style:paragraph-properties fo:line-height="${lh}"/><style:text-properties style:font-name="${WORD_FONTS[o.font]}" fo:font-size="${pt(1)}" fo:color="${o.ink}" fo:language="${o.lang.split('-')[0]}" fo:country="${(o.lang.split('-')[1] || 'US').toUpperCase()}"/></style:default-style>
<style:style style:name="Standard" style:family="paragraph" style:class="text"/>
${ps('Text_20_body', 'Text body', ` fo:margin-top="0in" fo:margin-bottom="${pt(0.75)}"`)}
${ps('Title', 'Title', ' fo:margin-bottom="6pt" fo:line-height="115%"', ` fo:font-size="${pt(2.2)}" fo:font-weight="bold" fo:color="${o.head}"`, 'Standard', 'Subtitle', ' style:class="chapter"')}
${ps('Subtitle', 'Subtitle', ' fo:margin-bottom="24pt"', ` fo:font-size="${pt(1.1)}" fo:font-style="italic"`, 'Standard', 'Text_20_body', ' style:class="chapter"')}
${ps('Heading_20_1', 'Heading 1', ' fo:margin-top="24pt" fo:margin-bottom="8pt" fo:keep-with-next="always" fo:line-height="115%"', ` fo:font-size="${pt(1.45)}" fo:font-weight="bold" fo:color="${o.head}"`, 'Standard', 'Text_20_body', ' style:default-outline-level="1" style:class="text"')}
${ps('Heading_20_2', 'Heading 2', ' fo:margin-top="18pt" fo:margin-bottom="6pt" fo:keep-with-next="always" fo:line-height="115%"', ` fo:font-size="${pt(1.2)}" fo:font-weight="bold" fo:color="${o.head}"`, 'Standard', 'Text_20_body', ' style:default-outline-level="2" style:class="text"')}
${ps('Heading_20_3', 'Heading 3', ' fo:margin-top="14pt" fo:margin-bottom="4pt" fo:keep-with-next="always" fo:line-height="115%"', ` fo:font-size="${pt(1)}" fo:font-weight="bold" fo:color="${o.head}"`, 'Standard', 'Text_20_body', ' style:default-outline-level="3" style:class="text"')}
${ps('Quotations', 'Quotations', ` fo:margin-left="0.33in" fo:margin-bottom="${pt(0.75)}" fo:border-left="1.5pt solid ${o.head}" fo:padding-left="0.12in"`, ' fo:font-style="italic"')}
${ps('Note', 'Note', ' fo:margin-bottom="4pt"', ` fo:font-size="${pt(0.88)}"`)}
${ps('Footnote', 'Footnote', ' fo:margin-left="0.2in" fo:text-indent="-0.2in" fo:margin-bottom="0pt" fo:line-height="100%"', ` fo:font-size="${pt(0.8)}"`, 'Standard', 'Footnote', ' style:class="extra"')}
${ps('Break', 'Section break', ' fo:text-align="center" fo:margin-top="12pt" fo:margin-bottom="12pt"')}
${ps('List_20_Item', 'List Item', ' fo:margin-bottom="3pt"')}
${ps('Footer', 'Footer', ' fo:text-align="center"', ` fo:font-size="${pt(0.8)}"`, 'Standard', 'Footer')}
<text:list-style style:name="LBul"><text:list-level-style-bullet text:level="1" text:bullet-char="•"><style:list-level-properties text:list-level-position-and-space-mode="label-alignment"><style:list-level-label-alignment text:label-followed-by="listtab" text:list-tab-stop-position="0.5in" fo:text-indent="-0.25in" fo:margin-left="0.5in"/></style:list-level-properties></text:list-level-style-bullet></text:list-style>
<text:list-style style:name="LNum"><text:list-level-style-number text:level="1" style:num-suffix="." style:num-format="1"><style:list-level-properties text:list-level-position-and-space-mode="label-alignment"><style:list-level-label-alignment text:label-followed-by="listtab" text:list-tab-stop-position="0.5in" fo:text-indent="-0.25in" fo:margin-left="0.5in"/></style:list-level-properties></text:list-level-style-number></text:list-style>
</office:styles>
<office:automatic-styles><style:page-layout style:name="PL"><style:page-layout-properties fo:page-width="${inch(o.W)}" fo:page-height="${inch(o.H)}" fo:margin-top="${inch(o.M)}" fo:margin-bottom="${inch(o.nums ? o.M / 2 : o.M)}" fo:margin-left="${inch(o.M)}" fo:margin-right="${inch(o.M)}"${o.paper.toUpperCase() !== '#FFFFFF' ? ` fo:background-color="${o.paper}"` : ''}/>${o.nums ? `<style:footer-style><style:header-footer-properties fo:min-height="0in" fo:margin-top="${inch(o.M / 2)}"/></style:footer-style>` : ''}</style:page-layout></office:automatic-styles>
<office:master-styles><style:master-page style:name="Standard" style:page-layout-name="PL">${o.nums ? '<style:footer><text:p text:style-name="Footer"><text:page-number text:select-page="current">1</text:page-number></text:p></style:footer>' : ''}</style:master-page></office:master-styles>
</office:document-styles>`);
  z.file('meta.xml', `<?xml version="1.0" encoding="UTF-8"?>
<office:document-meta ${ODF_NS}><office:meta><dc:title>${xml(o.title)}</dc:title>${o.author ? `<meta:initial-creator>${xml(o.author)}</meta:initial-creator>` : ''}<meta:creation-date>${now}</meta:creation-date><meta:generator>Wraither</meta:generator></office:meta></office:document-meta>`);
  z.file('META-INF/manifest.xml', `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3">
<manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>
<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>
<manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`);
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE', mimeType: 'application/vnd.oasis.opendocument.text' });
}

/* ---------- entry ---------- */
const BUILDERS = { md: toMarkdown, txt: toText, html: toHTML, epub: toEPUB, rtf: toRTF, docx: toDOCX, odt: toODT };
export async function build(fmt, blocks, opts) {
  const f = BUILDERS[fmt]; if (!f) throw new Error('no such format: ' + fmt);
  return f(model(blocks), opts);
}
window.EXPORT = { build, model };
