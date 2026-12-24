//! Everything the cat needs that is neither macOS nor Windows: tested on any system.
mod airpods;
mod audio;
mod config;
mod keycodes;
mod place;
mod sensors;
mod stats;
mod store;

pub use airpods::is_airpods;
pub use audio::AudioTracker;
pub use config::{AccessoryId, AccessoryRule, AudioConfig, Color, Config, HeadphoneStyle, Part};
pub use keycodes::{Modifiers, code_of, code_of_scan, key_down};
pub use place::{Rect, visible_place};
pub use sensors::{AudioApp, Event, InputEvent, OnInput, Sensors};
pub use stats::{Stats, StatsStore};
pub use store::ConfigStore;
