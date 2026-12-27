use std::path::PathBuf;
use std::time::Duration;

use cat_core::{Config, Sensors};
use serde_json::Value;
use tauri::ipc::{InvokeBody, Request};
use tauri::{AppHandle, State};

use crate::state::{self, AppState, Core, SENSORS};
use crate::{bubble, follow, palette, panel, tray, update};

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

/// Asked by the system once, too.
#[tauri::command]
pub fn request_bluetooth() -> Result<(), String> {
    #[cfg(target_os = "macos")]
    if SENSORS.bluetooth() == cat_core::Bluetooth::Denied {
        std::process::Command::new("open").arg("x-apple.systempreferences:com.apple.preference.security?Privacy_Bluetooth").spawn().map_err(|e| e.to_string())?;
    }
    SENSORS.request_bluetooth();
    Ok(())
}

/// Async, so that the open menu does not hold up the page's other calls.
#[tauri::command]
pub async fn show_menu(app: AppHandle) -> Result<(), String> {
    palette::close(&app);
    tray::pop_up(&app).map_err(|e| e.to_string())
}

/// Screenshots are saved at once, without a thumbnail in the corner. That it is so comes with the state.
#[tauri::command]
pub fn instant_shots() {
    SENSORS.save_shots_at_once();
}

/// The answer comes with the state.
#[tauri::command]
pub fn check_update(app: AppHandle) {
    std::thread::spawn(move || state::check(&app, true));
}

/// The stick was pressed on. One that has no folder yet is not opened.
#[tauri::command(async)]
pub fn open_drive() -> Result<(), String> {
    state::SENSORS.drive().map_or(Ok(()), update::open)
}

/// What went wrong comes with the state.
#[tauri::command]
pub fn install_update(app: AppHandle) {
    std::thread::spawn(move || state::install(&app));
}

#[tauri::command]
pub fn open_releases() -> Result<(), String> {
    update::open_page()
}

/// The user has seen it come: from now on it can be worn. Written down off the main thread, the window must not wait.
#[tauri::command(async)]
pub fn take_prize(app: AppHandle, prize: String) {
    state::take(&app, &prize);
}

/// Whether it was the secret. Without one everything that was not earned is locked again.
#[tauri::command(async)]
pub fn open_all(app: AppHandle, secret: Option<String>) -> bool {
    state::open_all(&app, secret.as_deref())
}

/// The cat was pressed: it hangs at once, and `follow` tells when it is let go.
#[tauri::command]
pub fn grab(count: u32) {
    follow::GRABS.store(count, std::sync::atomic::Ordering::Relaxed);
}

/// What the cat holds is pulled out of its paws: a PNG of it and its place in the window. False if there is nothing to take.
#[tauri::command]
pub fn give(app: AppHandle, picture: Vec<u8>, place: (f64, f64, f64, f64)) -> bool {
    panel::give(&app, state::shot(&app), &picture, place)
}

/// It is petted, or not any more. Whether it may be heard is not for the page to know.
#[tauri::command]
pub fn purr(app: AppHandle, on: bool) {
    state::purr(&app, on);
}

#[tauri::command]
pub fn set_timer(app: AppHandle, minutes: u32, text: Option<String>) -> Result<(), String> {
    if !(1..=24 * 60).contains(&minutes) {
        return Err("Можно от одной минуты до суток.".into());
    }
    state::set_timer(&app, Duration::from_secs(u64::from(minutes) * 60), text.as_deref())
}

#[tauri::command]
pub fn stop_timer(app: AppHandle) {
    state::stop_timer(&app);
}

/// The bubble's page has written what there is to say, and this is its size in points.
#[tauri::command]
pub fn show_bubble(app: AppHandle, wide: f64, tall: f64) {
    bubble::show(&app, wide, tall);
}

/// A right click on the cat, that looks like this.
#[tauri::command]
pub fn open_palette(app: AppHandle, look: Value) -> Result<(), String> {
    palette::ask(&app, look).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn palette_look(app: AppHandle) -> Value {
    palette::look(&app)
}

/// Its page has drawn the cat.
#[tauri::command]
pub fn show_palette(app: AppHandle) {
    palette::show(&app);
}

#[tauri::command]
pub fn close_palette(app: AppHandle) {
    palette::close(&app);
}

#[tauri::command]
pub fn feel(app: AppHandle, id: Option<String>) {
    palette::feel(&app, id);
}

/// See `palette::keep` for what is in it.
#[tauri::command]
pub fn keep_sticker(app: AppHandle, request: Request<'_>) -> Result<PathBuf, String> {
    match request.body() {
        InvokeBody::Raw(named) => palette::keep(&app, named),
        InvokeBody::Json(_) => Err("not a picture".into()),
    }
}

/// A sticker is pulled out of the palette: a PNG to go with the pointer and its place in the window. False if it cannot be.
#[tauri::command]
pub fn give_sticker(app: AppHandle, file: PathBuf, picture: Vec<u8>, place: (f64, f64, f64, f64)) -> bool {
    palette::is_ours(&app, &file) && panel::give_sticker(&app, file, &picture, place)
}
