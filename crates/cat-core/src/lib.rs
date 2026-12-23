//! Everything the cat needs that is not macOS: tested on any system.
mod airpods;
mod audio;
mod config;
mod keycodes;
mod place;
mod sensors;
mod store;

pub use airpods::is_airpods;
pub use audio::AudioTracker;
pub use config::{AccessoryId, AccessoryRule, AudioConfig, Color, Config, HeadphoneStyle, Part};
pub use keycodes::{Modifiers, code_of, key_down};
pub use place::{Rect, visible_place};
pub use sensors::{AudioApp, Event, InputEvent, Sensors};
pub use store::ConfigStore;
