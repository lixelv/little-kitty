//! The menu, by the clock and on the cat, and the settings it opens.
use cat_core::{Config, Lang, lang, say};
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::TrayIconBuilder;
use tauri::webview::PageLoadEvent;
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder, Wry};

use crate::panel;
use crate::state::{self, Core};

struct CatMenu {
    menu: Menu<Wry>,
    click_through: CheckMenuItem<Wry>,
    outfits: Submenu<Wry>,
    /// In the menu only when there is a newer version.
    update: MenuItem<Wry>,
    settings: MenuItem<Wry>,
    quit: MenuItem<Wry>,
    language: Submenu<Wry>,
    /// One for each of `Lang::ALL`.
    languages: Vec<CheckMenuItem<Wry>>,
}

/// The window.
pub const SETTINGS: &str = "settings";
const OUTFIT: &str = "outfit-";
const LANGUAGE: &str = "language-";

pub fn create(app: &AppHandle) -> tauri::Result<()> {
    let settings = MenuItem::with_id(app, "settings", say!(SETTINGS), true, None::<&str>)?;
    let click_through = CheckMenuItem::with_id(app, "click-through", say!(CLICK_THROUGH), true, false, None::<&str>)?;
    // There are none yet: `show_outfits`.
    let outfits = Submenu::new(app, say!(OUTFITS), false)?;
    let quit = MenuItem::with_id(app, "quit", say!(QUIT), true, None::<&str>)?;
    // Which one is ticked comes with the first word of the app: `speak`.
    let language = Submenu::new(app, say!(LANGUAGE), true)?;
    let mut languages = Vec::new();
    for (lang, name) in Lang::ALL.into_iter().zip(say!(LANGUAGES)) {
        let line = CheckMenuItem::with_id(app, format!("{LANGUAGE}{}", lang.tag()), name, true, false, None::<&str>)?;
        language.append(&line)?;
        languages.push(line);
    }
    let menu = Menu::with_items(app, &[&settings, &outfits, &click_through, &language, &PredefinedMenuItem::separator(app)?, &quit])?;
    let update = MenuItem::with_id(app, "update", "", true, None::<&str>)?;
    app.manage(CatMenu { menu: menu.clone(), click_through, outfits, update, settings, quit, language, languages });
    let icon = TrayIconBuilder::new();
    #[cfg(target_os = "macos")]
    let icon = icon.icon_templated(tauri::include_image!("icons/tray.png"));
    // The taskbar may be dark or light, the icon is seen on both.
    #[cfg(windows)]
    let icon = icon.icon(tauri::include_image!("icons/32x32.png"));
    let icon = icon.tooltip(app.config().product_name.as_deref().unwrap_or("LittleKitty")).menu(&menu).on_menu_event(|app, event| pick(app, event.id().as_ref())).build(app)?;
    // The tests start many of them.
    if cfg!(feature = "e2e") {
        icon.set_visible(false)?;
    }
    Ok(())
}

/// A line of the menu was chosen.
pub fn pick(app: &AppHandle, id: &str) {
    match id {
        "settings" => open_settings(app),
        "click-through" => toggle_click_through(app),
        "update" => {
            // They show how it goes.
            open_settings(app);
            let app = app.clone();
            std::thread::spawn(move || state::install(&app));
        }
        "quit" => app.exit(0),
        id => {
            if let Some(at) = id.strip_prefix(OUTFIT).and_then(|at| at.parse::<usize>().ok()) {
                wear_outfit(app, at);
            } else if let Some(lang) = Lang::ALL.into_iter().find(|lang| id.strip_prefix(LANGUAGE) == Some(lang.tag())) {
                choose_language(app, lang);
            }
        }
    }
}

/// All that has been said already, in the language of now.
pub fn speak(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(SETTINGS) {
        let _ = window.set_title(say!(SETTINGS_TITLE));
    }
    let Some(item) = app.try_state::<CatMenu>() else { return };
    let _ = item.settings.set_text(say!(SETTINGS));
    let _ = item.click_through.set_text(say!(CLICK_THROUGH));
    let _ = item.outfits.set_text(say!(OUTFITS));
    let _ = item.language.set_text(say!(LANGUAGE));
    let _ = item.quit.set_text(say!(QUIT));
    for ((language, name), line) in Lang::ALL.into_iter().zip(say!(LANGUAGES)).zip(&item.languages) {
        let _ = line.set_text(name);
        let _ = line.set_checked(language == lang());
    }
    if let Some(version) = state::offered(app) {
        let _ = item.update.set_text(say!(update_to(&version)));
    }
}

fn choose_language(app: &AppHandle, language: Lang) {
    let mut config = app.state::<Core>().config();
    config.language = language.into();
    if state::save(app, config).is_err() {
        open_settings(app);
    }
    // The menu has changed the tick already, also where it was the same one.
    speak(app);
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
        open_settings(app);
    }
    show_outfits(app, &app.state::<Core>().config());
}

pub fn show_update(app: &AppHandle, version: &str) {
    if let Some(item) = app.try_state::<CatMenu>() {
        let _ = item.update.set_text(say!(update_to(version)));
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
    // The tests show the page themselves.
    if cfg!(feature = "e2e") {
        return;
    }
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
    if let Some(window) = app.get_webview_window(SETTINGS) {
        return bring_up(&window);
    }
    // Shown once it is drawn: an empty white window would flash in the dark.
    let _ = WebviewWindowBuilder::new(app, SETTINGS, WebviewUrl::App("settings.html".into()))
        .title(say!(SETTINGS_TITLE))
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
