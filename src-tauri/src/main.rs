// No console window beside the cat.
#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]

#[cfg(not(any(target_os = "macos", windows)))]
compile_error!("only macOS and Windows: another system needs its own Sensors and window");

mod autostart;
mod commands;
#[cfg(all(feature = "e2e", target_os = "macos"))]
mod e2e;
#[cfg_attr(windows, path = "windows/follow.rs")]
mod follow;
#[cfg(target_os = "macos")]
mod links;
mod mcp;
mod palette;
#[cfg_attr(windows, path = "windows/panel.rs")]
mod panel;
mod state;
mod tray;
mod update;

use cat_core::{Config, ConfigStore, Engine, Lang, ProgressStore, Sensors, SwitchStore, ThingStore, own_things, own_triggers, private_triggers, set_lang};
use tauri::{DragDropEvent, Manager, RunEvent, WindowEvent};

/// As in tauri.conf.json, or in tauri.dev.conf.json for LittleKitty-dev, which lives beside the released one and must not touch what is its.
#[cfg(any(unix, test))]
const ID: &str = match option_env!("KITTY_ID") {
    Some(id) => id,
    None => "com.lixelv.desktop-cat",
};

/// Files and links that have come before the app was ready.
#[cfg(target_os = "macos")]
static EARLY: std::sync::Mutex<Vec<tauri::Url>> = std::sync::Mutex::new(Vec::new());

#[cfg(target_os = "macos")]
fn opened(app: &tauri::AppHandle, urls: &[tauri::Url]) {
    urls.iter().for_each(|url| links::follow(app, url));
    if let Some(file) = urls.iter().find_map(|url| url.to_file_path().ok()) {
        state::open_kitty(app, &file);
    }
}

/// Started with a file, or once more without one.
#[cfg(windows)]
fn open(app: &tauri::AppHandle, args: Vec<String>) {
    match args.get(1) {
        Some(file) if !file.starts_with('-') => state::open_kitty(app, std::path::Path::new(file)),
        _ => tray::open_settings(app),
    }
}

fn main() {
    // For Claude Code, beside the app that is already running.
    if std::env::args().nth(1).as_deref() == Some("mcp") {
        return mcp::run();
    }
    let builder = tauri::Builder::default();
    #[cfg(target_os = "macos")]
    // The cat never takes the focus, not at its start either: that is often while the user types already.
    let builder = builder.plugin(tauri_nspanel::init()).activate_ignoring_other_apps(false);
    // Started once more: the icon by the clock may be hidden or unnoticed. macOS tells of it by `Reopen`.
    #[cfg(windows)]
    let builder = builder.plugin(tauri_plugin_single_instance::init(|app, args, _| open(app, args)));
    let app = builder
        .invoke_handler(tauri::generate_handler![
            commands::get_state,
            commands::save_config,
            commands::wears,
            commands::read_trigger,
            commands::write_template,
            commands::save_trigger,
            commands::delete_trigger,
            commands::save_thing,
            commands::delete_thing,
            commands::try_on,
            commands::end_trial,
            commands::kept,
            commands::export_thing,
            commands::opened_kitty,
            commands::read_kitty,
            commands::look_at_kitty,
            commands::add_kitty,
            commands::mcp_command,
            commands::shot,
            commands::restore_thing,
            commands::restore_trigger,
            commands::read_private,
            commands::save_private,
            commands::restore_private,
            commands::known_apps,
            commands::open_shortcuts,
            commands::copy_link,
            #[cfg(all(feature = "e2e", target_os = "macos"))]
            e2e::e2e_answer,
            commands::request_input,
            commands::request_bluetooth,
            commands::instant_shots,
            commands::request_shots,
            commands::show_menu,
            commands::check_update,
            commands::install_update,
            commands::open_releases,
            commands::open_drive,
            commands::take_prize,
            commands::open_all,
            commands::grab,
            commands::give,
            commands::open_palette,
            commands::palette_look,
            commands::show_palette,
            commands::close_palette,
            commands::feel,
            commands::keep_sticker,
            commands::give_sticker
        ])
        .on_window_event(|window, event| {
            if let WindowEvent::DragDrop(DragDropEvent::Drop { paths, .. }) = event
                && window.label() == panel::LABEL
            {
                state::keep_dropped(window.app_handle(), paths);
            }
            if matches!(event, WindowEvent::Destroyed) && window.label() == tray::SETTINGS {
                commands::settings_closed(window.app_handle());
            }
        })
        .setup(|app| {
            let folder = app.path().app_data_dir()?;
            let handle = app.handle().clone();
            let triggers = own_triggers(folder.join("triggers"));
            let privates = private_triggers(folder.join("things"));
            let mut config = ConfigStore::open(folder.join("config.json"));
            let system = Lang::of(&state::SENSORS.language());
            let settled = config.config().language.settled(system);
            if settled != config.config().language {
                // What cannot be written now is spoken all the same.
                let _ = config.save(Config { language: settled, ..config.config().clone() });
            }
            // Before anything has something to say.
            set_lang(config.config().language.or(system));
            let engine = Engine::start(
                triggers.clone(),
                privates.clone(),
                state::SENSORS.supported(),
                || state::SENSORS.now(),
                || state::SENSORS.apps(),
                move |outcome| state::answer(&handle, outcome),
            );
            let things = ThingStore::new(own_things(folder.join("things")));
            let stores = (config, ProgressStore::open(folder.join("progress.json")), SwitchStore::open(folder.join("switches.json")));
            app.manage(state::Core::new(system, stores, engine, triggers, privates, things));
            app.manage(palette::Palette::default());
            palette::clean(app.handle());
            let place = folder.join("window.json");
            panel::open(app.handle(), follow::first_place(app.handle(), &place))?;
            tray::create(app.handle())?;
            follow::watch(app.handle().clone(), place);
            state::listen(app.handle());
            #[cfg(windows)]
            if std::env::args().len() > 1 {
                open(app.handle(), std::env::args().collect());
            }
            state::watch(app.handle().clone());
            state::watch_shots(app.handle().clone());
            update::watch(app.handle().clone());
            #[cfg(all(feature = "e2e", target_os = "macos"))]
            e2e::listen(app.handle());
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("the app could not start");
    // Before it runs: in `setup` it is too late, the icon has already blinked in the Dock.
    #[cfg(target_os = "macos")]
    let app = {
        let mut app = app;
        // The tests start one after another, and none may come to the front.
        app.set_activation_policy(if cfg!(feature = "e2e") { tauri::ActivationPolicy::Prohibited } else { tauri::ActivationPolicy::Accessory });
        app
    };
    app.run(|app, event| match event {
        RunEvent::Exit => state::save_progress(app),
        // Closing the settings is not quitting.
        #[cfg(windows)]
        RunEvent::ExitRequested { code: None, api, .. } => api.prevent_exit(),
        #[cfg(target_os = "macos")]
        RunEvent::Opened { urls } => {
            // Started by the file or the link itself, it is told of it before there is anything to answer with.
            if app.try_state::<state::Core>().is_some() {
                opened(app, &urls);
            } else {
                state::lock(&EARLY).extend(urls);
            }
        }
        #[cfg(target_os = "macos")]
        RunEvent::Ready => {
            links::take();
            let early = std::mem::take(&mut *state::lock(&EARLY));
            opened(app, &early);
        }
        #[cfg(target_os = "macos")]
        RunEvent::Reopen { .. } => tray::open_settings(app),
        _ => {}
    });
}
