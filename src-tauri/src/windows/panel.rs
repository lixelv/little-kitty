//! The cat's window: above every app, without a place on the taskbar, and never taking the focus.
use std::path::PathBuf;

use cat_core::Config;
use tauri::{AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

use crate::{bubble, palette};
use crate::state::Core;

pub const LABEL: &str = "cat";

/// Of the cat's window, in points: 22 by 31 cells.
pub fn size(config: &Config) -> (f64, f64) {
    (22. * config.size.cell(), 31. * config.size.cell())
}

/// `place` is the top left corner, in pixels.
pub fn open(app: &AppHandle, place: (f64, f64)) -> tauri::Result<()> {
    let size = size(&app.state::<Core>().config());
    let window = build(app, LABEL, "cat.html", size)?;
    window.set_position(PhysicalPosition::new(place.0, place.1))?;
    // Windows makes any new window at least 136 wide. Now that it knows the smallest size, it can be asked again.
    window.set_size(LogicalSize::new(size.0, size.1))?;
    window.show()
}

fn build(app: &AppHandle, label: &str, page: &str, size: (f64, f64)) -> tauri::Result<WebviewWindow> {
    WebviewWindowBuilder::new(app, label, WebviewUrl::App(page.into()))
        .title("LittleKitty")
        .inner_size(size.0, size.1)
        .min_inner_size(size.0, size.1)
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
        .content_protected(app.state::<Core>().config().hidden)
        .build()
}

/// Out of sight until `show_at`. A window made while a call of a page is handled would wait for that call, and so for ever.
fn make(app: &AppHandle, label: &'static str, page: &'static str, size: (f64, f64)) -> tauri::Result<()> {
    let app = app.clone();
    std::thread::spawn(move || build(&app, label, page, size));
    Ok(())
}

pub fn make_palette(app: &AppHandle) -> tauri::Result<()> {
    make(app, palette::LABEL, "palette.html", palette::SIZE)
}

/// Its page says how large it is; here it is the least that Windows makes.
pub fn make_bubble(app: &AppHandle) -> tauri::Result<()> {
    make(app, bubble::LABEL, "bubble.html", (40., 30.))
}

pub fn show_at(app: &AppHandle, label: &str, size: (f64, f64), place: (f64, f64)) {
    if let Some(window) = app.get_webview_window(label) {
        // First onto the screen whose size of a point it is to have.
        let _ = window.set_position(PhysicalPosition::new(place.0, place.1));
        let _ = window.set_size(LogicalSize::new(size.0, size.1));
        let _ = window.show();
    }
}

pub fn hide(app: &AppHandle, label: &str) {
    if let Some(window) = app.get_webview_window(label) {
        let _ = window.hide();
    }
}

/// The user pulls a sticker out of the palette; when it is over, `palette::given` is told. See `give`.
pub fn give_sticker(app: &AppHandle, file: PathBuf, _: &[u8], _: (f64, f64, f64, f64)) -> bool {
    let app = app.clone();
    std::thread::spawn(move || {
        let handle = app.clone();
        let _ = app.run_on_main_thread(move || {
            let taken = win_sensors::drag_file(&file);
            palette::given(&handle, taken);
        });
    });
    true
}

/// The user takes what the cat holds. Windows shows its own pointer instead of the picture. When it is over, the page is told by `given`.
pub fn give(app: &AppHandle, _: Option<PathBuf>, _: &[u8], _: (f64, f64, f64, f64)) -> bool {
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

/// Here a picture is given as it is, without a file.
pub fn forget_picture(_: &AppHandle) {}

/// The cat is of another size now, and here. The least size goes first, or it would not get smaller.
pub fn set_size(app: &AppHandle, size: (f64, f64), place: (f64, f64)) {
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.set_min_size(Some(LogicalSize::new(size.0, size.1)));
        let _ = window.set_size(LogicalSize::new(size.0, size.1));
        let _ = window.set_position(PhysicalPosition::new(place.0, place.1));
    }
}

pub fn set_click_through(app: &AppHandle, on: bool) {
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.set_ignore_cursor_events(on);
    }
}
