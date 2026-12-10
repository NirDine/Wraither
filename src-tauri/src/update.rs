// Updates: the one thing Wraither goes online for. It asks GitHub for the latest release's latest.json (written by
// the release workflow, .github/workflows/release.yml), and when there's a newer version, the page offers it. Nothing
// is sent but the request itself: no id, no version, nothing about you or your writing.
// Installing downloads the installer, checks its signature against the key below (only an installer signed with the
// project's private key is ever run, wherever it was downloaded from), and runs it with a progress bar and no
// questions; it starts Wraither again when it's done. Settings › About can turn the daily check off.
// It uses WinHTTP, part of Windows, like the Google Docs import (gdoc.rs): no web library is added to the app.

use base64::Engine;
use std::sync::Mutex;

/// The public half of the key releases are signed with (npx tauri signer generate; the private half is only in the
/// repository's TAURI_SIGNING_PRIVATE_KEY secret and its owner's computer)
const PUBKEY: &str = "dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6IEQxQTU5MzU1RDIyOUJFRTUKUldUbHZpblNWWk9sMFJNV01reGg5VG43cXRlWHlSM2ErVVUwWUU5UmhWeW1xTTFoekh0T2hTeTkK";
const HOST: &str = "github.com";
const LATEST: &str = "/NirDine/Wraither/releases/latest/download/latest.json";

#[derive(Default)]
pub struct Updates(Mutex<Option<Found>>);

#[derive(Clone)]
struct Found {
    version: String,
    url: String,
    signature: String,
}

#[derive(serde::Serialize)]
pub struct Info {
    version: String,
    notes: String,
}

/// "0.1.13" or "v0.1.13" as numbers, to compare
fn parts(v: &str) -> Vec<u64> {
    v.trim().trim_start_matches('v').split(['.', '-', '+']).take(3).map(|p| p.parse().unwrap_or(0)).collect()
}

/// A development build can be pointed at a folder holding latest.json and the installer it names
/// (WRITING_EDITOR_TEST_UPDATE), with its own key (WRITING_EDITOR_TEST_PUBKEY): tests never go online
fn test_dir() -> Option<std::path::PathBuf> {
    if !cfg!(debug_assertions) {
        return None;
    }
    std::env::var_os("WRITING_EDITOR_TEST_UPDATE").filter(|p| !p.is_empty()).map(std::path::PathBuf::from)
}
fn pubkey() -> String {
    if test_dir().is_some() {
        if let Ok(k) = std::env::var("WRITING_EDITOR_TEST_PUBKEY") {
            return k;
        }
    }
    PUBKEY.to_string()
}

fn fetch(url: &str) -> Result<Vec<u8>, String> {
    if let Some(dir) = test_dir() {
        let name = url.rsplit('/').next().unwrap_or(url);
        return std::fs::read(dir.join(name)).map_err(|e| e.to_string());
    }
    let rest = url.strip_prefix("https://").ok_or("not https")?;
    let (host, path) = rest.split_at(rest.find('/').unwrap_or(rest.len()));
    #[cfg(windows)]
    {
        let (status, _, _, body) = crate::gdoc::win::get(host, if path.is_empty() { "/" } else { path })?;
        match status {
            200 => Ok(body),
            404 => Err("none".into()),
            s => Err(format!("failed ({s})")),
        }
    }
    #[cfg(not(windows))]
    {
        let _ = (host, path);
        Err("failed".into())
    }
}

/// Is there a newer version? None: this is the latest (or no release has been published yet).
#[tauri::command]
pub async fn update_check(app: tauri::AppHandle, state: tauri::State<'_, Updates>) -> Result<Option<Info>, String> {
    if pubkey().is_empty() {
        return Ok(None);
    }
    let url = format!("https://{HOST}{LATEST}");
    let body = match tauri::async_runtime::spawn_blocking(move || fetch(&url)).await.map_err(|e| e.to_string())? {
        Err(e) if e == "none" => return Ok(None),
        r => r?,
    };
    let j: serde_json::Value = serde_json::from_slice(&body).map_err(|_| "not an update file".to_string())?;
    let version = j["version"].as_str().unwrap_or("").to_string();
    if parts(&version) <= parts(&app.package_info().version.to_string()) {
        return Ok(None);
    }
    let p = &j["platforms"];
    let plat = if p["windows-x86_64-nsis"].is_object() { &p["windows-x86_64-nsis"] } else { &p["windows-x86_64"] };
    let (url, signature) = (plat["url"].as_str().unwrap_or(""), plat["signature"].as_str().unwrap_or(""));
    if url.is_empty() || signature.is_empty() {
        return Ok(None);
    }
    *state.0.lock().unwrap() = Some(Found { version: version.clone(), url: url.into(), signature: signature.into() });
    Ok(Some(Info { version, notes: j["notes"].as_str().unwrap_or("").to_string() }))
}

/// The installer is signed by the project's key, and for the version latest.json announces (the signature's trusted
/// comment names it, and is signed too): an older signed installer can't be passed off as a newer one.
fn verify(data: &[u8], signature: &str, version: &str) -> Result<(), String> {
    let text = |b64: &str| {
        base64::engine::general_purpose::STANDARD
            .decode(b64.trim())
            .ok()
            .and_then(|b| String::from_utf8(b).ok())
            .ok_or_else(|| "bad signature".to_string())
    };
    let key = minisign_verify::PublicKey::decode(&text(&pubkey())?).map_err(|_| "bad key")?;
    let sig = minisign_verify::Signature::decode(&text(signature)?).map_err(|_| "bad signature")?;
    key.verify(data, &sig, true).map_err(|_| "the download isn’t signed by Wraither".to_string())?;
    let signed = sig.trusted_comment().split('\t').find_map(|f| f.strip_prefix("version:")).unwrap_or("");
    if signed.is_empty() || parts(signed) != parts(version) {
        return Err("the download isn’t the version it says".into());
    }
    Ok(())
}

/// Downloads the update, checks it, and runs its installer; Wraither closes for it and the installer starts it again.
/// The page has saved everything first (persist.js stop).
#[tauri::command]
pub async fn update_install(app: tauri::AppHandle, state: tauri::State<'_, Updates>) -> Result<(), String> {
    let found = state.0.lock().unwrap().clone().ok_or("no update")?;
    let url = found.url.clone();
    let data = tauri::async_runtime::spawn_blocking(move || fetch(&url)).await.map_err(|e| e.to_string())??;
    verify(&data, &found.signature, &found.version)?;
    let dir = std::env::temp_dir().join("Wraither update");
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let exe = dir.join(format!("Wraither_{}_x64-setup.exe", found.version.trim_start_matches('v')));
    std::fs::write(&exe, &data).map_err(|e| e.to_string())?;
    // tests stop here: the installer is checked and written, never run
    if test_dir().is_some() {
        return Ok(());
    }
    // /P: a progress bar, no questions; /R: start Wraither when it's done; /UPDATE: leave the shortcuts as they are
    std::process::Command::new(&exe).args(["/P", "/R", "/UPDATE"]).spawn().map_err(|e| e.to_string())?;
    app.exit(0);
    Ok(())
}
