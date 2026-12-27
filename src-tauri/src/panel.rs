//! The cat's window: a panel above every app, on every desktop and over full screen, that never takes the focus.
use std::path::PathBuf;
use std::sync::Arc;

use cat_core::Config;
use tauri::utils::config::BackgroundThrottlingPolicy;
use tauri::{AppHandle, Emitter, LogicalPosition, LogicalSize, Manager, WebviewUrl};
use tauri_nspanel::{CollectionBehavior, ManagerExt, Panel, PanelBuilder, PanelLevel, StyleMask, tauri_panel};

use crate::{bubble, palette};
use crate::state::Core;

pub const LABEL: &str = "cat";

/// Of the cat's window, in points: 22 by 31 cells.
pub fn size(config: &Config) -> (f64, f64) {
    (22. * config.size.cell(), 31. * config.size.cell())
}

/// Above everything except what is being dragged, which macOS draws at 500: a window higher than that is never told of a drag,
/// and what is dropped on it falls through to the window below.
const LEVEL: i32 = 499;

tauri_panel! {
    panel!(CatPanel {
        config: {
            can_become_key_window: false,
            can_become_main_window: false,
            is_floating_panel: true
        }
    })
}

/// `place` is the top left corner, in points.
pub fn open(app: &AppHandle, place: (f64, f64)) -> tauri::Result<()> {
    build(app, LABEL, "cat.html", size(&app.state::<Core>().config()), place)?.show();
    Ok(())
}

fn build(app: &AppHandle, label: &str, page: &str, size: (f64, f64), place: (f64, f64)) -> tauri::Result<Arc<dyn Panel>> {
    let hidden = app.state::<Core>().config().hidden;
    PanelBuilder::<_, CatPanel>::new(app, label)
        .url(WebviewUrl::App(page.into()))
        .title("LittleKitty")
        .size(LogicalSize::new(size.0, size.1).into())
        .position(LogicalPosition::new(place.0, place.1).into())
        .level(PanelLevel::Custom(LEVEL))
        .style_mask(StyleMask::empty().borderless().nonactivating_panel())
        .collection_behavior(CollectionBehavior::new().can_join_all_spaces().full_screen_auxiliary().stationary().ignores_cycle())
        .transparent(true)
        .has_shadow(false)
        .hides_on_deactivate(false)
        .no_activate(true)
        .with_window(move |window| {
            window
                .decorations(false)
                .transparent(true)
                .resizable(false)
                .skip_taskbar(true)
                .accept_first_mouse(true)
                .content_protected(hidden)
                // It moves while another app is in front.
                .background_throttling(BackgroundThrottlingPolicy::Disabled)
        })
        .build()
}

/// Out of sight until `show_at`. Only on the main thread.
pub fn make_palette(app: &AppHandle) -> tauri::Result<()> {
    build(app, palette::LABEL, "palette.html", palette::SIZE, (0., 0.))?.hide();
    Ok(())
}

/// The same; its page says how large it is.
pub fn make_bubble(app: &AppHandle) -> tauri::Result<()> {
    build(app, bubble::LABEL, "bubble.html", (240., 120.), (0., 0.))?.hide();
    Ok(())
}

pub fn show_at(app: &AppHandle, label: &str, size: (f64, f64), place: (f64, f64)) {
    if let (Some(window), Ok(panel)) = (app.get_webview_window(label), app.get_webview_panel(label)) {
        let _ = window.set_size(LogicalSize::new(size.0, size.1));
        let _ = window.set_position(LogicalPosition::new(place.0, place.1));
        panel.show();
    }
}

pub fn hide(app: &AppHandle, label: &'static str) {
    let handle = app.clone();
    let _ = app.run_on_main_thread(move || {
        if let Ok(panel) = handle.get_webview_panel(label) {
            panel.hide();
        }
    });
}

/// The user pulls a sticker out of the palette; when it is over, `palette::given` is told.
pub fn give_sticker(app: &AppHandle, file: PathBuf, picture: &[u8], place: (f64, f64, f64, f64)) -> bool {
    let Ok(panel) = app.get_webview_panel(palette::LABEL) else { return false };
    let handle = app.clone();
    mac_sensors::drag_picture(&panel.content_view(), &file, picture, place, Box::new(move |taken| palette::given(&handle, taken)))
}

/// The user takes what the cat holds: `picture` and where it is in the window, from its top left corner. When it is over, the page is told by `given`.
/// `file` is what it holds, if that is not in the clipboard.
pub fn give(app: &AppHandle, file: Option<PathBuf>, picture: &[u8], place: (f64, f64, f64, f64)) -> bool {
    let Ok(panel) = app.get_webview_panel(LABEL) else { return false };
    let handle = app.clone();
    let done = move |taken: bool| {
        let _ = handle.emit_to(LABEL, "given", taken);
    };
    let view = panel.content_view();
    match file {
        Some(file) => mac_sensors::drag_file(&view, &file, picture, place, Box::new(done)),
        None => app.path().app_cache_dir().is_ok_and(|folder| mac_sensors::drag_out(&view, &folder, picture, place, Box::new(done))),
    }
}

/// What was copied before is of no use to anyone.
pub fn forget_picture(app: &AppHandle) {
    if let Ok(folder) = app.path().app_cache_dir() {
        mac_sensors::forget_picture(&folder);
    }
}

/// The cat is of another size now, and here.
pub fn set_size(app: &AppHandle, size: (f64, f64), place: (f64, f64)) {
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.set_size(LogicalSize::new(size.0, size.1));
        let _ = window.set_position(LogicalPosition::new(place.0, place.1));
    }
}

pub fn set_click_through(app: &AppHandle, on: bool) {
    if let Ok(panel) = app.get_webview_panel(LABEL) {
        panel.set_ignores_mouse_events(on);
    }
}
