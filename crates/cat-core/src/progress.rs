//! Typing opens new things: minutes of it are counted, never what was pressed.
use std::fs;
use std::io::ErrorKind;
use std::path::PathBuf;
use std::time::Duration;

use serde::{Deserialize, Serialize};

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

/// What is not here is open from the start: all that comes with a season, with music or with AirPods, and the red fire.
/// Things come on the hour and styles on the half hour, so that two prizes never come at once. It ends after 28 hours.
pub const PRIZES: &[Prize] = &[
    after(15, "bow", Rarity::Common),
    after(30, "sprout", Rarity::Common),
    after(HOUR, "bow-tie", Rarity::Common),
    after(90, "bell", Rarity::Common),
    after(2 * HOUR, "cactus", Rarity::Common),
    after(2 * HOUR + HALF, "scarf-black-white", Rarity::Common),
    after(3 * HOUR, "desk-contrast", Rarity::Common),
    after(3 * HOUR + HALF, "headphones-red", Rarity::Common),
    after(4 * HOUR, "mouse", Rarity::Rare),
    after(4 * HOUR + HALF, "bow-tie-black-white", Rarity::Common),
    after(5 * HOUR, "sushi", Rarity::Rare),
    after(5 * HOUR + HALF, "mittens-blue", Rarity::Common),
    after(6 * HOUR, "bunny-ears", Rarity::Rare),
    after(6 * HOUR + HALF, "headphones-blue", Rarity::Common),
    after(7 * HOUR, "desk-blue", Rarity::Common),
    after(7 * HOUR + HALF, "bow-tie-blue", Rarity::Common),
    after(8 * HOUR, "antlers", Rarity::Rare),
    after(8 * HOUR + HALF, "mittens-pink", Rarity::Common),
    after(9 * HOUR, "ushanka", Rarity::Rare),
    after(9 * HOUR + HALF, "headphones-pink", Rarity::Common),
    after(10 * HOUR, "desk-mint", Rarity::Rare),
    after(10 * HOUR + HALF, "bow-tie-pink", Rarity::Common),
    after(11 * HOUR, "parrot", Rarity::Epic),
    after(11 * HOUR + HALF, "mittens-green", Rarity::Common),
    after(12 * HOUR, "toaster", Rarity::Epic),
    after(12 * HOUR + HALF, "headphones-retro", Rarity::Rare),
    after(13 * HOUR, "desk-retro", Rarity::Rare),
    after(13 * HOUR + HALF, "bow-tie-green", Rarity::Common),
    after(14 * HOUR, "halo", Rarity::Epic),
    after(14 * HOUR + HALF, "mittens-yellow", Rarity::Common),
    after(15 * HOUR, "desk-graphite", Rarity::Epic),
    after(15 * HOUR + HALF, "headphones-gaming", Rarity::Rare),
    after(16 * HOUR, "kitten", Rarity::Epic),
    after(16 * HOUR + HALF, "bow-tie-yellow", Rarity::Common),
    after(17 * HOUR, "fire-storm", Rarity::Epic),
    after(17 * HOUR + HALF, "mittens-orange", Rarity::Common),
    after(18 * HOUR, "fire-blue", Rarity::Epic),
    after(18 * HOUR + HALF, "headphones-marshall", Rarity::Epic),
    after(19 * HOUR, "desk-backlit", Rarity::Epic),
    after(19 * HOUR + HALF, "headphones-max", Rarity::Epic),
    after(20 * HOUR, "crown", Rarity::Legendary),
    after(21 * HOUR, "fire-matrix", Rarity::Legendary),
    after(22 * HOUR, "octopus", Rarity::Legendary),
    after(22 * HOUR + HALF, "octopus-blue", Rarity::Rare),
    after(23 * HOUR + HALF, "octopus-green", Rarity::Rare),
    after(24 * HOUR, "fire-disco", Rarity::Legendary),
    after(24 * HOUR + HALF, "octopus-yellow", Rarity::Rare),
    after(25 * HOUR + HALF, "octopus-orange", Rarity::Rare),
    after(26 * HOUR, "fire-fireworks", Rarity::Legendary),
    after(26 * HOUR + HALF, "octopus-red", Rarity::Rare),
    after(27 * HOUR + HALF, "octopus-ghost", Rarity::Epic),
    after(28 * HOUR, "fire-ice", Rarity::Legendary),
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
    /// The user would rather have everything at once.
    pub all: bool,
}

impl Progress {
    /// Is it open? What is no prize was so from the start.
    pub fn has(&self, id: &str) -> bool {
        self.all || self.open.iter().any(|open| open == id) || PRIZES.iter().all(|prize| prize.id != id)
    }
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
        let mut store = ProgressStore { path, progress, typing: Typing::default(), unsaved: false, saved: Duration::ZERO };
        // A new version may give things sooner: one box tells of them, not ten in a row.
        store.unsaved = store.open_quietly();
        store
    }

    pub fn progress(&self) -> &Progress {
        &self.progress
    }

    /// What has been earned but not shown yet.
    pub fn due(&self) -> Option<&'static Prize> {
        if self.progress.all { None } else { self.next() }
    }

    fn next(&self) -> Option<&'static Prize> {
        self.earned().next()
    }

    /// All that is earned and not open yet.
    fn earned(&self) -> impl Iterator<Item = &'static Prize> {
        PRIZES.iter().filter(|prize| f64::from(prize.at) <= self.progress.minutes + 1e-6 && !self.progress.open.iter().any(|id| id == prize.id))
    }

    /// Opens what is earned without a box, all but the last thing. Whether there was anything.
    fn open_quietly(&mut self) -> bool {
        let earned: Vec<_> = self.earned().map(|prize| prize.id.to_owned()).collect();
        let quiet = earned.len().saturating_sub(1);
        self.progress.open.extend(earned.into_iter().take(quiet));
        quiet > 0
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

    /// The user has seen it come. It counts even if everything has been opened meanwhile.
    pub fn take(&mut self, id: &str) {
        if self.next().is_some_and(|prize| prize.id == id) {
            self.progress.open.push(id.to_owned());
            self.save();
        }
    }

    /// Opens everything at once, for good.
    pub fn open_all(&mut self) {
        self.progress.all = true;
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
            // What comes by itself, with a season or with AirPods, is there from the start.
            if !rule.when.is_empty() && id != "crown" {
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
    fn everything_can_be_opened_at_once_for_good() {
        let folder = Folder::new("all");
        let mut store = typed(&folder.file(), 20.);
        // A box is on its way.
        assert_eq!(store.due().unwrap().id, "bow");
        store.open_all();
        store.take("bow");
        assert_eq!(store.progress().open, ["bow"]);
        // Minutes go on, but no box comes any more.
        store.progress.minutes = 60.;
        assert_eq!(store.due(), None);
        assert!(ProgressStore::open(folder.file()).progress().all);
    }

    #[test]
    fn a_shorter_ladder_brings_one_box_and_takes_nothing() {
        let folder = Folder::new("shorter");
        // As 0.6.2 left it after ten hours; the AirPods were a prize then.
        fs::write(folder.file(), r#"{ "minutes": 600, "open": ["bow", "octopus", "airpods"], "all": false }"#).unwrap();
        let mut store = ProgressStore::open(folder.file());
        assert_eq!(store.due().unwrap().id, "desk-mint");
        let open = &store.progress().open;
        assert_eq!(open[..3], ["bow", "octopus", "airpods"]);
        assert!(open.iter().any(|id| id == "ushanka") && !open.iter().any(|id| id == "parrot"));
        store.take("desk-mint");
        assert_eq!(store.due(), None);
    }

    #[test]
    fn what_is_no_prize_is_open() {
        let mut progress = Progress { open: vec!["bow".to_owned()], ..Progress::default() };
        assert_eq!(["bow", "scarf", "crown", "my-lamp"].map(|id| progress.has(id)), [true, true, false, true]);
        progress.all = true;
        assert!(progress.has("crown"));
    }
}
