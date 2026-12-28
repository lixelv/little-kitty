//! The palette of emotions: a window that opens beside the cat on a right click, and the stickers that are taken out of it.
//! Places are in the units of `follow.rs`: points on macOS, pixels on Windows.
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Mutex, MutexGuard, PoisonError};

use cat_core::Rect;
use serde::Serialize;
use serde_json::Value;
use tauri::{AppHandle, Emitter, Manager};

use crate::{follow, panel};

pub const LABEL: &str = "palette";
/// As in `palette.css`.
pub const SIZE: (f64, f64) = (312., 366.);

struct Open {
    area: Rect,
    cat: Rect,
    /// Units in a point.
    scale: f64,
    /// Where the pointer is in the palette, in points.
    spot: Option<(f64, f64)>,
    /// A button was down when it was last looked at. The one that opens it is.
    pressed: bool,
}

#[derive(Default)]
pub struct Palette {
    /// How the cat looked when it was asked: the pages know what is in it.
    look: Mutex<Value>,
    open: Mutex<Option<Open>>,
    stickers: AtomicU32,
}

/// What the cat's page hears.
#[derive(Clone, Serialize)]
struct Felt {
    open: bool,
    feels: Option<String>,
}

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(PoisonError::into_inner)
}

fn contains(rect: &Rect, (x, y): (f64, f64)) -> bool {
    x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h
}

pub fn is_open(app: &AppHandle) -> bool {
    lock(&app.state::<Palette>().open).is_some()
}

/// The user asked for it. It is seen once its page has drawn this cat.
pub fn ask(app: &AppHandle, look: Value) -> tauri::Result<()> {
    *lock(&app.state::<Palette>().look) = look;
    if app.get_webview_window(LABEL).is_some() { app.emit_to(LABEL, "look", ()) } else { panel::make_palette(app) }
}

pub fn look(app: &AppHandle) -> Value {
    lock(&app.state::<Palette>().look).clone()
}

/// Only on the main thread.
pub fn show(app: &AppHandle) {
    let Some((cat, area, scale)) = follow::beside_cat(app, SIZE, 1.) else { return };
    *lock(&app.state::<Palette>().open) = Some(Open { area, cat, scale, spot: None, pressed: true });
    panel::show_at(app, LABEL, SIZE, (area.x, area.y));
    let _ = app.emit_to(panel::LABEL, "palette", Felt { open: true, feels: None });
}

pub fn close(app: &AppHandle) {
    if lock(&app.state::<Palette>().open).take().is_none() {
        return;
    }
    panel::hide(app, LABEL);
    let _ = app.emit_to(LABEL, "hover", None::<(f64, f64)>);
    let _ = app.emit_to(panel::LABEL, "palette", Felt { open: false, feels: None });
}

/// The cat tries this on, while the pointer is over it.
pub fn feel(app: &AppHandle, id: Option<String>) {
    if is_open(app) {
        let _ = app.emit_to(panel::LABEL, "palette", Felt { open: true, feels: id });
    }
}

/// Where the pointer is, and whether a button is down. A page in a window without the focus does not hear of the pointer by itself.
pub fn see(app: &AppHandle, mouse: (f64, f64), pressed: bool) {
    let state = app.state::<Palette>();
    let mut open = lock(&state.open);
    let Some(palette) = open.as_mut() else { return };
    let fresh = pressed && !std::mem::replace(&mut palette.pressed, pressed);
    let spot = contains(&palette.area, mouse).then_some(((mouse.0 - palette.area.x) / palette.scale, (mouse.1 - palette.area.y) / palette.scale));
    // On the cat its page decides.
    let elsewhere = fresh && spot.is_none() && !contains(&palette.cat, mouse);
    let moved = palette.spot != spot;
    palette.spot = spot;
    drop(open);
    if elsewhere {
        close(app);
    } else if moved {
        let _ = app.emit_to(LABEL, "hover", spot);
    }
}

/// A button went down, and it may be up again before anyone looks. Only on the main thread.
pub fn press(app: &AppHandle) {
    let Some(mouse) = follow::mouse(app) else { return };
    if let Some(palette) = lock(&app.state::<Palette>().open).as_mut() {
        palette.pressed = false;
    }
    see(app, mouse, true);
}

fn folder(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app.path().app_cache_dir().map_err(|e| e.to_string())?.join("stickers"))
}

/// Copied pictures that were pulled out of the paws, in the cache of the app.
pub const PICTURES: &str = "pictures";

/// Those of the last time: whoever took one has a copy.
pub fn clean(app: &AppHandle) {
    if let Ok(cache) = app.path().app_cache_dir() {
        let _ = fs::remove_dir_all(cache.join(PICTURES));
    }
    if let Ok(folder) = folder(app) {
        let _ = fs::remove_dir_all(folder);
    }
}

/// Writes a sticker down and says where. `named` is its name, a zero and the picture. Each has a folder of its own:
/// a program may read the last one later than the next is made.
pub fn keep(app: &AppHandle, named: &[u8]) -> Result<PathBuf, String> {
    let end = named.iter().position(|&byte| byte == 0).ok_or("no name")?;
    let name = std::str::from_utf8(&named[..end]).map_err(|e| e.to_string())?;
    if !is_name(name) {
        return Err(format!("not a name: {name}"));
    }
    let number = app.state::<Palette>().stickers.fetch_add(1, Ordering::Relaxed);
    let folder = folder(app)?.join(number.to_string());
    fs::create_dir_all(&folder).map_err(|e| e.to_string())?;
    let file = folder.join(name);
    fs::write(&file, &named[end + 1..]).map_err(|e| e.to_string())?;
    Ok(file)
}

fn is_name(name: &str) -> bool {
    Path::new(name).extension().is_some_and(|end| end == "webp" || end == "gif") && name.chars().all(|c| c.is_alphanumeric() || " .".contains(c))
}

/// Only what was written down here is given away.
pub fn is_ours(app: &AppHandle, file: &Path) -> bool {
    folder(app).is_ok_and(|folder| file.starts_with(folder)) && file.is_file() && !file.components().any(|part| part == std::path::Component::ParentDir)
}

/// A sticker was pulled out, and somebody took it or not.
pub fn given(app: &AppHandle, taken: bool) {
    let _ = app.emit_to(LABEL, "given", taken);
    if taken {
        close(app);
    }
}

#[cfg(test)]
mod tests {
    use super::is_name;

    #[test]
    fn a_name_leads_nowhere_else() {
        assert!(is_name("Котик Взрыв мозга.gif") && is_name("Котик Класс.webp"));
        for name in ["../Котик.gif", "a/b.gif", "a\\b.gif", "C:x.gif", "Котик", "Котик.app", ".gif", ""] {
            assert!(!is_name(name), "{name}");
        }
    }
}
