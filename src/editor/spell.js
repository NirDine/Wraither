// Spelling and word completion for the writing page.
//
// Spelling: every word is checked against the file's language (Hunspell dictionaries on the Rust side, see
// src-tauri/src/spell.rs). Results are cached per language, so only new words ever go to Rust. Misspelled words
// get an underline (a decoration: it's never part of the document or its HTML). The word under the caret is
// left alone while you're typing it.
//
// Completion, like LibreOffice's: long words you've already used (in this file or your other files) are offered
// as you type the start of one; the rest shows faintly after the caret. Enter accepts it, Esc or any other key
// carries on as normal.
import { Plugin, PluginKey } from 'prosemirror-state';
import { Decoration, DecorationSet } from 'prosemirror-view';

const invoke = (cmd, args) => window.__TAURI__ ? window.__TAURI__.core.invoke(cmd, args) : Promise.reject('no app');
// a word: letters (any script, with accents), with inner apostrophes ("don't", "l'eau")
const WORD = /[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu;

/* ---------------- spelling ---------------- */
export const spellKey = new PluginKey('spell');
const SP = {
  lang: '', on: true,          // '' until the page sets the file's language
  cache: new Map(),          // "lang|word" → true (right) / false (misspelled)
  user: new Set(),           // words added to the dictionary (any language), lower-cased
  ignored: new Set(),        // "Ignore": until the app closes
  asking: null, timer: null, view: null
};
const norm = w => w.replace(/’/g, "'");
const skip = w => w.length < 2 || /^[\p{Lu}\p{M}'’]+$/u.test(w) && w.length <= 6 /* acronyms */ || SP.user.has(w.toLowerCase()) || SP.ignored.has(w.toLowerCase());

// every word in the document with its position, outside code-like or excluded places
function wordsOf(doc) {
  const out = [];
  doc.descendants((node, pos) => {
    if (node.type.name === 'meta') return false;
    if (!node.isTextblock) return true;
    node.forEach((child, off) => {
      if (!child.isText) return;
      if (child.marks.some(m => m.type.name === 'link')) return;   // web addresses and link text stay as written
      const text = child.text, base = pos + 1 + off;
      for (const m of text.matchAll(WORD)) {
        // words joined to digits, @ or / (codes, handles, paths) aren't words to check
        const a = m.index, b = a + m[0].length;
        if (/[\d@/\\_]/.test(text[a - 1] || '') || /[\d@/\\_]/.test(text[b] || '')) continue;
        out.push({ w: m[0], from: base + a, to: base + b });
      }
    });
    return false;
  });
  return out;
}

function decorations(state) {
  if (!SP.on || !window.__TAURI__) return DecorationSet.empty;
  const head = state.selection.empty ? state.selection.head : -1, decos = [];
  for (const { w, from, to } of wordsOf(state.doc)) {
    if (skip(w) || (head >= from && head <= to && SP.typing)) continue;
    if (SP.cache.get(SP.lang + '|' + norm(w)) === false) decos.push(Decoration.inline(from, to, { class: 'misspelt', nodeName: 'span' }));
  }
  return DecorationSet.create(state.doc, decos);
}

// check the words not seen yet, then redraw
function schedule(delay = 250) {
  clearTimeout(SP.timer);
  SP.timer = setTimeout(checkNew, delay);
}
async function checkNew() {
  const view = SP.view; if (!view || !SP.on || !window.__TAURI__) return;
  const lang = SP.lang, todo = [...new Set(wordsOf(view.state.doc).map(x => norm(x.w)).filter(w => !skip(w) && !SP.cache.has(lang + '|' + w)))];
  if (todo.length) {
    try {
      for (let i = 0; i < todo.length; i += 2000) {
        const part = todo.slice(i, i + 2000), ok = await invoke('spell_check', { lang, words: part });
        part.forEach((w, j) => SP.cache.set(lang + '|' + w, ok[j]));
      }
    } catch (e) { console.warn('spelling', e); return; }
  }
  if (SP.view === view && lang === SP.lang) view.dispatch(view.state.tr.setMeta(spellKey, 'redraw'));
}

export function spellPlugin() {
  return new Plugin({
    key: spellKey,
    state: {
      init: (_, state) => decorations(state),
      apply(tr, old, _, state) {
        const meta = tr.getMeta(spellKey);
        if (tr.docChanged) { SP.typing = true; return decorations(state); }
        // a word being typed is checked once the caret moves away from it
        if (tr.selectionSet && !meta && SP.typing) { SP.typing = false; return decorations(state); }
        return meta ? decorations(state) : old;
      }
    },
    props: { decorations: state => spellKey.getState(state) },
    view(v) {
      SP.view = v; schedule(0);
      return { update(view, prev) { SP.view = view; if (view.state.doc !== prev.doc) schedule(); }, destroy() { if (SP.view === v) SP.view = null; } };
    }
  });
}

// the word at a document position: { from, to, word, bad }
function wordAt(state, pos) {
  for (const x of wordsOf(state.doc)) if (pos >= x.from && pos <= x.to) {
    const bad = SP.on && !skip(x.w) && SP.cache.get(SP.lang + '|' + norm(x.w)) === false;
    return { from: x.from, to: x.to, word: x.w, bad };
  }
  return null;
}
const redraw = () => { const v = SP.view; if (v) v.dispatch(v.state.tr.setMeta(spellKey, 'redraw')); };

export const spell = {
  // the file's language ("en_US", "es_ES"…); a change re-checks everything at once
  setLang(lang) { if (!lang || lang === SP.lang) return; SP.lang = lang; invoke('spell_warm', { lang }).catch(() => {}); redraw(); schedule(0); },
  get lang() { return SP.lang; },
  setOn(on) { on = !!on; if (on === SP.on) return; SP.on = on; redraw(); if (on) schedule(0); },
  setUserWords(list) { SP.user = new Set((list || []).map(w => String(w).toLowerCase())); redraw(); },
  ignore(w) { SP.ignored.add(w.toLowerCase()); redraw(); },
  wordAt: pos => SP.view && wordAt(SP.view.state, pos),
  // the word under a point on screen (right-click)
  wordAtPoint(x, y) { const v = SP.view; if (!v) return null; const p = v.posAtCoords({ left: x, top: y }); return p ? wordAt(v.state, p.pos) : null; },
  suggest: word => invoke('spell_suggest', { lang: SP.lang, word: norm(word) }),
  synonyms: word => invoke('thes_lookup', { lang: SP.lang, word: norm(word) }),
  // replace a word, keeping its marks (bold, comment…)
  replace(from, to, text) {
    const v = SP.view; if (!v) return;
    const marks = v.state.doc.resolve(from + 1).marks();
    v.dispatch(v.state.tr.replaceWith(from, to, v.state.schema.text(text, marks)));
  }
};

/* ---------------- word completion ---------------- */
export const completeKey = new PluginKey('complete');
const WC = {
  on: true, min: 8, key: 'Enter',
  words: new Map(),          // lower-case word → { w, n }: from this file
  others: new Map(),         // from the other files (set by app.js)
  seen: new Map(), seenOthers: new Map(),   // every word written, any length, with how often: finished words aren't completed
  typed: false, scanT: null
};
// letters typed before anything is offered: short words ("the", "que", "and") are quicker to finish than to accept
const MIN_TYPED = 4;
// for completion a word may be a compound: "monster-driven", "half-remembered", "l'été"
const CWORD = /[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu;
function collect(text, into, seen) {
  for (const m of text.matchAll(CWORD)) {
    const w = m[0], k = w.toLowerCase();
    seen?.set(k, (seen.get(k) || 0) + 1);
    if (w.length < WC.min) continue;
    const e = into.get(k);
    if (e) e.n++; else into.set(k, { w, n: 1 });
  }
}
function rescan(doc) { WC.words = new Map(); WC.seen = new Map(); collect(doc.textBetween(0, doc.content.size, '\n', ' '), WC.words, WC.seen); }

// what to offer after the word ending at the caret: the most used known word that starts with it
function offer(state) {
  if (!WC.on || !state.selection.empty) return null;
  const $p = state.selection.$head;
  if (!$p.parent.isTextblock || $p.parent.type.name === 'meta') return null;
  const before = $p.parent.textBetween(0, $p.parentOffset, '\n', ' '), after = $p.parent.textBetween($p.parentOffset, $p.parent.content.size, '\n', ' ');
  if (/^[\p{L}\p{M}'’]/u.test(after)) return null;                // only at the end of a word
  // the word being typed, compounds included ("monster-d", or "monster-" right after the hyphen)
  const m = before.match(/[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*-?$/u); if (!m || m[0].length < MIN_TYPED) return null;
  const pre = m[0], lp = pre.toLowerCase();
  // what's typed is already a word you use ("there", "cuando"): it's probably finished, so nothing is offered
  // until another letter makes it the start of something longer. In this file it counts once it's there twice: the
  // word being typed is in the text too, and a pause mid-word mustn't make it look finished.
  if ((WC.seen.get(lp) || 0) >= 2 || WC.seenOthers.has(lp)) return null;
  // Candidates, each scored by every use: this file's and the other files'. A compound whose first part is a word you
  // also use on its own ("monster" and "monster-driven") offers that part first, scored with all the compounds it
  // starts plus its own uses; typing the hyphen then offers the rest.
  const cand = new Map(), stems = new Set();
  const add = (k, w, n) => { const c = cand.get(k); if (c) c.n += n; else cand.set(k, { k, w, n }); };
  const alone = k => (WC.seen.get(k) || 0) + (WC.seenOthers.get(k) || 0);
  for (const map of [WC.words, WC.others]) for (const [k, e] of map) {
    if (k.length <= lp.length || !k.startsWith(lp) || k.length < WC.min) continue;
    const cut = k.slice(lp.length).search(/['’-]/), stem = cut > 0 ? k.slice(0, lp.length + cut) : null;
    if (stem && alone(stem)) {
      add(stem, e.w.slice(0, stem.length), e.n);
      if (!stems.has(stem)) { stems.add(stem); add(stem, e.w.slice(0, stem.length), alone(stem)); }
    } else add(k, e.w, e.n);
  }
  let best = null;
  for (const c of cand.values()) if (!best || c.n > best.n || c.n === best.n && c.k.length < best.k.length) best = c;
  if (!best) return null;
  let rest = best.w.slice(pre.length);
  if (pre === pre.toUpperCase() && pre.length > 1) rest = rest.toUpperCase();   // match TYPING IN CAPITALS
  return { pos: state.selection.head, rest };
}

export function completePlugin() {
  return new Plugin({
    key: completeKey,
    state: {
      init: () => null,
      apply(tr, cur, _, state) {
        const m = tr.getMeta(completeKey);
        if (m === 'clear') return null;
        if (m === 'typed') return offer(state);
        if (tr.docChanged || tr.selectionSet) return null;   // anything else (moving, undo, pasting) drops it
        return cur;
      }
    },
    props: {
      decorations(state) {
        const o = completeKey.getState(state); if (!o) return null;
        return DecorationSet.create(state.doc, [Decoration.widget(o.pos, () => {
          const s = document.createElement('span'); s.className = 'wcghost'; s.textContent = o.rest; s.setAttribute('aria-hidden', 'true'); return s;
        }, { side: 1, key: 'wc' + o.rest, ignoreSelection: true })]);
      },
      handleTextInput() { WC.typed = true; return false; },
      handleKeyDown(view, e) {
        const o = completeKey.getState(view.state); if (!o) return false;
        if (e.key === WC.key && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
          e.preventDefault();
          const tr = view.state.tr.insertText(o.rest, o.pos).setMeta(completeKey, 'clear');
          view.dispatch(tr.scrollIntoView());
          return true;
        }
        if (e.key === 'Escape') { view.dispatch(view.state.tr.setMeta(completeKey, 'clear')); e.stopPropagation(); return true; }
        return false;
      },
      handleDOMEvents: { compositionstart(view) { if (completeKey.getState(view.state)) view.dispatch(view.state.tr.setMeta(completeKey, 'clear')); return false; } }
    },
    view(v) {
      rescan(v.state.doc);
      return {
        update(view, prev) {
          if (view.state.doc === prev.doc) return;
          clearTimeout(WC.scanT); WC.scanT = setTimeout(() => rescan(view.state.doc), 1500);
          if (WC.typed) { WC.typed = false; Promise.resolve().then(() => { if (!view.isDestroyed) view.dispatch(view.state.tr.setMeta(completeKey, 'typed')); }); }
        }
      };
    }
  });
}

export const complete = {
  setOn(on) { WC.on = !!on; },
  setKey(k) { WC.key = k === 'Tab' ? 'Tab' : 'Enter'; },   // the key that accepts a completion (Settings)
  setMin(n) { n = Math.max(4, +n || 8); if (n === WC.min) return; WC.min = n; if (SP.view) rescan(SP.view.state.doc); },
  // the text of the other files, so their words can be offered too
  setOthers(texts) { WC.others = new Map(); WC.seenOthers = new Map(); for (const t of texts) collect(t, WC.others, WC.seenOthers); }
};
