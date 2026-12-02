//! Files on disk. Everything the app keeps lives under one projects folder
//! (default: Documents\Writing Editor). The page reads and writes text files there by relative path;
//! paths are checked so nothing can reach outside that folder, and writes are atomic
//! (write a temp file, then rename over the old one) so a crash never leaves half a file.

use std::fs;
use std::io::Write;
use std::path::{Component, Path, PathBuf};
use std::sync::Mutex;

pub struct Store {
    root: Mutex<PathBuf>,
}

impl Store {
    pub fn new(root: PathBuf) -> Self {
        Store { root: Mutex::new(root) }
    }
    fn root(&self) -> PathBuf {
        self.root.lock().unwrap().clone()
    }
}

/// Only plain relative paths made of ordinary names: no drive, no root, no "..", no odd characters.
fn resolve(root: &Path, rel: &str) -> Result<PathBuf, String> {
    let p = Path::new(rel);
    if rel.is_empty() || rel.len() > 260 {
        return Err("bad path".into());
    }
    for c in p.components() {
        match c {
            Component::Normal(s) => {
                let s = s.to_str().ok_or("bad path")?;
                if !s.chars().all(|ch| ch.is_ascii_alphanumeric() || "._- ".contains(ch)) || s.starts_with('.') {
                    return Err(format!("bad path segment: {s}"));
                }
            }
            _ => return Err("bad path".into()),
        }
    }
    Ok(root.join(p))
}

#[tauri::command]
pub fn store_root(store: tauri::State<Store>) -> String {
    store.root().to_string_lossy().into_owned()
}

#[tauri::command]
pub fn store_read(store: tauri::State<Store>, rel: String) -> Result<Option<String>, String> {
    let path = resolve(&store.root(), &rel)?;
    match fs::read_to_string(&path) {
        Ok(s) => Ok(Some(s)),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
pub fn store_write(store: tauri::State<Store>, rel: String, text: String) -> Result<(), String> {
    let path = resolve(&store.root(), &rel)?;
    let dir = path.parent().ok_or("bad path")?;
    fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    let tmp = path.with_extension("tmp-write");
    {
        let mut f = fs::File::create(&tmp).map_err(|e| e.to_string())?;
        f.write_all(text.as_bytes()).map_err(|e| e.to_string())?;
        f.sync_all().map_err(|e| e.to_string())?;
    }
    fs::rename(&tmp, &path).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn store_remove(store: tauri::State<Store>, rel: String) -> Result<(), String> {
    let path = resolve(&store.root(), &rel)?;
    match fs::remove_file(&path) {
        Ok(()) => Ok(()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}

/// File names (not folders) directly inside a folder of the store; empty if it doesn't exist yet.
#[tauri::command]
pub fn store_list(store: tauri::State<Store>, rel: String) -> Result<Vec<String>, String> {
    let dir = if rel.is_empty() { store.root() } else { resolve(&store.root(), &rel)? };
    let Ok(rd) = fs::read_dir(&dir) else { return Ok(vec![]) };
    Ok(rd
        .filter_map(|e| e.ok())
        .filter(|e| e.file_type().map(|t| t.is_file()).unwrap_or(false))
        .filter_map(|e| e.file_name().to_str().map(String::from))
        .collect())
}

/// Opens the projects folder in File Explorer.
#[tauri::command]
pub fn store_reveal(store: tauri::State<Store>) -> Result<(), String> {
    let root = store.root();
    fs::create_dir_all(&root).map_err(|e| e.to_string())?;
    std::process::Command::new("explorer").arg(&root).spawn().map(|_| ()).map_err(|e| e.to_string())
}
