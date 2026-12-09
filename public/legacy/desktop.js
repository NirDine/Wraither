// Desktop glue that runs before the app script (app.js).
// Talks to the native window through Tauri's global API (app.withGlobalTauri in tauri.conf.json).
(() => {
  const T = window.__TAURI__;
  const win = T ? T.window.getCurrentWindow() : null;

  // The window buttons and title-bar behaviour app.js calls into. Outside Tauri (plain browser) they do nothing.
  window.DESKTOP = {
    native: !!win,
    minimize: () => win && win.minimize(),
    toggleMaximize: () => win && win.toggleMaximize(),
    close: () => win && win.close(),
    startDrag: () => win && win.startDragging(),
    setAlwaysOnTop: on => win && win.setAlwaysOnTop(!!on),
    // Full screen covers the taskbar; leaving it puts the window back exactly as it was (size, or maximized)
    setFullscreen: async on => { if (win && (await win.isFullscreen()) !== !!on) await win.setFullscreen(!!on); },
    focus: () => win && win.setFocus()
  };

  // Keep the maximize / restore button in step with the real window (Win+Up, Aero snap, double-click…)
  const syncMax = async () => {
    if (!win) return;
    const max = (await win.isMaximized()) || (await win.isFullscreen());
    document.querySelector('.shell')?.classList.toggle('max', max);
  };
  if (win) { win.onResized(syncMax); window.addEventListener('DOMContentLoaded', syncMax); }

  // Windows' own 1px window border takes the theme's hairline colour (--line) instead of the accent colour.
  // Themes switch by class on <html> (Light) or inline tokens (Darker), so watch both.
  if (T) {
    let last = '';
    const paint = () => {
      const c = getComputedStyle(document.documentElement).getPropertyValue('--line').trim();
      if (c && c !== last) { last = c; T.core.invoke('set_border_color', { hex: c }).catch(() => {}); }
    };
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
    window.addEventListener('DOMContentLoaded', paint);
  }

  // Browser shortcuts a desktop app shouldn't have (reload, browser find, print dialog, zoom of the whole UI…).
  // The app's own handlers still see these keys; this only stops WebView2's defaults.
  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (e.key === 'F5' || e.key === 'F7' || (e.ctrlKey && !e.altKey && (k === 'r' || k === 'u' || k === 'j'))) e.preventDefault();
  });

  // No browser right-click menu (Back, Reload, Inspect…). The app draws its own menus; text fields keep cut/copy/paste.
  window.addEventListener('contextmenu', e => {
    if (!e.target.closest('input, textarea')) e.preventDefault();
  });

  // Start: read the projects folder, then run the app (app.js) with it, then the autosave (persist.js).
  // A file that can't be read is left alone on disk and the app starts without it, rather than not starting.
  //
  // Each project is one .wrth file (src-tauri/src/wrth.rs): its text, version history, comments, notes, idea
  // links, sources and file settings. workspace.json, in the projects folder, keeps what belongs to no one file:
  // the gallery, settings, your dictionary, stats, and the library (where each file is: a path inside the
  // projects folder, or anywhere else).
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = no; document.body.append(s); });
  const isAbs = p => /^[A-Za-z]:[\\/]|^\\\\/.test(p);
  const absPath = (root, p) => isAbs(p) ? p : root.replace(/[\\/]+$/, '') + '\\' + p;
  window.WRTH = { isAbs, absPath };
  // A .wrth file's contents → what the app reads at start
  function fill(boot, id, f) {
    if (f.html != null) boot.files[id] = f.html;
    const list = [];
    for (const raw of f.versions || []) { try { const v = JSON.parse(raw); if (v && v.id) { list.push(v); boot.written[`${id}|v|${v.id}`] = raw; } } catch {} }
    boot.versions[id] = list;
    let data = {}; try { data = f.data ? JSON.parse(f.data) : {}; } catch {}
    boot.data[id] = data;
    boot.written[`${id}|html`] = f.html; boot.written[`${id}|data`] = f.data;
    if (f.uuid) boot.lib[id].uuid = f.uuid;
    if (f.stamp) boot.stamps[id] = f.stamp;
    // the file's own title wins over the workspace's note of it: it travels with the file
    if (f.title) { const m = (boot.ws.fileMeta ||= {}); m[id] = { ...(m[id] || {}), title: f.title }; }
    if (f.note) boot.notes.push(f.note);
  }
  async function readLibrary(inv, boot) {
    for (const [id, e] of Object.entries(boot.ws.library || {})) {
      boot.lib[id] = { ...e };
      try { fill(boot, id, await inv('wrth_read', { path: absPath(boot.root, e.path) })); }
      catch (err) {
        // not where the library says, but in the projects folder under another name (renamed or moved on another
        // computer before its workspace.json synced here): found by the uuid inside it
        if (/^missing/.test(String(err)) && e.uuid) {
          const at = await inv('wrth_find', { uuid: e.uuid }).catch(() => null);
          if (at) {
            const r = boot.root.replace(/[\\/]+$/, '') + '\\';
            boot.lib[id].path = at.toLowerCase().startsWith(r.toLowerCase()) ? at.slice(r.length) : at;
            try { fill(boot, id, await inv('wrth_read', { path: at })); continue; } catch {}
          }
        }
        boot.missing[id] = String(err);
        const t = (boot.ws.fileMeta && boot.ws.fileMeta[id] && boot.ws.fileMeta[id].title) || id;
        boot.notes.push(/^missing/.test(String(err)) ? `“${t}” wasn’t found at ${absPath(boot.root, e.path)}. It’s left out until it’s back.` : `Couldn’t open “${t}”: ${err}`);
      }
    }
    // the file on the page at start is "main": its comments, notes, links and sources are what the app starts with
    const d = boot.data.main || {};
    Object.assign(boot.ws, { comments: d.comments || [], notes: d.notes || [], links: d.links || [], sources: d.sources || [] });
    boot.ws.fileset = {}; for (const [id, x] of Object.entries(boot.data)) if (x.fileset) boot.ws.fileset[id] = x.fileset;
    // id counters stay ahead of every file's ids (comments c…, notes n…, links l…, sources s…)
    const c = boot.ws.counters ||= {}, top = (k, p) => Math.max(0, ...Object.values(boot.data).flatMap(x => (x[k] || []).map(o => +String(o.id || '').replace(p, '') || 0)));
    c.nextId = Math.max(c.nextId || 1, top('comments', /^c/) + 1); c.nextNote = Math.max(c.nextNote || 1, top('notes', /^n/) + 1);
    c.nextLink = Math.max(c.nextLink || 1, top('links', /^l/) + 1); c.nextSrc = Math.max(c.nextSrc || 1, top('sources', /^s/) + 1);
  }
  // A file name for a new .wrth file in the projects folder: its title, made safe, and not taken
  async function freeName(inv, root, title, taken) {
    const base = (title || 'Untitled').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '').slice(0, 120) || 'Untitled';
    for (let n = 1; ; n++) {
      const name = `${base}${n > 1 ? ` (${n})` : ''}.wrth`;
      if (taken.has(name.toLowerCase())) continue;
      if (await inv('wrth_exists', { path: absPath(root, name) })) continue;
      taken.add(name.toLowerCase()); return name;
    }
  }
  window.WRTH.freeName = freeName;
  // A projects folder from before .wrth files (files\*.html, versions\*.json, everything else in workspace.json)
  // becomes one .wrth file per project, once. Comments, idea links and citations go with the file whose text holds
  // them; notes go with the files that link them, sources with the files that cite them, and the rest with the
  // main file. The old files are left where they were; workspace.json is kept as it was next to it.
  async function convertOld(inv, boot) {
    const ws = boot.ws, old = { files: {}, versions: {}, written: {}, notes: [] };
    for (const [id, name] of Object.entries(ws.files || {})) {
      try { const h = await inv('store_read', { rel: `files/${name}.html` }); if (h != null) old.files[id] = h; } catch (e) { console.error('could not read', id, e); }
      try { await readVersions(inv, old, id, name); } catch (e) { console.error('could not read versions of', id, e); }
    }
    boot.notes.push(...old.notes);
    const ids = [...new Set([...Object.keys(old.files), ...Object.keys(old.versions)])];
    if (!ids.includes('main')) ids.unshift('main');
    const marks = {};
    for (const id of ids) {
      const box = document.createElement('div'); box.innerHTML = old.files[id] || '';
      marks[id] = { cm: new Set([...box.querySelectorAll('.cm[data-id]')].map(e => e.dataset.id)), il: new Set([...box.querySelectorAll('.il[data-id]')].map(e => e.dataset.id)), src: new Set([...box.querySelectorAll('.cite[data-src]')].map(e => e.dataset.src)) };
    }
    const home = id => id === 'main';
    const data = {};
    for (const id of ids) {
      const m = marks[id];
      const comments = (ws.comments || []).filter(c => m.cm.has(c.id) || (home(id) && !ids.some(o => marks[o].cm.has(c.id))));
      const links = (ws.links || []).filter(l => m.il.has(l.id) || (home(id) && !ids.some(o => marks[o].il.has(l.id))));
      const linked = new Set(links.map(l => l.note)), linkedAnywhere = new Set((ws.links || []).filter(l => ids.some(o => marks[o].il.has(l.id))).map(l => l.note));
      const notes = (ws.notes || []).filter(n => linked.has(n.id) || (home(id) && !linkedAnywhere.has(n.id)));
      const sources = (ws.sources || []).filter(s => m.src.has(s.id) || (home(id) && !ids.some(o => marks[o].src.has(s.id))));
      data[id] = { comments, notes, links, sources, ...(ws.fileset && ws.fileset[id] ? { fileset: ws.fileset[id] } : {}) };
    }
    // keep the workspace exactly as it was, then write the files
    if (boot.written['workspace.json']) await inv('store_write', { rel: 'workspace-before-wrth-files.json', text: boot.written['workspace.json'] });
    const lib = {}, taken = new Set(), J = v => JSON.stringify(v, (k, x) => x instanceof Set ? [...x] : x);
    for (const id of ids) {
      if (old.files[id] == null && !(old.versions[id] || []).length && id !== 'main') continue;
      const title = (ws.fileMeta && ws.fileMeta[id] && ws.fileMeta[id].title) || (id === 'main' ? 'The Case for Writing Slowly' : id);
      const name = await freeName(inv, boot.root, title, taken), uuid = crypto.randomUUID();
      await inv('wrth_write', { path: absPath(boot.root, name), uuid, title, html: old.files[id] ?? null, data: J(data[id]),
        versions: (old.versions[id] || []).filter(v => v && v.id).map(v => ({ id: v.id, at: Math.round(v.at || 0), json: J(v) })), gone: [] });
      lib[id] = { path: name, uuid };
    }
    // workspaces from before format 2 still list the prototype's made-up projects, which never had a file
    if (!(ws.format >= 2)) ws.projects = (ws.projects || []).map(p => ({ ...p, docs: (p.docs || []).filter(d => d.cur || lib[d.t]) })).filter(p => p.docs.length);
    for (const k of ['files', 'comments', 'notes', 'links', 'sources', 'fileset']) delete ws[k];
    ws.library = lib; ws.format = 3;
    const text = JSON.stringify(ws);
    await inv('store_write', { rel: 'workspace.json', text });
    boot.written['workspace.json'] = text;
    boot.notes.push('Each project is now one .wrth file in the projects folder. The old files were left where they were.');
  }
  // A file's version history. If it can't be read (damaged, cut short), the damaged file is copied aside untouched
  // and the newest readable backup copy is used instead; either way the bad file is never just replaced.
  const verList = t => { try { const l = JSON.parse(t); return Array.isArray(l) ? l : null; } catch { return null; } };
  async function readVersions(inv, boot, id, name) {
    const rel = `versions/${name}.json`;
    const raw = await inv('store_read', { rel });
    if (!raw) return;
    const list = verList(raw);
    if (list) { boot.versions[id] = list; boot.written[rel] = raw; return; }
    const stamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
    await inv('store_write', { rel: `versions/${name}.damaged-${stamp}.json`, text: raw });
    for (const b of await inv('store_backups', { rel })) {
      const l = verList(b);
      // written = the damaged text, so the first save writes the repaired history over it; good = what the guard
      // in persist.js checks against
      if (l) { boot.versions[id] = l; boot.written[rel] = raw; (boot.good ||= {})[rel] = b; (boot.notes ||= []).push(`The version history of “${id === 'main' ? 'this file' : id}” was damaged. It was brought back from a backup; the damaged copy is kept next to it.`); return; }
    }
    // nothing readable: start a new history, but keep the damaged one (already copied aside)
    (boot.notes ||= []).push(`The version history of “${id === 'main' ? 'this file' : id}” was damaged and no backup could be read. The damaged copy is kept in the versions folder.`);
  }
  async function readFolder() {
    const inv = (c, a) => T.core.invoke(c, a);
    const root = await inv('store_root');
    const raw = await inv('store_read', { rel: 'workspace.json' });
    const boot = { root, ws: null, files: {}, versions: {}, data: {}, lib: {}, missing: {}, written: {}, stamps: {}, notes: [] };
    // the projects folder that should be in use but wasn't there at start (the app opened on the usual one)
    boot.rootMissing = await inv('root_missing').catch(() => null);
    if (!raw) return boot;   // first run: the app starts with its sample file and saves it
    boot.ws = JSON.parse(raw); boot.written['workspace.json'] = raw;
    if (!(boot.ws.format >= 3)) await convertOld(inv, boot);
    await readLibrary(inv, boot);
    return boot;
  }
  (async () => {
    if (T) {
      try { window.BOOT = await readFolder(); }
      catch (e) { console.error('projects folder unreadable', e); window.BOOT = null; window.BOOT_ERROR = String(e); }
      // the spelling languages installed (some come as language packs), so the menus list only those
      try { window.SPELL_INSTALLED = await T.core.invoke('spell_langs'); } catch (e) { console.warn('spelling languages', e); }
    }
    // the editor (a module, loaded from index.html) takes over the page before app.js reads it
    if (!window.ED) await new Promise(ok => window.addEventListener('ed-ready', ok, { once: true }));
    const page = document.getElementById('page');
    window.ED.mount(page, window.BOOT && window.BOOT.files && window.BOOT.files.main != null ? window.BOOT.files.main : undefined);
    try {
      await load('/legacy/app.js');
      await load('/legacy/persist.js');
      if (T && typeof openLaunchFiles === 'function') await openLaunchFiles().catch(e => console.error('opening the launch files', e));
    } finally {
      // show the page once the app has laid itself out (index.html starts it hidden); a frame later, so the saved
      // layout is drawn before animations come back on
      requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('booting')));
    }
    if (window.BOOT_ERROR) toast('Couldn’t read the projects folder. Started with the sample files; nothing was overwritten.');
    else if (window.BOOT && BOOT.notes && BOOT.notes.length) toast(BOOT.notes[0]);
  })();
})();
