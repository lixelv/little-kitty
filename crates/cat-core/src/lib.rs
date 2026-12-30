//! Everything the cat needs that is neither macOS nor Windows: tested on any system.
mod airpods;
mod audio;
mod clip;
mod config;
mod gaze;
mod ids;
mod keycodes;
mod kitty;
mod lang;
pub mod mcp;
mod own_files;
mod place;
mod progress;
mod sensors;
mod signals;
mod store;
pub mod texts;
mod things;
mod triggers;
mod version;
mod workshop;

/// The sound of it: a wave file that loops, made by art/purr/purr.py.
pub const PURR: &[u8] = include_bytes!("purr.wav");

pub use airpods::{Advert, advert, is_airpods, model_of};
pub use audio::MediaTracker;
pub use clip::{Clip, ClipFrom, ClipKind, ClipTracker, FILE, IMAGE, TEXT, clip_kind, file_kind, is_secret};
pub use config::{AccessoryId, AccessoryRule, AudioConfig, Color, Config, Outfit, Part, Size, Style, app_things};
pub use gaze::Gaze;
pub use ids::{DrawnId, Id, Look, OWN, OwnId};
pub use keycodes::{Modifiers, code_of, code_of_scan, key_down};
pub use kitty::{ENDING, Kitty, Offer, name_of};
pub use lang::{Lang, Language, lang, set_lang};
pub use own_files::OwnFiles;
pub use place::{Rect, beside, resized, visible_place};
pub use progress::{PRIZES, Prize, Progress, ProgressStore, Rarity};
pub use sensors::{AudioApp, Bluetooth, Buds, Event, InputEvent, Media, Medium, Playback, Player, Sensors, Shows, Source};
pub use signals::{Drive, Outage, Signal, Signals, Stick, is_stick};
pub use store::ConfigStore;
use things::is_simple;
pub use things::{Hook, Move, OwnLook, OwnThing, Piece, ThingStore, factory, own_things, simple_things};
pub use triggers::{
    Apps, Battery, Can, Clock, DEFAULTS, Engine, Facts, MOST_PRIVATE, MOST_TEXT, MOST_TRIGGERS, Order, Orders, Outcome, PrivateTrigger, PrivateView, Question, RunningApp, Script,
    Template, TriggerView, own_triggers, private_triggers, template_of,
};
pub use version::{Retry, newer};
pub use workshop::Workshop;

pub type TriggerId = Id<Event>;
pub type ThingId = Id<AccessoryId>;
