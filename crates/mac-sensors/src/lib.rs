//! What macOS tells about the keyboard, the sound and AirPods.
#![cfg(target_os = "macos")]

mod audio;
mod bluetooth;
mod input;

use cat_core::{AudioApp, Event, OnInput, Sensors};

pub use bluetooth::bluetooth_models;

pub struct MacSensors;

impl Sensors for MacSensors {
    fn supported(&self) -> &'static [Event] {
        &[Event::Always, Event::NewYear, Event::AudioPlaying, Event::AirpodsConnected]
    }

    fn audio_apps(&self) -> Vec<AudioApp> {
        audio::apps()
    }

    fn airpods_connected(&self) -> bool {
        bluetooth_models().iter().any(|uid| cat_core::is_airpods(uid))
    }

    fn input_allowed(&self) -> bool {
        input::allowed()
    }

    fn request_input(&self) {
        input::request();
    }

    fn secure_input(&self) -> bool {
        input::secure()
    }

    fn password_field(&self) -> bool {
        input::secure()
    }

    fn start_input(&self, on: OnInput) -> bool {
        input::start(on)
    }
}
