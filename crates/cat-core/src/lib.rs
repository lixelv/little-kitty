//! Everything the cat needs that is neither macOS nor Windows: tested on any system.
mod airpods;
mod audio;
mod clip;
mod config;
mod ids;
mod keycodes;
mod place;
mod progress;
mod sensors;
mod signals;
mod store;
mod triggers;
mod version;

/// The sound of it: a wave file that loops, made by art/purr/purr.py.
pub const PURR: &[u8] = include_bytes!("purr.wav");

pub use airpods::{Advert, advert, is_airpods, model_of};
pub use audio::MediaTracker;
pub use clip::{Clip, ClipFrom, ClipKind, ClipTracker, FILE, IMAGE, TEXT, clip_kind, file_kind, is_secret};
pub use config::{AccessoryId, AccessoryRule, AudioConfig, Color, Config, Outfit, Part, Size, Style};
pub use ids::{Id, Look, OWN, OwnId};
pub use keycodes::{Modifiers, code_of, code_of_scan, key_down};
pub use place::{Rect, beside, resized, visible_place};
pub use progress::{PRIZES, Prize, Progress, ProgressStore, Rarity};
pub use sensors::{AudioApp, Bluetooth, Buds, Event, InputEvent, Media, Medium, Playback, Player, Sensors, Shows, Source};
pub use signals::{Drive, Outage, Signal, Signals, Stick, is_stick};
pub use store::ConfigStore;
pub use triggers::{Apps, Battery, Clock, DEFAULTS, Facts, MOST_TEXT, Order, RunningApp, Script};
pub use version::{Retry, newer};

pub type TriggerId = Id<Event>;
pub type ThingId = Id<AccessoryId>;
