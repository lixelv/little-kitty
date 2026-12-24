//! The cat's window: above every app, without a place on the taskbar, and never taking the focus.
use tauri::{AppHandle, LogicalSize, Manager, PhysicalPosition, WebviewUrl, WebviewWindowBuilder};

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

pub fn set_click_through(app: &AppHandle, on: bool) {
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.set_ignore_cursor_events(on);
    }
}
