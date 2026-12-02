// Desktop glue that runs before the prototype script (app.js).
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

  // Ctrl Shift D shows the prototype's demo switches
  window.addEventListener('keydown', e => {
    if (e.ctrlKey && e.shiftKey && !e.altKey && e.code === 'KeyD') { e.preventDefault(); document.body.classList.toggle('dev'); }
  }, true);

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
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = no; document.body.append(s); });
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
    const boot = { root, ws: null, files: {}, versions: {}, written: {} };
    if (!raw) return boot;   // first run: the app starts with its sample files and saves them
    boot.ws = JSON.parse(raw); boot.written['workspace.json'] = raw;
    for (const [id, name] of Object.entries(boot.ws.files || {})) {
      try {
        const html = await inv('store_read', { rel: `files/${name}.html` });
        if (html != null) { boot.files[id] = html; boot.written[`files/${name}.html`] = html; }
      } catch (e) { console.error('could not read', id, e); }
      try { await readVersions(inv, boot, id, name); } catch (e) { console.error('could not read versions of', id, e); }
    }
    return boot;
  }
  (async () => {
    if (T) {
      try { window.BOOT = await readFolder(); }
      catch (e) { console.error('projects folder unreadable', e); window.BOOT = null; window.BOOT_ERROR = String(e); }
    }
    // the editor (a module, loaded from index.html) takes over the page before app.js reads it
    if (!window.ED) await new Promise(ok => window.addEventListener('ed-ready', ok, { once: true }));
    const page = document.getElementById('page');
    window.ED.mount(page, window.BOOT && window.BOOT.files && window.BOOT.files.main != null ? window.BOOT.files.main : undefined);
    await load('/legacy/app.js');
    await load('/legacy/persist.js');
    if (window.BOOT_ERROR) toast('Couldn’t read the projects folder. Started with the sample files; nothing was overwritten.');
    else if (window.BOOT && BOOT.notes && BOOT.notes.length) toast(BOOT.notes[0]);
  })();
})();
