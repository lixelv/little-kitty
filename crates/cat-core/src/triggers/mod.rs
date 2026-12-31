//! When something happens: small Lua scripts, the app's own and the user's.
mod defaults;
mod engine;
mod facts;
mod lua;
#[cfg(test)]
mod lua_tests;
mod template;

pub use defaults::DEFAULTS;
pub use engine::{Can, Engine, MOST_TRIGGERS, Orders, Outcome, PrivateTrigger, PrivateView, Question, TriggerView};
pub use facts::{Apps, Battery, Clock, Facts, RunningApp};
pub use lua::{MOST_PRIVATE, MOST_TEXT, Order, Script};
pub use template::{Chosen, Moment, Template, template_of};

use std::marker::PhantomData;

use crate::{DrawnId, OwnFiles};

/// The user's own, one Lua file each.
pub fn own_triggers(folder: std::path::PathBuf) -> OwnFiles {
    OwnFiles { folder, ending: "lua", most: MOST_TRIGGERS, longest: MOST_TEXT, of: PhantomData }
}

/// Those that belong to one thing only: a file beside the thing's own, with all of its triggers in it.
pub fn private_triggers(things: std::path::PathBuf) -> OwnFiles<DrawnId> {
    OwnFiles { folder: things, ending: "lua", most: MOST_TRIGGERS, longest: MOST_TEXT, of: PhantomData }
}
