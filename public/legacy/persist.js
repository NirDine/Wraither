// Saving. Runs after app.js and reads its state.
//
//   <projects folder>\workspace.json   the gallery, settings, your dictionary, stats, id counters, and the library:
//                                      where each file is (inside the projects folder, or anywhere else)
//   this computer only (localStorage)  the open tabs and where each is scrolled, the export folders: what would
//                                      differ between two computers sharing a projects folder through cloud storage,
//                                      so neither keeps rewriting workspace.json over the other's
//   <anywhere>\<title>.wrth            one per project: its text, version history, comments, notes, idea links,
//                                      sources and file settings (src-tauri/src/wrth.rs)
//
// Every couple of seconds the current state is compared with what was last written and only what changed is
// written: a file's text, its data, and new or changed versions, each file in one transaction on the Rust side.
// Versions are never removed from a file unless deleted on purpose (VGONE). Closing the window writes everything
// first. New files go to the projects folder, named after their title.
(() => {
  const T = window.__TAURI__;
  if (!T) return;   // plain browser: nothing is saved
  const invoke = (cmd, args) => T.core.invoke(cmd, args);
  const FORMAT = 3;   // 3: one .wrth file per project (2: files\ and versions\ folders, converted at start)
  const { absPath, isAbs, freeName } = window.WRTH;
  const root = () => (window.BOOT && BOOT.root) || '';

  // Sets become arrays, DOM nodes and functions are left out
  const json = v => JSON.stringify(v, (k, x) => x instanceof Set ? [...x] : (x instanceof Node || typeof x === 'function') ? undefined : x);

  // where each file is: id → { path (relative to the projects folder, or absolute), uuid }
  const LIB = (window.BOOT && BOOT.lib) || {};
  const MISSING = (window.BOOT && BOOT.missing) || {};

  // the text of every file this session knows about
  function fileTexts() {
    const out = {};
    const ids = new Set(['main', ...TABS.list.map(t => t.id), ...Object.keys(TABS.cache)]);
    for (const id of ids) {
      const t = tabOf(id) || TABS.cache[id];
      // during a review the page shows the changes on offer (struck out, underlined); the file keeps the text as it
      // was before them until the review is done
      const html = onPage(id) ? (typeof RV !== 'undefined' && RV && (RV.safe ?? RV.before) || page.innerHTML) : t && t.html;
      if (html != null) out[id] = html;
    }
    return out;
  }
  // Is this file the one on the page right now? switchTab records it (TABS.onPage) when it puts a file's text on the
  // page; after the last tab closes the page still holds that file. Any other file's text comes from its tab.
  const onPage = id => TABS.onPage === id;
  const titleOf = id => { const t = tabOf(id) || TABS.cache[id]; return onPage(id) ? docTitle() : (t && t.title) || id; };
  function fileMeta(texts) {
    const m = {};
    for (const id of Object.keys(texts)) {
      m[id] = { title: titleOf(id) };
    }
    return m;
  }
  function workspace(texts) {
    const settings = { ...SET }; for (const k of ['zoomPct', 'rail', 'folder', ...DEVICE_SETTINGS]) delete settings[k];
    const library = {};
    for (const [id, e] of Object.entries(LIB)) library[id] = { path: e.path, uuid: e.uuid };
    return {
      format: FORMAT,
      projects: PROJECTS,
      gallery: { sections: GAL.sections, of: GAL.of, names: GAL.names, trash: GAL.trash, trashAt: GAL.trashAt, gone: GAL.gone, collapsed: GAL.collapsed, nextSec: GAL.nextSec, sort: GAL.sort, order: GAL.order },
      fileAt: FILEAT, userWords: USERWORDS,
      settings, stats: STATS,
      counters: { nextId, nextNote, nextLink, nextSrc, verSeq },
      library,
      fileMeta: { ...((window.BOOT && BOOT.ws && BOOT.ws.fileMeta) || {}), ...fileMeta(texts) }
    };
  }
  // This computer's own state: the open tabs, the one in front, where each is scrolled, and whether the editor or
  // the gallery was showing (the next start opens them the same way: restoreTabs in app.js), and the export folders
  function device() {
    return { session: { tabs: TABS.list.map(t => t.id), active: TABS.active, editor: gallery.hidden,
      scroll: Object.fromEntries(TABS.list.map(t => [t.id, Math.round(t.scroll || 0)])) },
      settings: Object.fromEntries(DEVICE_SETTINGS.map(k => [k, SET[k]])) };
  }
  let deviceWritten = '';
  function saveDevice() {
    const d = json(device());
    if (d !== deviceWritten) { try { localStorage.setItem(DEVICE_KEY, d); deviceWritten = d; } catch (e) { console.error('could not keep this computer\'s state', e); } }
  }
  // what goes in a file besides its text and versions
  function fileData(id) {
    const d = fileDataOf(id);
    // the file's comment authors (and anyone added to it), with their names: whoever opens the file sees who wrote what.
    // You go in under this computer's ID (ME) with the name from Settings › Comments › Your name.
    const people = {}, mineCol = PERSON_COLS[[...ME].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 0) % PERSON_COLS.length];
    const keep = a => {
      if (!a || people[a === 'you' ? ME : a]) return;
      if (isMe(a)) people[ME] = { name: (SET.name || '').trim(), color: mineCol };
      else { const p = PEOPLE[a]; people[a] = { name: p.name, color: p.color }; }
    };
    ownAuthors(d.comments);   // a comment still saying 'you' is this computer's: it goes in under ME, never as "you" for whoever opens it next
    for (const c of d.comments || []) { keep(c.author); for (const r of c.replies || []) keep(r.author); }
    for (const a of FILEPEOPLE[id] || []) keep(a);
    return json({ comments: d.comments || [], notes: d.notes || [], links: d.links || [], sources: d.sources || [], ...(FILESET[id] ? { fileset: FILESET[id] } : {}), ...(Object.keys(people).length ? { people } : {}) });
  }

  const written = {};   // "workspace.json", "<id>|html", "<id>|data", "<id>|v|<version id>" → text last written (or read)
  if (window.BOOT && BOOT.written) Object.assign(written, BOOT.written);
  const taken = new Set(Object.values(LIB).map(e => String(e.path).toLowerCase()));

  // a new file's place: the projects folder, named after its title
  async function entry(id) {
    if (!LIB[id]) LIB[id] = { path: await freeName(invoke, root(), titleOf(id), taken), uuid: crypto.randomUUID(), fresh: true };
    return LIB[id];
  }

  async function saveFile(id, html) {
    if (MISSING[id]) return;   // couldn't be read at start: never written over
    const e = await entry(id);
    const data = fileData(id);
    const list = VERS[id] || [];
    const rows = [];
    for (const v of list) { if (!v || !v.id) continue; const s = json(v); if (written[`${id}|v|${v.id}`] !== s) rows.push({ id: v.id, at: Math.round(v.at || 0), json: s }); }
    const gone = [...VGONE].filter(k => k.startsWith(id + '|')).map(k => k.slice(id.length + 1)).filter(vid => written[`${id}|v|${vid}`] !== undefined && !list.some(v => v.id === vid));
    const htmlChanged = html != null && written[`${id}|html`] !== html, dataChanged = written[`${id}|data`] !== data;
    if (!htmlChanged && !dataChanged && !rows.length && !gone.length && !e.fresh) return;
    const created = await invoke('wrth_write', { path: absPath(root(), e.path), uuid: e.uuid, title: titleOf(id),
      html: htmlChanged ? html : null, data: dataChanged ? data : null, versions: rows, gone });
    if (created && !e.fresh) toast(`“${titleOf(id)}” wasn’t where it was saved, so it was saved there again.`);
    e.fresh = false;
    if (htmlChanged) written[`${id}|html`] = html;
    if (dataChanged) written[`${id}|data`] = data;
    for (const r of rows) written[`${id}|v|${r.id}`] = r.json;
    for (const vid of gone) delete written[`${id}|v|${vid}`];
  }

  let busy = false, failedOnce = false, fails = 0, stopped = false;
  async function save() {
    if (busy || stopped || window.BOOT_ERROR) return;   // never overwrite a folder that couldn't be read
    busy = true;
    let err = null;
    try {
      if (typeof histFlush === 'function') histFlush();
      const texts = fileTexts();
      const ids = new Set([...Object.keys(texts), ...Object.keys(VERS).filter(id => (VERS[id] || []).length && LIB[id])]);
      for (const id of ids) {
        try { await saveFile(id, texts[id]); }
        catch (e) { console.error('save failed', id, e); err = err || `${titleOf(id)}: ${e}`; }
      }
      saveDevice();
      const ws = json(workspace(texts));
      if (written['workspace.json'] !== ws) { await invoke('store_write', { rel: 'workspace.json', text: ws }); written['workspace.json'] = ws; }
    } catch (e) { err = err || String(e); console.error('save failed', e); }
    finally { busy = false; }
    if (err) {
      // once can be a cloud app (OneDrive, Dropbox…) holding the file while it uploads, and the Rust side already
      // waited a few seconds for it: the next tries usually go through. Still failing after three, say so.
      if (++fails < 3) return;
      window.ED_saveState?.('error', err);
      if (!failedOnce) { failedOnce = true; toast('Couldn’t save. Changes are kept and it will try again.'); }
    } else {
      failedOnce = false; fails = 0;
      if (typeof SYNC !== 'undefined' && (SYNC.state === 'saving' || SYNC.state === 'error')) window.ED_saveState?.('saved');
    }
  }
  // Before the projects folder is switched to another computer's (Settings › Cloud storage › Use): one last save
  // here, then nothing more is written, so none of this computer's state lands in that folder. The page then loads
  // again from the new folder; resume() is for when the switch fails.
  async function stop() {
    while (busy) await new Promise(r => setTimeout(r, 50));
    await save(); stopped = true;
    while (busy) await new Promise(r => setTimeout(r, 50));
  }
  const resume = () => { stopped = false; };
  // A file deleted for good: its .wrth file is removed (the Rust side keeps the day's backup copy first).
  // keepText: the main file, which is emptied instead; all its versions go.
  async function forget(id, { keepText } = {}) {
    const e = LIB[id];
    if (e && keepText) {
      const gone = Object.keys(written).filter(k => k.startsWith(`${id}|v|`)).map(k => k.slice(id.length + 3));
      try { await invoke('wrth_write', { path: absPath(root(), e.path), uuid: e.uuid, title: titleOf(id), html: null, data: null, versions: [], gone }); gone.forEach(v => delete written[`${id}|v|${v}`]); }
      catch (err) { console.error('could not clear versions of', id, err); }
    } else if (e) {
      try { await invoke('wrth_remove', { path: absPath(root(), e.path) }); } catch (err) { console.error('could not remove', id, err); }
      delete LIB[id]; taken.delete(String(e.path).toLowerCase());
      Object.keys(written).filter(k => k.startsWith(id + '|')).forEach(k => delete written[k]);
    }
    save();
  }
  // a path as the library keeps it: relative inside the projects folder (so moving the folder keeps it), else absolute
  const libPath = p => { const r = root().replace(/[\\/]+$/, ''), lc = s => s.toLowerCase(); return lc(p).startsWith(lc(r + '\\')) ? p.slice(r.length + 1) : p; };
  const dirOf = p => p.replace(/[\\/][^\\/]*$/, '');
  const stemOf = p => p.split(/[\\/]/).pop().replace(/\.wrth$/i, '');
  // Renaming a project renames its file, in the folder it's in (another file there with that name: " (2)"…)
  async function renameFile(id, title) {
    const e = LIB[id]; if (!e || e.fresh || MISSING[id] || !title) return;
    await save();
    const from = absPath(root(), e.path), dir = dirOf(from);
    const want = (title || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '');
    if (!want || want.toLowerCase() === stemOf(from).toLowerCase()) return;
    const to = dir + '\\' + await freeName(invoke, dir, title, new Set());
    try { await invoke('wrth_rename', { from, to }); }
    catch (err) { toast(`Couldn’t rename the file: ${err}`); return; }
    taken.delete(String(e.path).toLowerCase()); e.path = libPath(to); taken.add(e.path.toLowerCase());
    save();
  }
  // Move to…: the same file, somewhere else (it stays the same project in the gallery)
  async function moveFile(id, to) {
    const e = LIB[id]; if (!e) return false;
    await save();
    const from = absPath(root(), e.path);
    await invoke('wrth_rename', { from, to });
    taken.delete(String(e.path).toLowerCase()); e.path = libPath(to); taken.add(e.path.toLowerCase());
    await save();
    return true;
  }
  // files kept outside the projects folder (the second-folder backup copies them too)
  const elsewhere = () => Object.values(LIB).filter(e => isAbs(e.path)).map(e => e.path);
  const pathOf = id => LIB[id] && absPath(root(), LIB[id].path);
  window.PERSIST = { save, stop, resume, forget, elsewhere, pathOf, LIB, written, entry, renameFile, moveFile, libPath, dirOf, stemOf };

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
