//! The menu, by the clock and on the cat, and the settings it opens.
use std::time::Duration;

use cat_core::Config;
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::TrayIconBuilder;
use tauri::webview::PageLoadEvent;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder, Wry};

use crate::panel;
use crate::state::{self, Core};

struct CatMenu {
    menu: Menu<Wry>,
    click_through: CheckMenuItem<Wry>,
    outfits: Submenu<Wry>,
    /// To stop the timer, when there is one.
    stop: MenuItem<Wry>,
    /// In the menu only when there is a newer version.
    update: MenuItem<Wry>,
}

/// Minutes in the menu.
const WAITS: [u64; 4] = [5, 10, 25, 45];
const WAIT: &str = "wait-";
const OUTFIT: &str = "outfit-";

pub fn create(app: &AppHandle) -> tauri::Result<()> {
    let settings = MenuItem::with_id(app, "settings", "Настройки…", true, None::<&str>)?;
    let click_through = CheckMenuItem::with_id(app, "click-through", "Пропускать клики", true, false, None::<&str>)?;
    let timer = Submenu::new(app, "Таймер", true)?;
    for minutes in WAITS {
        timer.append(&MenuItem::with_id(app, format!("{WAIT}{minutes}"), format!("{minutes} минут"), true, None::<&str>)?)?;
    }
    let remind = MenuItem::with_id(app, "remind", "Напомнить…", true, None::<&str>)?;
    let stop = MenuItem::with_id(app, "stop-timer", "Остановить", false, None::<&str>)?;
    timer.append_items(&[&PredefinedMenuItem::separator(app)?, &remind, &stop])?;
    // There are none yet: `show_outfits`.
    let outfits = Submenu::new(app, "Набор", false)?;
    let quit = MenuItem::with_id(app, "quit", "Выход", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&settings, &outfits, &timer, &click_through, &PredefinedMenuItem::separator(app)?, &quit])?;
    let update = MenuItem::with_id(app, "update", "", true, None::<&str>)?;
    app.manage(CatMenu { menu: menu.clone(), click_through, outfits, stop, update });
    let icon = TrayIconBuilder::new();
    #[cfg(target_os = "macos")]
    let icon = icon.icon_templated(tauri::include_image!("icons/tray.png"));
    // The taskbar may be dark or light, the icon is seen on both.
    #[cfg(windows)]
    let icon = icon.icon(tauri::include_image!("icons/32x32.png"));
    icon.tooltip("LittleKitty")
        .menu(&menu)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "settings" => open_settings(app, None),
            "remind" => open_settings(app, Some("remind")),
            "stop-timer" => state::stop_timer(app),
            "click-through" => toggle_click_through(app),
            "update" => {
                // They show how it goes.
                open_settings(app, None);
                let app = app.clone();
                std::thread::spawn(move || state::install(&app));
            }
            "quit" => app.exit(0),
            id => {
                if let Some(at) = id.strip_prefix(OUTFIT).and_then(|at| at.parse::<usize>().ok()) {
                    wear_outfit(app, at);
                }
                if let Some(minutes) = id.strip_prefix(WAIT).and_then(|minutes| minutes.parse::<u64>().ok()) {
                    let _ = state::set_timer(app, Duration::from_secs(minutes * 60), None);
                }
            }
        })
        .build(app)?;
    Ok(())
}

pub fn show_click_through(app: &AppHandle, on: bool) {
    if let Some(item) = app.try_state::<CatMenu>() {
        let _ = item.click_through.set_checked(on);
    }
}

/// One is ticked while exactly that is worn.
pub fn show_outfits(app: &AppHandle, config: &Config) {
    let Some(item) = app.try_state::<CatMenu>() else { return };
    while let Ok(Some(_)) = item.outfits.remove_at(0) {}
    for (at, outfit) in config.outfits.iter().enumerate() {
        // An & in a menu underlines what follows it.
        if let Ok(line) = CheckMenuItem::with_id(app, format!("{OUTFIT}{at}"), outfit.name.replace('&', "&&"), true, config.wears(outfit), None::<&str>) {
            let _ = item.outfits.append(&line);
        }
    }
    let _ = item.outfits.set_enabled(!config.outfits.is_empty());
}

fn wear_outfit(app: &AppHandle, at: usize) {
    let mut config = app.state::<Core>().config();
    let Some(outfit) = config.outfits.get(at).cloned() else { return };
    (config.color, config.accessories) = (outfit.color, outfit.accessories);
    // The menu has changed the tick already, also where nothing changes for the cat.
    if state::save(app, config).is_err() {
        open_settings(app, None);
    }
    show_outfits(app, &app.state::<Core>().config());
}

pub fn show_timer(app: &AppHandle, on: bool) {
    if let Some(item) = app.try_state::<CatMenu>() {
        let _ = item.stop.set_enabled(on);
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
        open_settings(app, None);
    }
}

/// `page` is one of those in settings.tsx, None whichever was open.
pub fn open_settings(app: &AppHandle, page: Option<&'static str>) {
    let app = app.clone();
    // On Windows a window that is made while an event is handled waits for that event, and so for ever.
    if cfg!(windows) {
        std::thread::spawn(move || show_settings(&app, page));
    } else {
        show_settings(&app, page);
    }
}

fn bring_up(window: &WebviewWindow) {
    let _ = window.unminimize();
    let _ = window.show();
    let _ = window.set_focus();
}

fn show_settings(app: &AppHandle, page: Option<&str>) {
    const LABEL: &str = "settings";
    if let Some(window) = app.get_webview_window(LABEL) {
        if let Some(page) = page {
            let _ = app.emit_to(LABEL, "page", page);
        }
        return bring_up(&window);
    }
    // Shown once it is drawn: an empty white window would flash in the dark.
    let _ = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App(page.map_or("settings.html".into(), |page| format!("settings.html#{page}").into())))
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
