//! What Windows tells about the keyboard, the mouse and the sound.
#![cfg(windows)]

mod audio;
mod focus;
mod input;

use cat_core::{AudioApp, Event, OnInput, Sensors};
use windows::Win32::System::Com::{COINIT_MULTITHREADED, CoInitializeEx};

pub struct WinSensors;

/// COM is made ready once on each thread that asks for it.
fn com() {
    thread_local!(static READY: () = {
        // SAFETY: never undone, the thread keeps COM to its end. If it is ready in another way, that will do too.
        let _ = unsafe { CoInitializeEx(None, COINIT_MULTITHREADED) };
    });
    READY.with(|()| ());
}

impl Sensors for WinSensors {
    fn supported(&self) -> &'static [Event] {
        &[Event::Always, Event::NewYear, Event::AudioPlaying]
    }

    fn audio_apps(&self) -> Vec<AudioApp> {
        audio::apps().unwrap_or_default()
    }

    fn airpods_connected(&self) -> bool {
        false
    }

    /// Windows asks for no permission.
    fn input_allowed(&self) -> bool {
        true
    }

    fn request_input(&self) {}

    /// Windows hides nothing: see `password_field`.
    fn secure_input(&self) -> bool {
        false
    }

    fn password_field(&self) -> bool {
        focus::password()
    }

    fn start_input(&self, on: OnInput) -> bool {
        input::start(on)
    }
}
