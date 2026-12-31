use std::fmt::Display;

// The menu and the windows.
pub const SETTINGS: &str = "Settings…";
pub const SETTINGS_TITLE: &str = "Kitty settings";
pub const CLICK_THROUGH: &str = "Let clicks through";
pub const OUTFITS: &str = "Outfit";
pub const LANGUAGE: &str = "Language";
/// In the order of `Lang::ALL`.
pub const LANGUAGES: [&str; 8] = ["English", "Russian", "German", "Spanish", "French", "Japanese", "Chinese", "Korean"];
pub const QUIT: &str = "Quit";
pub fn update_to(version: &str) -> String {
    format!("Update to {version}")
}
/// A copied picture that somebody has pulled out of the paws.
pub const PICTURE: &str = "Picture.png";
/// Where triggers are picked for things.
pub const WHEN_PAGE: &str = "Settings → “What to wear when”";

// The updater.
pub fn not_github(address: &str) -> String {
    format!("The answer is not from GitHub: {address}")
}
pub fn not_downloaded(error: &str) -> String {
    format!("Could not download it: {error}")
}
pub const NOT_AN_APP: &str = "The cat was not started from an app";
pub const AD_HOC: &str = "This build has a temporary signature, so there is nothing to check the new version against";
pub fn not_written(error: &str) -> String {
    format!("Could not write next to the app: {error}")
}
pub fn wrong_signature(error: &str) -> String {
    format!("The new version has a different signature: {error}")
}
pub fn wrong_version(inside: &str, version: &str) -> String {
    format!("The file has version {inside}, not {version}")
}

// Files.
pub fn not_a_kitty(ending: &str) -> String {
    format!("This is not a .{ending} file.")
}
pub const NO_SUCH_THING: &str = "There is no such thing.";
pub fn too_long(kilobytes: u64) -> String {
    format!("The file is larger than {kilobytes} KB.")
}
pub fn too_many_files(most: usize) -> String {
    format!("There can be no more than {most}: delete something first.")
}
pub const NOT_KEPT: &str = "Could not keep the previous version.";
pub const NO_SUCH_FILE: &str = "There is no such file.";
pub const NOT_UTF8: &str = "This is not UTF-8 text.";
pub fn too_many_own_triggers(most: usize) -> String {
    format!("This thing has more than {most} triggers of your own: they do not fit into one file.")
}
pub fn kitty_too_long(megabytes: usize) -> String {
    format!("The file is larger than {megabytes} MB.")
}
pub fn kitty_broken(error: impl Display) -> String {
    format!("This is not a kitty file: {error}")
}
pub const KITTY_TOO_NEW: &str = "The file was made in a newer version of LittleKitty.";
pub const KITTY_TRIGGERS_TOO_LONG: &str = "The triggers in the file are too large.";

// config.json.
pub fn too_many_outfits(most: usize) -> String {
    format!("there are more than {most} outfits")
}
pub fn bad_outfit_name(name: &str, longest: usize) -> String {
    format!("the outfit name “{name}” does not fit: it needs 1 to {longest} characters and no spaces at the ends")
}
pub fn outfit_twice(name: &str) -> String {
    format!("the outfit “{name}” is there twice")
}
pub fn in_outfit(name: &str, error: &str) -> String {
    format!("in the outfit “{name}”: {error}")
}
pub fn rule_twice(id: impl Display) -> String {
    format!("“{id}” is in the list twice")
}
pub fn rule_without_look(id: impl Display, look: impl Display) -> String {
    format!("“{id}” has no look “{look}”")
}
pub fn look_for_always(id: impl Display) -> String {
    format!("the look of “{id}” for “always” belongs in “style”")
}
pub const NONE_IS_ALWAYS: &str = "“none” can only have the condition “always”";
pub const NO_NONE: &str = "there is no “none” in the list";

// Ids.
pub fn bad_id(id: &str, own: &str, longest: usize) -> String {
    format!("“{id}” does not fit: it must be “{own}” and then up to {longest} lowercase Latin letters, digits and hyphens")
}
pub fn not_changeable(id: &str) -> String {
    format!("“{id}” cannot be changed: of the app's things only the simple ones for the head and the neck can")
}
pub fn bad_look(look: &str) -> String {
    format!("there can be no look “{look}”")
}

// Things of one's own.
pub fn bad_format(format: impl Display, needed: impl Display) -> String {
    format!("format {format} is unknown to this version, it must be {needed}")
}
pub const BAD_PARTS: &str = "parts: at least one part of the body is needed, and each only once";
pub const NO_OWN_FIRE: &str = "parts: burning cannot be your own";
pub fn too_many_colors(most: usize) -> String {
    format!("colors: more than {most} colors")
}
pub fn desk_without_color(letter: char) -> String {
    format!("colors: the keyboard has no color “{letter}”, it needs o (outline), k (between the keys), K (keys) and P (a pressed key)")
}
pub fn looks_count(most: usize) -> String {
    format!("looks: 1 to {most} looks are needed")
}
pub fn look_locked(id: impl Display) -> String {
    format!("the look “{id}” is still locked")
}
pub fn thing_locked(id: impl Display) -> String {
    format!("“{id}” is still locked: it can be changed once it is open")
}
pub fn too_many_moves(most: usize) -> String {
    format!("moves: more than {most} movements")
}
pub fn in_look(id: impl Display, error: &str) -> String {
    format!("look “{id}”: {error}")
}
pub const LOOK_TWICE: &str = "is there twice";
pub fn unknown_color(letter: char) -> String {
    format!("the thing itself has no color “{letter}” in colors")
}
pub fn in_move(id: impl Display, error: &str) -> String {
    format!("movement “{id}”: {error}")
}
pub const MOVE_TWICE: &str = "is there twice";
pub const FROM_WITH_TO: &str = "from and to only go together";
pub const FROM_IS_TO: &str = "from and to are the same look";
pub fn no_look(look: impl Display) -> String {
    format!("there is no look “{look}”")
}
pub fn too_many_pieces(most: usize) -> String {
    format!("more than {most} pieces")
}
pub fn in_piece(number: usize, error: &str) -> String {
    format!("piece {number}, {error}")
}
pub fn too_far(most: impl Display) -> String {
    format!("x and y: no further than {most} cells")
}
pub fn frames_count(most: usize) -> String {
    format!("frames: 1 to {most} frames are needed")
}
pub fn in_frame(number: usize, error: &str) -> String {
    format!("frame {number}, {error}")
}
pub fn too_many_rows(most: usize) -> String {
    format!("more than {most} rows")
}
pub fn row_too_long(row: usize, most: usize) -> String {
    format!("row {row}: longer than {most} cells")
}
pub fn cell_without_color(row: usize, cell: usize, letter: char) -> String {
    format!("row {row}, cell {cell}: there is no color “{letter}” in colors")
}
pub fn bad_name(longest: usize) -> String {
    format!("name: 1 to {longest} characters are needed, without spaces at the ends")
}
pub fn bad_letter(letter: char) -> String {
    format!("“{letter}” does not fit: a color is called by a Latin letter or a digit")
}
pub fn not_a_color(letter: char, color: &str) -> String {
    format!("“{letter}”: “{color}” is not a color, it must be like #ff990a")
}

// Triggers.
pub fn no_thing(id: &str) -> String {
    format!("there is no thing “{id}”")
}
pub fn only_own_thing(id: impl Display) -> String {
    format!("the triggers of “{id}” can only control “{id}”")
}
pub fn thing_without_look(id: &str, look: &str) -> String {
    format!("the thing “{id}” has no look “{look}”")
}
pub fn thing_does_not_fill(id: &str) -> String {
    format!("the thing “{id}” cannot be filled")
}
pub fn thing_without_move(id: &str, play: &str) -> String {
    format!("the thing “{id}” has no movement “{play}”")
}
pub const SCRIPT_BROKE: &str = "The script broke.";
pub const OUT_OF_MEMORY: &str = "The script ran out of memory: 4 MB is the most.";
pub fn at_line(line: &str, what: &str) -> String {
    format!("Line {line}: {what}")
}
pub const SCRIPT_TOO_LONG: &str = "The file is larger than 64 KB.";
pub const NO_TRIGGER: &str = "The file does not call trigger(name, function).";
pub fn not_a_boolean(what: &str) -> String {
    format!("the trigger's function must return true or false, but it returned {what}")
}
pub const STRING_TOO_LONG: &str = "the string would be too long";
pub const TOO_SLOW: &str = "the script takes too long, it has 50 ms at a time";
pub const TRIGGER_TWICE: &str = "trigger can be called only once in a file";
pub const TRIGGER_LATE: &str = "trigger can be called only while the file is read, not later";
pub fn too_many_triggers(most: usize) -> String {
    format!("one thing can have at most {most} triggers of its own")
}
pub fn trigger_name(longest: usize) -> String {
    format!("the trigger's name must have 1 to {longest} characters")
}
pub fn no_event(event: &str, all: &str) -> String {
    format!("there is no event “{event}”, there are {all}")
}
pub fn too_many_on(most: usize) -> String {
    format!("on can be called at most {most} times")
}
pub const AFTER_SECONDS: &str = "after needs a number of seconds, not less than zero";
pub fn too_many_after(most: usize) -> String {
    format!("after is already waiting {most} times, and that is the most")
}
pub fn too_many_orders(most: usize) -> String {
    format!("things can be told at most {most} things at a time")
}
pub const FILL_SHARE: &str = "fill needs a number from 0 to 1";

// The forms for triggers.
pub fn switch_name(most: usize) -> String {
    format!("A name for Shortcuts has 1 to {most} characters.")
}
pub const PICK_AN_APP: &str = "Pick an app.";
pub const PICK_A_DAY: &str = "Pick at least one day.";
pub const NO_SUCH_TIME: &str = "There is no such time.";
pub const NO_SUCH_DATE: &str = "There is no such date.";
pub const BATTERY_RANGE: &str = "The battery can be at 0 to 100%, and the first number is the smaller one.";
pub const ENDS_BEFORE: &str = "It ends before it begins.";

/// What a form writes into its file. It knows the file by these: a letter that is changed, and those that were written before open as code.
pub const FORM: Comments = Comments {
    above: "Made with a form. If you change it by hand, the form will not open this file again.",
    monday: "From Monday on.",
    midnight: "Past midnight: the day is the one when it began.",
    dates: "Month and day: 1231 is December 31.",
    moments: "Month, day, hours and minutes, and the year first if there is one: 12311830 is December 31, 18:30.",
};
pub struct Comments {
    pub above: &'static str,
    pub monday: &'static str,
    pub midnight: &'static str,
    pub dates: &'static str,
    pub moments: &'static str,
}
