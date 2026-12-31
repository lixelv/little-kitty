//! What macOS tells about the keyboard, the sound and AirPods.
#![cfg(target_os = "macos")]

mod apps;
mod audio;
mod bluetooth;
mod buds;
mod clipboard;
mod drives;
mod focus;
mod input;
mod network;
mod player;
mod screen;
mod shots;

use std::path::PathBuf;
use std::sync::Arc;

use objc2_foundation::NSLocale;

use cat_core::{Apps, AudioApp, Battery, Bluetooth, Buds, ClipKind, Clock, Event, InputEvent, Player, RunningApp, Sensors, Shows, Signal, Source};

pub use apps::register_app;
pub use bluetooth::bluetooth_models;
pub use clipboard::{drag_file, drag_out, drag_picture};

/// To whom the sensors tell what happens.
type Tell = Arc<dyn Fn(Signal) + Send + Sync>;

pub struct MacSensors;

impl Sensors for MacSensors {
    fn supported(&self) -> &'static [Event] {
        &[
            Event::Always,
            Event::NewYear,
            Event::Spring,
            Event::Summer,
            Event::Autumn,
            Event::Winter,
            Event::KnowledgeDay,
            Event::Halloween,
            Event::AudioPlaying,
            Event::VideoPlaying,
            Event::VideoFullscreen,
            Event::AirpodsConnected,
            Event::Focus,
            Event::Offline,
            Event::Drive,
            Event::Screenshot,
        ]
    }

    fn language(&self) -> String {
        NSLocale::preferredLanguages().firstObject().map(|tag| tag.to_string()).unwrap_or_default()
    }

    fn audio_apps(&self) -> Vec<AudioApp> {
        audio::apps()
    }

    fn player(&self) -> Option<Player> {
        player::ask()
    }

    fn tells_player(&self) -> bool {
        player::tells()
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

    fn focus(&self, wanted: bool) -> bool {
        if wanted {
            return focus::is_on();
        }
        focus::forget();
        false
    }

    fn now(&self) -> Clock {
        apps::now()
    }

    fn apps(&self) -> Apps {
        apps::apps()
    }

    fn installed(&self) -> Vec<RunningApp> {
        apps::installed()
    }

    fn battery(&self) -> Option<Battery> {
        apps::battery()
    }

    fn locked(&self) -> Option<bool> {
        apps::locked()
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

    fn stop_input(&self) {
        input::stop();
    }

    fn start_signals(&self, tell: Tell) {
        network::start(tell.clone());
        drives::start(tell);
    }

    fn drive(&self) -> Option<PathBuf> {
        drives::place()
    }

    fn clip_changes(&self) -> u64 {
        clipboard::changes()
    }

    fn clip_kind(&self) -> Option<ClipKind> {
        Some(clipboard::kind())
    }

    /// Text comes without files, so what was dropped is asked of the system.
    fn keep_dropped(&self, _: &[PathBuf]) -> bool {
        clipboard::keep_dropped()
    }

    fn start_shots(&self, on: Box<dyn Fn(PathBuf)>) {
        shots::start(on);
    }

    fn shots_folder(&self) -> Option<PathBuf> {
        shots::folder()
    }

    fn shots_wait(&self) -> bool {
        shots::wait()
    }

    fn save_shots_at_once(&self) {
        shots::save_at_once();
    }
}
