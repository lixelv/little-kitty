//! Everything the cat needs that is not macOS: tested on any system.
mod airpods;
mod keycodes;
mod sensors;

pub use airpods::is_airpods;
pub use keycodes::{Modifiers, code_of, key_down};
pub use sensors::{AudioApp, Event, InputEvent, Sensors};
