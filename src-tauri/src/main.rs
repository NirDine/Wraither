// No console window behind the app, in development builds too
#![windows_subsystem = "windows"]

mod cloud;
mod drops;
mod export;
mod folders;
mod gdoc;
mod retry;
mod perms;
mod spell;
mod store;
mod wrth;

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

/// Ctrl+click on a link in the text: open it in the default browser (or mail app).
/// Only web and email addresses; anything else (file:, javascript:, app protocols) is refused.
#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    let u = url.trim();
    let l = u.to_ascii_lowercase();
    if !(l.starts_with("https://") || l.starts_with("http://") || l.starts_with("mailto:")) {
        return Err("only web and email links open".into());
    }
    if u.chars().any(|c| c.is_control() || c == '"') {
        return Err("bad address".into());
    }
    std::process::Command::new("rundll32")
        .args(["url.dll,FileProtocolHandler", u])
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

fn main() {
    let hidden_test = cfg!(debug_assertions) && std::env::var_os("WRITING_EDITOR_TEST_HIDDEN").is_some();
    // One Wraither at a time: opening a .wrth file while the app is open (a double-click in Explorer) hands the file
    // to the open window, which opens it in a new tab, instead of starting a second app. Test runs (debug builds
    // pointed at a scratch folder) stay separate from the copy someone may be using, unless a test asks for it.
    let test_run = cfg!(debug_assertions) && std::env::var_os("WRITING_EDITOR_ROOT").is_some();
    let single = !test_run || std::env::var_os("WRITING_EDITOR_TEST_SINGLE").is_some();
    let mut builder = tauri::Builder::default();
    if single {
        builder = builder.plugin(tauri_plugin_single_instance::init(move |app, argv, cwd| {
            use tauri::Emitter;
            let files: Vec<String> = argv
                .into_iter()
                .skip(1)
                .map(|a| { let p = std::path::PathBuf::from(&a); if p.is_absolute() { a } else { std::path::Path::new(&cwd).join(p).to_string_lossy().into_owned() } })
                .filter(|a| wrth::is_wrth(a))
                .collect();
            if let Some(w) = app.get_webview_window("main") {
                if !hidden_test {
                    let _ = w.unminimize();
                    let _ = w.show();
                    let _ = w.set_focus();
                }
                if !files.is_empty() {
                    let _ = w.emit("open-files", files);
                }
            }
        }));
    }
    builder
        .plugin(tauri_plugin_dialog::init())
        .manage(export::Grants::default())
        .manage(wrth::Wrth::default())
        .invoke_handler(tauri::generate_handler![
            set_border_color,
            open_url,
            export::export_pick,
            export::export_write,
            export::export_reveal,
            export::export_pdf,
            store::store_root,
            store::store_read,
            store::store_write,
            store::store_stat,
            store::store_remove,
            store::store_list,
            store::store_backups,
            folders::folder_pick,
            folders::store_move,
            folders::backup_set,
            folders::backup_info,
            folders::backup_run,
            folders::root_missing,
            folders::root_retry,
            spell::spell_check,
            spell::spell_suggest,
            spell::thes_lookup,
            spell::spell_warm,
            spell::spell_langs,
            store::store_reveal,
            wrth::wrth_read,
            wrth::wrth_write,
            wrth::wrth_remove,
            wrth::wrth_rename,
            wrth::wrth_exists,
            wrth::wrth_stats,
            wrth::wrth_reveal,
            wrth::wrth_pick_open,
            wrth::picked_read,
            wrth::wrth_pick_save,
            wrth::wrth_copy,
            wrth::launch_files,
            gdoc::gdoc_fetch,
            cloud::cloud_folders,
            cloud::cloud_move,
            cloud::cloud_use,
            cloud::device_name,
            cloud::cloud_pin,
            wrth::wrth_find
        ])
        .setup(move |app| {
            // The projects folder: Documents\Wraither (Settings › Files & saving can move it). A folder made before
            // the app was renamed, Documents\Writing Editor, stays in use as long as there's no Documents\Wraither.
            // WRITING_EDITOR_ROOT points a test run at a throwaway folder, so tests never touch real work
            // WRITING_EDITOR_ROOT also keeps the test run's app config (moved folder, backup folder) apart
            let test_root = std::env::var_os("WRITING_EDITOR_ROOT").filter(|p| !p.is_empty()).map(std::path::PathBuf::from);
            let config_path = match &test_root {
                Some(r) => r.join("app-config.json"),
                None => app.path().app_config_dir().unwrap_or_else(|_| std::env::temp_dir()).join("config.json"),
            };
            let folders = folders::Folders::load(config_path);
            // a projects folder that isn't there (a cloud app signed out or not running yet, a drive not connected):
            // the app opens on the usual folder, but the page asks before saving anything (folders::Missing)
            let configured = folders.config.lock().unwrap().root.clone();
            let missing = configured.clone().filter(|p| !p.is_dir() && test_root.as_ref() != Some(p));
            let moved = configured.filter(|p| p.is_dir());
            let root = match (test_root, moved) {
                (Some(t), Some(m)) if m != t => m,
                (Some(t), _) => t,
                (None, Some(m)) => m,
                (None, None) => {
                    let docs = app.path().document_dir().unwrap_or_else(|_| std::env::temp_dir());
                    let (new, old) = (docs.join("Wraither"), docs.join("Writing Editor"));
                    if !new.exists() && old.is_dir() { old } else { new }
                }
            };
            // The window's colour before the page paints: the theme saved in workspace.json, so a light (or darker)
            // setup doesn't open on the dark theme's colour for a moment
            let theme = std::fs::read_to_string(root.join("workspace.json")).ok()
                .and_then(|t| serde_json::from_str::<serde_json::Value>(&t).ok())
                .and_then(|w| w["settings"]["theme"].as_str().map(String::from))
                .unwrap_or_default();
            // (window background, border): each theme's --bg and --line
            let (bg, line) = match theme.as_str() {
                "Light" => ((0xE8, 0xE6, 0xE1), "#E4E1DB"),
                "Darker" => ((0x06, 0x07, 0x08), "#1A1D22"),
                _ => ((0x0D, 0x0F, 0x11), "#22262C"),
            };
            app.manage(store::Store::new(root));
            app.manage(folders);
            app.manage(folders::Missing(std::sync::Mutex::new(missing)));
            app.manage(spell::Spell::new(spell::dicts_dir(app)));
            // The theme's --line (dark or light, as saved) until the page says otherwise, so the accent border never flashes on start
            if let Some(w) = app.get_webview_window("main") {
                paint_border(&w, line);
                let _ = w.set_background_color(Some(tauri::window::Color(bg.0, bg.1, bg.2, 0xFF)));
                perms::answer_permissions(&w);
                drops::listen_for_drops(&w);
                // The window starts hidden (tauri.conf.json) and is shown here. A development build run with
                // WRITING_EDITOR_TEST_HIDDEN stays hidden: automated tests drive it over the debug port without
                // ever appearing on screen or taking the keyboard from whoever is using the computer.
                if !hidden_test {
                    let _ = w.show();
                }
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Wraither");
}
