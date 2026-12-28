//! Typing opens new things: minutes of it are counted, never what was pressed.
use std::fs;
use std::io::ErrorKind;
use std::path::PathBuf;
use std::time::Duration;

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use crate::store::write_whole;

/// How hard it is to come by. The page gives each its own colour.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Rarity {
    Common,
    Rare,
    Epic,
    Legendary,
}

/// What typing opens: an accessory or its style (`octopus-blue`). The page draws it.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
pub struct Prize {
    pub id: &'static str,
    pub rarity: Rarity,
    /// After so many minutes of typing.
    pub at: u32,
}

const fn after(at: u32, id: &'static str, rarity: Rarity) -> Prize {
    Prize { id, rarity, at }
}

const HOUR: u32 = 60;
const HALF: u32 = 30;

/// What is not here is open from the start: all that comes with a season or with music, and the red fire.
/// A style comes every two hours or so, on the half hour, so that two prizes never come at once.
pub const PRIZES: &[Prize] = &[
    after(15, "bow", Rarity::Common),
    after(30, "sprout", Rarity::Common),
    after(HOUR, "bow-tie", Rarity::Common),
    after(90, "bell", Rarity::Common),
    after(2 * HOUR, "cactus", Rarity::Common),
    after(2 * HOUR + HALF, "scarf-black-white", Rarity::Common),
    after(3 * HOUR, "desk-contrast", Rarity::Common),
    after(4 * HOUR, "mouse", Rarity::Rare),
    after(6 * HOUR, "sushi", Rarity::Rare),
    after(6 * HOUR + HALF, "headphones-red", Rarity::Common),
    after(8 * HOUR, "bunny-ears", Rarity::Rare),
    after(8 * HOUR + HALF, "bow-tie-black-white", Rarity::Common),
    after(9 * HOUR, "desk-blue", Rarity::Common),
    after(10 * HOUR + HALF, "mittens-blue", Rarity::Common),
    after(11 * HOUR, "antlers", Rarity::Rare),
    after(12 * HOUR + HALF, "headphones-blue", Rarity::Common),
    after(14 * HOUR, "ushanka", Rarity::Rare),
    after(14 * HOUR + HALF, "bow-tie-blue", Rarity::Common),
    after(16 * HOUR + HALF, "mittens-pink", Rarity::Common),
    after(17 * HOUR, "desk-mint", Rarity::Rare),
    after(18 * HOUR + HALF, "headphones-pink", Rarity::Common),
    after(20 * HOUR, "parrot", Rarity::Epic),
    after(20 * HOUR + HALF, "bow-tie-pink", Rarity::Common),
    after(22 * HOUR + HALF, "mittens-green", Rarity::Common),
    after(24 * HOUR + HALF, "headphones-retro", Rarity::Rare),
    after(26 * HOUR + HALF, "bow-tie-green", Rarity::Common),
    after(27 * HOUR, "toaster", Rarity::Epic),
    after(28 * HOUR + HALF, "mittens-yellow", Rarity::Common),
    after(29 * HOUR, "desk-retro", Rarity::Rare),
    after(30 * HOUR + HALF, "headphones-gaming", Rarity::Rare),
    after(32 * HOUR + HALF, "bow-tie-yellow", Rarity::Common),
    after(34 * HOUR + HALF, "mittens-orange", Rarity::Common),
    after(35 * HOUR, "halo", Rarity::Epic),
    after(36 * HOUR + HALF, "headphones-marshall", Rarity::Epic),
    after(38 * HOUR + HALF, "headphones-max", Rarity::Epic),
    after(43 * HOUR, "desk-graphite", Rarity::Epic),
    after(45 * HOUR, "kitten", Rarity::Epic),
    after(50 * HOUR, "fire-storm", Rarity::Epic),
    after(55 * HOUR, "fire-blue", Rarity::Epic),
    after(65 * HOUR, "desk-backlit", Rarity::Epic),
    after(70 * HOUR, "crown", Rarity::Legendary),
    after(75 * HOUR, "fire-matrix", Rarity::Legendary),
    after(80 * HOUR, "octopus", Rarity::Legendary),
    after(82 * HOUR + HALF, "octopus-blue", Rarity::Rare),
    after(84 * HOUR + HALF, "octopus-green", Rarity::Rare),
    after(86 * HOUR + HALF, "octopus-yellow", Rarity::Rare),
    after(88 * HOUR + HALF, "octopus-orange", Rarity::Rare),
    after(90 * HOUR, "airpods", Rarity::Legendary),
    after(90 * HOUR + HALF, "octopus-red", Rarity::Rare),
    after(92 * HOUR + HALF, "octopus-ghost", Rarity::Epic),
    after(100 * HOUR, "fire-ice", Rarity::Legendary),
];

const MINUTE: Duration = Duration::from_secs(60);
/// So many keys in a minute make it whole, half as many make half of it. More are worth nothing.
const FULL: u32 = 20;

/// The minute that is going on, from its first key.
#[derive(Default)]
struct Typing {
    began: Option<Duration>,
    keys: u32,
}

impl Typing {
    /// What a key is worth, in minutes.
    fn key(&mut self, now: Duration) -> f64 {
        if self.began.is_none_or(|began| now.saturating_sub(began) >= MINUTE) {
            *self = Typing { began: Some(now), keys: 0 };
        }
        if self.keys == FULL {
            return 0.;
        }
        self.keys += 1;
        1. / f64::from(FULL)
    }
}

/// progress.json: neither the keys nor their number.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Progress {
    /// Of typing, altogether.
    pub minutes: f64,
    /// What has been opened and shown, in that order.
    pub open: Vec<String>,
    /// Whoever knows the secret has everything.
    pub all: bool,
}

/// SHA-256 of the secret. The secret itself is written nowhere.
const SECRET: [u8; 32] = [
    0x33, 0x60, 0x5e, 0x10, 0x31, 0x77, 0x59, 0x99, 0x72, 0x6a, 0xfd, 0x6a, 0x84, 0xa8, 0xf0, 0x20, 0x4b, 0xe7, 0xbf, 0x6f, 0x39, 0xe9, 0xd3, 0x11, 0xb3, 0x3f, 0x37, 0x48, 0xf0,
    0xb9, 0x5e, 0x93,
];

fn is_hash_of(word: &str, hash: &[u8; 32]) -> bool {
    Sha256::digest(word.trim().as_bytes()).as_slice() == hash
}

/// What has been opened, and the file it is kept in. The app alone writes it, so it is read once.
pub struct ProgressStore {
    path: PathBuf,
    progress: Progress,
    typing: Typing,
    /// The file is behind.
    unsaved: bool,
    saved: Duration,
}

impl ProgressStore {
    pub fn open(path: PathBuf) -> ProgressStore {
        let read = match fs::read_to_string(&path) {
            Ok(text) => serde_json::from_str::<Progress>(&text).ok().filter(|progress| progress.minutes >= 0.),
            Err(e) if e.kind() == ErrorKind::NotFound => Some(Progress::default()),
            Err(_) => None,
        };
        let progress = read.unwrap_or_else(|| {
            // Put aside, not written over.
            let _ = fs::rename(&path, path.with_extension("broken.json"));
            Progress::default()
        });
        ProgressStore { path, progress, typing: Typing::default(), unsaved: false, saved: Duration::ZERO }
    }

    pub fn progress(&self) -> &Progress {
        &self.progress
    }

    /// What has been earned but not shown yet.
    pub fn due(&self) -> Option<&'static Prize> {
        if self.progress.all { None } else { self.next() }
    }

    fn next(&self) -> Option<&'static Prize> {
        PRIZES.iter().find(|prize| f64::from(prize.at) <= self.progress.minutes + 1e-6 && !self.progress.open.iter().any(|id| id == prize.id))
    }

    /// A key went down, one that was not held. `now` is any clock that only goes forward. Writes nothing.
    pub fn key(&mut self, now: Duration) {
        let worth = self.typing.key(now);
        self.progress.minutes += worth;
        self.unsaved |= worth > 0.;
    }

    /// Writes down the minutes, but no oftener than once a minute.
    pub fn save_at_times(&mut self, now: Duration) {
        if self.unsaved && now.saturating_sub(self.saved) >= MINUTE {
            self.saved = now;
            self.save();
        }
    }

    /// What cannot be written now is written the next time.
    fn save(&mut self) {
        // To a tenth: nobody needs more, and it says less.
        let progress = Progress { minutes: (self.progress.minutes * 10.).round() / 10., ..self.progress.clone() };
        let text = serde_json::to_string_pretty(&progress).expect("progress is plain data");
        self.unsaved = write_whole(&self.path, &format!("{text}\n")).is_err();
    }

    /// The user has seen it come. It counts even if the secret has been entered meanwhile.
    pub fn take(&mut self, id: &str) {
        if self.next().is_some_and(|prize| prize.id == id) {
            self.progress.open.push(id.to_owned());
            self.save();
        }
    }

    /// Opens everything, if this is the secret.
    pub fn enter(&mut self, secret: &str) -> bool {
        let right = is_hash_of(secret, &SECRET);
        if right {
            self.progress.all = true;
            self.save();
        }
        right
    }

    /// Back to what was earned.
    pub fn leave(&mut self) {
        self.progress.all = false;
        self.save();
    }
}

#[cfg(test)]
mod tests {
    use std::path::Path;

    use serde::de::DeserializeOwned;

    use super::*;
    use crate::{AccessoryId, Config, Style};

    struct Folder(PathBuf);

    impl Folder {
        fn new(name: &str) -> Folder {
            let path = std::env::temp_dir().join(format!("desktop-cat-progress-{}-{name}", std::process::id()));
            let _ = fs::remove_dir_all(&path);
            fs::create_dir_all(&path).unwrap();
            Folder(path)
        }

        fn file(&self) -> PathBuf {
            self.0.join("progress.json")
        }
    }

    impl Drop for Folder {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    /// A store that has typed for so many minutes.
    fn typed(path: &Path, minutes: f64) -> ProgressStore {
        let mut store = ProgressStore::open(path.to_owned());
        store.progress.minutes = minutes;
        store
    }

    /// The minutes that so many keys make, one every `gap` seconds.
    fn minutes(keys: u32, gap: f64) -> f64 {
        let mut typing = Typing::default();
        (0..keys).map(|i| typing.key(Duration::from_secs_f64(f64::from(i) * gap))).sum()
    }

    fn near(a: f64, b: f64) -> bool {
        (a - b).abs() < 1e-9
    }

    #[test]
    fn twenty_keys_make_a_minute_and_ten_half_of_it() {
        assert!(near(minutes(20, 2.), 1.));
        assert!(near(minutes(10, 2.), 0.5));
        assert!(near(minutes(40, 1.), 1.));
        // The next one begins with the first key after it.
        assert!(near(minutes(21, 3.), 1.05));
    }

    #[test]
    fn more_keys_do_not_make_more_minutes() {
        // A hundred a second for ten minutes.
        assert!(near(minutes(60_000, 0.01), 10.));
        // Whoever types slowly gets less, but not nothing.
        assert!(near(minutes(100, 30.), 5.));
    }

    fn read<T: DeserializeOwned>(name: &str) -> Option<T> {
        serde_json::from_value(name.into()).ok()
    }

    /// Whether the page can have such a prize: an accessory or one of its styles.
    fn known(id: &str) -> bool {
        let styled =
            || id.match_indices('-').any(|(i, _)| read::<AccessoryId>(&id[..i]).zip(read::<Style>(&id[i + 1..])).is_some_and(|(thing, style)| thing.styles().contains(&style)));
        read::<AccessoryId>(id).is_some() || styled()
    }

    #[test]
    fn the_ladder_goes_up_and_knows_what_it_gives() {
        for (i, prize) in PRIZES.iter().enumerate() {
            assert!(known(prize.id), "{}", prize.id);
            // Two never come at once.
            assert!(PRIZES[..i].iter().all(|before| before.at < prize.at && before.id != prize.id), "{}", prize.id);
        }
        assert!(!known("octopus-max") && !known("cat"));
    }

    #[test]
    fn a_style_comes_after_its_thing() {
        let config = Config::default();
        for rule in &config.accessories {
            let crate::Id::App(thing) = &rule.id else { panic!("the app's own list") };
            let id = rule.id.to_string();
            let at = |id: &str| PRIZES.iter().find(|prize| prize.id == id).map(|prize| prize.at);
            for style in thing.styles().iter().filter(|style| **style != Style::Mono) {
                let styled = format!("{id}-{}", serde_json::to_value(style).unwrap().as_str().unwrap());
                // The look that a season brings comes with it.
                if rule.styles.values().any(|own| *own == Some((*style).into())) {
                    assert_eq!(at(&styled), None, "{styled}");
                    continue;
                }
                assert!(at(&styled).expect(&styled) > at(&id).unwrap_or(0), "{styled}");
            }
            // What comes with a season is there from the start, but for the AirPods.
            if !rule.when.is_empty() && !["airpods", "crown"].contains(&id.as_str()) {
                assert_eq!(at(&id), None, "{id}");
            }
        }
    }

    #[test]
    fn a_prize_comes_when_its_minutes_are_there_and_once() {
        let folder = Folder::new("once");
        let mut store = typed(&folder.file(), 14.9);
        assert_eq!(store.due(), None);
        store.progress.minutes = 31.;
        assert_eq!(store.due().unwrap().id, "bow");
        // Not in the order of the page.
        store.take("sprout");
        assert_eq!(store.due().unwrap().id, "bow");
        store.take("bow");
        store.take("bow");
        assert_eq!(store.due().unwrap().id, "sprout");
        store.take("sprout");
        assert_eq!(store.due(), None);
        assert_eq!(store.progress().open, ["bow", "sprout"]);
        assert_eq!(ProgressStore::open(folder.file()).progress(), store.progress());
    }

    // Three hundred keys, a twentieth each: the sum must not fall short of a whole.
    #[test]
    fn a_quarter_of_an_hour_of_typing_opens_the_first() {
        let folder = Folder::new("first");
        let mut store = ProgressStore::open(folder.file());
        for i in 0..15 * 20 {
            assert_eq!(store.due(), None);
            store.key(Duration::from_secs(i * 3));
        }
        assert_eq!(store.due().unwrap().id, "bow");
    }

    #[test]
    fn minutes_are_written_once_a_minute() {
        let folder = Folder::new("times");
        let mut store = ProgressStore::open(folder.file());
        store.save_at_times(Duration::from_secs(100));
        assert!(!folder.file().exists());
        for second in 100..150 {
            store.key(Duration::from_secs(second));
            store.save_at_times(Duration::from_secs(second));
        }
        // The first of them at once, the rest later.
        assert!(near(ProgressStore::open(folder.file()).progress().minutes, 0.1));
        store.save_at_times(Duration::from_secs(160));
        assert!(near(ProgressStore::open(folder.file()).progress().minutes, 1.));
    }

    #[test]
    fn a_broken_file_is_put_aside() {
        let folder = Folder::new("broken");
        for text in ["{", r#"{ "minutes": -5 }"#, r#"{ "minutes": "many" }"#] {
            fs::write(folder.file(), text).unwrap();
            assert_eq!(ProgressStore::open(folder.file()).progress(), &Progress::default());
            assert_eq!(fs::read_to_string(folder.0.join("progress.broken.json")).unwrap(), text);
            assert!(!folder.file().exists());
        }
    }

    #[test]
    fn only_the_secret_opens_everything() {
        let folder = Folder::new("secret");
        let mut store = typed(&folder.file(), 20.);
        for word in ["", "octopus", "0"] {
            assert!(!store.enter(word));
        }
        assert!(!store.progress().all);
        // The way it is compared; what the word is nobody can read here.
        let abc = [
            0xba, 0x78, 0x16, 0xbf, 0x8f, 0x01, 0xcf, 0xea, 0x41, 0x41, 0x40, 0xde, 0x5d, 0xae, 0x22, 0x23, 0xb0, 0x03, 0x61, 0xa3, 0x96, 0x17, 0x7a, 0x9c, 0xb4, 0x10, 0xff, 0x61,
            0xf2, 0x00, 0x15, 0xad,
        ];
        assert!(is_hash_of(" abc\n", &abc) && !is_hash_of("abd", &abc));
        // Then nothing more has to be earned, until it is left.
        store.progress.all = true;
        assert_eq!(store.due(), None);
        store.leave();
        assert_eq!(store.due().unwrap().id, "bow");
        // Entered while a box was being opened: what was in it stays.
        store.progress.all = true;
        store.take("bow");
        store.leave();
        assert_eq!(store.progress().open, ["bow"]);
        assert_eq!(store.due(), None);
        assert!(!ProgressStore::open(folder.file()).progress().all);
    }
}
