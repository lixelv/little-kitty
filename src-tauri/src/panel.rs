//! The cat's window: a panel above every app, on every desktop and over full screen, that never takes the focus.
use tauri::utils::config::BackgroundThrottlingPolicy;
use tauri::{AppHandle, LogicalPosition, LogicalSize, WebviewUrl};
use tauri_nspanel::{CollectionBehavior, ManagerExt, PanelBuilder, PanelLevel, StyleMask, tauri_panel};

pub const LABEL: &str = "cat";
/// 22 by 31 cells of 4 points.
pub const SIZE: (f64, f64) = (88., 124.);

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
    let panel = PanelBuilder::<_, CatPanel>::new(app, LABEL)
        .url(WebviewUrl::App("cat.html".into()))
        .title("LittleKitty")
        .size(LogicalSize::new(SIZE.0, SIZE.1).into())
        .position(LogicalPosition::new(place.0, place.1).into())
        .level(PanelLevel::ScreenSaver)
        .style_mask(StyleMask::empty().borderless().nonactivating_panel())
        .collection_behavior(CollectionBehavior::new().can_join_all_spaces().full_screen_auxiliary().stationary().ignores_cycle())
        .transparent(true)
        .has_shadow(false)
        .hides_on_deactivate(false)
        .no_activate(true)
        .with_window(|window| {
            window
                .decorations(false)
                .transparent(true)
                .resizable(false)
                .skip_taskbar(true)
                .accept_first_mouse(true)
                // It moves while another app is in front.
                .background_throttling(BackgroundThrottlingPolicy::Disabled)
        })
        .build()?;
    panel.show();
    Ok(())
}

pub fn set_click_through(app: &AppHandle, on: bool) {
    if let Ok(panel) = app.get_webview_panel(LABEL) {
        panel.set_ignores_mouse_events(on);
    }
}
