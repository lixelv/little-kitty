//! The menu, by the clock and on the cat, and the settings it opens.
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder, Wry};

use crate::panel;
use crate::state::{self, Core};

struct CatMenu {
    menu: Menu<Wry>,
    click_through: CheckMenuItem<Wry>,
}

pub fn create(app: &AppHandle) -> tauri::Result<()> {
    let settings = MenuItem::with_id(app, "settings", "Настройки…", true, None::<&str>)?;
    let click_through = CheckMenuItem::with_id(app, "click-through", "Пропускать клики", true, false, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Выход", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&settings, &click_through, &PredefinedMenuItem::separator(app)?, &quit])?;
    app.manage(CatMenu { menu: menu.clone(), click_through });
    let icon = TrayIconBuilder::new();
    #[cfg(target_os = "macos")]
    let icon = icon.icon_templated(tauri::include_image!("icons/tray.png"));
    // The taskbar may be dark or light, the icon is seen on both.
    #[cfg(windows)]
    let icon = icon.icon(tauri::include_image!("icons/32x32.png"));
    icon.tooltip("LittleKitty")
        .menu(&menu)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "settings" => open_settings(app),
            "click-through" => toggle_click_through(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .build(app)?;
    Ok(())
}

pub fn show_click_through(app: &AppHandle, on: bool) {
    if let Some(item) = app.try_state::<CatMenu>() {
        let _ = item.click_through.set_checked(on);
    }
}

/// The same menu under the pointer, for a right click on the cat.
pub fn pop_up(app: &AppHandle) -> tauri::Result<()> {
    if let (Some(cat), Some(item)) = (app.get_webview_window(panel::LABEL), app.try_state::<CatMenu>()) {
        cat.popup_menu(&item.menu)?;
    }
    Ok(())
}

fn toggle_click_through(app: &AppHandle) {
    let mut config = app.state::<Core>().config();
    let was = config.click_through;
    config.click_through = !was;
    if state::save(app, config).is_err() {
        // The menu has already ticked it. The settings say what is wrong with the file.
        show_click_through(app, was);
        open_settings(app);
    }
}

pub fn open_settings(app: &AppHandle) {
    let app = app.clone();
    // On Windows a window that is made while an event is handled waits for that event, and so for ever.
    if cfg!(windows) {
        std::thread::spawn(move || show_settings(&app));
    } else {
        show_settings(&app);
    }
}

fn show_settings(app: &AppHandle) {
    const LABEL: &str = "settings";
    let window = app.get_webview_window(LABEL).map_or_else(
        || WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App("settings.html".into())).title("Настройки котика").inner_size(480., 640.).min_inner_size(400., 400.).build(),
        Ok,
    );
    if let Ok(window) = window {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}
