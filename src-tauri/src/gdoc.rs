// Import from a Google Docs link: the document's Word copy, from Google's own export address. Only documents shared
// "Anyone with the link" come back; a private one gets Google's sign-in page, which is told apart by its type.
// WinHTTP is part of Windows (its connections, certificates and proxy settings), so this adds next to nothing.
// The command takes only a document ID and builds the address itself: it can't be used to fetch anything else.

#[cfg(windows)]
pub mod win {
    use std::ptr::{null, null_mut};
    use windows_sys::Win32::Networking::WinHttp::*;

    struct H(*mut core::ffi::c_void);
    impl Drop for H {
        fn drop(&mut self) {
            if !self.0.is_null() {
                unsafe { WinHttpCloseHandle(self.0) };
            }
        }
    }
    fn w(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }
    fn last() -> i32 {
        std::io::Error::last_os_error().raw_os_error().unwrap_or(0)
    }
    fn fail(what: &str) -> String {
        match last() {
            // name not resolved, can't connect, timed out, connection reset/aborted
            12007 | 12029 | 12002 | 12030 | 12031 => "offline".into(),
            n => format!("{what} failed ({n})"),
        }
    }
    fn header(r: &H, level: u32) -> Option<String> {
        let mut len: u32 = 0;
        unsafe { WinHttpQueryHeaders(r.0, level, null(), null_mut(), &mut len, null_mut()) };
        if len == 0 {
            return None;
        }
        let mut buf = vec![0u16; (len as usize + 1) / 2];
        if unsafe { WinHttpQueryHeaders(r.0, level, null(), buf.as_mut_ptr() as *mut _, &mut len, null_mut()) } == 0 {
            return None;
        }
        buf.truncate(len as usize / 2);
        Some(String::from_utf16_lossy(&buf))
    }

    /// (status, content type, content disposition, body)
    pub fn get(host: &str, path: &str) -> Result<(u32, String, String, Vec<u8>), String> {
        unsafe {
            let s = H(WinHttpOpen(w("Wraither").as_ptr(), WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY, null(), null(), 0));
            if s.0.is_null() {
                return Err(fail("open"));
            }
            WinHttpSetTimeouts(s.0, 15_000, 15_000, 30_000, 60_000);
            let c = H(WinHttpConnect(s.0, w(host).as_ptr(), 443, 0));
            if c.0.is_null() {
                return Err(fail("connect"));
            }
            let r = H(WinHttpOpenRequest(c.0, w("GET").as_ptr(), w(path).as_ptr(), null(), null(), null(), WINHTTP_FLAG_SECURE));
            if r.0.is_null() {
                return Err(fail("request"));
            }
            if WinHttpSendRequest(r.0, null(), 0, null(), 0, 0, 0) == 0 {
                return Err(fail("send"));
            }
            if WinHttpReceiveResponse(r.0, null_mut()) == 0 {
                return Err(fail("receive"));
            }
            let mut status: u32 = 0;
            let mut len = 4u32;
            WinHttpQueryHeaders(r.0, WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER, null(), &mut status as *mut u32 as *mut _, &mut len, null_mut());
            let ctype = header(&r, WINHTTP_QUERY_CONTENT_TYPE).unwrap_or_default();
            let disp = header(&r, WINHTTP_QUERY_CONTENT_DISPOSITION).unwrap_or_default();
            let mut body = Vec::new();
            loop {
                let mut avail: u32 = 0;
                if WinHttpQueryDataAvailable(r.0, &mut avail) == 0 {
                    return Err(fail("download"));
                }
                if avail == 0 {
                    break;
                }
                let at = body.len();
                body.resize(at + avail as usize, 0);
                let mut got: u32 = 0;
                if WinHttpReadData(r.0, body[at..].as_mut_ptr() as *mut _, avail, &mut got) == 0 {
                    return Err(fail("download"));
                }
                body.truncate(at + got as usize);
                if body.len() > 200 * 1024 * 1024 {
                    return Err("too big".into());
                }
            }
            Ok((status, ctype, disp, body))
        }
    }
}

/// The document's title from Content-Disposition: filename*=UTF-8''<percent-encoded>, else filename="…"
fn title_of(disp: &str) -> String {
    let pct = |s: &str| {
        let b = s.as_bytes();
        let mut out = Vec::new();
        let mut i = 0;
        while i < b.len() {
            if b[i] == b'%' && i + 2 < b.len() {
                if let Ok(v) = std::str::from_utf8(&b[i + 1..i + 3]).map_err(|_| ()).and_then(|h| u8::from_str_radix(h, 16).map_err(|_| ())) {
                    out.push(v);
                    i += 3;
                    continue;
                }
            }
            out.push(b[i]);
            i += 1;
        }
        String::from_utf8_lossy(&out).into_owned()
    };
    let name = if let Some(i) = disp.find("filename*=") {
        let v = disp[i + 10..].split(';').next().unwrap_or("").trim();
        pct(v.rsplit("''").next().unwrap_or(v))
    } else if let Some(i) = disp.find("filename=") {
        disp[i + 9..].split(';').next().unwrap_or("").trim().trim_matches('"').to_string()
    } else {
        String::new()
    };
    name.trim_end_matches(".docx").to_string()
}

/// The Word copy of a Google Doc shared "Anyone with the link". Returns the title's length (4 bytes, little-endian),
/// the title, then the file. Errors are short codes the app turns into words: offline, private, missing, failed.
#[tauri::command]
pub async fn gdoc_fetch(id: String) -> Result<tauri::ipc::Response, String> {
    if id.len() < 20 || id.len() > 100 || !id.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_') {
        return Err("not a Google Docs link".into());
    }
    #[cfg(windows)]
    {
        let path = format!("/document/d/{id}/export?format=docx");
        let (status, ctype, disp, body) = tauri::async_runtime::spawn_blocking(move || win::get("docs.google.com", &path))
            .await
            .map_err(|e| e.to_string())??;
        // a private document: Google answers with its sign-in page (or refuses outright)
        if status == 401 || status == 403 || ctype.starts_with("text/html") {
            return Err("private".into());
        }
        if status == 404 {
            return Err("missing".into());
        }
        if status != 200 || body.len() < 4 || &body[..2] != b"PK" {
            return Err(format!("failed ({status})"));
        }
        let title = title_of(&disp);
        let mut out = (title.len() as u32).to_le_bytes().to_vec();
        out.extend_from_slice(title.as_bytes());
        out.extend_from_slice(&body);
        Ok(tauri::ipc::Response::new(out))
    }
    #[cfg(not(windows))]
    {
        Err("failed".into())
    }
}
