//! Things of the user's own: a file with pictures each, and nothing in it that could do anything.
use std::collections::{BTreeMap, BTreeSet};
use std::path::PathBuf;
use std::sync::Arc;

use serde::{Deserialize, Serialize};

use crate::own_files::Stamp;
use crate::{Can, Look, OwnFiles, OwnId, Part};

/// The canvas, as in grid.ts.
const COLS: usize = 22;
const ROWS: usize = 31;
/// Further from its corner a piece would never be seen.
const FAR: i32 = 40;
const FORMAT: u32 = 1;
const NAME_LENGTH: usize = 40;
const MOST_COLORS: usize = 24;
const MOST_LOOKS: usize = 12;
const MOST_MOVES: usize = 24;
const MOST_FRAMES: usize = 24;
/// In one look or move.
const MOST_PIECES: usize = 12;
/// What a keyboard is drawn with: its outline, the gaps, the keys, the key that is down. The same as in desks.ts.
const DESK: [char; 4] = ['o', 'k', 'K', 'P'];

/// A picture, row by row: letters of its colours, a dot is nothing.
pub type Art = Vec<String>;
/// For the black cat and for the white one.
pub type Colors = BTreeMap<char, [String; 2]>;

/// What a piece hangs on, and follows in every pose.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Hook {
    Head,
    EarLeft,
    EarRight,
    Neck,
    PawLeft,
    PawRight,
    Side,
}

/// `x` and `y` are from the corner of what it hangs on.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Piece {
    pub on: Hook,
    pub x: i32,
    pub y: i32,
    pub frames: Vec<Art>,
    /// Instead of them all when the cat has its chin on the keyboard.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub lying: Option<Art>,
    /// Behind the cat.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub behind: bool,
}

/// What chooses the frame, if not the time.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum By {
    Fill,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct OwnLook {
    pub id: Look,
    pub name: String,
    #[serde(default)]
    pub pieces: Vec<Piece>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub by: Option<By>,
    /// Instead of the thing's own ones, for some letters.
    #[serde(default, skip_serializing_if = "Colors::is_empty")]
    pub colors: Colors,
}

/// Goes from one look to another, or, without them, is played when a trigger says so.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Move {
    pub id: Look,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub from: Option<Look>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub to: Option<Look>,
    #[serde(default)]
    pub pieces: Vec<Piece>,
}

/// One file of the folder "things". The same as `OwnThing` in src/cat/own.ts.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct OwnThing {
    pub format: u32,
    pub name: String,
    pub parts: Vec<Part>,
    pub colors: Colors,
    pub looks: Vec<OwnLook>,
    #[serde(default)]
    pub moves: Vec<Move>,
}

impl OwnThing {
    pub fn parse(text: &str) -> Result<OwnThing, String> {
        let thing: OwnThing = serde_json::from_str(text).map_err(|error| error.to_string())?;
        thing.check()?;
        Ok(thing)
    }

    /// The file's text.
    pub fn to_text(&self) -> String {
        let mut text = serde_json::to_string_pretty(self).expect("a thing is plain data");
        text.push('\n');
        text
    }

    /// What triggers can tell it.
    pub fn can(&self) -> Can {
        Can {
            looks: self.looks.iter().map(|look| look.id.to_string()).collect(),
            plays: self.moves.iter().filter(|step| step.from.is_none()).map(|step| step.id.to_string()).collect(),
            fills: self.looks.iter().any(|look| look.by.is_some()),
        }
    }

    pub fn check(&self) -> Result<(), String> {
        if self.format != FORMAT {
            return Err(format!("format {} этой версии незнаком, нужен {FORMAT}", self.format));
        }
        check_name(&self.name)?;
        if self.parts.is_empty() || (1..self.parts.len()).any(|i| self.parts[..i].contains(&self.parts[i])) {
            return Err("parts: нужна хотя бы одна часть тела, и каждая один раз".to_owned());
        }
        if self.parts.contains(&Part::Fire) {
            return Err("parts: горение своим не бывает".to_owned());
        }
        let desk = self.parts.contains(&Part::Desk);
        if desk && self.parts.len() > 1 {
            return Err("parts: клавиатура не бывает вместе с другими частями".to_owned());
        }
        if self.colors.len() > MOST_COLORS {
            return Err(format!("colors: больше {MOST_COLORS} цветов"));
        }
        check_colors(&self.colors).map_err(|error| format!("colors: {error}"))?;
        if desk && let Some(letter) = DESK.iter().find(|letter| !self.colors.contains_key(letter)) {
            return Err(format!("colors: у клавиатуры нет цвета «{letter}», нужны o (контур), k (между клавишами), K (клавиши) и P (нажатая)"));
        }
        if self.looks.is_empty() || self.looks.len() > MOST_LOOKS {
            return Err(format!("looks: нужно от 1 до {MOST_LOOKS} видов"));
        }
        if self.moves.len() > MOST_MOVES {
            return Err(format!("moves: больше {MOST_MOVES} движений"));
        }
        let mut ids = BTreeSet::new();
        for look in &self.looks {
            let at = |error: String| format!("вид «{}»: {error}", look.id);
            if !ids.insert(&look.id) {
                return Err(at("записан дважды".to_owned()));
            }
            check_name(&look.name).map_err(at)?;
            check_colors(&look.colors).map_err(at)?;
            if let Some(letter) = look.colors.keys().find(|letter| !self.colors.contains_key(letter)) {
                return Err(at(format!("цвета «{letter}» нет в colors самой вещи")));
            }
            self.check_pieces(&look.pieces, desk).map_err(at)?;
        }
        let mut moves = BTreeSet::new();
        for step in &self.moves {
            let at = |error: String| format!("движение «{}»: {error}", step.id);
            if !moves.insert(&step.id) {
                return Err(at("записано дважды".to_owned()));
            }
            if step.from.is_some() != step.to.is_some() {
                return Err(at("from и to бывают только вместе".to_owned()));
            }
            if step.from.is_some() && step.from == step.to {
                return Err(at("from и to это один и тот же вид".to_owned()));
            }
            if let Some(look) = [&step.from, &step.to].into_iter().flatten().find(|look| !ids.contains(look)) {
                return Err(at(format!("вида «{look}» нет")));
            }
            self.check_pieces(&step.pieces, desk).map_err(at)?;
        }
        Ok(())
    }

    fn check_pieces(&self, pieces: &[Piece], desk: bool) -> Result<(), String> {
        if desk && !pieces.is_empty() {
            return Err("у клавиатуры меняются только цвета, рисунка у неё нет".to_owned());
        }
        if pieces.len() > MOST_PIECES {
            return Err(format!("больше {MOST_PIECES} кусков"));
        }
        for (i, piece) in pieces.iter().enumerate() {
            let at = |error: String| format!("кусок {}, {error}", i + 1);
            if piece.x.abs() > FAR || piece.y.abs() > FAR {
                return Err(at(format!("x и y: не дальше {FAR} клеток")));
            }
            if piece.frames.is_empty() || piece.frames.len() > MOST_FRAMES {
                return Err(at(format!("frames: нужно от 1 до {MOST_FRAMES} кадров")));
            }
            for (n, art) in piece.frames.iter().enumerate() {
                self.check_art(art).map_err(|error| at(format!("кадр {}, {error}", n + 1)))?;
            }
            if let Some(art) = &piece.lying {
                self.check_art(art).map_err(|error| at(format!("lying, {error}")))?;
            }
        }
        Ok(())
    }

    fn check_art(&self, art: &Art) -> Result<(), String> {
        if art.len() > ROWS {
            return Err(format!("больше {ROWS} строк"));
        }
        for (r, line) in art.iter().enumerate() {
            if line.chars().count() > COLS {
                return Err(format!("строка {}: длиннее {COLS} клеток", r + 1));
            }
            if let Some((i, letter)) = line.chars().enumerate().find(|(_, letter)| *letter != '.' && !self.colors.contains_key(letter)) {
                return Err(format!("строка {}, клетка {}: цвета «{letter}» нет в colors", r + 1, i + 1));
            }
        }
        Ok(())
    }
}

fn check_name(name: &str) -> Result<(), String> {
    if name.trim().is_empty() || name.trim() != name || name.chars().count() > NAME_LENGTH || name.chars().any(char::is_control) {
        return Err(format!("name: нужно от 1 до {NAME_LENGTH} знаков, без пробелов по краям"));
    }
    Ok(())
}

fn check_colors(colors: &Colors) -> Result<(), String> {
    for (letter, pair) in colors {
        if !letter.is_ascii_alphanumeric() {
            return Err(format!("«{letter}» не подходит: цвет зовут латинской буквой или цифрой"));
        }
        let is_color = |text: &String| text.strip_prefix('#').is_some_and(|hex| hex.len() == 6 && hex.bytes().all(|b| b.is_ascii_hexdigit()));
        if let Some(bad) = pair.iter().find(|color| !is_color(color)) {
            return Err(format!("«{letter}»: «{bad}» это не цвет, нужно как #ff990a"));
        }
    }
    Ok(())
}

pub fn own_things(folder: PathBuf) -> OwnFiles {
    OwnFiles { folder, ending: "json", most: 200, longest: 256 * 1024 }
}

struct Known {
    stamp: Stamp,
    /// The last version without mistakes.
    thing: Option<OwnThing>,
    error: Option<String>,
}

/// What is in the folder now.
pub struct ThingStore {
    pub files: OwnFiles,
    known: BTreeMap<OwnId, Known>,
    things: Arc<BTreeMap<OwnId, OwnThing>>,
}

impl ThingStore {
    pub fn new(files: OwnFiles) -> ThingStore {
        let mut store = ThingStore { files, known: BTreeMap::new(), things: Arc::default() };
        store.reload();
        store
    }

    /// Reads whatever has changed. True if anything has.
    pub fn reload(&mut self) -> bool {
        let files: BTreeMap<OwnId, Stamp> = self.files.list().into_iter().collect();
        let before = self.known.len();
        self.known.retain(|id, _| files.contains_key(id));
        let mut changed = self.known.len() != before;
        for (id, stamp) in files {
            if self.known.get(&id).is_some_and(|known| known.stamp == stamp) {
                continue;
            }
            changed = true;
            let (thing, error) = match self.files.read(&id).and_then(|text| OwnThing::parse(&text)) {
                Ok(thing) => (Some(thing), None),
                // The cat goes on wearing the one before.
                Err(error) => (self.known.remove(&id).and_then(|known| known.thing), Some(error)),
            };
            self.known.insert(id, Known { stamp, thing, error });
        }
        if changed {
            self.things = Arc::new(self.known.iter().filter_map(|(id, known)| Some((id.clone(), known.thing.clone()?))).collect());
        }
        changed
    }

    pub fn things(&self) -> Arc<BTreeMap<OwnId, OwnThing>> {
        self.things.clone()
    }

    pub fn errors(&self) -> BTreeMap<OwnId, String> {
        self.known.iter().filter_map(|(id, known)| Some((id.clone(), known.error.clone()?))).collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::own_files::tests::Home;

    const LAMP: &str = r##"{
        "format": 1, "name": "Лампа", "parts": ["top"],
        "colors": { "a": ["#f5d90a", "#ff990a"], "x": ["#000000", "#a1a1a1"] },
        "looks": [
            { "id": "usual", "name": "Обычный", "pieces": [{ "on": "head", "x": 4, "y": -5, "frames": [[".aaa.", "aaaaa", ".xxx."]] }] },
            { "id": "off", "name": "Погасла", "by": "fill", "pieces": [] }
        ],
        "moves": [{ "id": "goes-out", "from": "usual", "to": "off", "pieces": [] }, { "id": "blink", "pieces": [] }]
    }"##;

    #[test]
    fn a_thing_reads_back_and_says_what_it_can() {
        let lamp = OwnThing::parse(LAMP).unwrap();
        assert_eq!(OwnThing::parse(&lamp.to_text()).unwrap(), lamp);
        let can = lamp.can();
        assert_eq!(
            (can.looks.into_iter().collect::<Vec<_>>(), can.plays.into_iter().collect::<Vec<_>>(), can.fills),
            (vec!["off".to_owned(), "usual".to_owned()], vec!["blink".to_owned()], true)
        );
    }

    #[test]
    fn a_mistake_is_told_with_its_place() {
        let long = format!("\"{}\"", "a".repeat(23));
        let frames = vec!["[]"; 25].join(",");
        for (from, to, says) in [
            ("\"format\": 1", "\"format\": 2", "format 2"),
            ("Лампа", " Лампа", "name"),
            ("[\"top\"]", "[]", "parts"),
            ("[\"top\"]", "[\"top\", \"top\"]", "один раз"),
            ("[\"top\"]", "[\"fire\"]", "горение"),
            ("[\"top\"]", "[\"desk\"]", "«o»"),
            ("[\"top\"]", "[\"desk\", \"top\"]", "клавиатура"),
            ("#f5d90a", "yellow", "«a»: «yellow»"),
            ("\"x\": [", "\"!\": [", "«!»"),
            ("\"aaaaa\"", "\"aabaa\"", "вид «usual»: кусок 1, кадр 1, строка 2, клетка 3: цвета «b»"),
            ("\"aaaaa\"", &long, "строка 2: длиннее 22"),
            ("[[\".aaa.\", \"aaaaa\", \".xxx.\"]]", &format!("[{frames}]"), "24 кадров"),
            ("\"x\": 4", "\"x\": 400", "x и y"),
            ("\"id\": \"off\"", "\"id\": \"usual\"", "дважды"),
            ("\"id\": \"off\"", "\"id\": \"../off\"", "../off"),
            ("\"to\": \"off\"", "\"to\": \"gone\"", "движение «goes-out»: вида «gone» нет"),
            ("\"to\": \"off\", ", "", "только вместе"),
            ("\"to\": \"off\"", "\"to\": \"usual\"", "один и тот же"),
            ("\"on\": \"head\"", "\"on\": \"nose\"", "nose"),
            ("\"on\": \"head\"", "\"run\": 1, \"on\": \"head\"", "run"),
        ] {
            assert!(LAMP.contains(from), "{from}");
            let error = OwnThing::parse(&LAMP.replacen(from, to, 1)).unwrap_err();
            assert!(error.contains(says), "{from} -> {to}: {error}");
        }
    }

    #[test]
    fn a_keyboard_is_only_colours() {
        let desk = r##"{ "format": 1, "name": "Ночь", "parts": ["desk"],
            "colors": { "o": ["#000000", "#000000"], "k": ["#000000", "#000000"], "K": ["#000000", "#000000"], "P": ["#000000", "#000000"] },
            "looks": [{ "id": "usual", "name": "Обычный", "colors": { "K": ["#ffffff", "#ffffff"] } }] }"##;
        OwnThing::parse(desk).unwrap();
        assert!(
            OwnThing::parse(&desk.replace(r##""colors": { "K": ["##, r##""pieces": [{ "on": "head", "x": 0, "y": 0, "frames": [[]] }], "colors": { "K": ["##))
                .unwrap_err()
                .contains("только цвета")
        );
        assert!(OwnThing::parse(&desk.replace(r##""colors": { "K": ["##, r##""colors": { "z": ["##)).unwrap_err().contains("«z»"));
    }

    /// Everything that the tests of the editor make.
    #[test]
    fn what_the_editor_makes_is_taken() {
        let made: Vec<serde_json::Value> = serde_json::from_str(include_str!("../../../src/editor/made.json")).unwrap();
        assert!(made.len() > 40);
        for thing in made {
            OwnThing::parse(&thing.to_string()).unwrap_or_else(|error| panic!("{error}: {thing}"));
        }
    }

    #[test]
    fn a_broken_file_leaves_the_last_good_thing_on() {
        let home = Home::new();
        home.write("my-lamp.json", LAMP);
        home.write("my-bad.json", "{");
        home.write("notes.txt", "hello");
        let mut store = ThingStore::new(own_things(home.0.clone()));
        assert_eq!((store.things().len(), store.errors().len()), (1, 1));
        assert!(!store.reload());
        home.write("my-lamp.json", "{ }");
        assert!(store.reload());
        assert_eq!((store.things().len(), store.errors().len()), (1, 2));
        store.files.delete(&"my-lamp".to_owned().try_into().unwrap()).unwrap();
        assert!(store.reload());
        assert!(store.things().is_empty());
    }
}
