//! Follows the pointer, the screens and the cat's window, and remembers where the window is.
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, PoisonError};
use std::thread;
use std::time::{Duration, Instant};

use cat_core::{Rect, visible_place};
use objc2::MainThreadMarker;
use objc2_app_kit::{NSEvent, NSScreen};
use objc2_foundation::NSRect;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, LogicalPosition, Manager};
use tauri_nspanel::ManagerExt;

use crate::panel::{LABEL, SIZE};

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
pub fn first_place(_: &AppHandle, file: &Path) -> (f64, f64) {
    let mtm = MainThreadMarker::new().expect("windows are opened on the main thread");
    let saved: Option<Place> = fs::read_to_string(file).ok().and_then(|text| serde_json::from_str(&text).ok());
    // By hand it may be put over the Dock, at first it stands beside it.
    visible_place(saved.map(|p| (p.x, p.y)), SIZE, &screens(mtm, saved.is_none()))
}

/// How far the pointer is from the middle of the cat's face, in points.
#[derive(Clone, Serialize)]
struct Pointer {
    dx: f64,
    dy: f64,
}

struct Watch {
    file: PathBuf,
    /// The pointer and the window, as they were.
    seen: Option<((f64, f64), Rect)>,
    screens: Vec<Rect>,
    moved: Option<Instant>,
}

impl Watch {
    fn look(&mut self, app: &AppHandle, mtm: MainThreadMarker) {
        let Ok(panel) = app.get_webview_panel(LABEL) else { return };
        let screens = screens(mtm, false);
        // Between two screens there may be none for a moment.
        let Some(main) = screens.first() else { return };
        let window = from_top(panel.as_panel().frame(), main.h);
        let mouse = NSEvent::mouseLocation();
        let mouse = (mouse.x, main.h - mouse.y);

        let before = self.seen.replace((mouse, window));
        if before != Some((mouse, window)) {
            let pointer = Pointer { dx: mouse.0 - window.x - window.w * 0.39, dy: mouse.1 - window.y - window.h * 0.5 };
            let _ = app.emit_to(LABEL, "pointer", pointer);
        }

        if screens != self.screens {
            let (x, y) = visible_place(Some((window.x, window.y)), SIZE, &screens);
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
/// The window has stayed still this long: its place can be written down.
const SETTLED: Duration = Duration::from_millis(500);

pub fn watch(app: AppHandle, file: PathBuf) {
    let watch = Arc::new(Mutex::new(Watch { file, seen: None, screens: Vec::new(), moved: None }));
    thread::spawn(move || {
        loop {
            let (handle, watch) = (app.clone(), watch.clone());
            let _ = app.run_on_main_thread(move || {
                if let Some(mtm) = MainThreadMarker::new() {
                    watch.lock().unwrap_or_else(PoisonError::into_inner).look(&handle, mtm);
                }
            });
            thread::sleep(LOOK);
        }
    });
}
