//! WebView2 asks with its own browser-style prompt when the page wants a permission. The app answers instead:
//! reading the clipboard (right-click › Paste) is allowed for the app's own page; everything else (camera,
//! microphone, location, notifications…) is refused, since the app doesn't use them.

#[cfg(windows)]
pub fn answer_permissions(window: &tauri::WebviewWindow) {
    let _ = window.with_webview(|wv| unsafe {
        use webview2_com::Microsoft::Web::WebView2::Win32::*;
        use webview2_com::PermissionRequestedEventHandler;

        let Ok(core) = wv.controller().CoreWebView2() else { return };
        let handler = PermissionRequestedEventHandler::create(Box::new(|_sender, args| {
            let Some(args) = args else { return Ok(()) };
            let mut kind = COREWEBVIEW2_PERMISSION_KIND::default();
            args.PermissionKind(&mut kind)?;
            let mut uri = windows_core::PWSTR::null();
            args.Uri(&mut uri)?;
            let u = webview2_com::take_pwstr(uri).to_ascii_lowercase();
            let ours = ["http://tauri.localhost", "https://tauri.localhost", "tauri://localhost", "http://localhost:1420"]
                .iter()
                .any(|o| u.starts_with(o));
            let allow = ours && kind == COREWEBVIEW2_PERMISSION_KIND_CLIPBOARD_READ;
            args.SetState(if allow { COREWEBVIEW2_PERMISSION_STATE_ALLOW } else { COREWEBVIEW2_PERMISSION_STATE_DENY })?;
            Ok(())
        }));
        let mut token = Default::default();
        let _ = core.add_PermissionRequested(&handler, &mut token);
    });
}

#[cfg(not(windows))]
pub fn answer_permissions(_window: &tauri::WebviewWindow) {}
