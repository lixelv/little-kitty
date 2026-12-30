//! The examples on the site (`landing/src/docs/examples`) work in the app exactly as they are written there.
use std::collections::BTreeMap;
use std::fs;
use std::path::PathBuf;

use cat_core::{Apps, Battery, Clock, Facts, Media, Medium, Order, OwnThing, Playback, RunningApp, Script};

fn examples(ending: &str) -> BTreeMap<String, String> {
    let folder = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../landing/src/docs/examples");
    let files = fs::read_dir(folder).unwrap().map(|entry| entry.unwrap().path()).filter(|path| path.extension().is_some_and(|other| other == ending));
    files.map(|path| (path.file_stem().unwrap().to_str().unwrap().to_owned(), fs::read_to_string(&path).unwrap())).collect()
}

/// Monday, midday.
fn at(uptime: f64) -> Clock {
    Clock { year: 2026, month: 12, day: 28, hour: 12, minute: 0, second: 0, weekday: 1, uptime }
}

struct Run(Script);
impl Run {
    fn new(name: &str, facts: &Facts) -> Run {
        Run(Script::load(&examples("lua")[name], facts, &at(0.)).unwrap())
    }
    fn see(&mut self, facts: &Facts, clock: Clock) -> bool {
        self.0.see(facts, &clock).unwrap()
    }
}

#[test]
fn every_thing_is_taken_and_does_what_its_trigger_says() {
    let things: BTreeMap<String, OwnThing> =
        examples("json").iter().map(|(name, text)| (name.clone(), OwnThing::parse(text).unwrap_or_else(|error| panic!("{name}: {error}")))).collect();
    assert_eq!(things.keys().collect::<Vec<_>>(), ["balloon", "bandana", "battery", "cap", "desk", "lamp", "mug", "party"]);
    assert!(things["battery"].can().fills);
    let lamp = things["lamp"].can();
    assert!(lamp.looks.contains("off") && lamp.plays.contains("blink"));
}

#[test]
fn every_trigger_loads_and_runs() {
    // Whether a day is lucky nobody knows before.
    let on: Vec<String> =
        examples("lua").into_keys().filter(|name| name != "lucky" && name != "coffee").filter(|name| Run::new(name, &Facts::default()).see(&Facts::default(), at(1.))).collect();
    assert_eq!(on, ["blink", "hello", "lamp"]);
}

#[test]
fn the_coffee_has_two_triggers_of_its_own() {
    let (quiet, music) = (Facts::default(), Facts { media: Media { playback: Playback::Playing, ..Media::default() }, ..Facts::default() });
    let mut coffee = Script::load_private(&examples("lua")["coffee"], "my-mug", &quiet, &at(0.)).unwrap();
    let on = [(&quiet, 8), (&quiet, 10), (&music, 10), (&quiet, 5)].map(|(facts, hour)| coffee.see(facts, &Clock { hour, ..at(1.) }).unwrap());
    assert_eq!(on, [true, false, true, false]);
    assert!(Script::load(&examples("lua")["coffee"], &quiet, &at(0.)).is_err());
}

#[test]
fn they_go_on_when_the_page_says_so() {
    let quiet = Facts::default();
    let front = |id: &str| Facts { apps: Apps { front: Some(id.to_owned()), ..Apps::default() }, ..Facts::default() };
    let mut coding = Run::new("coding", &quiet);
    assert!(coding.see(&front("com.microsoft.VSCode"), at(1.)) && !coding.see(&front("com.apple.Safari"), at(2.)));

    let music = Facts { media: Media { playback: Playback::Playing, ..Media::default() }, ..Facts::default() };
    let mut late = Run::new("late", &quiet);
    assert!(late.see(&music, Clock { hour: 23, ..at(1.) }) && !late.see(&music, at(2.)) && !late.see(&quiet, Clock { hour: 23, ..at(3.) }));

    let mut friday = Run::new("friday", &quiet);
    let on: Vec<bool> = [(4, 20), (5, 17), (5, 18), (6, 3), (7, 23), (1, 0)].map(|(weekday, hour)| friday.see(&quiet, Clock { weekday, hour, ..at(1.) })).into();
    assert_eq!(on, [false, false, true, true, true, false]);

    let mut editors = Run::new("editors", &quiet);
    assert!(editors.see(&front("dev.zed.Zed"), at(1.)) && !editors.see(&front("com.apple.Safari"), at(2.)) && !editors.see(&quiet, at(3.)));

    let mut app = Run::new("which-app", &quiet);
    app.see(&front("com.apple.Safari"), at(1.));
    assert_eq!(app.0.said().last().unwrap(), "com.apple.Safari");
}

#[test]
fn the_battery_fills_only_while_unplugged() {
    let with = |level, charging| Facts { battery: Some(Battery { level, charging }), ..Facts::default() };
    let mut battery = Run::new("battery", &Facts::default());
    assert!(!battery.see(&with(0.4, true), at(1.)) && battery.0.orders().is_empty());
    assert!(battery.see(&with(0.4, false), at(2.)));
    assert_eq!(battery.0.orders(), [Order::Fill { thing: "my-battery".to_owned(), share: 0.4 }]);
}

#[test]
fn the_lamp_goes_out_and_blinks_when_the_network_is_back() {
    let (online, offline) = (Facts::default(), Facts { online: false, ..Facts::default() });
    let look = |look: Option<&str>| Order::Look { thing: "my-lamp".to_owned(), look: look.map(str::to_owned) };
    let mut lamp = Run::new("lamp", &online);
    assert!(lamp.see(&offline, at(1.)));
    assert_eq!(lamp.0.orders(), [look(Some("off"))]);
    lamp.see(&online, at(2.));
    assert_eq!(lamp.0.orders(), [look(None)]);
    lamp.see(&online, at(3.));
    assert_eq!(lamp.0.orders(), [Order::Play { thing: "my-lamp".to_owned(), play: "blink".to_owned() }]);
    assert_eq!(Run::new("lamp", &offline).0.orders(), [look(Some("off"))]);
}

#[test]
fn it_greets_for_a_minute() {
    let locked = |locked| Facts { locked: Some(locked), ..Facts::default() };
    let mut back = Run::new("back", &locked(false));
    let on = [(true, 1.), (false, 2.), (false, 61.), (false, 63.)].map(|(is, uptime)| back.see(&locked(is), at(uptime)));
    assert_eq!(on, [false, true, true, false]);
}

#[test]
fn they_know_the_time() {
    let quiet = Facts::default();
    let mut lunch = Run::new("lunch", &quiet);
    let on = [(1, 12, 59), (1, 13, 0), (5, 13, 44), (5, 13, 45), (6, 13, 10)].map(|(weekday, hour, minute)| lunch.see(&quiet, Clock { weekday, hour, minute, ..at(1.) }));
    assert_eq!(on, [false, true, true, false, false]);
    let mut birthday = Run::new("birthday", &quiet);
    assert!(birthday.see(&quiet, Clock { month: 5, day: 14, ..at(1.) }) && !birthday.see(&quiet, Clock { month: 5, day: 15, ..at(2.) }));
    let mut rest = Run::new("break", &quiet);
    assert!(rest.see(&quiet, Clock { minute: 55, ..at(1.) }) && !rest.see(&quiet, Clock { minute: 54, ..at(2.) }));
    // Within a day it does not change its mind.
    let mut lucky = Run::new("lucky", &quiet);
    let first = lucky.see(&quiet, at(1.));
    assert!((2..50).all(|second| lucky.see(&quiet, at(f64::from(second))) == first));
}

#[test]
fn they_know_the_apps() {
    let quiet = Facts::default();
    let open = |id: &str| Facts { apps: Apps { running: vec![RunningApp { id: id.to_owned(), name: String::new() }], front: None }, ..Facts::default() };
    let mut meeting = Run::new("meeting", &quiet);
    assert!(meeting.see(&open("us.zoom.xos"), at(1.)) && meeting.see(&open("com.microsoft.teams2"), at(2.)) && !meeting.see(&open("com.apple.Safari"), at(3.)));
    let mut opened = Run::new("opened", &quiet);
    let on = [1., 5.9, 6.].map(|uptime| opened.see(&open("com.apple.Safari"), at(uptime)));
    assert_eq!((on, opened.0.said()), ([true, true, false], vec!["opened com.apple.Safari".to_owned()]));
}

#[test]
fn they_know_how_long_it_lasts() {
    let quiet = Facts::default();
    let plays = |playback, medium| Facts { media: Media { playback, medium, ..Media::default() }, ..Facts::default() };
    let music = plays(Playback::Playing, Medium::Sound);
    let mut long = Run::new("long-music", &quiet);
    let on = [(&music, 10.), (&music, 1809.), (&music, 1810.), (&quiet, 1811.), (&music, 1812.)].map(|(facts, uptime)| long.see(facts, at(uptime)));
    assert_eq!(on, [false, false, true, false, false]);
    let mut paused = Run::new("paused", &quiet);
    assert!(
        paused.see(&plays(Playback::Paused, Medium::Video), at(1.))
            && !paused.see(&plays(Playback::Playing, Medium::Video), at(2.))
            && !paused.see(&plays(Playback::Paused, Medium::Sound), at(3.))
    );
    let offline = Facts { online: false, ..Facts::default() };
    let mut minute = Run::new("offline-minute", &quiet);
    assert_eq!([(&offline, 1.), (&offline, 61.), (&quiet, 62.)].map(|(facts, uptime)| minute.see(facts, at(uptime))), [false, true, false]);
}

#[test]
fn they_know_the_computer() {
    let quiet = Facts::default();
    let with = |level, charging| Facts { battery: Some(Battery { level, charging }), ..Facts::default() };
    let mut low = Run::new("low-battery", &quiet);
    assert!(low.see(&with(0.2, false), at(1.)) && !low.see(&with(0.2, true), at(2.)) && !low.see(&with(0.21, false), at(3.)));
    let mut calm = Run::new("quiet", &quiet);
    assert!(calm.see(&Facts { focus: Some(true), ..Facts::default() }, at(1.)) && calm.see(&Facts { locked: Some(true), ..Facts::default() }, at(2.)) && !calm.see(&quiet, at(3.)));
    let stick = Facts { drive: true, ..Facts::default() };
    let mut fresh = Run::new("stick", &quiet);
    assert_eq!([1., 5.9, 6.].map(|uptime| fresh.see(&stick, at(uptime))), [true, true, false]);
}

#[test]
fn they_control_things() {
    let quiet = Facts::default();
    let mut blink = Run::new("blink", &quiet);
    let times: Vec<usize> = [1., 10., 11., 20.].iter().map(|uptime| (blink.see(&quiet, at(*uptime)), blink.0.orders().len()).1).collect();
    assert_eq!(times, [0, 1, 0, 1]);
    let mut evening = Run::new("evening", &quiet);
    let look = |look: Option<&str>| Order::Look { thing: "headphones".to_owned(), look: look.map(str::to_owned) };
    evening.see(&quiet, Clock { hour: 20, ..at(1.) });
    evening.see(&quiet, at(2.));
    assert_eq!(evening.0.orders(), [look(Some("pink")), look(None)]);
    let mut together = Run::new("together", &quiet);
    assert!(together.see(&Facts { worn: ["headphones".to_owned()].into(), ..Facts::default() }, at(1.)) && !together.see(&quiet, at(2.)));
    let mut log = Run::new("log", &quiet);
    log.see(&Facts { apps: Apps { front: Some("com.apple.Safari".to_owned()), ..Apps::default() }, ..Facts::default() }, at(1.));
    assert_eq!(log.0.said(), ["12:00 com.apple.Safari none sound"]);
}
