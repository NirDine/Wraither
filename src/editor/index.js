// The writing page, now a ProseMirror editor. It is mounted on the existing <article id="page">, so every style,
// measurement and query in app.js keeps working on the same element and the same HTML.
//
// Bridge for the prototype code (app.js), until each feature talks to the editor directly:
//  • page.innerHTML reads the document as HTML and writing it replaces the document (tab switch, undo, versions)
//  • document.execCommand / queryCommandState on the page become editor commands (bold, lists, insertText…)
//  • page.contentEditable switches the editor between editable and read-only
//  • DOM changes app.js makes inside the page (wrapping a comment, adding a footnote) are read back by
//    ProseMirror's own DOM observer; classes and styles the app paints on (selection, focus dimming, the
//    comment corner marks) are ignored, so they never reach the document.
import { EditorState, TextSelection, NodeSelection, Plugin, PluginKey } from 'prosemirror-state';
import { EditorView, Decoration, DecorationSet } from 'prosemirror-view';
import { DOMParser as PMParser, DOMSerializer, Fragment } from 'prosemirror-model';
import { keymap } from 'prosemirror-keymap';
import { inputRules, InputRule, undoInputRule } from 'prosemirror-inputrules';
import { baseKeymap, toggleMark, setBlockType, splitBlock, chainCommands, exitCode } from 'prosemirror-commands';
import { schema, domAttrs, TRANSIENT, UI_SELECTOR } from './schema.js';
import { spellPlugin, completePlugin, spell, complete } from './spell.js';

const parser = PMParser.fromSchema(schema);
const serializer = DOMSerializer.fromSchema(schema);
const S = schema.nodes, M = schema.marks;

export function htmlToDoc(html) {
  const box = document.createElement('div'); box.innerHTML = html || '';
  // Spaces the writer typed stay as typed (two in a row, one at the end of a line): collapsing them made undo,
  // redo and reopening a file give back different text than was saved. Whitespace with a line break or a tab in it
  // is only the HTML's layout (between blocks, or an imported file's indenting): it goes, or reads as one space.
  const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), drop = [];
  for (let t; (t = w.nextNode());) {
    if (!/[\n\r\t]/.test(t.data)) continue;
    const between = t.parentNode === box || /^(DIV|BLOCKQUOTE|UL|OL|LI|TABLE|THEAD|TBODY|TR|SECTION|ARTICLE|ASIDE)$/.test(t.parentNode.nodeName);
    if (!/\S/.test(t.data) && between) drop.push(t); else t.data = t.data.replace(/[ \t\r\n]*[\t\r\n][ \t\r\n]*/g, ' ');
  }
  drop.forEach(t => t.remove());
  const d = parser.parse(box, { preserveWhitespace: true });
  return d.childCount ? d : S.doc.create(null, S.paragraph.create());
}
// one block per line, as the prototype's HTML was written (and so text read from it keeps words apart)
export function docToHTML(d) {
  const parts = [];
  d.forEach(block => {
    const box = document.createElement('div');
    box.appendChild(serializer.serializeNode(block));
    parts.push(box.innerHTML);
  });
  return parts.join('\n');
}

/* ---------- node and mark views: ignore what the app paints on ---------- */
const isUI = n => n.nodeType === 1 && n.matches && (n.matches(UI_SELECTOR) || n.closest?.(UI_SELECTOR));
const onlyUI = m => m.type === 'childList' && [...m.addedNodes, ...m.removedNodes].length > 0 && [...m.addedNodes, ...m.removedNodes].every(isUI);
const sameAttrs = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// blocks and atoms: class / style changes are the app's paint; a real data-* change (a footnote's text, a
// citation's label) is copied into the document
function makeView(node, view, getPos) {
  const spec = node.type.spec.toDOM(node);
  const { dom, contentDOM } = DOMSerializer.renderSpec(document, spec);
  let pending = 0;
  const nv = {
    dom, contentDOM,
    update(n) {
      // another kind of block, or a heading of another level (h2 → h3): a new element, since the tag itself changes
      if (n.type !== node.type || n.attrs.level !== node.attrs.level) return false;
      if (!sameAttrs(n.attrs, node.attrs)) {
        // re-draw the attributes, keep the app's transient classes
        const fresh = DOMSerializer.renderSpec(document, n.type.spec.toDOM(n)).dom;
        const keep = [...dom.classList].filter(c => TRANSIENT.has(c));
        for (const a of [...dom.attributes]) if (a.name !== 'style' && !fresh.hasAttribute(a.name)) dom.removeAttribute(a.name);
        for (const a of fresh.attributes) dom.setAttribute(a.name, a.value);
        keep.forEach(c => dom.classList.add(c));
        if (n.type === S.meta && dom.textContent !== n.attrs.text) dom.textContent = n.attrs.text;
      }
      node = n; return true;
    },
    ignoreMutation(m) {
      if (m.type === 'selection') return false;
      if (onlyUI(m)) return true;
      if (m.type === 'attributes') {
        // class: only a saved class taken off counts (Accept on a suggested paragraph drops "rvp"); classes put on are paint
        if ((m.attributeName.startsWith('data-') && m.attributeName !== 'data-bm') || m.attributeName === 'class') {
          clearTimeout(pending);
          pending = setTimeout(() => {
            const pos = getPos(); if (pos == null) return;
            const cur = view.state.doc.nodeAt(pos); if (!cur || cur.type !== node.type) return;
            const a = domAttrs(dom), cls = (cur.attrs.cls || '').split(' ').filter(c => c && dom.classList.contains(c)).join(' ');
            const next = { ...cur.attrs, data: a.data, ...('cls' in cur.attrs ? { cls } : {}) };
            if (!sameAttrs(next, cur.attrs)) view.dispatch(view.state.tr.setNodeMarkup(pos, null, next).setMeta('addToHistory', false));
          });
        }
        return true;
      }
      // atoms own their inside (the footnote number, the meta label)
      if (!contentDOM) {
        if (node.type === S.meta && m.type !== 'attributes') {
          const pos = getPos(), t = dom.textContent;
          if (pos != null && t !== node.attrs.text) requestAnimationFrame(() => view.dispatch(view.state.tr.setNodeMarkup(pos, null, { ...node.attrs, text: t })));
        }
        return true;
      }
      return false;
    },
    stopEvent: () => false
  };
  return nv;
}
const nodeViews = Object.fromEntries(['paragraph', 'heading', 'blockquote', 'bullet_list', 'ordered_list', 'list_item', 'meta', 'sbreak', 'cite', 'fn', 'bookmark'].map(k => [k, makeView]));

// marks: the comment / idea spans get classes, colours and corner marks painted on by the app
function makeMarkView(mark) {
  const { dom, contentDOM } = DOMSerializer.renderSpec(document, mark.type.spec.toDOM(mark, true));
  // only on screen, never in the file: where the link goes
  if (mark.type === M.link) dom.title = `${mark.attrs.href.replace(/^mailto:/, '')}  ·  Ctrl+click to open`;
  return { dom, contentDOM: contentDOM || dom, ignoreMutation: m => m.type === 'attributes' || onlyUI(m) };
}
const markViews = { cm: makeMarkView, il: makeMarkView, hl: makeMarkView, link: makeMarkView };

/* ---------- commands ---------- */
const markOf = name => ({ bold: M.strong, italic: M.em, underline: M.u, strikethrough: M.s, strikeThrough: M.s })[name];
function isMarkActive(state, type) {
  const { from, $from, to, empty } = state.selection;
  if (empty) return !!type.isInSet(state.storedMarks || $from.marks());
  return state.doc.rangeHasMark(from, to, type);
}
function blockRange(state) {
  const { $from, $to } = state.selection;
  return { from: $from.before(Math.min($from.depth, $from.depth)), to: $to.after($to.depth) };
}
// lists: wrap the selected blocks in a list (each block becomes an item), or unwrap them back into paragraphs
function toggleList(listType) {
  return (state, dispatch) => {
    const { $from, $to } = state.selection;
    const inList = d => { for (let i = d.depth; i > 0; i--) if (d.node(i).type === S.list_item) return i; return 0; };
    const li = inList($from);
    if (li) {
      const listDepth = li - 1, list = $from.node(listDepth), start = $from.before(listDepth), end = $from.after(listDepth);
      if (list.type === listType) {   // same list again: back to paragraphs
        const paras = []; list.forEach(item => paras.push(S.paragraph.create(null, item.content)));
        if (dispatch) dispatch(state.tr.replaceWith(start, end, paras).scrollIntoView());
      } else if (dispatch) dispatch(state.tr.setNodeMarkup(start, listType));
      return true;
    }
    const from = $from.before(1), to = $to.after(1), items = [];
    state.doc.nodesBetween(from, to, (n, pos) => {
      if (pos < from || pos >= to) return false;
      if (n.isTextblock) { items.push(S.list_item.create(null, n.content)); return false; }
      return !n.isAtom;
    });
    if (!items.length) return false;
    if (dispatch) {
      const tr = state.tr.replaceWith(from, to, listType.create(null, items));
      tr.setSelection(TextSelection.near(tr.doc.resolve(from + 2))); dispatch(tr.scrollIntoView());
    }
    return true;
  };
}
// Enter on an empty list item leaves the list
const exitEmptyItem = (state, dispatch) => {
  const { $from, empty } = state.selection;
  if (!empty || $from.parent.type !== S.list_item || $from.parent.content.size) return false;
  const listDepth = $from.depth - 1, list = $from.node(listDepth), idx = $from.index(listDepth);
  const listStart = $from.before(listDepth), listEnd = $from.after(listDepth);
  if (!dispatch) return true;
  const before = [], after = [];
  list.forEach((it, _, i) => { if (i < idx) before.push(it); else if (i > idx) after.push(it); });
  const parts = [];
  if (before.length) parts.push(list.type.create(list.attrs, before));
  parts.push(S.paragraph.create());
  if (after.length) parts.push(list.type.create(list.attrs, after));
  const tr = state.tr.replaceWith(listStart, listEnd, parts);
  let p = listStart; if (before.length) p += parts[0].nodeSize;
  tr.setSelection(TextSelection.create(tr.doc, p + 1)); dispatch(tr.scrollIntoView());
  return true;
};
// "---" or "***" alone on a line, then Enter: a section break (Settings › Typing shortcuts)
const sectionBreakShortcut = (state, dispatch) => {
  const { $from, empty } = state.selection;
  if (!empty || !window.SET?.mdkeys || $from.parent.type !== S.paragraph || $from.depth !== 1) return false;
  if (!/^(-{3}|\*{3}|—-)$/.test($from.parent.textContent.trim())) return false;
  if (dispatch) {
    const start = $from.before(1), end = $from.after(1);
    const tr = state.tr.replaceWith(start, end, [S.sbreak.create(), S.paragraph.create()]);
    tr.setSelection(TextSelection.create(tr.doc, start + 2)); dispatch(tr.scrollIntoView());
  }
  return true;
};
// Enter at the end of a heading or the subtitle starts a plain paragraph
const plainAfter = (state, dispatch) => {
  const { $from, empty } = state.selection;
  if (!empty || $from.parentOffset !== $from.parent.content.size) return false;
  const t = $from.parent;
  if (!(t.type === S.heading || t.type === S.blockquote || (t.type === S.paragraph && t.attrs.cls))) return false;
  if (dispatch) {
    const at = $from.after($from.depth);
    const tr = state.tr.insert(at, S.paragraph.create());
    tr.setSelection(TextSelection.create(tr.doc, at + 1)); dispatch(tr.scrollIntoView());
  }
  return true;
};

function setBlock(tag) {
  tag = String(tag || 'p').toLowerCase().replace(/[<>]/g, '');
  if (/^h[1-6]$/.test(tag)) return setBlockType(S.heading, { level: Math.min(+tag[1], 4) });
  if (tag === 'blockquote') return setBlockType(S.blockquote);
  if (tag === 'sub') return setBlockType(S.paragraph, { cls: 'sub' });   // the subtitle: a paragraph with its own look
  return setBlockType(S.paragraph);
}

/* ---------- smart typing (Settings › Smart quotes, Dashes, Typing shortcuts) ---------- */
// Each rule checks its setting when it fires, so switching one off in Settings takes effect at once.
// Backspace straight after a rule fired puts back what was typed.
const on = k => window.SET ? window.SET[k] !== false : true;
const plainPara = $p => $p.parent.type === S.paragraph && !$p.parent.attrs.cls && $p.depth === 1;
const smartRules = [
  // curly quotes: opening after a space, bracket or dash, closing otherwise
  new InputRule(/(^|.)(["'])$/, (state, m, start, end) => {
    if (!on('quotes')) return null;
    const open = !m[1] || /[\s(\[{—–\-“‘￼]/.test(m[1]);
    const q = m[2] === '"' ? (open ? '“' : '”') : (open ? '‘' : '’');
    return state.tr.insertText(q, end, end);
  }),
  // -- to an em dash
  new InputRule(/--$/, (state, m, start, end) => (on('dashes') ? state.tr.insertText('—', start, end) : null)),
  // **bold** closes on the last star
  new InputRule(/\*\*([^*\n]+)\*\*$/, (state, m, start, end) => {
    if (!on('mdkeys')) return null;
    return state.tr.replaceWith(start, end, schema.text(m[1], [M.strong.create()])).removeStoredMark(M.strong);
  }),
  // *italic* closes when you type the space after it
  new InputRule(/(^|[\s(])\*([^*\s][^*\n]*?)\* $/, (state, m, start, end) => {
    if (!on('mdkeys')) return null;
    const from = start + m[1].length;
    return state.tr.replaceWith(from, end, [schema.text(m[2], [M.em.create()]), schema.text(' ')]).removeStoredMark(M.em);
  }),
  // block shortcuts at the very start of a plain paragraph, then a space ("#" is a heading: the file title is h1)
  new InputRule(/^(#|##|###|>|-|\*|1\.) $/, (state, m, start, end) => {
    const $s = state.doc.resolve(start);
    if (!on('mdkeys') || !plainPara($s)) return null;
    const tr = state.tr.delete(start, end), k = m[1];
    const cmd = k === '#' ? setBlockType(S.heading, { level: 2 }) : k === '##' ? setBlockType(S.heading, { level: 3 }) : k === '###' ? setBlockType(S.heading, { level: 4 })
      : k === '>' ? setBlockType(S.blockquote) : toggleList(k === '1.' ? S.ordered_list : S.bullet_list);
    // run the block command on the text without its marker, then add its steps to this one edit
    cmd(state.apply(tr), next => { next.steps.forEach(s => tr.step(s)); tr.setSelection(TextSelection.create(tr.doc, next.selection.from)); });
    return tr;
  })
];

/* ---------- page view: blocks moved onto the next page ---------- */
// app.js measures where each page ends and asks for space above the blocks that start a new page. The space is
// padding from a decoration, so the document itself never changes (and nothing of it is saved or undone).
const pageKey = new PluginKey('pages');
const pagePlugin = () => new Plugin({
  key: pageKey,
  state: {
    init: () => DecorationSet.empty,
    apply(tr, set) { const m = tr.getMeta(pageKey); return m ? m(tr.doc) : set.map(tr.mapping, tr.doc); }
  },
  props: { decorations: state => pageKey.getState(state) }
});
// the top-level blocks with their DOM, in order
function blocks() {
  const out = []; if (!view) return out;
  view.state.doc.forEach((n, pos) => { const dom = view.nodeDOM(pos); if (dom && dom.nodeType === 1) out.push({ pos, dom }); });
  return out;
}
// pads: [[pos of a top-level block, px of space above it]…]; an empty list takes all the space away
function setPads(pads) {
  if (!view) return;
  view.dispatch(view.state.tr.setMeta(pageKey, d => DecorationSet.create(d, pads.map(([pos, px]) => {
    const n = d.nodeAt(pos); return n && Decoration.node(pos, pos + n.nodeSize, { style: `padding-top:${px}px` });
  }).filter(Boolean))));
}

/* ---------- the editor ---------- */
let view = null, editable = true, lastDoc = null, lastHTML = '';
const plugins = () => [
  completePlugin(),   // first, so Enter accepts a word completion before anything else sees it
  spellPlugin(),
  inputRules({ rules: smartRules }),
  keymap({ 'Backspace': undoInputRule }),
  keymap({
    'Mod-b': toggleMark(M.strong), 'Mod-i': toggleMark(M.em), 'Mod-u': toggleMark(M.u),
    'Enter': chainCommands(sectionBreakShortcut, exitEmptyItem, plainAfter, splitBlock),
    'Shift-Enter': chainCommands(exitCode, (state, dispatch) => { if (dispatch) dispatch(state.tr.replaceSelectionWith(S.hard_break.create()).scrollIntoView()); return true; })
  }),
  keymap(baseKeymap),
  pagePlugin()
];
const newState = html => EditorState.create({ doc: htmlToDoc(html), plugins: plugins() });

// app.js often changes the page's DOM and reads page.innerHTML (or locks the page) right after, before the
// editor's own observer has run: take those changes into the document first
const flushDOM = () => { try { view.domObserver.flush(); } catch {} };
function getHTML() {
  if (!view) return '';
  flushDOM();
  if (view.state.doc !== lastDoc) { lastDoc = view.state.doc; lastHTML = docToHTML(lastDoc); }
  return lastHTML;
}
function setHTML(html) {
  if (!view) return;
  view.updateState(newState(html));
  lastDoc = null;
}

// the DOM selection (app.js often sets it right before a command) becomes the editor's selection now
function syncSelection() {
  if (!view) return;
  try { view.domObserver.flush(); } catch {}
  const s = getSelection();
  if (!s.rangeCount || !view.dom.contains(s.anchorNode) || !view.dom.contains(s.focusNode)) return;
  try {
    const a = view.posAtDOM(s.anchorNode, s.anchorOffset), h = view.posAtDOM(s.focusNode, s.focusOffset);
    const sel = TextSelection.between(view.state.doc.resolve(a), view.state.doc.resolve(h));
    if (!sel.eq(view.state.selection)) view.dispatch(view.state.tr.setSelection(sel));
  } catch {}
}
const run = cmd => cmd(view.state, view.dispatch, view);

const EXEC = {
  bold: () => run(toggleMark(M.strong)), italic: () => run(toggleMark(M.em)),
  underline: () => run(toggleMark(M.u)), strikethrough: () => run(toggleMark(M.s)),
  insertunorderedlist: () => run(toggleList(S.bullet_list)), insertorderedlist: () => run(toggleList(S.ordered_list)),
  formatblock: v => run(setBlock(v)),
  createlink: v => { const { from, to, empty } = view.state.selection; if (!empty) view.dispatch(view.state.tr.addMark(from, to, M.link.create({ href: v || '#' }))); return true; },
  unlink: () => { const { from, to } = view.state.selection; view.dispatch(view.state.tr.removeMark(from, to, M.link)); return true; },
  hilitecolor: v => {
    const { from, to, empty } = view.state.selection; if (empty) return false;
    const off = !v || /^(transparent|inherit|initial|none)$/i.test(v) || view.state.doc.rangeHasMark(from, to, M.hl);
    view.dispatch(off ? view.state.tr.removeMark(from, to, M.hl) : view.state.tr.addMark(from, to, M.hl.create({ color: normColor(v) })));
    return true;
  },
  removeformat: () => {
    const { from, to } = view.state.selection; let tr = view.state.tr;
    [M.strong, M.em, M.u, M.s, M.link, M.hl].forEach(m => { tr = tr.removeMark(from, to, m); });
    view.dispatch(tr); return true;
  },
  inserttext: v => { view.dispatch(view.state.tr.insertText(String(v ?? '')).scrollIntoView()); return true; },
  inserthtml: v => {
    const box = document.createElement('div'); box.innerHTML = v || '';
    const slice = parser.parseSlice(box);
    view.dispatch(view.state.tr.replaceSelection(slice).scrollIntoView()); return true;
  },
  delete: () => { if (view.state.selection.empty) return run(baseKeymap.Backspace); view.dispatch(view.state.tr.deleteSelection()); return true; },
  forwarddelete: () => { if (view.state.selection.empty) return run(baseKeymap.Delete); view.dispatch(view.state.tr.deleteSelection()); return true; },
  insertparagraph: () => run(chainCommands(sectionBreakShortcut, exitEmptyItem, plainAfter, splitBlock)),
  selectall: () => { view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 0, view.state.doc.content.size))); return true; }
};
// rgb()/rgba() as Chrome writes it inline, so highlights read back as the same string
function normColor(c) { const d = document.createElement('span'); d.style.backgroundColor = c; return d.style.backgroundColor || c; }

function inPage() {
  const s = getSelection();
  return view && s.rangeCount && view.dom.contains(s.anchorNode);
}

function mount(el, html) {
  const start = html ?? el.innerHTML;
  el.textContent = '';
  view = new EditorView({ mount: el }, {
    state: newState(start), nodeViews, markViews,
    editable: () => editable,
    // app.js does its own paste cleaning (structure only, no images); it inserts through execCommand below
    handlePaste: () => true,
    // file drops are imports (handled by app.js on the window), never text in the page
    handleDrop: (v, e) => [...(e.dataTransfer?.types || [])].includes('Files'),
    dispatchTransaction(tr) {
      // one step that removes a lot of text: hand the text from before it to app.js, which keeps it as a version
      if (tr.docChanged) {
        const a = tr.before.content.size, b = tr.doc.content.size, gone = a - b;
        if (gone >= 1500 || (gone >= 200 && gone >= a * 0.3)) { try { window.ED_bigCut?.(docToHTML(tr.before)); } catch {} }
      }
      view.updateState(view.state.apply(tr));
      // the editor may have redrawn comment spans, footnote markers…: app.js puts its decorations back on them
      if (tr.docChanged) window.ED_redraw?.();
    }
  });

  // A read-only page (Can comment, reviewing someone's changes) still takes the app's own edits to the DOM:
  // comment spans, accepted suggestions. The editor skips DOM changes while read-only, so it reads them as if editable.
  // (The person can't type there either way: the page itself is contenteditable=false.)
  const obs = view.domObserver, ownFlush = obs.flush.bind(obs);
  obs.flush = (...a) => {
    if (view.editable) return ownFlush(...a);
    view.editable = true;
    try { return ownFlush(...a); } finally { view.editable = editable; }
  };

  // page.innerHTML ⇄ the document
  Object.defineProperty(el, 'innerHTML', {
    configurable: true,
    get: getHTML,
    set: v => setHTML(v)
  });
  // page.contentEditable ⇄ editable / read-only (Your access: Can comment)
  Object.defineProperty(el, 'contentEditable', {
    configurable: true,
    get: () => (editable ? 'true' : 'false'),
    set: v => { flushDOM(); editable = String(v) !== 'false'; view.setProps({}); }
  });

  // execCommand on the page runs editor commands instead of the browser's
  const nativeExec = document.execCommand.bind(document), nativeState = document.queryCommandState.bind(document);
  document.execCommand = (cmd, ui, val) => {
    const f = EXEC[String(cmd).toLowerCase()];
    if (f && inPage()) { syncSelection(); return f(val) !== false; }
    return nativeExec(cmd, ui, val);
  };
  document.queryCommandState = cmd => {
    if (!inPage()) return nativeState(cmd);
    syncSelection();
    const t = markOf(cmd); if (t) return isMarkActive(view.state, t);
    const k = String(cmd).toLowerCase(), $f = view.state.selection.$from;
    if (k === 'insertunorderedlist' || k === 'insertorderedlist') {
      for (let d = $f.depth; d > 0; d--) if ($f.node(d).type === (k === 'insertunorderedlist' ? S.bullet_list : S.ordered_list)) return true;
      return false;
    }
    return false;
  };
  return view;
}

// Move a run of top-level blocks (a section: its heading and what follows) before another block, or to the end
// (before = null), as one edit. Returns the moved blocks' new elements, since the editor draws them afresh.
function moveBlocks(els, before) {
  if (!view || !els.length) return null;
  flushDOM();
  const doc = view.state.doc, found = [];
  let ref = null;
  doc.forEach((n, off) => { const d = view.nodeDOM(off); if (els.includes(d)) found.push({ n, off }); if (d === before) ref = off; });
  if (found.length !== els.length || (before && ref == null)) return null;
  const from = found[0].off, last = found[found.length - 1], to = last.off + last.n.nodeSize;
  if (ref != null && ref >= from && ref <= to) return null;   // into itself, or where it already is
  const content = doc.slice(from, to).content, tr = view.state.tr.delete(from, to);
  const at = ref == null ? tr.doc.content.size : tr.mapping.map(ref);
  tr.insert(at, content);
  view.dispatch(tr.scrollIntoView());
  const out = []; let p = at;
  content.forEach(n => { out.push(view.nodeDOM(p)); p += n.nodeSize; });
  return out;
}

// Deleting a comment or a note unwraps its span; Undo puts it back. Keep where the span was and what it covered,
// and wrap it again only if that text is still there.
function keepSpan(span) {
  flushDOM();
  const type = span.classList.contains('il') ? M.il : M.cm;
  const mark = type.isInSet(markAtDOM(span)) || type.create({ id: span.dataset.id || '' });
  const from = view.posAtDOM(span, 0), to = view.posAtDOM(span, span.childNodes.length);
  return { ed: true, from, to, text: view.state.doc.textBetween(from, to), mark };
}
function markAtDOM(span) {   // the marks on the first text inside the span
  const w = document.createTreeWalker(span, NodeFilter.SHOW_TEXT); const t = w.nextNode();
  if (!t) return [];
  const $p = view.state.doc.resolve(view.posAtDOM(t, 0)); return $p.nodeAfter ? $p.nodeAfter.marks : [];
}
function rewrapSpan(k) {
  flushDOM();
  const { doc } = view.state;
  if (k.to > doc.content.size || doc.textBetween(k.from, k.to) !== k.text) return false;
  view.dispatch(view.state.tr.addMark(k.from, k.to, k.mark));
  return true;
}

// Dragging a comment's corner marks: the comment now covers DOM point a to DOM point b ([node, offset] each)
function setSpanRange(span, a, b) {
  flushDOM();
  const k = keepSpan(span), from = view.posAtDOM(a[0], a[1]), to = view.posAtDOM(b[0], b[1]);
  if (!(from < to)) return false;
  view.dispatch(view.state.tr.removeMark(k.from, k.to, k.mark).addMark(from, to, k.mark));
  return true;
}

// A comment's range in the document (the cm mark with this id), its block's bounds, and the comments in a range.
// The corner drag works on these, not on the DOM: comments that share words come out of the editor as nested or
// split spans, so one span isn't the whole comment.
function cmMark(id) { let m = null; view.state.doc.descendants(n => { if (m) return false; m = n.marks.find(k => k.type === M.cm && k.attrs.id === id) || null; }); return m; }
function commentRange(id) {
  flushDOM(); let from = null, to = null;
  view.state.doc.descendants((n, pos) => { if (n.isInline && n.marks.some(k => k.type === M.cm && k.attrs.id === id)) { if (from === null) from = pos; to = pos + n.nodeSize; } });
  if (from === null) return null;
  const $f = view.state.doc.resolve(from);
  return { from, to, start: $f.start(), end: $f.end() };
}
function commentsBetween(from, to) {
  const ids = new Set(); if (from < to) view.state.doc.nodesBetween(from, to, n => { n.marks.forEach(k => { if (k.type === M.cm) ids.add(k.attrs.id); }); });
  return ids;
}
function setCommentRange(id, from, to) {
  const r = commentRange(id), m = cmMark(id); if (!r || !m || !(from < to)) return false;
  view.dispatch(view.state.tr.removeMark(r.from, r.to, m).addMark(from, to, m));
  return true;
}
// A comment's words (a merged copy's comment, put where its words are in this text)
function addComment(id, from, to) {
  flushDOM(); if (!(from < to)) return false;
  view.dispatch(view.state.tr.addMark(from, to, M.cm.create({ id })));
  return true;
}
const posAt = (node, off) => view.posAtDOM(node, off);
const textBetween = (from, to) => view.state.doc.textBetween(from, to, ' ', ' ');

// Links: what the link box works on. With the caret (or a selection start) inside a link, that whole link;
// otherwise the selection (empty when there's only a caret: the address goes in as linked text).
function linkInfo() {
  if (!view) return null;
  syncSelection();
  const { from, to, $from } = view.state.selection;
  const at = $from.parentOffset < $from.parent.content.size ? $from : view.state.doc.resolve(Math.max(from - 1, $from.start()));
  const mark = M.link.isInSet((at.nodeAfter || $from.nodeBefore || { marks: [] }).marks);
  if (mark) {
    // the run of text around the caret carrying this same link
    const base = $from.start(), here = at.parentOffset, runs = [];
    let pos = 0;
    $from.parent.forEach(ch => {
      const end = pos + ch.nodeSize, last = runs[runs.length - 1];
      if (mark.isInSet(ch.marks)) { if (last && last.e === pos) last.e = end; else runs.push({ s: pos, e: end }); }
      pos = end;
    });
    const run = runs.find(r => here >= r.s && here < r.e);
    if (run) return { from: base + run.s, to: base + run.e, href: mark.attrs.href };
  }
  return { from, to, href: '' };
}
// href empty: remove the link. A range with no text (just a caret): insert the address as linked text.
function setLink(r, href) {
  if (!view || !r) return;
  const tr = view.state.tr;
  let to = r.to;
  if (r.from === r.to) {
    if (!href) return r;
    // the address as people read it: no https://, no mailto:, no trailing slash
    const label = href.replace(/^(https?:\/\/|mailto:)/i, '').replace(/\/$/, '') || href;
    tr.insert(r.from, schema.text(label, [M.link.create({ href })]));
    to = r.from + label.length;
  } else {
    tr.removeMark(r.from, r.to, M.link);
    if (href) tr.addMark(r.from, r.to, M.link.create({ href }));
  }
  tr.removeStoredMark(M.link);
  view.dispatch(tr.scrollIntoView());
  return { from: r.from, to };
}

window.ED = {
  mount, getHTML, setHTML, blocks, setPads, htmlToDoc, docToHTML, schema, syncSelection, moveBlocks, keepSpan, rewrapSpan, setSpanRange, commentRange, commentsBetween, setCommentRange, addComment, posAt, textBetween, linkInfo, setLink,
  // the file's text with a line break between blocks (the "Draft" label is not text)
  text: () => {
    if (!view) return '';
    const d = view.state.doc; let out = [];
    d.forEach(b => { if (b.type !== S.meta) out.push(b.textBetween(0, b.content.size, '\n', ' ')); });
    return out.join('\n');
  },
  get view() { return view; },
  focus: () => view && view.focus(),
  spell, complete,
  NodeSelection, TextSelection, Fragment
};
window.dispatchEvent(new Event('ed-ready'));
