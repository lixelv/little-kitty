#[cfg(not(target_os = "macos"))]
compile_error!("only macOS for now: Windows needs its own Sensors and window");

mod commands;
mod follow;
mod panel;
mod state;
mod tray;

use cat_core::ConfigStore;
use tauri::{Manager, RunEvent};

fn main() {
    tauri::Builder::default()
        .plugin(tauri_nspanel::init())
        .invoke_handler(tauri::generate_handler![commands::get_state, commands::save_config, commands::request_input, commands::show_menu])
        .setup(|app| {
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            let folder = app.path().app_data_dir()?;
            app.manage(state::Core::new(ConfigStore::open(folder.join("config.json"))));
            let place = folder.join("window.json");
            panel::open(app.handle(), follow::first_place(&place))?;
            tray::create(app.handle())?;
            follow::watch(app.handle().clone(), place);
            state::watch(app.handle().clone());
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("the app could not start")
        .run(|app, event| {
            // Started once more from Finder or Spotlight: the icon by the clock may be hidden or unnoticed.
            if let RunEvent::Reopen { .. } = event {
                tray::open_settings(app);
            }
        });
}
