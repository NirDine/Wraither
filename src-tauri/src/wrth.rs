//! .wrth files: one document, everything it needs, in one file. A .wrth file is a small SQLite database:
//!
//!   meta      uuid (the file's identity, kept across renames and moves), title, format
//!   doc       "html" (the text, as the page's HTML) and "data" (JSON: comments, notes, idea links, sources,
//!             file settings, id counters)
//!   versions  one row per saved version
//!
//! Safety, since a file is now the only copy of its history:
//! - every write is one transaction with a full sync: a crash or power cut leaves the old file or the new one,
//!   never half of each; the rollback journal is gone once the write ends, so a closed file is one file
//! - versions are only ever added or updated; a version row is deleted only when the page names it on purpose
//! - before the first write of each day, a consistent copy of the file goes to the projects folder's
//!   Backups\<date>\ (30 days kept, the same days as the rest of the folder's backups)
//! - a file that can't be read is copied aside untouched and its newest readable backup is put in its place
//! - all file work goes through one lock, so a backup copy never catches a write half done

use crate::store::{prune_backups, today, Store};
use rusqlite::{params, Connection, OpenFlags, OptionalExtension};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri_plugin_dialog::DialogExt;

const APP_ID: i32 = 0x5752_5448; // "WRTH"
const FORMAT: i32 = 1;
pub const EXT: &str = "wrth";

#[derive(Default)]
pub struct Wrth {
    /// held for every read, write and copy of a .wrth file
    pub lock: Mutex<()>,
    /// "<date>|<path>": files already backed up today
    backed: Mutex<HashSet<String>>,
    /// documents picked in the Open dialog, readable once by `picked_read`
    picked: Mutex<HashSet<PathBuf>>,
}

/// Paths from the page: absolute, ending in .wrth, nothing odd. The app only ever writes .wrth files this way.
fn check_path(p: &str) -> Result<PathBuf, String> {
    let path = PathBuf::from(p);
    let ok_ext = path.extension().and_then(|e| e.to_str()).map(|e| e.eq_ignore_ascii_case(EXT)).unwrap_or(false);
    if !path.is_absolute() || !ok_ext || p.starts_with(r"\\?\") || p.starts_with(r"\\.\") || p.chars().any(|c| c.is_control()) {
        return Err(format!("not a Wraither file path: {p}"));
    }
    Ok(path)
}

fn open(path: &Path, create: bool) -> Result<Connection, String> {
    let mut flags = OpenFlags::SQLITE_OPEN_READ_WRITE | OpenFlags::SQLITE_OPEN_NO_MUTEX;
    if create {
        flags |= OpenFlags::SQLITE_OPEN_CREATE;
    }
    let c = Connection::open_with_flags(path, flags).map_err(|e| format!("{}: {e}", path.display()))?;
    c.busy_timeout(std::time::Duration::from_secs(5)).map_err(|e| e.to_string())?;
    // journal_mode returns a row, so it's read rather than executed
    let _: String = c.query_row("PRAGMA journal_mode=DELETE", [], |r| r.get(0)).map_err(|e| e.to_string())?;
    c.execute_batch("PRAGMA synchronous=FULL;").map_err(|e| e.to_string())?;
    Ok(c)
}

fn app_id(c: &Connection) -> Result<i32, String> {
    c.query_row("PRAGMA application_id", [], |r| r.get(0)).map_err(|e| e.to_string())
}

/// A new file's tables (does nothing on a file that has them)
fn init(c: &Connection) -> Result<(), String> {
    c.execute_batch(&format!(
        "PRAGMA application_id={APP_ID};
         PRAGMA user_version={FORMAT};
         CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT NOT NULL);
         CREATE TABLE IF NOT EXISTS doc(k TEXT PRIMARY KEY, v TEXT NOT NULL);
         CREATE TABLE IF NOT EXISTS versions(id TEXT PRIMARY KEY, at INTEGER NOT NULL, v TEXT NOT NULL);"
    ))
    .map_err(|e| e.to_string())
}

/// Is this a readable Wraither file? (its mark, a quick structural check, the tables)
fn check(c: &Connection) -> Result<(), String> {
    if app_id(c)? != APP_ID {
        return Err("not a Wraither file".into());
    }
    let ok: String = c.query_row("PRAGMA quick_check", [], |r| r.get(0)).map_err(|e| e.to_string())?;
    if ok != "ok" {
        return Err(format!("damaged: {ok}"));
    }
    Ok(())
}

#[derive(Serialize)]
pub struct WrthFile {
    uuid: String,
    title: String,
    html: Option<String>,
    data: Option<String>,
    /// each version's JSON, oldest first
    versions: Vec<String>,
    /// set when the file had to be brought back from a backup
    note: Option<String>,
    /// the file's modified time and size when it was read (store::stamp_of): a save checks it's still the same
    stamp: Option<String>,
}

fn read_file(path: &Path) -> Result<WrthFile, String> {
    // the stamp from before reading: if the file changed while it was read, there's none (read it again later)
    let before = crate::store::stamp_of(path);
    let c = open(path, false)?;
    check(&c)?;
    let meta = |k: &str| -> Result<Option<String>, String> {
        c.query_row("SELECT v FROM meta WHERE k=?1", [k], |r| r.get(0)).optional().map_err(|e| e.to_string())
    };
    let doc = |k: &str| -> Result<Option<String>, String> {
        c.query_row("SELECT v FROM doc WHERE k=?1", [k], |r| r.get(0)).optional().map_err(|e| e.to_string())
    };
    let mut st = c.prepare("SELECT v FROM versions ORDER BY at, id").map_err(|e| e.to_string())?;
    let versions = st.query_map([], |r| r.get::<_, String>(0)).map_err(|e| e.to_string())?.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;
    Ok(WrthFile {
        uuid: meta("uuid")?.unwrap_or_default(),
        title: meta("title")?.unwrap_or_default(),
        html: doc("html")?,
        data: doc("data")?,
        versions,
        note: None,
        stamp: before.filter(|b| crate::store::stamp_of(path).as_ref() == Some(b)),
    })
}

/// A consistent copy of a .wrth file (dst must not exist yet)
pub fn snapshot(src: &Path, dst: &Path) -> Result<(), String> {
    if let Some(d) = dst.parent() {
        fs::create_dir_all(d).map_err(|e| e.to_string())?;
    }
    let c = open(src, false)?;
    c.execute("VACUUM INTO ?1", [dst.to_string_lossy()]).map_err(|e| e.to_string())?;
    Ok(())
}

/// Where a file's backup for a day goes: files in the projects folder keep their place under Backups\<day>\;
/// files elsewhere go to Backups\<day>\Elsewhere\<a short code for their folder>\<name>
fn backup_path(root: &Path, bdir: &Path, day: &str, path: &Path) -> PathBuf {
    let base = bdir.join(day);
    if let Ok(rel) = path.strip_prefix(root) {
        return base.join(rel);
    }
    let parent = path.parent().map(|p| p.to_string_lossy().to_lowercase()).unwrap_or_default();
    let mut h: u32 = 0x811c_9dc5;
    for b in parent.bytes() {
        h = (h ^ b as u32).wrapping_mul(0x0100_0193);
    }
    base.join("Elsewhere").join(format!("{h:08x}")).join(path.file_name().unwrap_or_default())
}

impl Wrth {
    /// Today's first copy of a file before it changes (never fails the write it guards)
    fn backup_today(&self, root: &Path, bdir: &Path, path: &Path) {
        if !path.is_file() {
            return;
        }
        let day = today();
        let key = format!("{day}|{}", path.to_string_lossy().to_lowercase());
        if self.backed.lock().unwrap().contains(&key) {
            return;
        }
        let dst = backup_path(root, bdir, &day, path);
        let fresh_day = !bdir.join(&day).exists();
        if dst.exists() || snapshot(path, &dst).is_ok() {
            self.backed.lock().unwrap().insert(key);
        }
        if fresh_day {
            prune_backups(bdir);
        }
    }
}

/// A file's backups, newest day first
fn backups_of(root: &Path, bdir: &Path, path: &Path) -> Vec<(String, PathBuf)> {
    let Ok(rd) = fs::read_dir(bdir) else { return vec![] };
    let mut days: Vec<String> = rd.filter_map(|e| e.ok()).filter_map(|e| e.file_name().to_str().map(String::from)).collect();
    days.sort();
    days.reverse();
    days.into_iter().map(|d| { let p = backup_path(root, bdir, &d, path); (d, p) }).filter(|(_, p)| p.is_file()).collect()
}

/// Reads a .wrth file. One that can't be read is copied aside untouched ("<name>.damaged-<time>.wrth") and its
/// newest readable backup is put in its place; the result then carries a note saying so.
#[tauri::command]
/// `look`: only read it (a change from another computer, maybe not all synced yet): a file that can't be read is
/// left as it is and read again later, never set aside or brought back from a backup
pub fn wrth_read(store: tauri::State<'_, Store>, wrth: tauri::State<'_, Wrth>, path: String, look: Option<bool>) -> Result<WrthFile, String> {
    let p = check_path(&path)?;
    let _g = wrth.lock.lock().unwrap();
    if !p.is_file() {
        return Err(format!("missing: {path}"));
    }
    let err = match read_file(&p) {
        Ok(f) => return Ok(f),
        Err(e) => e,
    };
    if err == "not a Wraither file" || look == Some(true) {
        return Err(err);
    }
    let stamp: String = format!("{}", std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0));
    let stem = p.file_stem().and_then(|s| s.to_str()).unwrap_or("file");
    let aside = p.with_file_name(format!("{stem}.damaged-{stamp}.{EXT}"));
    fs::copy(&p, &aside).map_err(|e| format!("{err}; and it couldn't be copied aside: {e}"))?;
    let _ = fs::remove_file(p.with_extension(format!("{EXT}-journal")));   // a journal belongs to the damaged copy
    for (day, b) in backups_of(&store.root_path(), &store.backups(), &p) {
        if let Ok(mut f) = read_file(&b) {
            let tmp = p.with_extension("wrth-restore");
            fs::copy(&b, &tmp).map_err(|e| e.to_string())?;
            fs::rename(&tmp, &p).map_err(|e| e.to_string())?;
            f.stamp = crate::store::stamp_of(&p);
            f.note = Some(format!(
                "“{stem}” was damaged. It was brought back from the backup of {day}; the damaged copy is kept next to it."
            ));
            return Ok(f);
        }
    }
    Err(format!("damaged ({err}) and no backup could be read; the damaged copy is kept as {}", aside.display()))
}

#[derive(Deserialize)]
pub struct VerRow {
    id: String,
    at: i64,
    json: String,
}

/// Writes what changed in a file, in one transaction: the text and data when given, versions added or updated,
/// and only the versions named in `gone` deleted. A file that isn't there is created (a new file, or one that
/// vanished while open: its contents are safer written again than lost). Returns true if it had to be created.
/// A file a cloud app is uploading for a moment is tried again for a few seconds (retry.rs); the write is the same
/// each time (every row is an upsert), so a try that half-ran changes nothing. Async, so that wait never holds up
/// the window.
#[tauri::command]
pub async fn wrth_write(
    store: tauri::State<'_, Store>,
    wrth: tauri::State<'_, Wrth>,
    path: String,
    uuid: String,
    title: String,
    html: Option<String>,
    data: Option<String>,
    versions: Vec<VerRow>,
    gone: Vec<String>,
    expect: Option<String>,
) -> Result<Written, String> {
    let p = check_path(&path)?;
    let (root, bdir) = (store.root_path(), store.backups());
    crate::retry::retry(|| write_once(&root, &bdir, &wrth, &p, &uuid, &title, html.as_deref(), data.as_deref(), &versions, &gone, expect.as_deref()))
}

#[derive(Serialize)]
pub struct Written {
    /// the file wasn't there and was made
    created: bool,
    /// its modified time and size now, for the next save's check
    stamp: Option<String>,
}

#[allow(clippy::too_many_arguments)]
fn write_once(root: &Path, bdir: &Path, wrth: &Wrth, p: &Path, uuid: &str, title: &str, html: Option<&str>, data: Option<&str>, versions: &[VerRow], gone: &[String], expect: Option<&str>) -> Result<Written, String> {
    let p = p.to_path_buf();
    let _g = wrth.lock.lock().unwrap();
    let created = !p.is_file();
    // Changed since the app last read or wrote it: another computer's save, brought in by cloud storage. It's never
    // written over: the page reads it, brings its changes in (persist.js), and saves again with the new stamp.
    if let (false, Some(e)) = (created, expect) {
        if crate::store::stamp_of(&p).as_deref() != Some(e) {
            return Err("changed".into());
        }
    }
    if created {
        if let Some(d) = p.parent() {
            fs::create_dir_all(d).map_err(|e| e.to_string())?;
        }
    } else {
        wrth.backup_today(root, bdir, &p);
    }
    let mut c = open(&p, created)?;
    if created {
        init(&c)?;
    } else if app_id(&c)? != APP_ID {
        return Err("that file isn't a Wraither file; it was left alone".into());
    } else {
        init(&c)?;
    }
    let tx = c.transaction().map_err(|e| e.to_string())?;
    {
        let mut meta = tx.prepare("INSERT INTO meta(k,v) VALUES(?1,?2) ON CONFLICT(k) DO UPDATE SET v=excluded.v").map_err(|e| e.to_string())?;
        meta.execute(params!["uuid", uuid]).map_err(|e| e.to_string())?;
        meta.execute(params!["title", title]).map_err(|e| e.to_string())?;
        meta.execute(params!["format", FORMAT.to_string()]).map_err(|e| e.to_string())?;
        meta.execute(params!["app", "Wraither"]).map_err(|e| e.to_string())?;
        let mut doc = tx.prepare("INSERT INTO doc(k,v) VALUES(?1,?2) ON CONFLICT(k) DO UPDATE SET v=excluded.v").map_err(|e| e.to_string())?;
        if let Some(h) = html {
            doc.execute(params!["html", h]).map_err(|e| e.to_string())?;
        }
        if let Some(d) = data {
            doc.execute(params!["data", d]).map_err(|e| e.to_string())?;
        }
        let mut ver = tx
            .prepare("INSERT INTO versions(id,at,v) VALUES(?1,?2,?3) ON CONFLICT(id) DO UPDATE SET at=excluded.at, v=excluded.v")
            .map_err(|e| e.to_string())?;
        for v in versions {
            ver.execute(params![v.id, v.at, v.json]).map_err(|e| e.to_string())?;
        }
        let mut del = tx.prepare("DELETE FROM versions WHERE id=?1").map_err(|e| e.to_string())?;
        for id in gone {
            del.execute([id]).map_err(|e| e.to_string())?;
        }
    }
    tx.commit().map_err(|e| e.to_string())?;
    drop(c);
    Ok(Written { created, stamp: crate::store::stamp_of(&p) })
}

/// Each file's modified time and size now (None: not there), to notice saves from another computer
#[tauri::command]
pub fn wrth_stats(paths: Vec<String>) -> Vec<Option<String>> {
    paths.iter().map(|p| check_path(p).ok().and_then(|p| crate::store::stamp_of(&p))).collect()
}

/// A file deleted for good (its backup copy for today is kept first)
#[tauri::command]
pub fn wrth_remove(store: tauri::State<'_, Store>, wrth: tauri::State<'_, Wrth>, path: String) -> Result<(), String> {
    let p = check_path(&path)?;
    let _g = wrth.lock.lock().unwrap();
    wrth.backup_today(&store.root_path(), &store.backups(), &p);
    match fs::remove_file(&p) {
        Ok(()) => Ok(()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}

/// Renames or moves a file; never over another file
/// (a file a cloud app holds for a moment is waited for: retry.rs)
#[tauri::command]
pub async fn wrth_rename(wrth: tauri::State<'_, Wrth>, from: String, to: String) -> Result<(), String> {
    let (a, b) = (check_path(&from)?, check_path(&to)?);
    let _g = wrth.lock.lock().unwrap();
    if a.to_string_lossy().to_lowercase() != b.to_string_lossy().to_lowercase() && b.exists() {
        return Err(format!("{} already exists", b.display()));
    }
    if let Some(d) = b.parent() {
        fs::create_dir_all(d).map_err(|e| e.to_string())?;
    }
    crate::retry::retry(|| fs::rename(&a, &b).map_err(|e| e.to_string()))
        .or_else(|_| fs::copy(&a, &b).and_then(|_| fs::remove_file(&a)).map_err(|e| e.to_string()))
}

#[tauri::command]
pub fn wrth_exists(path: String) -> bool {
    check_path(&path).map(|p| p.is_file()).unwrap_or(false)
}

/// Shows a file in File Explorer, selected
#[tauri::command]
pub fn wrth_reveal(path: String) -> Result<(), String> {
    let p = check_path(&path)?;
    let mut cmd = std::process::Command::new("explorer");
    // Explorer wants /select,"<path>" as is; the usual argument quoting ("/select,<path>" whole, for paths with
    // spaces) makes it ignore the path and open Documents instead
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        if !p.is_file() {
            return Err(format!("{} isn't there", p.display()));
        }
        cmd.raw_arg(format!("/select,\"{}\"", p.display()));
    }
    #[cfg(not(windows))]
    cmd.arg(p.parent().unwrap_or(&p));
    cmd.spawn().map(|_| ()).map_err(|e| e.to_string())
}

/// What Open… accepts besides .wrth files: documents that are imported into a new file
const IMPORTS: [&str; 8] = ["docx", "odt", "md", "markdown", "txt", "text", "html", "htm"];

/// The Open dialog: Wraither files, and documents to import. The documents picked can then be read once with
/// `picked_read`. Test runs (debug builds) answer it with WRITING_EDITOR_TEST_PICK_FILE ("a;b").
#[tauri::command]
pub async fn wrth_pick_open(app: tauri::AppHandle, wrth: tauri::State<'_, Wrth>, dir: Option<String>) -> Result<Vec<String>, String> {
    let mut picked: Vec<PathBuf> = Vec::new();
    #[cfg(debug_assertions)]
    if let Some(p) = std::env::var("WRITING_EDITOR_TEST_PICK_FILE").ok().filter(|p| !p.is_empty()) {
        picked = p.split(';').map(PathBuf::from).collect();
    }
    if picked.is_empty() {
        let mut all = vec![EXT];
        all.extend(IMPORTS);
        let mut d = app
            .dialog()
            .file()
            .set_title("Open")
            .add_filter("Files Wraither can open", &all)
            .add_filter("Wraither files", &[EXT])
            .add_filter("Documents to import", &IMPORTS);
        if let Some(dir) = dir.filter(|d| PathBuf::from(d).is_dir()) {
            d = d.set_directory(dir);
        }
        let Some(list) = d.blocking_pick_files() else { return Ok(vec![]) };
        picked = list.into_iter().filter_map(|f| f.into_path().ok()).collect();
    }
    let mut ok = wrth.picked.lock().unwrap();
    for p in &picked {
        ok.insert(p.clone());
    }
    Ok(picked.iter().map(|p| p.to_string_lossy().into_owned()).collect())
}

/// The bytes of a document picked in the Open dialog (for importing); only picked files can be read
#[tauri::command]
pub fn picked_read(wrth: tauri::State<'_, Wrth>, path: String) -> Result<tauri::ipc::Response, String> {
    let p = PathBuf::from(&path);
    if !wrth.picked.lock().unwrap().remove(&p) {
        return Err("that file wasn't picked in the Open dialog".into());
    }
    fs::read(&p).map(tauri::ipc::Response::new).map_err(|e| e.to_string())
}

/// A copy of a file under a new name and identity (Save as…). Replacing a file that's there (the dialog has
/// already asked) keeps today's backup of it first.
#[tauri::command]
pub fn wrth_copy(store: tauri::State<'_, Store>, wrth: tauri::State<'_, Wrth>, from: String, to: String, uuid: String, title: String) -> Result<(), String> {
    let (a, b) = (check_path(&from)?, check_path(&to)?);
    if a.to_string_lossy().to_lowercase() == b.to_string_lossy().to_lowercase() {
        return Err("that's the same file".into());
    }
    let _g = wrth.lock.lock().unwrap();
    if b.exists() {
        wrth.backup_today(&store.root_path(), &store.backups(), &b);
        fs::remove_file(&b).map_err(|e| e.to_string())?;
    }
    snapshot(&a, &b)?;
    let c = open(&b, false)?;
    let mut set = c.prepare("INSERT INTO meta(k,v) VALUES(?1,?2) ON CONFLICT(k) DO UPDATE SET v=excluded.v").map_err(|e| e.to_string())?;
    set.execute(params!["uuid", uuid]).map_err(|e| e.to_string())?;
    set.execute(params!["title", title]).map_err(|e| e.to_string())?;
    Ok(())
}

/// The Save dialog for a Wraither file (Save as…, Move to…). Test runs answer it with
/// WRITING_EDITOR_TEST_PICK_FILE.
#[tauri::command]
pub async fn wrth_pick_save(app: tauri::AppHandle, name: String, dir: Option<String>, title: Option<String>) -> Result<Option<String>, String> {
    #[cfg(debug_assertions)]
    if let Some(p) = std::env::var("WRITING_EDITOR_TEST_PICK_FILE").ok().filter(|p| !p.is_empty()) {
        return Ok(Some(p));
    }
    let mut d = app
        .dialog()
        .file()
        .set_title(title.as_deref().unwrap_or("Save as"))
        .set_file_name(format!("{name}.{EXT}"))
        .add_filter("Wraither files", &[EXT]);
    if let Some(dir) = dir.filter(|d| PathBuf::from(d).is_dir()) {
        d = d.set_directory(dir);
    }
    let Some(fp) = d.blocking_save_file() else { return Ok(None) };
    let mut p = fp.into_path().map_err(|e| e.to_string())?;
    if !p.extension().map(|e| e.eq_ignore_ascii_case(EXT)).unwrap_or(false) {
        p.set_extension(EXT);
    }
    Ok(Some(p.to_string_lossy().into_owned()))
}

/// Is this a path to a .wrth file (as the app accepts them)?
pub fn is_wrth(p: &str) -> bool {
    check_path(p).is_ok()
}

/// .wrth files the app was started with (double-click in Explorer, "Open with")
#[tauri::command]
pub fn launch_files() -> Vec<String> {
    std::env::args().skip(1).filter(|a| check_path(a).is_ok()).collect()
}

/// A consistent copy of every .wrth file in a list into `dir` (the second-folder backup of files outside the
/// projects folder). Files that can't be copied are skipped and counted. The caller holds `Wrth::lock`.
pub fn snapshot_many(paths: &[String], dir: &Path) -> usize {
    let mut failed = 0;
    for p in paths {
        let Ok(p) = check_path(p) else { failed += 1; continue };
        if !p.is_file() {
            continue;
        }
        let dst = backup_path(Path::new("::none::"), Path::new("::b::"), "x", &p);
        let rel = dst.strip_prefix(Path::new("::b::").join("x")).map(Path::to_path_buf).unwrap_or(dst);
        let target = dir.join(rel);
        let _ = fs::remove_file(&target);
        if snapshot(&p, &target).is_err() {
            failed += 1;
        }
    }
    failed
}

/// The uuid a .wrth file has inside (None: not a .wrth file, or it couldn't be read)
fn uuid_of(p: &Path) -> Option<String> {
    let c = Connection::open_with_flags(p, OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX).ok()?;
    c.query_row("SELECT v FROM meta WHERE k='uuid'", [], |r| r.get(0)).ok()
}

fn find_in(d: &Path, uuid: &str, depth: u32) -> Option<PathBuf> {
    let mut dirs = vec![];
    for e in fs::read_dir(d).ok()?.flatten() {
        let (p, name) = (e.path(), e.file_name().to_string_lossy().into_owned());
        if e.file_type().map(|t| t.is_dir()).unwrap_or(false) {
            if depth < 5 && !name.starts_with('.') && name != crate::store::BACKUPS {
                dirs.push(p);
            }
        } else if p.extension().and_then(|x| x.to_str()).is_some_and(|x| x.eq_ignore_ascii_case(EXT)) && uuid_of(&p).as_deref() == Some(uuid) {
            return Some(p);
        }
    }
    dirs.iter().find_map(|p| find_in(p, uuid, depth + 1))
}

/// A project that isn't where the library says (renamed or moved on another computer before its workspace.json
/// synced here): looked for in the projects folder by the uuid inside it
#[tauri::command]
pub async fn wrth_find(store: tauri::State<'_, Store>, uuid: String) -> Result<Option<String>, String> {
    if uuid.is_empty() {
        return Ok(None);
    }
    let root = store.root_path();
    tauri::async_runtime::spawn_blocking(move || find_in(&root, &uuid, 0).map(|p| p.to_string_lossy().into_owned()))
        .await
        .map_err(|e| e.to_string())
}
