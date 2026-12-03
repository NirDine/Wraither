//! Dropping .wrth files onto the window. The page gets dropped files without their place on disk, so it hands
//! them to WebView2 (chrome.webview.postMessageWithAdditionalObjects); here each one's path is read and sent
//! back to the page ("wrth-dropped"), which opens them like Open… does. Only .wrth paths go back.

#[cfg(windows)]
pub fn listen_for_drops(window: &tauri::WebviewWindow) {
    let w = window.clone();
    let _ = window.with_webview(move |wv| unsafe {
        use tauri::Emitter;
        use webview2_com::Microsoft::Web::WebView2::Win32::*;
        use webview2_com::WebMessageReceivedEventHandler;
        use windows_core::Interface;

        let Ok(core) = wv.controller().CoreWebView2() else { return };
        let handler = WebMessageReceivedEventHandler::create(Box::new(move |_sender, args| {
            let Some(args) = args else { return Ok(()) };
            let mut msg = windows_core::PWSTR::null();
            if args.TryGetWebMessageAsString(&mut msg).is_err() {
                return Ok(());
            }
            if webview2_com::take_pwstr(msg) != "wraither-drop" {
                return Ok(());
            }
            let Ok(a2) = args.cast::<ICoreWebView2WebMessageReceivedEventArgs2>() else { return Ok(()) };
            let objs = a2.AdditionalObjects()?;
            let mut n = 0u32;
            objs.Count(&mut n)?;
            let mut paths = Vec::new();
            for i in 0..n {
                let item = objs.GetValueAtIndex(i)?;
                if let Ok(f) = item.cast::<ICoreWebView2File>() {
                    let mut p = windows_core::PWSTR::null();
                    f.Path(&mut p)?;
                    let p = webview2_com::take_pwstr(p);
                    if p.to_ascii_lowercase().ends_with(".wrth") {
                        paths.push(p);
                    }
                }
            }
            if !paths.is_empty() {
                let _ = w.emit("wrth-dropped", paths);
            }
            Ok(())
        }));
        let mut token = Default::default();
        let _ = core.add_WebMessageReceived(&handler, &mut token);
    });
}

#[cfg(not(windows))]
pub fn listen_for_drops(_window: &tauri::WebviewWindow) {}
