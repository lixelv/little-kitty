//! When something happens: small Lua scripts, the app's own and the user's.
mod facts;
mod lua;
#[cfg(test)]
mod lua_tests;

pub use facts::{Apps, Battery, Clock, Facts, RunningApp};
pub use lua::{MOST_TEXT, Order, Script};
