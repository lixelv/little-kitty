//! The cat's window: above every app, without a place on the taskbar, and never taking the focus.
use tauri::{AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, WebviewUrl, WebviewWindowBuilder};

pub const LABEL: &str = "cat";
/// 22 by 31 cells of 4 points.
pub const SIZE: (f64, f64) = (88., 124.);

/// `place` is the top left corner, in pixels.
pub fn open(app: &AppHandle, place: (f64, f64)) -> tauri::Result<()> {
    let window = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App("cat.html".into()))
        .title("LittleKitty")
        .inner_size(SIZE.0, SIZE.1)
        .min_inner_size(SIZE.0, SIZE.1)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .resizable(false)
        .maximizable(false)
        .skip_taskbar(true)
        .always_on_top(true)
        .focused(false)
        .focusable(false)
        .visible(false)
        .build()?;
    window.set_position(PhysicalPosition::new(place.0, place.1))?;
    // Windows makes any new window at least 136 wide. Now that it knows the smallest size, it can be asked again.
    window.set_size(LogicalSize::new(SIZE.0, SIZE.1))?;
    window.show()
}

/// The user takes what the cat holds. Windows shows its own pointer instead of the picture. When it is over, the page is told by `given`.
pub fn give(app: &AppHandle, _: &[u8], _: (f64, f64, f64, f64)) -> bool {
    let app = app.clone();
    // It lasts as long as the drag, and the web view allows no such thing inside a call of the page. The page's call comes on
    // this very thread, from which the closure would run at once: only from another one is it put in the queue.
    std::thread::spawn(move || {
        let handle = app.clone();
        let _ = app.run_on_main_thread(move || {
            let taken = win_sensors::drag_out();
            let _ = handle.emit_to(LABEL, "given", taken);
        });
    });
    true
}

pub fn set_click_through(app: &AppHandle, on: bool) {
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.set_ignore_cursor_events(on);
    }
}
