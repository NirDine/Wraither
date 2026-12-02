//! Export: the Save dialog, writing the exported file, and PDF through WebView2's print-to-PDF.
//!
//! The page never names a path on its own: it can only write to a path the person picked in the
//! Save dialog during this run (kept in `Grants`), and only show such a file in Explorer.

use std::collections::HashSet;
use std::path::PathBuf;
use std::sync::Mutex;

use tauri::ipc::{InvokeBody, Request};
use tauri_plugin_dialog::DialogExt;

#[derive(Default)]
pub struct Grants(Mutex<HashSet<PathBuf>>);

impl Grants {
    fn check(&self, path: &str) -> Result<PathBuf, String> {
        let p = PathBuf::from(path);
        if self.0.lock().unwrap().contains(&p) {
            Ok(p)
        } else {
            Err("that file wasn't picked in the Save dialog".into())
        }
    }
}

/// The Save dialog. `dir` is the folder used last time (if it still exists).
/// Returns the picked path, or None when the person cancels.
#[tauri::command]
pub async fn export_pick(
    app: tauri::AppHandle,
    grants: tauri::State<'_, Grants>,
    name: String,
    ext: String,
    label: String,
    dir: Option<String>,
) -> Result<Option<String>, String> {
    let ext = ext.trim_start_matches('.').to_string();
    let mut d = app
        .dialog()
        .file()
        .set_title("Export")
        .set_file_name(format!("{}.{}", clean_name(&name), ext))
        .add_filter(&label, &[ext.as_str()]);
    if let Some(dir) = dir.filter(|d| PathBuf::from(d).is_dir()) {
        d = d.set_directory(dir);
    } else if let Ok(docs) = tauri::Manager::path(&app).document_dir() {
        d = d.set_directory(docs);
    }
    let Some(fp) = d.blocking_save_file() else { return Ok(None) };
    let mut p = fp.into_path().map_err(|e| e.to_string())?;
    if p.extension().is_none() {
        p.set_extension(&ext);
    }
    grants.0.lock().unwrap().insert(p.clone());
    Ok(Some(p.to_string_lossy().into_owned()))
}

/// Windows file names can't hold \ / : * ? " < > |
fn clean_name(s: &str) -> String {
    let t: String = s
        .chars()
        .map(|c| if "\\/:*?\"<>|".contains(c) || c.is_control() { ' ' } else { c })
        .collect();
    let t = t.trim().trim_end_matches('.').trim();
    if t.is_empty() { "Untitled".into() } else { t.into() }
}

/// Write the exported bytes (the request body) to a picked path (header `x-path`, URI-encoded).
#[tauri::command]
pub fn export_write(request: Request<'_>, grants: tauri::State<'_, Grants>) -> Result<(), String> {
    let path = request
        .headers()
        .get("x-path")
        .and_then(|v| v.to_str().ok())
        .map(decode)
        .ok_or("no path")?;
    let p = grants.check(&path)?;
    let InvokeBody::Raw(bytes) = request.body() else { return Err("expected file bytes".into()) };
    let tmp = p.with_extension("we-tmp");
    std::fs::write(&tmp, bytes).map_err(|e| e.to_string())?;
    std::fs::rename(&tmp, &p).map_err(|e| {
        let _ = std::fs::remove_file(&tmp);
        e.to_string()
    })
}

/// Show an exported file in Explorer, selected.
#[tauri::command]
pub fn export_reveal(grants: tauri::State<'_, Grants>, path: String) -> Result<(), String> {
    let p = grants.check(&path)?;
    std::process::Command::new("explorer")
        .arg(format!("/select,{}", p.display()))
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

/// Percent-decoding for the x-path header (headers are ASCII; file names often aren't)
fn decode(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Print the page (as laid out for print by the page itself) to a PDF at a picked path.
/// Page size in inches; margins are drawn by the page, so the PDF has none of its own.
#[tauri::command]
pub async fn export_pdf(
    window: tauri::WebviewWindow,
    grants: tauri::State<'_, Grants>,
    path: String,
    width: f64,
    height: f64,
) -> Result<(), String> {
    let p = grants.check(&path)?;
    let (tx, rx) = std::sync::mpsc::channel::<Result<(), String>>();
    #[cfg(windows)]
    {
        let target = p.to_string_lossy().into_owned();
        window
            .with_webview(move |wv| {
                let r = unsafe { start_pdf(&wv, &target, width, height, tx.clone()) };
                if let Err(e) = r {
                    let _ = tx.send(Err(e));
                }
            })
            .map_err(|e| e.to_string())?;
    }
    #[cfg(not(windows))]
    {
        let _ = (window, p, width, height);
        let _ = tx.send(Err("PDF export needs Windows".into()));
    }
    tauri::async_runtime::spawn_blocking(move || {
        rx.recv_timeout(std::time::Duration::from_secs(90)).unwrap_or(Err("PDF took too long".into()))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(windows)]
unsafe fn start_pdf(
    wv: &tauri::webview::PlatformWebview,
    path: &str,
    width: f64,
    height: f64,
    tx: std::sync::mpsc::Sender<Result<(), String>>,
) -> Result<(), String> {
    use webview2_com::Microsoft::Web::WebView2::Win32::*;
    use webview2_com::PrintToPdfCompletedHandler;
    use windows_core::{Interface, HSTRING};

    let e = |x: windows_core::Error| x.message().to_string();
    let core = wv.controller().CoreWebView2().map_err(e)?;
    let core7: ICoreWebView2_7 = core.cast().map_err(e)?;
    let env6: ICoreWebView2Environment6 = wv.environment().cast().map_err(e)?;
    let s = env6.CreatePrintSettings().map_err(e)?;
    s.SetOrientation(COREWEBVIEW2_PRINT_ORIENTATION_PORTRAIT).map_err(e)?;
    s.SetPageWidth(width).map_err(e)?;
    s.SetPageHeight(height).map_err(e)?;
    s.SetMarginTop(0.0).map_err(e)?;
    s.SetMarginBottom(0.0).map_err(e)?;
    s.SetMarginLeft(0.0).map_err(e)?;
    s.SetMarginRight(0.0).map_err(e)?;
    s.SetScaleFactor(1.0).map_err(e)?;
    s.SetShouldPrintBackgrounds(true).map_err(e)?;
    s.SetShouldPrintHeaderAndFooter(false).map_err(e)?;
    let handler = PrintToPdfCompletedHandler::create(Box::new(move |res, ok| {
        let _ = tx.send(match res {
            Ok(()) if ok => Ok(()),
            Ok(()) => Err("the PDF couldn't be written".into()),
            Err(x) => Err(x.message().to_string()),
        });
        Ok(())
    }));
    core7.PrintToPdf(&HSTRING::from(path), &s, &handler).map_err(e)
}
