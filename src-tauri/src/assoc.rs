//! .wrth files and Windows. The installer registers the file type and introduces Wraither as the app for it
//! (src-tauri/installer/installer.nsi), but only the user can make an app the default: Windows asks the first time a
//! file is opened, and keeps the answer. Settings shows that answer and opens Windows' own page to change it.

/// The file type's name, as tauri.conf.json's fileAssociations and the installer name it.
const PROGID: &str = "Wraither project";
const EXT_KEY: &str = r"Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts\.wrth";

#[cfg(windows)]
fn read(key: &str, name: &str) -> Option<String> {
    use windows_sys::Win32::System::Registry::{RegGetValueW, HKEY_CURRENT_USER, RRF_RT_REG_SZ};
    let w = |s: &str| s.encode_utf16().chain(Some(0)).collect::<Vec<u16>>();
    let (key, name) = (w(key), w(name));
    let mut buf = [0u16; 512];
    let mut size = std::mem::size_of_val(&buf) as u32;
    let r = unsafe {
        RegGetValueW(HKEY_CURRENT_USER, key.as_ptr(), name.as_ptr(), RRF_RT_REG_SZ, std::ptr::null_mut(), buf.as_mut_ptr().cast(), &mut size)
    };
    if r != 0 {
        return None;
    }
    let n = (size as usize / 2).saturating_sub(1).min(buf.len());
    Some(String::from_utf16_lossy(&buf[..n]))
}
#[cfg(not(windows))]
fn read(_: &str, _: &str) -> Option<String> {
    None
}

/// Who opens a double-clicked .wrth file: "default" (Wraither), "other" (another app the user picked) or "ask"
/// (nobody picked yet: Windows asks).
#[tauri::command]
pub fn wrth_default() -> &'static str {
    // newer Windows 11 keeps the choice in UserChoiceLatest, earlier ones in UserChoice
    let choice = read(&format!(r"{EXT_KEY}\UserChoiceLatest\ProgId"), "ProgId").or_else(|| read(&format!(r"{EXT_KEY}\UserChoice"), "ProgId"));
    match choice {
        Some(p) if p == PROGID => "default",
        Some(_) => "other",
        None => "ask",
    }
}

/// Windows' Default apps page, open at Wraither's entry (the installer's RegisteredApplications name)
#[tauri::command]
pub fn wrth_default_open() -> Result<(), String> {
    std::process::Command::new("explorer.exe")
        .arg("ms-settings:defaultapps?registeredAppUser=Wraither")
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}
