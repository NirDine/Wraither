//! Cloud storage apps (OneDrive, Dropbox, Google Drive…) and antivirus open a file for a moment right after it
//! changes, to upload or scan it. A save landing in that moment finds the file locked. These errors pass on their
//! own, so a write is tried again for a few seconds before it counts as failed (persist.js then keeps trying).

use std::time::Duration;

/// Waits between tries, growing; no new try starts once BUDGET has passed (SQLite itself already waits up to a
/// couple of seconds on a file in use before giving up, so one try can be slow)
const WAITS_MS: [u64; 6] = [50, 100, 200, 400, 800, 1500];
const BUDGET: Duration = Duration::from_secs(3);

/// An error that a moment's wait can cure: a file in use, locked or busy (Windows error 32 or 33, SQLite's
/// "database is locked" / "busy" / "unable to open"), access briefly denied while another program holds it, and
/// "readonly database": SQLite opens a file it can't open for writing read-only instead, and a write then fails
pub fn transient(e: &str) -> bool {
    let e = e.to_ascii_lowercase();
    ["os error 32", "os error 33", "os error 5)", "being used by another process", "locked", "busy",
        "unable to open", "disk i/o error", "readonly database", "access is denied", "acceso denegado"]
        .iter()
        .any(|k| e.contains(k))
}

/// Runs `f`, and again after a short wait while it fails with a transient error
pub fn retry<T>(mut f: impl FnMut() -> Result<T, String>) -> Result<T, String> {
    let (mut last, start) = (String::new(), std::time::Instant::now());
    for wait in std::iter::once(0).chain(WAITS_MS) {
        if wait > 0 {
            if start.elapsed() + Duration::from_millis(wait) > BUDGET {
                break;
            }
            std::thread::sleep(Duration::from_millis(wait));
        }
        match f() {
            Ok(v) => return Ok(v),
            Err(e) if transient(&e) => last = e,
            Err(e) => return Err(e),
        }
    }
    Err(last)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn retries_only_transient() {
        let mut n = 0;
        assert_eq!(retry(|| { n += 1; if n < 3 { Err("The process cannot access the file because it is being used by another process. (os error 32)".into()) } else { Ok(n) } }), Ok(3));
        let mut m = 0;
        assert!(retry(|| -> Result<(), String> { m += 1; Err("not a Wraither file".into()) }).is_err());
        assert_eq!(m, 1);
    }
}
