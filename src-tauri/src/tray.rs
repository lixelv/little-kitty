//! The menu, by the clock and on the cat, and the settings it opens.
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::webview::PageLoadEvent;
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder, Wry};

use crate::panel;
use crate::state::{self, Core};

struct CatMenu {
    menu: Menu<Wry>,
    click_through: CheckMenuItem<Wry>,
    /// In the menu only when there is a newer version.
    update: MenuItem<Wry>,
}

pub fn create(app: &AppHandle) -> tauri::Result<()> {
    let settings = MenuItem::with_id(app, "settings", "Настройки…", true, None::<&str>)?;
    let click_through = CheckMenuItem::with_id(app, "click-through", "Пропускать клики", true, false, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Выход", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&settings, &click_through, &PredefinedMenuItem::separator(app)?, &quit])?;
    let update = MenuItem::with_id(app, "update", "", true, None::<&str>)?;
    app.manage(CatMenu { menu: menu.clone(), click_through, update });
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
            "update" => {
                // They show how it goes.
                open_settings(app);
                let app = app.clone();
                std::thread::spawn(move || state::install(&app));
            }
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

pub fn show_update(app: &AppHandle, version: &str) {
    if let Some(item) = app.try_state::<CatMenu>() {
        let _ = item.update.set_text(format!("Обновить до {version}"));
        if item.menu.get("update").is_none() {
            let _ = item.menu.insert(&item.update, 0);
        }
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

fn bring_up(window: &WebviewWindow) {
    let _ = window.unminimize();
    let _ = window.show();
    let _ = window.set_focus();
}

fn show_settings(app: &AppHandle) {
    const LABEL: &str = "settings";
    if let Some(window) = app.get_webview_window(LABEL) {
        return bring_up(&window);
    }
    // Shown once it is drawn: an empty white window would flash in the dark.
    let _ = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App("settings.html".into()))
        .title("Настройки котика")
        .inner_size(480., 640.)
        .min_inner_size(400., 400.)
        .visible(false)
        .on_page_load(|window, page| {
            if page.event() == PageLoadEvent::Finished {
                bring_up(&window);
            }
        })
        .build();
}
