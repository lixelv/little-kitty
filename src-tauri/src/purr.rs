//! The cat purrs aloud while it is petted. The app plays it, not the page: the page's sound belongs to a helper of the
//! browser engine, and that would look like music.
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread;
use std::time::Duration;

use cat_core::Sensors;
use tauri::AppHandle;

use crate::state::SENSORS;

/// It comes and goes in so many steps.
const STEPS: u32 = 8;
const STEP: Duration = Duration::from_millis(25);
/// It is a quiet cat.
const LOUD: f32 = 0.4;

static WANTED: AtomicBool = AtomicBool::new(false);
/// A thread is on its way between silence and purring, or purrs.
static BUSY: AtomicBool = AtomicBool::new(false);

/// It may be told to stop before it has begun.
fn step(level: u32, wanted: bool) -> u32 {
    if wanted { STEPS.min(level + 1) } else { level.saturating_sub(1) }
}

pub fn set(app: &AppHandle, on: bool) {
    WANTED.store(on, Ordering::SeqCst);
    if on && !BUSY.swap(true, Ordering::SeqCst) {
        let app = app.clone();
        thread::spawn(move || {
            let mut level = 0u32;
            loop {
                let next = step(level, WANTED.load(Ordering::SeqCst));
                if next != level {
                    level = next;
                    let _ = app.run_on_main_thread(move || SENSORS.purr(LOUD * level as f32 / STEPS as f32));
                }
                if level == 0 {
                    BUSY.store(false, Ordering::SeqCst);
                    // Wanted again at that very moment: whoever asked has seen it busy.
                    if !WANTED.load(Ordering::SeqCst) || BUSY.swap(true, Ordering::SeqCst) {
                        return;
                    }
                }
                thread::sleep(STEP);
            }
        });
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_comes_and_goes_and_stays_within_its_bounds() {
        assert_eq!(step(0, false), 0);
        assert_eq!(step(1, false), 0);
        assert_eq!(step(0, true), 1);
        assert_eq!(step(STEPS, true), STEPS);
    }
}
