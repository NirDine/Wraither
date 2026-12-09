//! Folders the person picks: moving the projects folder, and the daily backup to a second folder.
//!
//! Both locations are kept in the app's own config file (config.json in the app's config folder), so the app
//! knows them at start, before the page loads. A path from the page is only used if it came from the folder
//! picker in this session; the backup folder after that comes from the config file.

use crate::store::{copy_tree, today, Store};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

#[derive(Default, Serialize, Deserialize, Clone)]
pub struct Config {
    /// the projects folder, when it isn't the default Documents\Wraither
    #[serde(default)]
    pub root: Option<PathBuf>,
    /// the second folder daily backups go to (None = off)
    #[serde(default)]
    pub backup: Option<PathBuf>,
}

pub struct Folders {
    picked: Mutex<HashSet<PathBuf>>,
    config_path: PathBuf,
    pub config: Mutex<Config>,
}

const BACKUP_DIR: &str = "Wraither backups";
const BACKUP_DAYS: usize = 30;

impl Folders {
    pub fn load(config_path: PathBuf) -> Self {
        let config = fs::read_to_string(&config_path).ok().and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_default();
        Folders { picked: Mutex::new(HashSet::new()), config_path, config: Mutex::new(config) }
    }
    fn save(&self) -> Result<(), String> {
        let c = self.config.lock().unwrap().clone();
        if let Some(d) = self.config_path.parent() {
            fs::create_dir_all(d).map_err(|e| e.to_string())?;
        }
        let tmp = self.config_path.with_extension("tmp-write");
        fs::write(&tmp, serde_json::to_string_pretty(&c).map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
        fs::rename(&tmp, &self.config_path).map_err(|e| e.to_string())
    }
    fn check(&self, p: &str) -> Result<PathBuf, String> {
        let p = PathBuf::from(p);
        if self.picked.lock().unwrap().contains(&p) { Ok(p) } else { Err("that folder wasn't picked".into()) }
    }
}

fn is_inside(a: &Path, b: &Path) -> bool {
    let (Ok(a), Ok(b)) = (a.canonicalize(), b.canonicalize()) else { return false };
    a.starts_with(b)
}

fn is_empty_dir(p: &Path) -> bool {
    fs::read_dir(p).map(|mut r| r.next().is_none()).unwrap_or(false)
}

/// The system folder picker. Returns the picked folder (and allows it for the commands below), or None.
#[tauri::command]
pub async fn folder_pick(app: tauri::AppHandle, folders: tauri::State<'_, Folders>, title: String, start: Option<String>) -> Result<Option<String>, String> {
    // Test runs only (debug builds): WRITING_EDITOR_TEST_PICK answers the picker, so no dialog has to be driven
    #[cfg(debug_assertions)]
    if let Some(p) = std::env::var_os("WRITING_EDITOR_TEST_PICK").filter(|p| !p.is_empty()) {
        let p = PathBuf::from(p);
        folders.picked.lock().unwrap().insert(p.clone());
        return Ok(Some(p.to_string_lossy().into_owned()));
    }
    let mut d = app.dialog().file().set_title(&title);
    if let Some(s) = start.map(PathBuf::from).filter(|p| p.is_dir()) {
        d = d.set_directory(s);
    } else if let Ok(docs) = app.path().document_dir() {
        d = d.set_directory(docs);
    }
    let Some(fp) = d.blocking_pick_folder() else { return Ok(None) };
    let p = fp.into_path().map_err(|e| e.to_string())?;
    folders.picked.lock().unwrap().insert(p.clone());
    Ok(Some(p.to_string_lossy().into_owned()))
}

/// Moves the projects folder into a picked folder: everything is copied, every file is checked, and only then
/// does the app switch to it. The old folder is left where it was (nothing is deleted); the page says so.
/// If the picked folder isn't empty, a "Wraither" folder is made inside it.
#[tauri::command]
pub fn store_move(store: tauri::State<'_, Store>, folders: tauri::State<'_, Folders>, dest: String) -> Result<String, String> {
    let picked = folders.check(&dest)?;
    let target = if is_empty_dir(&picked) { picked.clone() } else { picked.join("Wraither") };
    move_root(&store, &folders, &target)
}

/// The move itself (Settings' Move…, and Move to a cloud folder: cloud.rs): into `target`, which must be empty or new
pub fn move_root(store: &Store, folders: &Folders, target: &Path) -> Result<String, String> {
    let old = store.root_path();
    if target.exists() && !is_empty_dir(target) {
        return Err(format!("{} already has files in it", target.display()));
    }
    if target.parent().map(|p| is_inside(p, &old)).unwrap_or(false) || target.starts_with(&old) {
        return Err("the new folder can't be inside the current projects folder".into());
    }
    fs::create_dir_all(target).map_err(|e| e.to_string())?;
    // into cloud storage, the daily backups stay behind (in the old folder): from now on they're kept on this
    // computer (store::backups_for), and thirty days of copies needn't be uploaded
    let skip: &[&str] = if crate::cloud::in_cloud(target) { &[crate::store::BACKUPS] } else { &[] };
    let n = copy_tree(&old, target, skip).map_err(|e| format!("copy failed: {e}"))?;
    let m = copy_tree_check(&old, target, skip)?;
    if n != m {
        return Err("the copy didn't match; the app keeps using the old folder".into());
    }
    switch_root(store, folders, target)?;
    Ok(target.to_string_lossy().into_owned())
}

/// From now on (and at every start) the projects folder is `target`
pub fn switch_root(store: &Store, folders: &Folders, target: &Path) -> Result<(), String> {
    folders.config.lock().unwrap().root = Some(target.to_path_buf());
    folders.save()?;
    store.set_root(target.to_path_buf());
    Ok(())
}

/// Every file under `a` has a same-size copy under `b`; returns how many files that is
fn copy_tree_check(a: &Path, b: &Path, skip: &[&str]) -> Result<usize, String> {
    let mut n = 0;
    for e in fs::read_dir(a).map_err(|e| e.to_string())? {
        let e = e.map_err(|e| e.to_string())?;
        let (pa, pb) = (e.path(), b.join(e.file_name()));
        if e.file_name().to_string_lossy().ends_with(".tmp-write") || skip.iter().any(|k| *k == e.file_name().to_string_lossy()) {
            continue;
        }
        if pa.is_dir() {
            n += copy_tree_check(&pa, &pb, &[])?;
        } else {
            let (la, lb) = (fs::metadata(&pa).map(|m| m.len()), fs::metadata(&pb).map(|m| m.len()));
            match (la, lb) {
                (Ok(x), Ok(y)) if x == y => n += 1,
                _ => return Err(format!("{} didn't copy correctly", pa.display())),
            }
        }
    }
    Ok(n)
}

/// The projects folder set in the config, when it wasn't there at start (the app opened on the usual folder instead)
pub struct Missing(pub Mutex<Option<PathBuf>>);

/// For the page at start: the projects folder that should be in use but isn't there
#[tauri::command]
pub fn root_missing(missing: tauri::State<'_, Missing>) -> Option<String> {
    missing.0.lock().unwrap().as_ref().map(|p| p.to_string_lossy().into_owned())
}

/// "Try again": if the missing projects folder is there now, the app switches to it (the page then loads again)
#[tauri::command]
pub fn root_retry(store: tauri::State<'_, Store>, missing: tauri::State<'_, Missing>) -> bool {
    let mut m = missing.0.lock().unwrap();
    match m.as_ref() {
        Some(p) if p.is_dir() => {
            store.set_root(p.clone());
            *m = None;
            true
        }
        _ => false,
    }
}

/// Turns the second-folder backup on (a picked folder) or off (None). Returns where backups will go.
#[tauri::command]
pub fn backup_set(store: tauri::State<'_, Store>, folders: tauri::State<'_, Folders>, dest: Option<String>) -> Result<Option<String>, String> {
    let dest = match dest {
        Some(d) => {
            let p = folders.check(&d)?;
            if is_inside(&p, &store.root_path()) {
                return Err("the backup folder can't be inside the projects folder".into());
            }
            Some(p)
        }
        None => None,
    };
    folders.config.lock().unwrap().backup = dest.clone();
    folders.save()?;
    Ok(dest.map(|p| p.join(BACKUP_DIR).to_string_lossy().into_owned()))
}

/// Where backups go now (None = off), for Settings
#[tauri::command]
pub fn backup_info(folders: tauri::State<'_, Folders>) -> Option<String> {
    folders.config.lock().unwrap().backup.as_ref().map(|p| p.join(BACKUP_DIR).to_string_lossy().into_owned())
}

/// Copies the whole projects folder (without its own Backups) to <backup>\Wraither backups\<date>, once a
/// day (or now, with force), and keeps the newest 30 days. Returns the day folder written, or None if off or done.
#[tauri::command]
pub async fn backup_run(
    store: tauri::State<'_, Store>,
    folders: tauri::State<'_, Folders>,
    wrth: tauri::State<'_, crate::wrth::Wrth>,
    force: bool,
    elsewhere: Option<Vec<String>>,
) -> Result<Option<String>, String> {
    let Some(base) = folders.config.lock().unwrap().backup.clone() else { return Ok(None) };
    if !base.is_dir() {
        return Err(format!("the backup folder {} isn't there (a drive that's not connected?)", base.display()));
    }
    let all = base.join(BACKUP_DIR);
    let day = all.join(today());
    if day.exists() && !force {
        return Ok(None);
    }
    // write next to it first, then swap in, so a half-done backup never replaces a good one
    let tmp = all.join(format!("{}.partial", today()));
    let _ = fs::remove_dir_all(&tmp);
    fs::create_dir_all(&tmp).map_err(|e| e.to_string())?;
    let root = store.root_path();
    {
        // no file is half-written while it's copied; files kept outside the projects folder go to "Elsewhere"
        let _g = wrth.lock.lock().unwrap();
        copy_tree(&root, &tmp, &["Backups"]).map_err(|e| format!("backup failed: {e}"))?;
        let other = elsewhere.unwrap_or_default();
        if !other.is_empty() && crate::wrth::snapshot_many(&other, &tmp) > 0 {
            eprintln!("backup: some files outside the projects folder couldn't be copied");
        }
    }
    if day.exists() {
        fs::remove_dir_all(&day).map_err(|e| e.to_string())?;
    }
    fs::rename(&tmp, &day).map_err(|e| e.to_string())?;
    // keep the newest 30 day folders
    if let Ok(rd) = fs::read_dir(&all) {
        let mut days: Vec<PathBuf> = rd
            .filter_map(|e| e.ok())
            .map(|e| e.path())
            .filter(|p| p.is_dir() && p.file_name().and_then(|n| n.to_str()).map(|n| n.len() == 10 && n.as_bytes()[4] == b'-').unwrap_or(false))
            .collect();
        days.sort();
        while days.len() > BACKUP_DAYS {
            let _ = fs::remove_dir_all(days.remove(0));
        }
    }
    Ok(Some(day.to_string_lossy().into_owned()))
}
