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
})();
