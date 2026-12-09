//! Cloud storage, the simple way: the cloud apps people already have (OneDrive, Google Drive, Dropbox, iCloud)
//! each keep a folder on this computer that they upload. Wraither never goes online for this: it finds those
//! folders from what's on disk and in the environment, and puts the projects folder inside one of them. The cloud
//! app does the rest.

use crate::folders::Folders;
use crate::store::Store;
use serde::Serialize;
use std::path::{Path, PathBuf};

#[derive(Serialize, Clone)]
pub struct Cloud {
    /// onedrive, gdrive, dropbox, icloud
    kind: String,
    /// as the person knows it: "OneDrive", "OneDrive – Contoso", "Google Drive", "Dropbox", "iCloud Drive"
    label: String,
    path: String,
    /// a Wraither folder from another computer is already in it
    has_wraither: bool,
}

/// Where each cloud app keeps its folder, if it's installed and signed in
fn find() -> Vec<(String, String, PathBuf)> {
    // Test runs only (debug builds): WRITING_EDITOR_TEST_CLOUD="OneDrive=C:\a;Dropbox=C:\b" stands in for what's
    // installed, so the choice can be tested without touching real cloud folders
    #[cfg(debug_assertions)]
    if let Some(v) = std::env::var_os("WRITING_EDITOR_TEST_CLOUD") {
        return v.to_string_lossy().split(';').filter_map(|e| {
            let (label, path) = e.split_once('=')?;
            let kind = label.split(|c: char| !c.is_alphanumeric()).next().unwrap_or("").to_lowercase();
            Some((kind, label.to_string(), PathBuf::from(path)))
        }).collect();
    }
    let mut out: Vec<(String, String, PathBuf)> = vec![];
    let env = |k: &str| std::env::var_os(k).filter(|v| !v.is_empty()).map(PathBuf::from);

    // OneDrive: the personal folder, and work or school ones ("OneDrive - Contoso")
    if let Some(p) = env("OneDriveConsumer").or_else(|| env("OneDrive")) {
        out.push(("onedrive".into(), "OneDrive".into(), p));
    }
    if let Some(p) = env("OneDriveCommercial") {
        let org = p.file_name().and_then(|n| n.to_str()).and_then(|n| n.split_once(" - ")).map(|(_, o)| o.to_string());
        out.push(("onedrive".into(), org.map(|o| format!("OneDrive – {o}")).unwrap_or_else(|| "OneDrive (work or school)".into()), p));
    }

    // Dropbox writes where its folders are to info.json
    for base in [env("APPDATA"), env("LOCALAPPDATA")].into_iter().flatten() {
        let Ok(t) = std::fs::read_to_string(base.join("Dropbox").join("info.json")) else { continue };
        let Ok(v) = serde_json::from_str::<serde_json::Value>(&t) else { continue };
        for (acct, label) in [("personal", "Dropbox"), ("business", "Dropbox (work)")] {
            if let Some(p) = v[acct]["path"].as_str() {
                out.push(("dropbox".into(), label.into(), PathBuf::from(p)));
            }
        }
        break;
    }

    // Google Drive for desktop: a drive of its own (labelled "Google Drive") holding "My Drive", or, when it mirrors
    // files, a "My Drive" folder in the user's folder. The folder's name follows Windows' language.
    const MY_DRIVE: [&str; 7] = ["My Drive", "Mi unidad", "Mon Drive", "Meu Drive", "Meine Ablage", "Il mio Drive", "Mijn Drive"];
    let mut gd: Vec<PathBuf> = google_drives();
    if let Some(home) = env("USERPROFILE") {
        gd.push(home);
    }
    'g: for base in gd {
        for n in MY_DRIVE {
            let p = base.join(n);
            if p.is_dir() {
                out.push(("gdrive".into(), "Google Drive".into(), p));
                break 'g;
            }
        }
    }

    // iCloud for Windows
    if let Some(home) = env("USERPROFILE") {
        let p = home.join("iCloudDrive");
        if p.is_dir() {
            out.push(("icloud".into(), "iCloud Drive".into(), p));
        }
    }

    out.retain(|(_, _, p)| p.is_dir());
    let mut seen = std::collections::HashSet::new();
    out.retain(|(_, _, p)| seen.insert(p.to_string_lossy().to_lowercase()));
    out
}

/// Drives whose name is "Google Drive" (only local disks are asked: a disconnected network drive could hang)
fn google_drives() -> Vec<PathBuf> {
    use windows_sys::Win32::Storage::FileSystem::{GetDriveTypeW, GetLogicalDrives, GetVolumeInformationW};
    const DRIVE_FIXED: u32 = 3;
    let mut out = vec![];
    let mask = unsafe { GetLogicalDrives() };
    for i in 2..26u32 {
        if mask & (1 << i) == 0 {
            continue;
        }
        let root: Vec<u16> = format!("{}:\\", (b'A' + i as u8) as char).encode_utf16().chain([0]).collect();
        if unsafe { GetDriveTypeW(root.as_ptr()) } != DRIVE_FIXED {
            continue;
        }
        let mut name = [0u16; 261];
        let ok = unsafe {
            GetVolumeInformationW(root.as_ptr(), name.as_mut_ptr(), name.len() as u32, std::ptr::null_mut(), std::ptr::null_mut(), std::ptr::null_mut(), std::ptr::null_mut(), 0)
        };
        let n = String::from_utf16_lossy(&name[..name.iter().position(|&c| c == 0).unwrap_or(0)]);
        if ok != 0 && n.eq_ignore_ascii_case("Google Drive") {
            out.push(PathBuf::from(String::from_utf16_lossy(&root[..root.len() - 1])));
        }
    }
    out
}

const FOLDER: &str = "Wraither";

fn has_wraither(p: &Path) -> bool {
    p.join(FOLDER).join("workspace.json").is_file()
}

/// The cloud folders on this computer, for Settings › Files & saving and the first start
#[tauri::command]
pub fn cloud_folders() -> Vec<Cloud> {
    find().into_iter().map(|(kind, label, p)| Cloud { kind, label, has_wraither: has_wraither(&p), path: p.to_string_lossy().into_owned() }).collect()
}

/// One of the cloud folders found above (never just any path from the page)
fn checked(path: &str) -> Result<PathBuf, String> {
    find().into_iter().map(|(_, _, p)| p).find(|p| p.to_string_lossy().eq_ignore_ascii_case(path)).ok_or_else(|| "that isn't a cloud folder on this computer".into())
}

/// Moves the projects folder into a cloud folder, as <cloud>\Wraither: copied, checked, then switched to (the old
/// folder stays where it was). A Wraither folder from another computer there is never written into.
#[tauri::command]
pub fn cloud_move(store: tauri::State<'_, Store>, folders: tauri::State<'_, Folders>, path: String) -> Result<String, String> {
    let c = checked(&path)?;
    if has_wraither(&c) {
        return Err("exists".into());
    }
    crate::folders::move_root(&store, &folders, &c.join(FOLDER))
}

/// Uses the Wraither folder already in a cloud folder (from another computer) as this computer's projects folder.
/// Nothing is copied or changed: the page loads again from there. The folder used until now stays as it is.
#[tauri::command]
pub fn cloud_use(store: tauri::State<'_, Store>, folders: tauri::State<'_, Folders>, path: String) -> Result<String, String> {
    let c = checked(&path)?;
    if !has_wraither(&c) {
        return Err("there's no Wraither folder there".into());
    }
    let target = c.join(FOLDER);
    crate::folders::switch_root(&store, &folders, &target)?;
    Ok(target.to_string_lossy().into_owned())
}

/// Is this folder inside one of the cloud folders on this computer?
pub fn in_cloud(p: &Path) -> bool {
    let l = p.to_string_lossy().to_lowercase();
    find().iter().any(|(_, _, c)| {
        let c = c.to_string_lossy().to_lowercase();
        let c = c.trim_end_matches('\\');
        l == c || l.starts_with(&format!("{c}\\"))
    })
}

/// This computer's name, for the note of what it has open ("Also open on LAPTOP")
#[tauri::command]
pub fn device_name() -> String {
    std::env::var("COMPUTERNAME").unwrap_or_default()
}

// "Always keep on this device": the Windows attribute cloud apps that use the Cloud Files API (OneDrive, Dropbox)
// read to keep a file downloaded, so the projects are there with no connection. Set on the projects folder and
// everything in it; files added later inherit it from the folder. A cloud folder that doesn't take it (Google
// Drive's own drive) is left as it is.
const PINNED: u32 = 0x0008_0000;
const UNPINNED: u32 = 0x0010_0000;

fn wide(p: &Path) -> Vec<u16> {
    use std::os::windows::ffi::OsStrExt;
    p.as_os_str().encode_wide().chain(std::iter::once(0)).collect()
}

fn attrs(p: &Path) -> Option<u32> {
    use windows_sys::Win32::Storage::FileSystem::{GetFileAttributesW, INVALID_FILE_ATTRIBUTES};
    let a = unsafe { GetFileAttributesW(wide(p).as_ptr()) };
    (a != INVALID_FILE_ATTRIBUTES).then_some(a)
}

fn pin(p: &Path, on: bool, depth: u32) {
    use windows_sys::Win32::Storage::FileSystem::SetFileAttributesW;
    if let Some(a) = attrs(p) {
        let b = if on { (a | PINNED) & !UNPINNED } else { a & !PINNED };
        if b != a {
            unsafe { SetFileAttributesW(wide(p).as_ptr(), b) };
        }
    }
    if depth < 6 && p.is_dir() {
        for e in std::fs::read_dir(p).into_iter().flatten().flatten() {
            pin(&e.path(), on, depth + 1);
        }
    }
}

/// Keeps the projects folder downloaded on this computer (or lets the cloud app decide again). Only for a projects
/// folder inside a cloud folder.
#[tauri::command]
pub async fn cloud_pin(store: tauri::State<'_, Store>, on: bool) -> Result<bool, String> {
    let root = store.root_path();
    if !in_cloud(&root) {
        return Ok(false);
    }
    tauri::async_runtime::spawn_blocking(move || pin(&root, on, 0)).await.map_err(|e| e.to_string())?;
    Ok(true)
}
