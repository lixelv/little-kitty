//! When something happens: small Lua scripts, the app's own and the user's.
mod defaults;
mod engine;
mod facts;
mod lua;
#[cfg(test)]
mod lua_tests;
mod template;

pub use defaults::DEFAULTS;
pub use engine::{Can, Engine, MOST_TRIGGERS, Orders, Outcome, Question, TriggerView};
pub use facts::{Apps, Battery, Clock, Facts, RunningApp};
pub use lua::{MOST_TEXT, Order, Script};
pub use template::{Template, template_of};

use crate::OwnFiles;

/// The user's own, one Lua file each.
pub fn own_triggers(folder: std::path::PathBuf) -> OwnFiles {
    OwnFiles { folder, ending: "lua", most: MOST_TRIGGERS, longest: MOST_TEXT }
}
