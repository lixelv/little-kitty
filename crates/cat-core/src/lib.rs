//! Everything the cat needs that is neither macOS nor Windows: tested on any system.
mod airpods;
mod audio;
mod clip;
mod config;
mod keycodes;
mod place;
mod progress;
mod sensors;
mod signals;
mod store;
mod timer;
mod version;

/// The sound of it: a wave file that loops, made by art/purr/purr.py.
pub const PURR: &[u8] = include_bytes!("purr.wav");

pub use airpods::{Advert, advert, is_airpods, model_of};
pub use audio::MediaTracker;
pub use clip::{Clip, ClipFrom, ClipKind, ClipTracker, FILE, IMAGE, TEXT, clip_kind, file_kind, is_secret};
pub use config::{AccessoryId, AccessoryRule, AudioConfig, Color, Config, Outfit, Part, Size, Style};
pub use keycodes::{Modifiers, code_of, code_of_scan, key_down};
pub use place::{Rect, beside, resized, visible_place};
pub use progress::{PRIZES, Prize, Progress, ProgressStore, Rarity};
pub use sensors::{AudioApp, Bluetooth, Buds, Event, InputEvent, Media, Medium, Playback, Player, Sensors, Shows, Source};
pub use signals::{Drive, Layout, Outage, Signal, Signals, Stick, Volume, is_stick};
pub use store::ConfigStore;
pub use timer::{Timer, TimerStore, TimerView, parse_wait};
pub use version::{Retry, newer};
