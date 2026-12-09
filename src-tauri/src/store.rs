//! Files on disk. Everything the app keeps lives under one projects folder
//! (default: Documents\Wraither). The page reads and writes text files there by relative path;
//! paths are checked so nothing can reach outside that folder, and writes are atomic
//! (write a temp file, then rename over the old one) so a crash never leaves half a file.

use std::fs;
use std::io::Write;
use std::path::{Component, Path, PathBuf};
use std::sync::Mutex;

pub struct Store {
    root: Mutex<PathBuf>,
    /// where daily backups go: Backups in the projects folder, or on this computer when that folder is in cloud
    /// storage (backups_for)
    backups: Mutex<PathBuf>,
}

impl Store {
    pub fn new(root: PathBuf) -> Self {
        let b = backups_for(&root);
        Store { root: Mutex::new(root), backups: Mutex::new(b) }
    }
    pub fn backups(&self) -> PathBuf {
        self.backups.lock().unwrap().clone()
    }
    fn root(&self) -> PathBuf {
        self.root.lock().unwrap().clone()
    }
    pub fn root_path(&self) -> PathBuf {
        self.root()
    }
    /// After the projects folder moved (folders.rs): every read and write goes to the new place
    pub fn set_root(&self, p: PathBuf) {
        *self.backups.lock().unwrap() = backups_for(&p);
        *self.root.lock().unwrap() = p;
    }
}

/// Daily backups stay on this computer when the projects folder is in cloud storage: thirty days of copies would
/// fill the cloud and keep it uploading, and a backup is for this computer's mishaps anyway. Elsewhere they're the
/// Backups folder inside the projects folder, as always.
pub fn backups_for(root: &Path) -> PathBuf {
    if !crate::cloud::in_cloud(root) {
        return root.join(BACKUPS);
    }
    // test runs (WRITING_EDITOR_ROOT) keep them next to their scratch folder, never in the real AppData
    let base = std::env::var_os("WRITING_EDITOR_ROOT").filter(|p| !p.is_empty())
        .map(|t| PathBuf::from(t).parent().map(Path::to_path_buf).unwrap_or_default().join("local-backups"))
        .or_else(|| std::env::var_os("LOCALAPPDATA").map(|l| PathBuf::from(l).join("Wraither").join(BACKUPS)))
        .unwrap_or_else(|| root.join(BACKUPS));
    let mut h: u32 = 0x811c_9dc5;
    for b in root.to_string_lossy().to_lowercase().bytes() {
        h = (h ^ b as u32).wrapping_mul(0x0100_0193);
    }
    let name = root.file_name().and_then(|n| n.to_str()).unwrap_or("Wraither");
    base.join(format!("{name} {h:08x}"))
}

/// Copies every file under `src` into `dst` (folders made as needed), leaving out top-level entries named in
/// `skip` and half-written temp files. Returns how many files were copied.
pub fn copy_tree(src: &Path, dst: &Path, skip: &[&str]) -> std::io::Result<usize> {
    let mut n = 0;
    fs::create_dir_all(dst)?;
    for e in fs::read_dir(src)? {
        let e = e?;
        let name = e.file_name();
        let s = name.to_string_lossy();
        if skip.iter().any(|k| *k == s) || s.ends_with(".tmp-write") {
            continue;
        }
        let p = e.path();
        if p.is_dir() {
            n += copy_tree(&p, &dst.join(&name), &[])?;
        } else {
            fs::copy(&p, dst.join(&name))?;
            n += 1;
        }
    }
    Ok(n)
}

/// Only plain relative paths made of ordinary names: no drive, no root, no "..", no odd characters.
/// each computer's note of the projects it has open (the projects folder in cloud storage: persist.js, beat)
pub const OPEN_DIR: &str = ".open";

fn resolve(root: &Path, rel: &str) -> Result<PathBuf, String> {
    let p = Path::new(rel);
    if rel.is_empty() || rel.len() > 260 {
        return Err("bad path".into());
    }
    for c in p.components() {
        match c {
            Component::Normal(s) => {
                let s = s.to_str().ok_or("bad path")?;
                if !s.chars().all(|ch| ch.is_ascii_alphanumeric() || "._- ".contains(ch)) || (s.starts_with('.') && s != OPEN_DIR) {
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

// ---- Backups ----
// The first time each day a file's text, its versions or workspace.json is overwritten, the copy on disk is kept
// first under Backups\<yyyy-mm-dd>\<same path>. The last KEEP_DAYS days are kept. This is the net under the net:
// if anything ever writes something wrong, yesterday's copy (and this morning's) is still there.
pub const BACKUPS: &str = "Backups";
const KEEP_DAYS: usize = 30;

/// Today's date (UTC) as yyyy-mm-dd, from the system clock (days-from-civil, Howard Hinnant's algorithm)
pub fn today() -> String {
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    let z = secs.div_euclid(86_400) + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + if m <= 2 { 1 } else { 0 };
    format!("{y:04}-{m:02}-{d:02}")
}

fn backed_up(rel: &str) -> bool {
    rel == "workspace.json" || rel.starts_with("files/") || rel.starts_with("versions/")
}

/// Keeps today's first copy of `path` (if it exists and none was kept today). Never fails the write it guards.
fn backup_before_write(bdir: &Path, rel: &str, path: &Path) {
    if !backed_up(rel) || !path.is_file() {
        return;
    }
    let day_dir = bdir.join(today());
    let dst = day_dir.join(rel);
    if dst.exists() {
        return;
    }
    let fresh_day = !day_dir.exists();
    if let Some(d) = dst.parent() {
        if fs::create_dir_all(d).is_err() {
            return;
        }
    }
    let _ = fs::copy(path, &dst);
    if fresh_day {
        prune_backups(bdir);
    }
}

/// Removes day folders beyond the newest KEEP_DAYS (only folders named like a date) from a backups folder
pub fn prune_backups(bdir: &Path) {
    let Ok(rd) = fs::read_dir(bdir) else { return };
    let mut days: Vec<PathBuf> = rd
        .filter_map(|e| e.ok())
        .map(|e| e.path())
        .filter(|p| p.is_dir() && p.file_name().and_then(|n| n.to_str()).map(is_day).unwrap_or(false))
        .collect();
    days.sort();
    while days.len() > KEEP_DAYS {
        let _ = fs::remove_dir_all(days.remove(0));
    }
}

fn is_day(s: &str) -> bool {
    s.len() == 10 && s.chars().enumerate().all(|(i, c)| if i == 4 || i == 7 { c == '-' } else { c.is_ascii_digit() })
}

/// Every kept copy of a file, newest day first (used when the file itself can't be read at start)
#[tauri::command]
pub fn store_backups(store: tauri::State<Store>, rel: String) -> Result<Vec<String>, String> {
    resolve(&store.root(), &rel)?;
    let Ok(rd) = fs::read_dir(store.backups()) else { return Ok(vec![]) };
    let mut days: Vec<PathBuf> = rd.filter_map(|e| e.ok()).map(|e| e.path()).filter(|p| p.is_dir()).collect();
    days.sort();
    days.reverse();
    Ok(days.iter().filter_map(|d| fs::read_to_string(d.join(&rel)).ok()).collect())
}

/// A file's modified time (ns) and size, as "<time>-<size>": what a save checks to be sure nothing else (another
/// computer, through cloud storage) wrote the file since the app last read or wrote it
pub fn stamp_of(p: &Path) -> Option<String> {
    let m = fs::metadata(p).ok()?;
    let t = m.modified().ok()?.duration_since(std::time::UNIX_EPOCH).ok()?.as_nanos();
    Some(format!("{t}-{}", m.len()))
}

#[tauri::command]
pub fn store_stat(store: tauri::State<Store>, rel: String) -> Result<Option<String>, String> {
    Ok(stamp_of(&resolve(&store.root(), &rel)?))
}

/// A file a cloud app holds for a moment (uploading workspace.json, say) is waited for a few seconds: retry.rs.
/// Async, so that wait never holds up the window. With `expect`, a file changed since (another computer's save)
/// isn't written over: "changed". Returns the file's new stamp.
#[tauri::command]
pub async fn store_write(store: tauri::State<'_, Store>, rel: String, text: String, expect: Option<String>) -> Result<Option<String>, String> {
    let root = store.root();
    let path = resolve(&root, &rel)?;
    if let Some(e) = &expect {
        if path.is_file() && stamp_of(&path).as_ref() != Some(e) {
            return Err("changed".into());
        }
    }
    let dir = path.parent().ok_or("bad path")?;
    fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    backup_before_write(&store.backups(), &rel, &path);
    let tmp = path.with_extension("tmp-write");
    crate::retry::retry(|| {
        let mut f = fs::File::create(&tmp).map_err(|e| e.to_string())?;
        f.write_all(text.as_bytes()).map_err(|e| e.to_string())?;
        f.sync_all().map_err(|e| e.to_string())?;
        drop(f);
        fs::rename(&tmp, &path).map_err(|e| e.to_string())
    })?;
    Ok(stamp_of(&path))
}

#[tauri::command]
pub fn store_remove(store: tauri::State<Store>, rel: String) -> Result<(), String> {
    let root = store.root();
    let path = resolve(&root, &rel)?;
    backup_before_write(&store.backups(), &rel, &path);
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
