//! How often each key, button and word was typed in a year. Only totals: neither the order nor the time is kept.
use std::collections::BTreeMap;
use std::fs;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use crate::InputEvent;
use crate::store::write_whole;

/// stats-<year>.json.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default)]
pub struct Stats {
    /// By the button.
    pub mouse: BTreeMap<String, u64>,
    /// By the browser's `KeyboardEvent.code`.
    pub keys: BTreeMap<String, u64>,
    /// In lower case, by what was typed between two spaces.
    pub words: BTreeMap<String, u64>,
}

const BUTTONS: [(u8, &str); 5] = [(1, "left"), (2, "right"), (4, "middle"), (8, "back"), (16, "forward")];
/// In letters. What is longer is no word.
const LONGEST: usize = 40;

/// The word being typed.
#[derive(Default)]
enum Word {
    #[default]
    None,
    Typed(String),
    /// Typed into a password field: not even kept in memory.
    Secret,
}

/// What of a typed text is a word: letters, and a hyphen or an apostrophe between them.
/// Whatever has digits or signs inside is a password, an address or code, and is left out.
fn word_of(typed: &str) -> Option<String> {
    let word = typed.trim_matches(|c: char| !c.is_alphanumeric());
    let fits = !word.is_empty() && word.chars().count() <= LONGEST && word.chars().all(|c| c.is_alphabetic() || matches!(c, '-' | '\'' | '’'));
    fits.then(|| word.to_lowercase())
}

fn add(counts: &mut BTreeMap<String, u64>, name: &str) {
    match counts.get_mut(name) {
        Some(count) => *count += 1,
        None => drop(counts.insert(name.to_owned(), 1)),
    }
}

#[derive(Default)]
struct Counter {
    stats: Stats,
    word: Word,
    buttons: u8,
}

impl Counter {
    fn finish(&mut self) {
        if let Word::Typed(typed) = std::mem::take(&mut self.word)
            && let Some(word) = word_of(&typed)
        {
            add(&mut self.stats.words, &word);
        }
    }

    fn write(&mut self, text: &str, secret: impl FnOnce() -> bool) {
        for c in text.chars() {
            match &mut self.word {
                _ if c.is_whitespace() => return self.finish(),
                _ if c.is_control() => {}
                Word::Typed(typed) => typed.push(c),
                Word::Secret => {}
                Word::None => {
                    self.word = if secret() { Word::Secret } else { Word::Typed(c.into()) };
                    return;
                }
            }
        }
    }

    fn key(&mut self, code: &str, shortcut: bool, text: &str, secret: impl FnOnce() -> bool) {
        match code {
            "Enter" | "NumpadEnter" => self.finish(),
            "Backspace" if !shortcut => {
                if let Word::Typed(typed) = &mut self.word {
                    typed.pop();
                    if typed.is_empty() {
                        self.word = Word::None;
                    }
                }
            }
            // The caret is somewhere else now, or the text is not what was typed.
            "Backspace" | "Delete" | "Escape" | "Home" | "End" | "PageUp" | "PageDown" | "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown" => self.word = Word::None,
            _ if !text.is_empty() => self.write(text, secret),
            _ if shortcut && !["Control", "Alt", "Meta", "Shift"].iter().any(|m| code.starts_with(m)) => self.word = Word::None,
            _ => {}
        }
    }

    fn hear(&mut self, event: &InputEvent, text: &str, secret: impl FnOnce() -> bool) {
        match event {
            InputEvent::KeyDown { code, repeat, meta, ctrl, alt } => {
                if !repeat {
                    add(&mut self.stats.keys, code);
                }
                self.key(code, *meta || *ctrl || *alt, text, secret);
            }
            InputEvent::KeyUp { .. } => {}
            InputEvent::Buttons { held } => {
                let pressed = held & !self.buttons;
                self.buttons = *held;
                for (_, name) in BUTTONS.iter().filter(|(bit, _)| pressed & bit != 0) {
                    add(&mut self.stats.mouse, name);
                }
                if pressed != 0 {
                    self.finish();
                }
            }
            InputEvent::Reset => {
                self.buttons = 0;
                self.word = Word::None;
            }
        }
    }
}

/// The totals of this year and their file.
pub struct StatsStore {
    folder: PathBuf,
    year: i32,
    counter: Counter,
    written: Stats,
    /// There is a file that can be neither read nor put aside: it is left alone.
    blocked: bool,
}

impl StatsStore {
    pub fn open(folder: PathBuf, year: i32) -> StatsStore {
        let mut store = StatsStore { folder, year, counter: Counter::default(), written: Stats::default(), blocked: false };
        store.load();
        store
    }

    pub fn stats(&self) -> &Stats {
        &self.counter.stats
    }

    fn path(&self) -> PathBuf {
        self.folder.join(format!("stats-{}.json", self.year))
    }

    fn load(&mut self) {
        let path = self.path();
        let read = match fs::read_to_string(&path) {
            Ok(text) => serde_json::from_str(&text).ok(),
            Err(e) if e.kind() == ErrorKind::NotFound => Some(Stats::default()),
            Err(_) => None,
        };
        self.blocked = read.is_none() && fs::rename(&path, free_name(&path)).is_err();
        self.written = read.unwrap_or_default();
        self.counter.stats = self.written.clone();
    }

    /// `text` is what the key writes in the current layout, empty when nothing. `secret` is asked once a word: is it a password?
    pub fn hear(&mut self, event: &InputEvent, text: &str, secret: impl FnOnce() -> bool) {
        self.counter.hear(event, text, secret);
    }

    /// Writes what is new. When the year has changed, the next one is counted from its own file.
    pub fn save(&mut self, year: i32) -> Result<(), String> {
        if !self.blocked && self.counter.stats != self.written {
            let mut text = serde_json::to_string_pretty(&self.counter.stats).map_err(|e| e.to_string())?;
            text.push('\n');
            write_whole(&self.path(), &text).map_err(|e| e.to_string())?;
            self.written = self.counter.stats.clone();
        }
        if year != self.year {
            self.year = year;
            self.load();
        }
        Ok(())
    }
}

/// Where a broken file is put aside, over no other one.
fn free_name(path: &Path) -> PathBuf {
    (1..).map(|n| path.with_extension(format!("broken-{n}.json"))).find(|p| !p.exists()).expect("there is always a free number")
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::store::tests::Folder;

    fn down(code: &'static str, repeat: bool, ctrl: bool) -> InputEvent {
        InputEvent::KeyDown { code, repeat, meta: false, ctrl, alt: false }
    }

    /// Types a text: < is Backspace, ^ is Ctrl+Backspace, ~ is an arrow, | is a click.
    fn typed(text: &str) -> Vec<(String, u64)> {
        let mut counter = Counter::default();
        for c in text.chars() {
            match c {
                '<' => counter.hear(&down("Backspace", false, false), "\u{8}", || false),
                '^' => counter.hear(&down("Backspace", false, true), "", || false),
                '~' => counter.hear(&down("ArrowLeft", false, false), "", || false),
                '\n' => counter.hear(&down("Enter", false, false), "\r", || false),
                '|' => {
                    counter.hear(&InputEvent::Buttons { held: 1 }, "", || false);
                    counter.hear(&InputEvent::Buttons { held: 0 }, "", || false);
                }
                _ => counter.hear(&down("KeyA", false, false), &c.to_string(), || false),
            }
        }
        counter.stats.words.into_iter().collect()
    }

    fn words(list: &[(&str, u64)]) -> Vec<(String, u64)> {
        list.iter().map(|(word, count)| ((*word).to_owned(), *count)).collect()
    }

    #[test]
    fn any_space_ends_a_word() {
        assert_eq!(typed("кот cat\tкот\nКот, "), words(&[("cat", 1), ("кот", 3)]));
    }

    #[test]
    fn a_word_in_progress_is_not_counted() {
        assert_eq!(typed("кот со"), words(&[("кот", 1)]));
        assert_eq!(typed("  \n\t "), words(&[]));
    }

    #[test]
    fn a_mistake_put_right_is_not_a_word() {
        assert_eq!(typed("кит<<от "), words(&[("кот", 1)]));
        assert_eq!(typed("кит^кот "), words(&[("кот", 1)]));
        assert_eq!(typed("к<<<кот "), words(&[("кот", 1)]));
    }

    #[test]
    fn a_click_ends_a_word_and_an_arrow_forgets_it() {
        assert_eq!(typed("кот|ко~т "), words(&[("кот", 1), ("т", 1)]));
    }

    #[test]
    fn only_letters_make_a_word() {
        assert_eq!(typed("«кто-то» don't! (да) "), words(&[("don't", 1), ("да", 1), ("кто-то", 1)]));
        assert_eq!(typed("hunter2 p@ss a@b.c 2026 -- https://x.y/z "), words(&[]));
        assert_eq!(typed(&format!("{} ", "a".repeat(LONGEST + 1))), words(&[]));
    }

    #[test]
    fn a_password_is_not_kept() {
        let mut counter = Counter::default();
        let mut asked = 0;
        for text in ["s", "e", "c", "r", "e", "t", " "] {
            counter.hear(&down("KeyA", false, false), text, || {
                asked += 1;
                true
            });
            assert!(!matches!(counter.word, Word::Typed(_)));
        }
        assert_eq!((asked, counter.stats.words.len()), (1, 0));
    }

    #[test]
    fn a_shortcut_writes_nothing() {
        let mut counter = Counter::default();
        counter.hear(&down("KeyA", false, false), "a", || false);
        counter.hear(&down("ControlLeft", false, true), "", || false);
        assert!(matches!(counter.word, Word::Typed(_)));
        counter.hear(&down("KeyV", false, true), "", || false);
        assert!(matches!(counter.word, Word::None));
    }

    #[test]
    fn a_held_key_is_one_press() {
        let mut counter = Counter::default();
        for repeat in [false, true, true, false] {
            counter.hear(&down("ArrowUp", repeat, false), "", || false);
        }
        assert_eq!(counter.stats.keys["ArrowUp"], 2);
    }

    #[test]
    fn a_click_is_counted_when_the_button_goes_down() {
        let mut counter = Counter::default();
        for held in [1, 3, 1, 0, 4, 0, 1] {
            counter.hear(&InputEvent::Buttons { held }, "", || false);
        }
        let clicks: Vec<_> = counter.stats.mouse.into_iter().collect();
        assert_eq!(clicks, words(&[("left", 2), ("middle", 1), ("right", 1)]));
    }

    #[test]
    fn it_goes_on_after_a_restart() {
        let folder = Folder::new();
        for expected in [1, 2] {
            let mut store = StatsStore::open(folder.0.clone(), 2026);
            store.hear(&down("KeyA", false, false), "a", || false);
            store.hear(&down("Space", false, false), " ", || false);
            store.save(2026).unwrap();
            let store = StatsStore::open(folder.0.clone(), 2026);
            assert_eq!((store.stats().keys["KeyA"], store.stats().words["a"]), (expected, expected));
        }
    }

    #[test]
    fn a_new_year_has_a_file_of_its_own() {
        let folder = Folder::new();
        let mut store = StatsStore::open(folder.0.clone(), 2026);
        store.hear(&down("KeyA", false, false), "a", || false);
        store.save(2027).unwrap();
        assert_eq!(store.stats(), &Stats::default());
        store.hear(&down("KeyB", false, false), "b", || false);
        store.save(2027).unwrap();
        assert_eq!(StatsStore::open(folder.0.clone(), 2026).stats().keys.len(), 1);
        assert!(StatsStore::open(folder.0.clone(), 2027).stats().keys.contains_key("KeyB"));
    }

    #[test]
    fn a_broken_file_is_put_aside() {
        let folder = Folder::new();
        let path = folder.0.join("stats-2026.json");
        for n in 1..=2 {
            fs::write(&path, "{").unwrap();
            assert_eq!(StatsStore::open(folder.0.clone(), 2026).stats(), &Stats::default());
            assert!(!path.exists());
            assert_eq!(fs::read_to_string(folder.0.join(format!("stats-2026.broken-{n}.json"))).unwrap(), "{");
        }
    }
}
