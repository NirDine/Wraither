// No console window behind the app in release builds
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod store;

use tauri::Manager;

/// Windows 11 draws a 1px border around every window, in the accent colour while it has focus.
/// The app paints that border itself (the theme's hairline colour), focused or not.
fn paint_border(window: &tauri::WebviewWindow, hex: &str) {
    #[cfg(windows)]
    {
        use windows_sys::Win32::Graphics::Dwm::DwmSetWindowAttribute;
        const DWMWA_BORDER_COLOR: u32 = 34;
        let Ok(hwnd) = window.hwnd() else { return };
        let Ok(v) = u32::from_str_radix(hex.trim().trim_start_matches('#'), 16) else { return };
        let (r, g, b) = ((v >> 16) & 0xFF, (v >> 8) & 0xFF, v & 0xFF);
        let colorref: u32 = r | (g << 8) | (b << 16); // COLORREF is 0x00BBGGRR
        unsafe {
            DwmSetWindowAttribute(
                hwnd.0 as _,
                DWMWA_BORDER_COLOR,
                &colorref as *const u32 as *const _,
                std::mem::size_of::<u32>() as u32,
            );
        }
    }
    #[cfg(not(windows))]
    let _ = (window, hex);
}

#[tauri::command]
fn set_border_color(window: tauri::WebviewWindow, hex: String) {
    paint_border(&window, &hex);
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            set_border_color,
            store::store_root,
            store::store_read,
            store::store_write,
            store::store_remove,
            store::store_list,
            store::store_reveal
        ])
        .setup(|app| {
            // The projects folder: Documents\Writing Editor (Settings › Files & saving will be able to move it)
            let docs = app.path().document_dir().unwrap_or_else(|_| std::env::temp_dir());
            app.manage(store::Store::new(docs.join("Writing Editor")));
            // Dark theme's --line until the page says otherwise, so the accent border never flashes on start
            if let Some(w) = app.get_webview_window("main") {
                paint_border(&w, "#22262C");
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Writing Editor");
}
