//! Follows the pointer, the screens and the cat's window, and remembers where the window is. Everything is in pixels: each screen has points of its own.
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Arc, Mutex, PoisonError};
use std::thread;
use std::time::{Duration, Instant};

use cat_core::{Gaze, Rect, beside, resized, visible_place};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager, Monitor, PhysicalPosition, PhysicalSize};

use crate::panel::{self, LABEL};
use crate::{palette, state};

/// Where the window was left, in window.json: its top left corner.
#[derive(Clone, Copy, PartialEq, Serialize, Deserialize)]
struct Place {
    x: f64,
    y: f64,
}

fn rect(at: PhysicalPosition<i32>, size: PhysicalSize<u32>) -> Rect {
    Rect { x: at.x.into(), y: at.y.into(), w: size.width.into(), h: size.height.into() }
}

/// Every screen, the main one first: whole, or without the taskbar.
fn screens(app: &AppHandle, free: bool) -> Vec<Rect> {
    let main = app.primary_monitor().ok().flatten().map(|m| *m.position());
    let mut all: Vec<Monitor> = app.available_monitors().unwrap_or_default();
    all.sort_by_key(|m| Some(*m.position()) != main);
    all.iter().map(|m| if free { rect(m.work_area().position, m.work_area().size) } else { rect(*m.position(), *m.size()) }).collect()
}

/// Where the window goes at the start. `file` is window.json.
pub fn first_place(app: &AppHandle, file: &Path) -> (f64, f64) {
    let saved: Option<Place> = fs::read_to_string(file).ok().and_then(|text| serde_json::from_str(&text).ok());
    let scale = app.primary_monitor().ok().flatten().map_or(1., |m| m.scale_factor());
    let size = panel::size(&app.state::<state::Core>().config());
    // By hand it may be put over the taskbar, at first it stands beside it.
    visible_place(saved.map(|p| (p.x, p.y)), (size.0 * scale, size.1 * scale), &screens(app, saved.is_none()))
}

/// The user chose another size for the cat. Only on the main thread.
pub fn resize(app: &AppHandle) {
    let Some(cat) = app.get_webview_window(LABEL) else { return };
    let (Ok(at), Ok(was), Ok(scale)) = (cat.outer_position(), cat.outer_size(), cat.scale_factor()) else { return };
    let was = rect(at, was);
    let size = panel::size(&app.state::<state::Core>().config());
    let place = resized((was.x, was.y), (was.w, was.h), (size.0 * scale, size.1 * scale), &screens(app, false));
    panel::set_size(app, size, place);
}

/// Where the pointer is.
pub fn mouse(app: &AppHandle) -> Option<(f64, f64)> {
    app.cursor_position().ok().map(|at| (at.x, at.y))
}

/// The cat, a place of this size in points beside it, and how many pixels there are in a point.
pub fn beside_cat(app: &AppHandle, size: (f64, f64)) -> Option<(Rect, Rect, f64)> {
    let window = app.get_webview_window(LABEL)?;
    let scale = window.scale_factor().ok()?;
    let cat = rect(window.outer_position().ok()?, window.outer_size().ok()?);
    let size = (size.0 * scale, size.1 * scale);
    let (x, y) = beside(cat, size, &screens(app, true));
    Some((cat, Rect { x, y, w: size.0, h: size.1 }, scale))
}

/// How far the pointer is from the middle of the cat's face, and where the window is while the user drags it, in points.
#[derive(Clone, Serialize)]
struct Pointer {
    dx: f64,
    dy: f64,
    carried: Option<f64>,
    grabs: u32,
}

/// How many times the page has felt a press on the cat. It is told back, so that the page knows which press an answer is about:
/// a click may be over before anyone looks.
pub static GRABS: AtomicU32 = AtomicU32::new(0);

struct Watch {
    file: PathBuf,
    /// The pointer and the window, as they were.
    seen: Option<((f64, f64), Rect)>,
    screens: Vec<Rect>,
    moved: Option<Instant>,
    carried: bool,
    /// The pointer is on the cat or not far from it.
    near: bool,
    grabs: u32,
    gaze: Gaze,
}

impl Watch {
    fn look(&mut self, app: &AppHandle) -> tauri::Result<()> {
        let Some(cat) = app.get_webview_window(LABEL) else { return Ok(()) };
        let window = rect(cat.outer_position()?, cat.outer_size()?);
        // The lock screen has the pointer to itself.
        let mouse = app.cursor_position().map(|at| (at.x, at.y)).or_else(|e| self.seen.map(|(mouse, _)| mouse).ok_or(e))?;

        palette::see(app, mouse, win_sensors::any_button());

        let before = self.seen.replace((mouse, window));
        let was_near = std::mem::replace(&mut self.near, window.near(mouse));
        let grabs = GRABS.load(Ordering::Relaxed);
        let grabbed = std::mem::replace(&mut self.grabs, grabs) != grabs;
        let was_carried = self.carried;
        self.carried = win_sensors::left_button() && (was_carried || grabbed || before.is_some_and(|(_, was)| was.w == window.w && (was.x, was.y) != (window.x, window.y)));
        let must = self.near || was_near || self.carried || was_carried || grabbed;
        let (dx, dy) = (mouse.0 - window.x - window.w * 0.39, mouse.1 - window.y - window.h * 0.5);
        if (before != Some((mouse, window)) || self.carried != was_carried || grabbed) && self.gaze.moved(dx, dy, must, Instant::now()) {
            let scale = cat.scale_factor()?;
            let pointer = Pointer { dx: dx / scale, dy: dy / scale, carried: self.carried.then_some(window.x / scale), grabs };
            let _ = app.emit_to(LABEL, "pointer", pointer);
        }

        let screens = screens(app, false);
        // Between two screens there may be none for a moment.
        if !screens.is_empty() && screens != self.screens {
            let (x, y) = visible_place(Some((window.x, window.y)), (window.w, window.h), &screens);
            if (x, y) != (window.x, window.y) {
                cat.set_position(PhysicalPosition::new(x, y))?;
            }
            self.screens = screens;
        }

        if before.is_some_and(|(_, was)| was != window) {
            self.moved = Some(Instant::now());
        } else if self.moved.is_some_and(|at| at.elapsed() >= SETTLED) {
            self.moved = None;
            // Without the file the cat starts in the corner next time, nothing worse.
            let _ = fs::write(&self.file, serde_json::to_string(&Place { x: window.x, y: window.y }).unwrap_or_default());
        }
        Ok(())
    }
}

const LOOK: Duration = Duration::from_millis(100);
/// In the user's hand it is looked at oftener: it must feel at once that it was let go. The same near the pointer, or the paws would be late.
const CLOSE: Duration = Duration::from_millis(33);
/// The window has stayed still this long: its place can be written down.
const SETTLED: Duration = Duration::from_millis(500);

pub fn watch(app: AppHandle, file: PathBuf) {
    let watch = Arc::new(Mutex::new(Watch { file, seen: None, screens: Vec::new(), moved: None, carried: false, near: false, grabs: 0, gaze: Gaze::default() }));
    thread::spawn(move || {
        // When the clipboard was last looked at. That is not done oftener: what it says is believed when it says it twice,
        // and a password's mark may come last.
        let mut clip: Option<Instant> = None;
        loop {
            let close = {
                let watch = watch.lock().unwrap_or_else(PoisonError::into_inner);
                watch.carried || watch.near || palette::is_open(&app)
            };
            let look_at_clip = clip.is_none_or(|at| at.elapsed() >= LOOK);
            if look_at_clip {
                clip = Some(Instant::now());
            }
            let (handle, watch) = (app.clone(), watch.clone());
            let _ = app.run_on_main_thread(move || {
                let _ = watch.lock().unwrap_or_else(PoisonError::into_inner).look(&handle);
                if look_at_clip {
                    state::look_at_clip(&handle);
                }
            });
            thread::sleep(if close { CLOSE } else { LOOK });
        }
    });
}
