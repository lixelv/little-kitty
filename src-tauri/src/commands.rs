use cat_core::{Config, Sensors};
use tauri::{AppHandle, State};

use crate::state::{self, AppState, Core, SENSORS};
use crate::tray;

#[tauri::command]
pub fn get_state(core: State<'_, Core>) -> AppState {
    core.state()
}

#[tauri::command]
pub fn save_config(app: AppHandle, config: Config) -> Result<(), String> {
    state::save(&app, config)
}

/// macOS asks by itself only once, so the right page of its settings is opened as well.
#[tauri::command]
pub fn request_input() -> Result<(), String> {
    SENSORS.request_input();
    #[cfg(target_os = "macos")]
    std::process::Command::new("open").arg("x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent").spawn().map_err(|e| e.to_string())?;
    Ok(())
}

/// Async, so that the open menu does not hold up the page's other calls.
#[tauri::command]
pub async fn show_menu(app: AppHandle) -> Result<(), String> {
    tray::pop_up(&app).map_err(|e| e.to_string())
}
