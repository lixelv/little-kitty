//! What macOS tells about the keyboard, the sound and AirPods.
#![cfg(target_os = "macos")]

mod audio;
mod bluetooth;
mod buds;
mod input;
mod player;
mod screen;

use cat_core::{AudioApp, Bluetooth, Buds, Event, InputEvent, Player, Sensors, Shows, Source};

pub use bluetooth::bluetooth_models;

pub struct MacSensors;

impl Sensors for MacSensors {
    fn supported(&self) -> &'static [Event] {
        &[Event::Always, Event::NewYear, Event::Winter, Event::KnowledgeDay, Event::Halloween, Event::AudioPlaying, Event::AirpodsConnected]
    }

    fn audio_apps(&self) -> Vec<AudioApp> {
        audio::apps()
    }

    fn player(&self) -> Option<Player> {
        player::ask()
    }

    fn forget_player(&self) {
        player::forget();
    }

    fn shows(&self, source: &Source) -> Shows {
        screen::shows(source)
    }

    fn airpods(&self) -> Option<Buds> {
        let models: Vec<u16> = bluetooth_models().iter().filter(|uid| cat_core::is_airpods(uid)).filter_map(|uid| cat_core::model_of(uid)).collect();
        if models.is_empty() {
            buds::forget();
            return None;
        }
        buds::in_ears(&models)
    }

    fn bluetooth(&self) -> Bluetooth {
        buds::bluetooth()
    }

    fn request_bluetooth(&self) {
        buds::request();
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

    fn start_input(&self, on: Box<dyn Fn(InputEvent) + Send>) -> bool {
        input::start(on)
    }
}
