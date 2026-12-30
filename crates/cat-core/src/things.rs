//! Things of the user's own, and the simple ones of the app's that the user has changed: a file with pictures each, and nothing
//! in it that could do anything.
use std::collections::{BTreeMap, BTreeSet};
use std::marker::PhantomData;
use std::path::PathBuf;
use std::sync::{Arc, LazyLock};

use serde::{Deserialize, Serialize};

use crate::own_files::Stamp;
use crate::{Can, DrawnId, Look, OwnFiles, Part, say};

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
    /// Over the eyes, too.
    Face,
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
            return Err(say!(bad_format(self.format, FORMAT)));
        }
        check_name(&self.name)?;
        if self.parts.is_empty() || (1..self.parts.len()).any(|i| self.parts[..i].contains(&self.parts[i])) {
            return Err(say!(BAD_PARTS).to_owned());
        }
        if self.parts.contains(&Part::Fire) {
            return Err(say!(NO_OWN_FIRE).to_owned());
        }
        let desk = self.parts.contains(&Part::Desk);
        if self.colors.len() > MOST_COLORS {
            return Err(say!(too_many_colors(MOST_COLORS)));
        }
        check_colors(&self.colors).map_err(|error| format!("colors: {error}"))?;
        if desk && let Some(letter) = DESK.iter().find(|letter| !self.colors.contains_key(letter)) {
            return Err(say!(desk_without_color(*letter)));
        }
        if self.looks.is_empty() || self.looks.len() > MOST_LOOKS {
            return Err(say!(looks_count(MOST_LOOKS)));
        }
        if self.moves.len() > MOST_MOVES {
            return Err(say!(too_many_moves(MOST_MOVES)));
        }
        let mut ids = BTreeSet::new();
        for look in &self.looks {
            let at = |error: String| say!(in_look(&look.id, &error));
            if !ids.insert(&look.id) {
                return Err(at(say!(LOOK_TWICE).to_owned()));
            }
            check_name(&look.name).map_err(at)?;
            check_colors(&look.colors).map_err(at)?;
            if let Some(letter) = look.colors.keys().find(|letter| !self.colors.contains_key(letter)) {
                return Err(at(say!(unknown_color(*letter))));
            }
            self.check_pieces(&look.pieces).map_err(at)?;
        }
        let mut moves = BTreeSet::new();
        for step in &self.moves {
            let at = |error: String| say!(in_move(&step.id, &error));
            if !moves.insert(&step.id) {
                return Err(at(say!(MOVE_TWICE).to_owned()));
            }
            if step.from.is_some() != step.to.is_some() {
                return Err(at(say!(FROM_WITH_TO).to_owned()));
            }
            if step.from.is_some() && step.from == step.to {
                return Err(at(say!(FROM_IS_TO).to_owned()));
            }
            if let Some(look) = [&step.from, &step.to].into_iter().flatten().find(|look| !ids.contains(look)) {
                return Err(at(say!(no_look(look))));
            }
            self.check_pieces(&step.pieces).map_err(at)?;
        }
        Ok(())
    }

    fn check_pieces(&self, pieces: &[Piece]) -> Result<(), String> {
        if pieces.len() > MOST_PIECES {
            return Err(say!(too_many_pieces(MOST_PIECES)));
        }
        for (i, piece) in pieces.iter().enumerate() {
            let at = |error: String| say!(in_piece(i + 1, &error));
            if piece.x.abs() > FAR || piece.y.abs() > FAR {
                return Err(at(say!(too_far(FAR))));
            }
            if piece.frames.is_empty() || piece.frames.len() > MOST_FRAMES {
                return Err(at(say!(frames_count(MOST_FRAMES))));
            }
            for (n, art) in piece.frames.iter().enumerate() {
                self.check_art(art).map_err(|error| at(say!(in_frame(n + 1, &error))))?;
            }
            if let Some(art) = &piece.lying {
                self.check_art(art).map_err(|error| at(format!("lying, {error}")))?;
            }
        }
        Ok(())
    }

    fn check_art(&self, art: &Art) -> Result<(), String> {
        if art.len() > ROWS {
            return Err(say!(too_many_rows(ROWS)));
        }
        for (r, line) in art.iter().enumerate() {
            if line.chars().count() > COLS {
                return Err(say!(row_too_long(r + 1, COLS)));
            }
            if let Some((i, letter)) = line.chars().enumerate().find(|(_, letter)| *letter != '.' && !self.colors.contains_key(letter)) {
                return Err(say!(cell_without_color(r + 1, i + 1, letter)));
            }
        }
        Ok(())
    }
}

fn check_name(name: &str) -> Result<(), String> {
    if name.trim().is_empty() || name.trim() != name || name.chars().count() > NAME_LENGTH || name.chars().any(char::is_control) {
        return Err(say!(bad_name(NAME_LENGTH)));
    }
    Ok(())
}

fn check_colors(colors: &Colors) -> Result<(), String> {
    for (letter, pair) in colors {
        if !letter.is_ascii_alphanumeric() {
            return Err(say!(bad_letter(*letter)));
        }
        let is_color = |text: &String| text.strip_prefix('#').is_some_and(|hex| hex.len() == 6 && hex.bytes().all(|b| b.is_ascii_hexdigit()));
        if let Some(bad) = pair.iter().find(|color| !is_color(color)) {
            return Err(say!(not_a_color(*letter, bad)));
        }
    }
    Ok(())
}

/// The app's own things that are only pictures, as they came. A test of the editor writes the file.
static FACTORY: LazyLock<BTreeMap<String, OwnThing>> =
    LazyLock::new(|| serde_json::from_str(include_str!("../../../src/editor/app-things.json")).expect("the file is read by a test"));

/// One of the app's as it came, or None for one of the user's own.
pub fn factory(id: &DrawnId) -> Option<&'static OwnThing> {
    FACTORY.get(id.as_str())
}
pub(crate) fn is_simple(id: &str) -> bool {
    FACTORY.contains_key(id)
}
/// Those that can be changed.
pub fn simple_things() -> impl Iterator<Item = DrawnId> {
    FACTORY.keys().map(|id| DrawnId::try_from(id.clone()).expect("they are simple"))
}

/// What of a thing of the app's is not open yet stays as it is, and nobody is shown it.
impl OwnThing {
    fn is_locked(&self, look: &OwnLook, locked: &dyn Fn(&Look) -> bool) -> bool {
        self.looks[0].id != look.id && locked(&look.id)
    }

    /// Without the looks that are locked.
    pub fn without_locked(&self, locked: &dyn Fn(&Look) -> bool) -> OwnThing {
        let mut open = self.clone();
        open.looks.retain(|look| !self.is_locked(look, locked));
        let has = |look: &Option<Look>| look.as_ref().is_none_or(|id| open.looks.iter().any(|look| look.id == *id));
        open.moves.retain(|step| has(&step.from) && has(&step.to));
        open
    }

    /// The same with the locked looks of `whole` put back, in the colours that they had there.
    pub fn with_locked(mut self, whole: &OwnThing, locked: &dyn Fn(&Look) -> bool) -> Result<OwnThing, String> {
        if let Some(look) = self.looks.iter().find(|look| whole.looks.iter().any(|other| other.id == look.id && whole.is_locked(other, locked))) {
            return Err(say!(look_locked(&look.id)));
        }
        let hidden: Vec<OwnLook> = whole.looks.iter().filter(|look| whole.is_locked(look, locked)).cloned().collect();
        for (at, mut look) in hidden.into_iter().map(|look| (whole.looks.iter().position(|other| other.id == look.id).unwrap_or(0), look)) {
            let used: BTreeSet<char> = look.pieces.iter().flat_map(|piece| piece.frames.iter().chain(&piece.lying)).flatten().flat_map(|line| line.chars()).collect();
            let drawn: Vec<(&char, &[String; 2])> = whole.colors.iter().filter(|(letter, _)| used.contains(letter) || look.colors.contains_key(letter)).collect();
            for (letter, pair) in drawn {
                let now = self.colors.entry(*letter).or_insert_with(|| pair.clone());
                if now != pair {
                    look.colors.entry(*letter).or_insert_with(|| pair.clone());
                }
            }
            self.looks.insert(at.min(self.looks.len()), look);
        }
        let kept: Vec<Move> =
            whole.moves.iter().filter(|step| [&step.from, &step.to].into_iter().flatten().any(locked) && self.moves.iter().all(|other| other.id != step.id)).cloned().collect();
        self.moves.extend(kept);
        self.check()?;
        Ok(self)
    }

    /// The app calls its own things and looks itself, in the language that is spoken.
    pub fn named_as(mut self, factory: &OwnThing) -> OwnThing {
        self.name.clone_from(&factory.name);
        for look in &mut self.looks {
            if let Some(other) = factory.looks.iter().find(|other| other.id == look.id) {
                look.name.clone_from(&other.name);
            }
        }
        self
    }
}

pub fn own_things(folder: PathBuf) -> OwnFiles<DrawnId> {
    OwnFiles { folder, ending: "json", most: 200, longest: 256 * 1024, of: PhantomData }
}

struct Known {
    stamp: Stamp,
    /// The last version without mistakes.
    thing: Option<OwnThing>,
    error: Option<String>,
}

/// What is in the folder now.
pub struct ThingStore {
    pub files: OwnFiles<DrawnId>,
    known: BTreeMap<DrawnId, Known>,
    things: Arc<BTreeMap<DrawnId, OwnThing>>,
}

impl ThingStore {
    pub fn new(files: OwnFiles<DrawnId>) -> ThingStore {
        let mut store = ThingStore { files, known: BTreeMap::new(), things: Arc::default() };
        store.reload();
        store
    }

    /// Reads whatever has changed. True if anything has.
    pub fn reload(&mut self) -> bool {
        let files: BTreeMap<DrawnId, Stamp> = self.files.list().into_iter().collect();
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

    /// What is wrong is said anew: the language is another one.
    pub fn retell(&mut self) {
        for known in self.known.values_mut().filter(|known| known.error.is_some()) {
            known.stamp = (None, u64::MAX);
        }
        self.reload();
    }

    pub fn things(&self) -> Arc<BTreeMap<DrawnId, OwnThing>> {
        self.things.clone()
    }

    pub fn errors(&self) -> BTreeMap<DrawnId, String> {
        self.known.iter().filter_map(|(id, known)| Some((id.clone(), known.error.clone()?))).collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::own_files::tests::Home;

    const LAMP: &str = r##"{
        "format": 1, "name": "Lamp", "parts": ["top"],
        "colors": { "a": ["#f5d90a", "#ff990a"], "x": ["#000000", "#a1a1a1"] },
        "looks": [
            { "id": "usual", "name": "Usual", "pieces": [{ "on": "head", "x": 4, "y": -5, "frames": [[".aaa.", "aaaaa", ".xxx."]] }] },
            { "id": "off", "name": "Out", "by": "fill", "pieces": [] }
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
            ("Lamp", " Lamp", "name"),
            ("[\"top\"]", "[]", "parts"),
            ("[\"top\"]", "[\"top\", \"top\"]", "only once"),
            ("[\"top\"]", "[\"fire\"]", "burning"),
            ("[\"top\"]", "[\"desk\"]", "“o”"),
            ("[\"top\"]", "[\"desk\", \"top\"]", "“o”"),
            ("#f5d90a", "yellow", "“a”: “yellow”"),
            ("\"x\": [", "\"!\": [", "“!”"),
            ("\"aaaaa\"", "\"aabaa\"", "look “usual”: piece 1, frame 1, row 2, cell 3: there is no color “b”"),
            ("\"aaaaa\"", &long, "row 2: longer than 22"),
            ("[[\".aaa.\", \"aaaaa\", \".xxx.\"]]", &format!("[{frames}]"), "24 frames"),
            ("\"x\": 4", "\"x\": 400", "x and y"),
            ("\"id\": \"off\"", "\"id\": \"usual\"", "twice"),
            ("\"id\": \"off\"", "\"id\": \"../off\"", "../off"),
            ("\"to\": \"off\"", "\"to\": \"gone\"", "movement “goes-out”: there is no look “gone”"),
            ("\"to\": \"off\", ", "", "only go together"),
            ("\"to\": \"off\"", "\"to\": \"usual\"", "the same look"),
            ("\"on\": \"head\"", "\"on\": \"nose\"", "nose"),
            ("\"on\": \"head\"", "\"run\": 1, \"on\": \"head\"", "run"),
        ] {
            assert!(LAMP.contains(from), "{from}");
            let error = OwnThing::parse(&LAMP.replacen(from, to, 1)).unwrap_err();
            assert!(error.contains(says), "{from} -> {to}: {error}");
        }
    }

    #[test]
    fn a_keyboard_has_its_colours_and_may_have_a_picture_too() {
        let desk = r##"{ "format": 1, "name": "Night", "parts": ["desk"],
            "colors": { "o": ["#000000", "#000000"], "k": ["#000000", "#000000"], "K": ["#000000", "#000000"], "P": ["#000000", "#000000"] },
            "looks": [{ "id": "usual", "name": "Usual", "colors": { "K": ["#ffffff", "#ffffff"] } }] }"##;
        OwnThing::parse(desk).unwrap();
        let with = desk.replace(r##"["desk"]"##, r##"["desk", "face"]"##);
        OwnThing::parse(&with.replace(r##""colors": { "K": ["##, r##""pieces": [{ "on": "face", "x": 0, "y": 0, "frames": [["oo"]] }], "colors": { "K": ["##)).unwrap();
        assert!(OwnThing::parse(&desk.replace(r##""colors": { "K": ["##, r##""colors": { "z": ["##)).unwrap_err().contains("“z”"));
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
    fn the_app_s_own_are_there_as_they_came() {
        assert_eq!(simple_things().count(), 23);
        for id in simple_things() {
            let thing = factory(&id).unwrap();
            thing.check().unwrap_or_else(|error| panic!("{id}: {error}"));
            // Its looks are those that the lists know.
            let crate::Id::App(app) = id.thing() else { panic!("{id}") };
            let known: Vec<String> = app.styles().iter().map(crate::ids::name).collect();
            assert_eq!(thing.looks.iter().skip(1).map(|look| look.id.to_string()).collect::<Vec<_>>(), known, "{id}");
        }
    }

    #[test]
    fn what_is_locked_is_kept_and_not_shown() {
        let octopus = factory(&"octopus".to_owned().try_into().unwrap()).unwrap();
        let locked = |look: &Look| look.as_str() == "ghost" || look.as_str() == "usual";
        let mut open = octopus.without_locked(&locked);
        assert_eq!((open.looks.len(), open.looks[0].id.as_str()), (octopus.looks.len() - 1, "usual"));
        assert_eq!(&open.clone().with_locked(octopus, &locked).unwrap(), octopus);
        // Another colour is not the locked look's, too.
        for pair in open.colors.values_mut() {
            *pair = ["#123456".to_owned(), "#123456".to_owned()];
        }
        let ghost = |thing: &OwnThing| thing.looks.iter().find(|look| look.id.as_str() == "ghost").unwrap().clone();
        let whole = open.clone().with_locked(octopus, &locked).unwrap();
        let seen = |thing: &OwnThing| {
            let mut colors = thing.colors.clone();
            colors.extend(ghost(thing).colors);
            colors
        };
        assert_eq!(seen(&whole), seen(octopus));
        open.looks.push(ghost(octopus));
        assert!(open.with_locked(octopus, &locked).unwrap_err().contains("ghost"));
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
