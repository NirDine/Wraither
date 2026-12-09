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
    return { id: DEVICE_ID, session: { tabs: TABS.list.map(t => t.id), active: TABS.active, editor: gallery.hidden,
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
  // each file's modified time and size when last read or written ("workspace.json" too): different now means another
  // computer saved it (the projects folder is in cloud storage). Its changes are brought in before anything is written.
  const stamps = (window.BOOT && BOOT.stamps) || {};
  invoke('store_stat', { rel: 'workspace.json' }).then(s => { if (s && !stamps['workspace.json']) stamps['workspace.json'] = s; }).catch(() => {});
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
    const r = await invoke('wrth_write', { path: absPath(root(), e.path), uuid: e.uuid, title: titleOf(id),
      html: htmlChanged ? html : null, data: dataChanged ? data : null, versions: rows, gone, expect: e.fresh ? null : stamps[id] || null });
    const created = r.created; if (r.stamp) stamps[id] = r.stamp;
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
      await checkIncoming();
      const texts = fileTexts();
      const ids = new Set([...Object.keys(texts), ...Object.keys(VERS).filter(id => (VERS[id] || []).length && LIB[id])]);
      for (const id of ids) {
        try { await saveFile(id, texts[id]); }
        catch (e) { if (String(e) === 'changed') { await incomingFile(id); continue; } console.error('save failed', id, e); err = err || `${titleOf(id)}: ${e}`; }
      }
      saveDevice();
      const ws = json(workspace(texts));
      if (written['workspace.json'] !== ws) {
        try { const s = await invoke('store_write', { rel: 'workspace.json', text: ws, expect: stamps['workspace.json'] || null }); written['workspace.json'] = ws; if (s) stamps['workspace.json'] = s; }
        catch (e) { if (String(e) !== 'changed') throw e; await incomingWorkspace(); }   // written next time, with the other computer's changes in
      }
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
  // --- Saves from another computer (the projects folder in cloud storage, open there too) ---
  // Each save first looks at every file's stamp; one that changed is read and its changes brought in (app.js:
  // incomingText, incomingData, incomingVersions), and what it had becomes the base for the next comparison.
  async function checkIncoming() {
    const ids = Object.keys(LIB).filter(id => !LIB[id].fresh && !MISSING[id] && stamps[id]);
    if (ids.length) {
      const now = await invoke('wrth_stats', { paths: ids.map(id => absPath(root(), LIB[id].path)) });
      for (let i = 0; i < ids.length; i++) if (now[i] && now[i] !== stamps[ids[i]]) await incomingFile(ids[i]);
    }
    const ws = await invoke('store_stat', { rel: 'workspace.json' });
    if (ws && stamps['workspace.json'] && ws !== stamps['workspace.json']) await incomingWorkspace();
  }
  // what a .wrth file holds, as the base for what's saved next
  function took(id, f) {
    written[`${id}|html`] = f.html; written[`${id}|data`] = f.data;
    for (const raw of f.versions || []) { try { const v = JSON.parse(raw); if (v && v.id) written[`${id}|v|${v.id}`] = raw; } catch {} }
    if (f.stamp) stamps[id] = f.stamp;
  }
  async function incomingFile(id) {
    const e = LIB[id]; if (!e || e.fresh) return;
    let f; try { f = await invoke('wrth_read', { path: absPath(root(), e.path), look: true }); } catch { return; }   // held or half-synced: next time
    if (!f.stamp) return;                                                                          // changed while it was read: next time
    if (!incomingText(id, f.html, written[`${id}|html`])) return;                                  // a review is open on it: after that
    incomingData(id, f.data, written[`${id}|data`]);
    incomingVersions(id, f.versions);
    took(id, f);
  }
  // A project the other computer added: read in like the ones at start
  async function incomingNew(id) {
    let f; try { f = await invoke('wrth_read', { path: absPath(root(), LIB[id].path), look: true }); } catch { return; }
    if (f.uuid) LIB[id].uuid = f.uuid;
    TABS.cache[id] = { id, title: f.title || stemOf(LIB[id].path), html: f.html };
    const list = []; for (const raw of f.versions || []) { try { const v = JSON.parse(raw); if (v && v.id) list.push(v); } catch {} }
    VERS[id] = list;
    let d = {}; try { d = f.data ? JSON.parse(f.data) : {}; } catch {}
    FILEDATA[id] = { comments: d.comments || [], notes: d.notes || [], links: d.links || [], sources: d.sources || [] };
    if (d.fileset) FILESET[id] = d.fileset;
    if (d.people) addPeople(d.people, id);
    took(id, f);
  }
  async function incomingWorkspace() {
    const s1 = await invoke('store_stat', { rel: 'workspace.json' }), raw = await invoke('store_read', { rel: 'workspace.json' }).catch(() => null);
    if (raw == null || s1 !== await invoke('store_stat', { rel: 'workspace.json' })) return;   // changing as it's read: next time
    let T, B = {}; try { T = JSON.parse(raw); } catch { return; }                                // half-synced: next time
    try { B = JSON.parse(written['workspace.json'] || '{}'); } catch {}
    const m = merge3(B, JSON.parse(json(workspace(fileTexts()))), T);
    // the library: projects added, moved or renamed there
    const lib = m.library || {};
    for (const [id, x] of Object.entries(lib)) {
      if (!LIB[id]) { LIB[id] = { path: x.path, uuid: x.uuid }; taken.add(String(x.path).toLowerCase()); await incomingNew(id); }
      else if (x.path !== LIB[id].path && !LIB[id].fresh) { taken.delete(String(LIB[id].path).toLowerCase()); LIB[id].path = x.path; taken.add(String(x.path).toLowerCase()); }
    }
    // deleted there for good, and not open here: gone here too (open, it's saved again)
    for (const id of Object.keys(LIB)) if (!(id in lib) && !LIB[id].fresh && !tabOf(id) && !onPage(id) && id in (B.library || {})) {
      taken.delete(String(LIB[id].path).toLowerCase()); delete LIB[id]; delete TABS.cache[id]; delete VERS[id]; delete FILEDATA[id]; delete stamps[id];
      Object.keys(written).filter(k => k.startsWith(id + '|')).forEach(k => delete written[k]);
    }
    if (window.BOOT && BOOT.ws && m.fileMeta) BOOT.ws.fileMeta = m.fileMeta;
    applyWorkspace(m);
    written['workspace.json'] = raw; stamps['workspace.json'] = s1;
  }

  // --- Conflict copies ---
  // When two computers save the same file before either has synced, the cloud app keeps both: OneDrive as
  // "Name-LAPTOP.wrth", Dropbox as "Name (… conflicted copy 2026-12-09).wrth", Google Drive as "Name (1).wrth".
  // One that is really a copy of a project here (the same uuid inside) is offered to bring in (app.js:
  // conflictAsk); workspace.json's copies are merged in without asking. Each copy is removed once merged (the
  // day's backup keeps it).
  const COPY = /^(?:-[^\\/()]+| \([^()]*conflict[^()]*\)| \(\d+\))$/i;
  const asked = new Set();
  async function findConflicts() {
    if (stopped || window.BOOT_ERROR || (typeof RV !== 'undefined' && RV)) return;
    const dirs = new Map();   // folder (relative, '' = the projects folder) → [id, stem]
    for (const [id, e] of Object.entries(LIB)) {
      if (e.fresh || MISSING[id] || isAbs(e.path)) continue;
      const i = e.path.lastIndexOf('\\'), dir = i < 0 ? '' : e.path.slice(0, i);
      (dirs.get(dir) || dirs.set(dir, []).get(dir)).push([id, stemOf(e.path)]);
    }
    for (const [dir, files] of dirs) {
      const names = await invoke('store_list', { rel: dir }).catch(() => []);
      for (const n of names) {
        if (dir === '' && /\.json$/i.test(n) && n !== 'workspace.json' && /^workspace/i.test(n) && !/before-wrth/i.test(n) && COPY.test(n.slice(9, -5))) { await workspaceCopy(n); continue; }
        if (!/\.wrth$/i.test(n)) continue;
        const stem = n.slice(0, -5), hit = files.find(([, s]) => stem.length > s.length && stem.toLowerCase().startsWith(s.toLowerCase()) && COPY.test(stem.slice(s.length)));
        const rel = (dir ? dir + '\\' : '') + n;
        if (!hit || asked.has(rel.toLowerCase())) continue;
        const [id] = hit;
        let f; try { f = await invoke('wrth_read', { path: absPath(root(), rel), look: true }); } catch { continue; }
        if (!f.stamp || !f.uuid || f.uuid !== LIB[id].uuid) { asked.add(rel.toLowerCase()); continue; }   // another project that happens to have a name like it
        asked.add(rel.toLowerCase());
        conflictAsk(id, f, async () => { try { await invoke('wrth_remove', { path: absPath(root(), rel) }); } catch (err) { console.error('could not remove the copy', rel, err); } });
        return;   // one at a time
      }
    }
  }
  async function workspaceCopy(n) {
    const raw = await invoke('store_read', { rel: n }).catch(() => null);
    let T; try { T = JSON.parse(raw); } catch { return; }   // half-synced: next time
    applyWorkspace(merge3({}, JSON.parse(json(workspace(fileTexts()))), T));
    await save();
    await invoke('store_remove', { rel: n }).catch(err => console.error('could not remove', n, err));
  }
  setTimeout(findConflicts, 4000); setInterval(findConflicts, 30000);

  // --- Open on another computer ---
  // With the projects folder in cloud storage, each computer keeps a note of the projects it has open in
  // .open\<this computer>.json, written again every couple of minutes and removed on closing. Another computer's
  // note that's recent (written in the last 10 minutes: a computer that was switched off leaves an old one) and
  // lists a project open here too is said once: what each writes is brought together as it syncs (incomingFile).
  const OPEN_DIR = '.open', OPEN_STALE = 10 * 60e3, openRel = `${OPEN_DIR}\\${DEVICE_ID}.json`;
  let openName = '', openWritten = '', openAt = 0, openOn = false;
  invoke('device_name').then(n => { openName = n; }).catch(() => {});
  const inCloud = () => typeof cloudHere === 'function' && !!cloudHere();
  async function beat() {
    if (stopped || window.BOOT_ERROR || !inCloud()) return;
    const files = TABS.list.map(t => t.id), s = JSON.stringify(files);
    if (s === openWritten && Date.now() - openAt < 120e3) return;
    try { await invoke('store_write', { rel: openRel, text: JSON.stringify({ name: openName, files }) }); openWritten = s; openAt = Date.now(); openOn = true; } catch {}
  }
  const warned = new Set();
  async function othersOpen() {
    if (stopped || !inCloud()) return;
    for (const n of await invoke('store_list', { rel: OPEN_DIR }).catch(() => [])) {
      if (n === DEVICE_ID + '.json' || !/\.json$/i.test(n)) continue;
      const rel = `${OPEN_DIR}\\${n}`, st = await invoke('store_stat', { rel }).catch(() => null);
      if (!st || Date.now() - Number(st.split('-')[0]) / 1e6 > OPEN_STALE) continue;
      let o; try { o = JSON.parse(await invoke('store_read', { rel })); } catch { continue; }
      for (const id of (o && o.files) || []) {
        if (!tabOf(id) || warned.has(n + '|' + id)) continue;
        warned.add(n + '|' + id);
        toast(`“${titleOf(id)}” is also open on ${o.name || 'another computer'}. What you each write is brought together as it syncs.`);
      }
    }
  }
  setTimeout(() => { beat(); othersOpen(); }, 3000);
  setInterval(() => { beat(); othersOpen(); }, 20000);
  const notOpen = () => openOn ? invoke('store_remove', { rel: openRel }).catch(() => {}) : null;

  // Before the projects folder is switched to another computer's (Settings › Cloud storage › Use): one last save
  // here, then nothing more is written, so none of this computer's state lands in that folder. The page then loads
  // again from the new folder; resume() is for when the switch fails.
  async function stop() {
    while (busy) await new Promise(r => setTimeout(r, 50));
    await save(); await notOpen(); stopped = true;
    while (busy) await new Promise(r => setTimeout(r, 50));
  }
  const resume = () => { stopped = false; };
  // A file deleted for good: its .wrth file is removed (the Rust side keeps the day's backup copy first).
  // keepText: the main file, which is emptied instead; all its versions go.
  async function forget(id, { keepText } = {}) {
    const e = LIB[id];
    if (e && keepText) {
      const gone = Object.keys(written).filter(k => k.startsWith(`${id}|v|`)).map(k => k.slice(id.length + 3));
      try { await invoke('wrth_write', { path: absPath(root(), e.path), uuid: e.uuid, title: titleOf(id), html: null, data: null, versions: [], gone }); gone.forEach(v => delete written[`${id}|v|${v}`]); stamps[id] = (await invoke('wrth_stats', { paths: [absPath(root(), e.path)] }))[0] || stamps[id]; }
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
    await notOpen();
    await win.destroy();
  });
})();
