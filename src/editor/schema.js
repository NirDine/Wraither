// The document schema. It mirrors the prototype's page HTML exactly, so ProseMirror draws the same elements and
// classes the stylesheet already styles, and the HTML saved in files/ reads back unchanged.
//
//   blocks:  div.meta · h1 (title) · p.sub (subtitle) · p · h2 · h3 · blockquote · ul/ol > li · hr.sbreak
//   inline:  text · br · span.cite (citation chip) · sup.fn (footnote marker) · i.bm-a (bookmark)
//   marks:   a (link) · span.cm (comment) · span.il (idea link) · ins.rv / del.rv (review) ·
//            span[style=background-color] (highlight) · span.typo · b · i · u · s
import { Schema } from 'prosemirror-model';

// Classes the app paints on for a moment (selection, focus dimming, flashes…). They never go into the document.
export const TRANSIENT = new Set(['sel', 'flash', 'cur', 'hl', 'pending', 'drag', 'on', 'dim', 'resolved', 'ProseMirror-selectednode']);
const keepClasses = el => [...el.classList].filter(c => !TRANSIENT.has(c)).join(' ');
const dataAttrs = el => {
  const o = {};
  // data-bm is the bookmark's drawing index, renumbered by the app on every redraw: not part of the file
  for (const a of el.attributes) if (a.name.startsWith('data-') && a.name !== 'data-bm') o[a.name] = a.value;
  return o;
};
// the persistent part of an element: its lasting classes and data-* attributes
export const domAttrs = el => ({ cls: keepClasses(el), data: dataAttrs(el) });
const out = (attrs, extra = {}) => {
  const o = { ...extra, ...(attrs.data || {}) };
  if (attrs.cls) o.class = extra.class ? `${extra.class} ${attrs.cls}`.trim() : attrs.cls;
  return o;
};
const blockAttrs = { cls: { default: '' }, data: { default: {} } };

const nodes = {
  doc: { content: 'block+' },
  text: { group: 'inline' },

  // "Draft" label above the title: not editable, its text is the file's status
  meta: {
    group: 'block', atom: true, selectable: false, attrs: { text: { default: 'Draft' }, ...blockAttrs },
    parseDOM: [{ tag: 'div.meta', getAttrs: el => ({ text: el.textContent, cls: keepClasses(el).replace(/\bmeta\b/, '').trim(), data: dataAttrs(el) }) }],
    toDOM: n => ['div', out(n.attrs, { class: 'meta', contenteditable: 'false' }), n.attrs.text]
  },
  paragraph: {
    group: 'block', content: 'inline*', attrs: blockAttrs,
    parseDOM: [{ tag: 'p', getAttrs: domAttrs }, { tag: 'div', getAttrs: el => (el.matches('.meta,.fnotes') ? false : domAttrs(el)), priority: 10 }],
    toDOM: n => ['p', out(n.attrs), 0]
  },
  heading: {
    group: 'block', content: 'inline*', defining: true, attrs: { level: { default: 2 }, ...blockAttrs },
    parseDOM: [1, 2, 3, 4, 5, 6].map(l => ({ tag: 'h' + l, getAttrs: el => ({ level: Math.min(l, 3), ...domAttrs(el) }) })),
    toDOM: n => ['h' + n.attrs.level, out(n.attrs), 0]
  },
  // quotes hold their text directly, as the prototype writes them
  blockquote: {
    group: 'block', content: 'inline*', defining: true, attrs: blockAttrs,
    parseDOM: [{ tag: 'blockquote', getAttrs: domAttrs }],
    toDOM: n => ['blockquote', out(n.attrs), 0]
  },
  bullet_list: {
    group: 'block', content: 'list_item+', attrs: blockAttrs,
    parseDOM: [{ tag: 'ul', getAttrs: domAttrs }], toDOM: n => ['ul', out(n.attrs), 0]
  },
  ordered_list: {
    group: 'block', content: 'list_item+', attrs: blockAttrs,
    parseDOM: [{ tag: 'ol', getAttrs: domAttrs }], toDOM: n => ['ol', out(n.attrs), 0]
  },
  // list items hold their text directly too (no paragraph inside)
  list_item: {
    content: 'inline*', defining: true, attrs: blockAttrs,
    parseDOM: [{ tag: 'li', getAttrs: domAttrs }], toDOM: n => ['li', out(n.attrs), 0]
  },
  sbreak: {
    group: 'block', atom: true, selectable: true, attrs: blockAttrs,
    parseDOM: [{ tag: 'hr', getAttrs: el => ({ cls: keepClasses(el).replace(/\bsbreak\b/, '').trim(), data: dataAttrs(el) }) }],
    toDOM: n => ['hr', out(n.attrs, { class: 'sbreak', contenteditable: 'false' })]
  },

  hard_break: {
    group: 'inline', inline: true, selectable: false,
    parseDOM: [
      { tag: 'br.ProseMirror-trailingBreak', ignore: true, priority: 60 },
      // a lone <br> only keeps an empty paragraph open; it isn't a line break
      { tag: 'br', getAttrs: el => (el.parentNode && el.parentNode.childNodes.length === 1 ? false : null) }
    ],
    toDOM: () => ['br']
  },
  cite: {
    group: 'inline', inline: true, atom: true, attrs: blockAttrs,
    parseDOM: [{ tag: 'span.cite', priority: 60, getAttrs: el => ({ cls: keepClasses(el).replace(/\bcite\b/, '').trim(), data: dataAttrs(el) }) }],
    toDOM: n => ['span', out(n.attrs, { class: 'cite', contenteditable: 'false' })]
  },
  // the number inside is drawn by the app from reading order; only the note's id and text are stored
  fn: {
    group: 'inline', inline: true, atom: true, attrs: blockAttrs,
    parseDOM: [{ tag: 'sup.fn', priority: 60, getAttrs: el => ({ cls: keepClasses(el).replace(/\bfn\b/, '').trim(), data: dataAttrs(el) }) }],
    toDOM: n => ['sup', out(n.attrs, { class: 'fn', contenteditable: 'false' })]
  },
  bookmark: {
    group: 'inline', inline: true, atom: true, selectable: false, attrs: blockAttrs,
    parseDOM: [{ tag: 'i.bm-a', priority: 60, getAttrs: el => ({ cls: keepClasses(el).replace(/\bbm-a\b/, '').trim(), data: dataAttrs(el) }) }],
    toDOM: n => ['i', out(n.attrs, { class: 'bm-a', contenteditable: 'false' })]
  }
};

const idMark = (cls, extra = {}) => ({
  attrs: { id: { default: '' }, ...blockAttrs }, inclusive: false, excludes: '', ...extra,
  parseDOM: [{ tag: `span.${cls}`, priority: 55, getAttrs: el => ({ id: el.dataset.id || '', cls: keepClasses(el).split(' ').filter(c => c !== cls).join(' '), data: Object.fromEntries(Object.entries(dataAttrs(el)).filter(([k]) => k !== 'data-id')) }) }],
  toDOM: m => ['span', out(m.attrs, { class: cls, 'data-id': m.attrs.id })]
});

const marks = {
  link: {
    attrs: { href: { default: '#' } }, inclusive: false,
    parseDOM: [{ tag: 'a[href]', getAttrs: el => ({ href: el.getAttribute('href') }) }],
    toDOM: m => ['a', { href: m.attrs.href }]
  },
  cm: idMark('cm'),
  il: idMark('il'),
  rvins: {
    attrs: { rv: { default: '' } }, inclusive: false,
    parseDOM: [{ tag: 'ins.rv', getAttrs: el => ({ rv: el.dataset.rv || '' }) }],
    toDOM: m => ['ins', { class: 'rv', 'data-rv': m.attrs.rv }]
  },
  rvdel: {
    attrs: { rv: { default: '' } }, inclusive: false,
    parseDOM: [{ tag: 'del.rv', priority: 60, getAttrs: el => ({ rv: el.dataset.rv || '' }) }],
    toDOM: m => ['del', { class: 'rv', 'data-rv': m.attrs.rv, contenteditable: 'false' }]
  },
  // highlight, as the prototype's hiliteColor writes it
  hl: {
    attrs: { color: { default: 'rgba(242, 182, 97, 0.28)' } }, inclusive: false,
    parseDOM: [{ tag: 'span', priority: 40, getAttrs: el => { const c = el.style.backgroundColor; return c && c !== 'transparent' && !el.classList.length ? { color: c } : false; } }],
    toDOM: m => ['span', { style: `background-color: ${m.attrs.color};` }]
  },
  typo: { inclusive: false, parseDOM: [{ tag: 'span.typo', priority: 55 }], toDOM: () => ['span', { class: 'typo' }] },
  strong: {
    parseDOM: [{ tag: 'b' }, { tag: 'strong' }, { style: 'font-weight', getAttrs: v => /^(bold|[6-9]00)$/.test(v) && null }],
    toDOM: () => ['b', 0]
  },
  em: {
    parseDOM: [{ tag: 'i', getAttrs: el => (el.classList.contains('bm-a') ? false : null) }, { tag: 'em' }, { style: 'font-style=italic' }],
    toDOM: () => ['i', 0]
  },
  u: { parseDOM: [{ tag: 'u' }], toDOM: () => ['u', 0] },
  s: { parseDOM: [{ tag: 's' }, { tag: 'strike' }, { tag: 'del', getAttrs: el => (el.classList.contains('rv') ? false : null) }], toDOM: () => ['s', 0] }
};

// UI pieces the app draws inside the text (comment corner marks): never part of the document
export const UI_SELECTOR = '.mk';
nodes.paragraph.parseDOM.unshift({ tag: 'span.mk', ignore: true, priority: 70 });
nodes.paragraph.parseDOM.unshift({ tag: 'img.ProseMirror-separator', ignore: true, priority: 70 });

export const schema = new Schema({ nodes, marks });
