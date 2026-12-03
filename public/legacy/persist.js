// Saving to the projects folder (Documents\Writing Editor by default). Runs after app.js and reads its state.
//
//   workspace.json        projects, gallery sections and trash, settings, bibliography, notes, idea links,
//                         comments, stats, file settings, id counters, and which file is saved where
//   files/<name>.html     the text of each file (the page's HTML, with its comment / citation / footnote marks)
//   versions/<name>.json  each file's saved versions
//
// Every couple of seconds the current state is compared with what was last written and only what changed is
// written (atomically, on the Rust side). Closing the window writes everything first.
// This is the bridge until the editor moves to a CRDT document per file (step 5); the folder layout stays.
(() => {
  const T = window.__TAURI__;
  if (!T) return;   // plain browser: nothing is saved
  const invoke = (cmd, args) => T.core.invoke(cmd, args);
  const FORMAT = 2;   // 2: projects are real files only (app.js drops format-1 sample entries once)

  // a stable, safe file name for a file id ("main", "On Rereading", "Field Notes (2)"…)
  const slug = id => {
    let h = 0; for (const ch of id) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    const base = id.normalize('NFKD').replace(/[^A-Za-z0-9 _-]/g, '').trim().slice(0, 48) || 'file';
    return `${base}-${h.toString(36)}`;
  };
  // Sets become arrays, DOM nodes and functions are left out
  const json = v => JSON.stringify(v, (k, x) => x instanceof Set ? [...x] : (x instanceof Node || typeof x === 'function') ? undefined : x);

  // the text of every file this session knows about
  function fileTexts() {
    const out = {};
    const ids = new Set(['main', ...TABS.list.map(t => t.id), ...Object.keys(TABS.cache)]);
    for (const id of ids) {
      const t = tabOf(id) || TABS.cache[id];
      const html = onPage(id) ? page.innerHTML : t && t.html;
      if (html != null) out[id] = html;
    }
    return out;
  }
  // Is this file the one on the page right now? After the last tab closes the page still shows the file that was
  // open last (which may not be "main"), so only trust the page for the active tab, or for main if it never left.
  const onPage = id => TABS.active ? TABS.active === id : id === 'main' && !awayMain();
  function fileMeta(texts) {
    const m = {};
    for (const id of Object.keys(texts)) {
      const t = tabOf(id) || TABS.cache[id];
      m[id] = { title: onPage(id) ? docTitle() : (t && t.title) || id, color: (t && t.color) || null };
    }
    return m;
  }
  function workspace(texts) {
    const settings = { ...SET }; delete settings.zoomPct; delete settings.rail; delete settings.folder;
    return {
      format: FORMAT,
      projects: PROJECTS,
      gallery: { sections: GAL.sections, of: GAL.of, names: GAL.names, trash: GAL.trash, trashAt: GAL.trashAt, gone: GAL.gone, collapsed: GAL.collapsed, nextSec: GAL.nextSec, sort: GAL.sort },
      fileAt: FILEAT, userWords: USERWORDS,
      settings, sources: SOURCES, stats: STATS, notes, links, comments, fileset: FILESET,
      counters: { nextId, nextNote, nextLink, nextSrc, verSeq },
      files: Object.fromEntries(Object.keys(texts).map(id => [id, slug(id)])),
      fileMeta: fileMeta(texts)
    };
  }

  // Version history only ever grows on disk, except for versions deleted on purpose (VGONE). If the list about to be
  // written lacks a version the file on disk has (a bug, a list rebuilt from scratch), that version is put back,
  // in time order, both in memory and in what's written.
  function guardVersions(id, list) {
    const rel = `versions/${slug(id)}.json`, parse = t => { try { return JSON.parse(t); } catch { return null; } };
    const old = (written[rel] && parse(written[rel])) || (window.BOOT && BOOT.good && BOOT.good[rel] && parse(BOOT.good[rel]));
    if (!Array.isArray(old)) return list;
    const have = new Set(list.map(v => v.id)), gone = typeof VGONE !== 'undefined' ? VGONE : new Set();
    const lost = old.filter(v => v && v.id && !have.has(v.id) && !gone.has(`${id}|${v.id}`));
    if (!lost.length) return list;
    console.warn('version history: putting back', lost.length, 'version(s) missing from', id);
    list.push(...lost); list.sort((a, b) => (a.at || 0) - (b.at || 0));
    return list;
  }

  const written = {};   // path → text last written (or read at start)
  let busy = false, failedOnce = false;
  async function put(path, text) {
    if (written[path] === text) return;
    await invoke('store_write', { rel: path, text });
    written[path] = text;
  }
  async function save() {
    if (busy || window.BOOT_ERROR) return;   // never overwrite a folder that couldn't be read
    busy = true;
    try {
      if (typeof histFlush === 'function') histFlush();
      const texts = fileTexts();
      for (const [id, html] of Object.entries(texts)) await put(`files/${slug(id)}.html`, html);
      for (const [id, list] of Object.entries(VERS)) if (list && list.length) await put(`versions/${slug(id)}.json`, json(guardVersions(id, list)));
      await put('workspace.json', json(workspace(texts)));
      failedOnce = false;
      if (typeof SYNC !== 'undefined' && (SYNC.state === 'saving' || SYNC.state === 'error')) window.ED_saveState?.('saved');
    } catch (e) {
      console.error('save failed', e);
      window.ED_saveState?.('error', String(e));
      if (!failedOnce) { failedOnce = true; toast('Couldn’t save to the projects folder. Changes are kept and it will try again.'); }
    } finally { busy = false; }
  }
  // A file deleted for good: its text and versions are removed from disk (the Rust side keeps the day's backup
  // copy first). keepText: only the versions go (the main file, which is emptied instead).
  async function forget(id, { keepText } = {}) {
    const paths = [`versions/${slug(id)}.json`, ...(keepText ? [] : [`files/${slug(id)}.html`])];
    for (const p of paths) {
      delete written[p];
      try { await invoke('store_remove', { rel: p }); } catch (e) { console.error('could not remove', p, e); }
    }
    save();
  }
  window.PERSIST = { save, slug, forget };

  // what desktop.js read at start counts as already written, so nothing is rewritten for no reason
  if (window.BOOT && BOOT.written) Object.assign(written, BOOT.written);

  setInterval(save, 2000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  // Closing (the app's × button, Alt F4, the taskbar) waits for the last save
  const win = T.window.getCurrentWindow();
  let closing = false;
  win.onCloseRequested(async e => {
    if (closing) return;
    e.preventDefault(); closing = true;
    if (typeof stashTab === 'function' && TABS.active) stashTab();   // leaving takes an automatic version, like a tab switch
    await save();
    await win.destroy();
  });
})();
