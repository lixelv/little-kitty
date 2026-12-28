//! When something happens: small Lua scripts, the app's own and the user's.
mod defaults;
mod engine;
mod facts;
mod lua;
#[cfg(test)]
mod lua_tests;

pub use defaults::DEFAULTS;
pub use engine::{Can, Engine, MOST_TRIGGERS, Orders, Outcome, Question, TriggerView};
pub use facts::{Apps, Battery, Clock, Facts, RunningApp};
pub use lua::{MOST_TEXT, Order, Script};
