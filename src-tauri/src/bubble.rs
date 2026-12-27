//! What the cat reminds of, in words: a small window by its head. The page says how large it is, and a press on it is the end.
use std::sync::{Mutex, PoisonError};

use cat_core::TimerView;
use tauri::{AppHandle, Manager};

use crate::state::Core;
use crate::{follow, panel};

pub const LABEL: &str = "bubble";

/// Its size while it is seen, in points.
#[derive(Default)]
pub struct Bubble(Mutex<Option<(f64, f64)>>);

fn size(app: &AppHandle) -> Option<(f64, f64)> {
    *app.state::<Bubble>().0.lock().unwrap_or_else(PoisonError::into_inner)
}

/// There is something else to say, or nothing. Only on the main thread.
pub fn say(app: &AppHandle, timer: Option<&TimerView>) {
    if timer.is_some_and(|timer| timer.rang && timer.text.is_some()) {
        // Its page asks for the words and then for the place. An old one hears the state.
        if app.get_webview_window(LABEL).is_none() {
            let _ = panel::make_bubble(app);
        }
    } else if app.state::<Bubble>().0.lock().unwrap_or_else(PoisonError::into_inner).take().is_some() {
        panel::hide(app, LABEL);
    }
}

/// The page has written it and knows how much room it takes. Only on the main thread.
pub fn show(app: &AppHandle, wide: f64, tall: f64) {
    // The user may have ended it meanwhile, and then nothing would hide it.
    if !app.state::<Core>().state().timer.is_some_and(|timer| timer.rang) {
        return;
    }
    *app.state::<Bubble>().0.lock().unwrap_or_else(PoisonError::into_inner) = Some((wide, tall));
    place(app);
}

/// Beside the cat, wherever that is now. Only on the main thread.
pub fn place(app: &AppHandle) {
    if let Some(size) = size(app)
        && let Some((_, at, _)) = follow::beside_cat(app, size, 0.5)
    {
        panel::show_at(app, LABEL, size, (at.x, at.y));
    }
}
