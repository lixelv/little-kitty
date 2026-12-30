//! What Windows tells about the keyboard, the mouse and the sound.
#![cfg(windows)]

mod apps;
mod audio;
mod clipboard;
mod input;
pub mod pipe;
mod player;
mod purr;
mod signals;

use std::path::PathBuf;
use std::sync::Arc;

use cat_core::{Apps, AudioApp, Battery, Bluetooth, Buds, ClipKind, Clock, Event, InputEvent, Player, Sensors, Shows, Signal, Source};
use windows::Win32::Globalization::GetUserDefaultUILanguage;
use windows::Win32::System::Com::{COINIT_MULTITHREADED, CoInitializeEx};

pub use clipboard::{drag_file, drag_out};
pub use input::{any_button, left_button};

/// To whom the sensors tell what happens.
type Tell = Arc<dyn Fn(Signal) + Send + Sync>;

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
            Event::Offline,
            Event::Drive,
        ]
    }

    fn language(&self) -> String {
        // The lower ten bits are the language without the country.
        let id = unsafe { GetUserDefaultUILanguage() };
        match id & 0x3ff {
            0x04 => "zh",
            0x07 => "de",
            0x0a => "es",
            0x0c => "fr",
            0x11 => "ja",
            0x12 => "ko",
            0x19 => "ru",
            _ => "en",
        }
        .to_owned()
    }

    fn audio_apps(&self) -> Vec<AudioApp> {
        audio::apps().unwrap_or_default()
    }

    fn player(&self) -> Option<Player> {
        player::ask()
    }

    fn forget_player(&self) {}

    fn shows(&self, source: &Source) -> Shows {
        player::shows(source)
    }

    fn airpods(&self) -> Option<Buds> {
        None
    }

    fn now(&self) -> Clock {
        apps::now()
    }

    fn apps(&self) -> Apps {
        apps::apps()
    }

    fn battery(&self) -> Option<Battery> {
        apps::battery()
    }

    fn locked(&self) -> Option<bool> {
        apps::locked()
    }

    fn bluetooth(&self) -> Bluetooth {
        Bluetooth::default()
    }

    fn request_bluetooth(&self) {}

    /// Windows asks for no permission.
    fn input_allowed(&self) -> bool {
        true
    }

    fn request_input(&self) {}

    /// Windows hides nothing.
    fn secure_input(&self) -> bool {
        false
    }

    fn start_input(&self, on: Box<dyn Fn(InputEvent) + Send>) -> bool {
        input::start(on)
    }

    fn start_signals(&self, tell: Tell) {
        signals::start(tell);
    }

    fn drive(&self) -> Option<PathBuf> {
        signals::drive()
    }

    fn clip_changes(&self) -> u64 {
        clipboard::changes()
    }

    fn clip_kind(&self) -> Option<ClipKind> {
        clipboard::kind()
    }

    fn keep_dropped(&self, files: &[PathBuf]) -> bool {
        clipboard::keep_dropped(files)
    }

    fn purr(&self, level: f32) {
        purr::play(level);
    }
}
