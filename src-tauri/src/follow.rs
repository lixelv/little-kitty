//! Follows the pointer, the screens and the cat's window, and remembers where the window is.
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Arc, Mutex, PoisonError};
use std::thread;
use std::time::{Duration, Instant};

use cat_core::{Gaze, Rect, beside, resized, visible_place};
use objc2::MainThreadMarker;
use objc2_app_kit::{NSEvent, NSScreen};
use objc2_foundation::NSRect;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, LogicalPosition, Manager};
use tauri_nspanel::ManagerExt;

use crate::panel::{self, LABEL};
use crate::{palette, state};

/// Where the window was left, in window.json: its top left corner, in points.
#[derive(Clone, Copy, PartialEq, Serialize, Deserialize)]
struct Place {
    x: f64,
    y: f64,
}

/// Cocoa counts from the main screen's bottom, everyone else from its top.
fn from_top(rect: NSRect, main_height: f64) -> Rect {
    Rect { x: rect.origin.x, y: main_height - rect.origin.y - rect.size.height, w: rect.size.width, h: rect.size.height }
}

/// Every screen, the main one first: whole, or without the menu bar and the Dock.
fn screens(mtm: MainThreadMarker, free: bool) -> Vec<Rect> {
    let screens = NSScreen::screens(mtm);
    let main_height = screens.firstObject().map_or(0., |main| main.frame().size.height);
    screens.iter().map(|screen| from_top(if free { screen.visibleFrame() } else { screen.frame() }, main_height)).collect()
}

/// Where the window goes at the start. `file` is window.json.
pub fn first_place(app: &AppHandle, file: &Path) -> (f64, f64) {
    let mtm = MainThreadMarker::new().expect("windows are opened on the main thread");
    let saved: Option<Place> = fs::read_to_string(file).ok().and_then(|text| serde_json::from_str(&text).ok());
    // By hand it may be put over the Dock, at first it stands beside it.
    visible_place(saved.map(|p| (p.x, p.y)), panel::size(&app.state::<state::Core>().config()), &screens(mtm, saved.is_none()))
}

/// The user chose another size for the cat. Only on the main thread.
pub fn resize(app: &AppHandle) {
    let (Some(mtm), Ok(panel)) = (MainThreadMarker::new(), app.get_webview_panel(LABEL)) else { return };
    let screens = screens(mtm, false);
    let Some(main) = screens.first() else { return };
    let was = from_top(panel.as_panel().frame(), main.h);
    let size = panel::size(&app.state::<state::Core>().config());
    if (was.w, was.h) != size {
        panel::set_size(app, size, resized((was.x, was.y), (was.w, was.h), size, &screens));
    }
}

fn pointer(main_height: f64) -> (f64, f64) {
    let at = NSEvent::mouseLocation();
    (at.x, main_height - at.y)
}

/// Where the pointer is. Only on the main thread.
pub fn mouse(_: &AppHandle) -> Option<(f64, f64)> {
    Some(pointer(screens(MainThreadMarker::new()?, false).first()?.h))
}

/// The cat, a place of this size beside it, and how many units there are in a point. Only on the main thread.
pub fn beside_cat(app: &AppHandle, size: (f64, f64)) -> Option<(Rect, Rect, f64)> {
    let mtm = MainThreadMarker::new()?;
    let cat = from_top(app.get_webview_panel(LABEL).ok()?.as_panel().frame(), screens(mtm, false).first()?.h);
    let (x, y) = beside(cat, size, &screens(mtm, true));
    Some((cat, Rect { x, y, w: size.0, h: size.1 }, 1.))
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
    fn look(&mut self, app: &AppHandle, mtm: MainThreadMarker) {
        let Ok(panel) = app.get_webview_panel(LABEL) else { return };
        let screens = screens(mtm, false);
        // Between two screens there may be none for a moment.
        let Some(main) = screens.first() else { return };
        let window = from_top(panel.as_panel().frame(), main.h);
        let mouse = pointer(main.h);
        palette::see(app, mouse, NSEvent::pressedMouseButtons() != 0);

        let before = self.seen.replace((mouse, window));
        let was_near = std::mem::replace(&mut self.near, window.near(mouse));
        // This needs no permission, unlike the buttons that mac-sensors tells about.
        let pressed = NSEvent::pressedMouseButtons() & 1 != 0;
        let grabs = GRABS.load(Ordering::Relaxed);
        let grabbed = std::mem::replace(&mut self.grabs, grabs) != grabs;
        let was_carried = self.carried;
        self.carried = pressed && (was_carried || grabbed || before.is_some_and(|(_, was)| was.w == window.w && (was.x, was.y) != (window.x, window.y)));
        let must = self.near || was_near || self.carried || was_carried || grabbed;
        let (dx, dy) = (mouse.0 - window.x - window.w * 0.39, mouse.1 - window.y - window.h * 0.5);
        if (before != Some((mouse, window)) || self.carried != was_carried || grabbed) && self.gaze.moved(dx, dy, must, Instant::now()) {
            let pointer = Pointer { dx, dy, carried: self.carried.then_some(window.x), grabs };
            let _ = app.emit_to(LABEL, "pointer", pointer);
        }

        if screens != self.screens {
            let (x, y) = visible_place(Some((window.x, window.y)), (window.w, window.h), &screens);
            if (x, y) != (window.x, window.y)
                && let Some(cat) = app.get_webview_window(LABEL)
            {
                let _ = cat.set_position(LogicalPosition::new(x, y));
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
                if let Some(mtm) = MainThreadMarker::new() {
                    watch.lock().unwrap_or_else(PoisonError::into_inner).look(&handle, mtm);
                }
                if look_at_clip {
                    state::look_at_clip(&handle);
                }
            });
            thread::sleep(if close { CLOSE } else { LOOK });
        }
    });
}
