use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};

use crate::ids::name;
use crate::{Can, DrawnId, Event, Id, Language, Look, OwnId, OwnThing, ThingId, TriggerId, factory, is_simple, say};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Color {
    #[default]
    System,
    Black,
    White,
    Ginger,
    Calico,
    Siamese,
    Ragdoll,
    Chinchilla,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Size {
    Small,
    #[default]
    Normal,
    Large,
}

impl Size {
    /// Points in a cell of the cat's drawing.
    pub fn cell(self) -> f64 {
        match self {
            Size::Small => 3.,
            Size::Normal => 4.,
            Size::Large => 6.,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Part {
    Ears,
    Top,
    Face,
    Paws,
    Neck,
    /// What typing fast does to it.
    Fire,
    /// Its keyboard.
    Desk,
    /// Beside the keyboard.
    Side,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum AccessoryId {
    Airpods,
    /// A neon sign of the network over its head.
    Wifi,
    Headphones,
    SantaHat,
    GraduationCap,
    Pumpkin,
    Mittens,
    Ushanka,
    Antlers,
    BunnyEars,
    Bow,
    Sprout,
    Halo,
    Kitten,
    Mouse,
    Parrot,
    Octopus,
    Cactus,
    Sushi,
    Toaster,
    Wreath,
    StrawHat,
    MapleLeaf,
    Scarf,
    BowTie,
    Bell,
    /// With the glasses for the cinema.
    Popcorn,
    Mask,
    /// It burns, or snow falls on it, or it turns to ice.
    FireRed,
    FireBlue,
    FireSnow,
    FireIce,
    FireStorm,
    FireMatrix,
    FireFireworks,
    FireDisco,
    DeskContrast,
    DeskRetro,
    DeskGraphite,
    DeskBlue,
    DeskMint,
    DeskBacklit,
    /// A USB stick.
    Usb,
    None,
    Crown,
}

/// How a thing looks, if there is a choice. Without one it looks as it did at first.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Style {
    Mono,
    Max,
    Marshall,
    Retro,
    Gaming,
    BlackWhite,
    Red,
    Pink,
    Orange,
    Yellow,
    Green,
    Blue,
    Ghost,
}

/// The first of the list is on top: the page puts them on (`src/rules.ts`).
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct AccessoryRule {
    pub id: ThingId,
    pub parts: Vec<Part>,
    pub when: Vec<TriggerId>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub style: Option<Look>,
    /// How it looks while one of its conditions holds, if not as usual; without a style, as it did at first.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub styles: BTreeMap<TriggerId, Option<Look>>,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct AudioConfig {
    /// Bundle ids of apps whose sound is not music.
    pub ignore: Vec<String>,
}

/// What is worn and the cat's colour, under a name.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Outfit {
    pub name: String,
    pub color: Color,
    pub accessories: Vec<AccessoryRule>,
}

/// As in edit.ts.
const MOST_OUTFITS: usize = 12;
const NAME_LENGTH: usize = 40;

/// A setting that is no more: whatever is there is read and not written again.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Deserialize)]
#[serde(from = "serde::de::IgnoredAny")]
pub struct Gone;

impl From<serde::de::IgnoredAny> for Gone {
    fn from(_: serde::de::IgnoredAny) -> Self {
        Gone
    }
}

/// config.json. What a file leaves out is as by default.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase", deny_unknown_fields)]
pub struct Config {
    pub language: Language,
    pub color: Color,
    pub click_through: bool,
    /// Start with the system.
    pub autostart: bool,
    /// The cat holds what was copied.
    pub clipboard: bool,
    pub size: Size,
    /// Those who are shown the screen do not see the cat.
    pub hidden: bool,
    /// Until 0.7.1 the cat purred aloud, and this turned the sound off. Older files still have it.
    #[serde(skip_serializing)]
    pub purr: Gone,
    pub audio: AudioConfig,
    pub accessories: Vec<AccessoryRule>,
    pub outfits: Vec<Outfit>,
    /// The user's own triggers that are switched off.
    #[serde(skip_serializing_if = "BTreeSet::is_empty")]
    pub triggers_off: BTreeSet<OwnId>,
    /// Claude Code may draw things and write triggers.
    pub mcp: bool,
}

/// The approved list, the same one that the site shows.
const ACCESSORIES: &str = include_str!("../../../src/accessories.json");

fn accessories() -> Vec<AccessoryRule> {
    serde_json::from_str(ACCESSORIES).expect("the list is read by a test")
}

impl AccessoryId {
    /// Was it there before 0.3.0? Then a file that has no line for it is meant so.
    fn is_old(self) -> bool {
        use AccessoryId::*;
        matches!(self, Airpods | Headphones | SantaHat | None | Crown)
    }
}

impl Default for Config {
    fn default() -> Self {
        Config {
            language: Language::System,
            color: Color::System,
            click_through: false,
            autostart: true,
            clipboard: true,
            size: Size::Normal,
            hidden: false,
            purr: Gone,
            audio: AudioConfig::default(),
            accessories: accessories(),
            outfits: Vec::new(),
            triggers_off: BTreeSet::new(),
            mcp: false,
        }
    }
}

impl AccessoryId {
    /// The looks to choose from.
    pub(crate) fn styles(self) -> &'static [Style] {
        use Style::*;
        match self {
            AccessoryId::Headphones => &[Mono, Max, Marshall, Retro, Gaming, Red, Pink, Blue],
            AccessoryId::Mittens => &[Red, Pink, Orange, Yellow, Green, Blue],
            AccessoryId::Octopus => &[Red, Orange, Yellow, Green, Blue, Ghost],
            AccessoryId::Scarf => &[BlackWhite],
            AccessoryId::BowTie => &[BlackWhite, Pink, Yellow, Green, Blue],
            _ => &[],
        }
    }
}

/// What triggers can tell the app's own things.
pub fn app_things() -> BTreeMap<String, Can> {
    let can = |rule: AccessoryRule| {
        // Those that can be changed have the usual look, too, as their files do.
        if let Some(first) = DrawnId::try_from(rule.id.to_string()).ok().as_ref().and_then(factory) {
            return Some((rule.id.to_string(), first.can()));
        }
        let Id::App(id) = rule.id else { return None };
        let looks = match id {
            AccessoryId::Wifi => ["on", "off", "back"].map(str::to_owned).into(),
            _ => id.styles().iter().map(name).collect(),
        };
        (id != AccessoryId::None).then(|| (name(id), Can { looks, ..Can::default() }))
    };
    accessories().into_iter().filter_map(can).collect()
}

impl Config {
    pub fn parse(text: &str) -> Result<Config, String> {
        let mut config: Config = serde_json::from_str(text).map_err(|e| e.to_string())?;
        config.check()?;
        for list in config.outfits.iter_mut().map(|outfit| &mut outfit.accessories).chain([&mut config.accessories]) {
            add_new(list);
        }
        Ok(config)
    }

    pub fn check(&self) -> Result<(), String> {
        check_list(&self.accessories)?;
        if self.outfits.len() > MOST_OUTFITS {
            return Err(say!(too_many_outfits(MOST_OUTFITS)));
        }
        for (i, outfit) in self.outfits.iter().enumerate() {
            let name = &outfit.name;
            if name.trim().is_empty() || name.trim() != name || name.chars().count() > NAME_LENGTH {
                return Err(say!(bad_outfit_name(name, NAME_LENGTH)));
            }
            if self.outfits[..i].iter().any(|other| other.name == *name) {
                return Err(say!(outfit_twice(name)));
            }
            check_list(&outfit.accessories).map_err(|error| say!(in_outfit(name, &error)))?;
        }
        Ok(())
    }

    /// A line for each of the user's own things, on top of all the others and without triggers, with the parts it has now. A thing
    /// of the app's that the user has changed keeps its line.
    pub fn fit(&mut self, things: &BTreeMap<DrawnId, OwnThing>) {
        for list in self.outfits.iter_mut().map(|outfit| &mut outfit.accessories).chain([&mut self.accessories]) {
            for (id, thing) in things {
                let id = id.thing();
                if let Some(rule) = list.iter_mut().find(|rule| rule.id == id) {
                    rule.parts.clone_from(&thing.parts);
                } else if matches!(id, Id::Own(_)) {
                    list.insert(0, AccessoryRule { id, parts: thing.parts.clone(), when: Vec::new(), style: None, styles: BTreeMap::new() });
                }
            }
        }
    }

    /// A thing that has come with its triggers: a new one, so it is on top.
    pub fn add(&mut self, rule: AccessoryRule) {
        self.accessories.retain(|other| other.id != rule.id);
        self.accessories.insert(0, rule);
    }

    /// A thing of the app's is worn again as it was at first. Its line stays where it is.
    pub fn reset(&mut self, id: &ThingId) {
        let Some(first) = accessories().into_iter().find(|rule| rule.id == *id) else { return };
        for rule in self.outfits.iter_mut().flat_map(|outfit| &mut outfit.accessories).filter(|rule| rule.id == *id) {
            rule.parts.clone_from(&first.parts);
        }
        if let Some(rule) = self.accessories.iter_mut().find(|rule| rule.id == *id) {
            *rule = first;
        }
    }

    /// The thing is gone, and its lines with it.
    pub fn forget(&mut self, id: &OwnId) {
        for list in self.outfits.iter_mut().map(|outfit| &mut outfit.accessories).chain([&mut self.accessories]) {
            list.retain(|rule| !matches!(&rule.id, Id::Own(own) if own == id));
        }
    }

    /// Is something worn for one of these triggers?
    pub fn waits_for(&self, triggers: &BTreeSet<TriggerId>) -> bool {
        self.accessories.iter().flat_map(|rule| &rule.when).any(|id| triggers.contains(id))
    }

    /// Is this what is worn now?
    pub fn wears(&self, outfit: &Outfit) -> bool {
        self.color == outfit.color && self.accessories == outfit.accessories
    }

    /// The file's text.
    pub fn to_text(&self) -> String {
        let mut text = serde_json::to_string_pretty(self).expect("settings are plain data");
        text.push('\n');
        text
    }
}

/// Older files do not know the new things. Whoever wants one never leaves it without conditions.
fn add_new(list: &mut Vec<AccessoryRule>) {
    let default = accessories();
    if list.iter().all(|rule| rule.id != AccessoryId::FireFireworks) {
        put_chosen_first(list, &default);
    }
    for (i, new) in default.iter().enumerate().filter(|(_, rule)| !matches!(&rule.id, Id::App(id) if id.is_old())) {
        let at = |id: &ThingId| list.iter().position(|rule| rule.id == *id);
        if let Some(none) = at(&Id::App(AccessoryId::None))
            && at(&new.id).is_none()
        {
            // Beside those that it is beside in the approved list.
            let before = default[..i].iter().rev().find_map(|rule| at(&rule.id)).map(|at| at + 1);
            let after = || default[i..].iter().find_map(|rule| at(&rule.id));
            list.insert(before.or_else(after).map_or(none, |at| at.min(none)), new.clone());
        }
    }
}

/// Before 0.7.1 the holidays and music lay over what the user had chosen. Now their own things are on top, then the app's, and at
/// the end those that come by themselves, unless they are worn always. Only once: from then on the order is the user's.
fn put_chosen_first(list: &mut [AccessoryRule], default: &[AccessoryRule]) {
    let end = |list: &[AccessoryRule]| list.iter().position(|rule| rule.id == AccessoryId::None).unwrap_or(0);
    let (none, snow) = (end(list), list.iter().position(|rule| rule.id == AccessoryId::FireSnow));
    // The red fire was there by itself, and in winter it is to snow. Whoever has chosen it has it over the snow.
    let red_chosen = snow > list.iter().position(|rule| rule.id == AccessoryId::FireRed);
    list[..none].sort_by_key(|rule| match &rule.id {
        Id::Own(_) => 0,
        id if !default[..end(default)].iter().any(|first| first.id == *id && !first.when.is_empty()) => 1,
        id if has(rule, Event::Always) && (*id != AccessoryId::FireRed || red_chosen) => 1,
        _ => 2,
    });
}

fn has(rule: &AccessoryRule, event: Event) -> bool {
    rule.when.iter().any(|id| *id == event)
}

fn check_list(list: &[AccessoryRule]) -> Result<(), String> {
    for (i, rule) in list.iter().enumerate() {
        if list[..i].iter().any(|other| other.id == rule.id) {
            return Err(say!(rule_twice(&rule.id)));
        }
        // What looks a thing with a file has is in there, and that may change.
        let Id::App(id) = &rule.id else { continue };
        if is_simple(&rule.id.to_string()) {
            continue;
        }
        if let Some(look) = rule.styles.values().chain([&rule.style]).flatten().find(|look| !id.styles().iter().any(|style| Look::from(*style) == **look)) {
            return Err(say!(rule_without_look(&rule.id, look)));
        }
    }
    if let Some(rule) = list.iter().find(|rule| rule.styles.contains_key(&TriggerId::from(Event::Always))) {
        return Err(say!(look_for_always(&rule.id)));
    }
    match list.iter().find(|rule| rule.id == AccessoryId::None) {
        Some(none) if none.when.len() == 1 && has(none, Event::Always) => Ok(()),
        Some(_) => Err(say!(NONE_IS_ALWAYS).to_owned()),
        None => Err(say!(NO_NONE).to_owned()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The whole file as it is written at first.
    fn approved() -> String {
        format!(
            r#"{{ "language": "system", "color": "system", "clickThrough": false, "autostart": true, "clipboard": true, "size": "normal", "hidden": false, "audio": {{ "ignore": [] }}, "accessories": {ACCESSORIES}, "outfits": [] }}"#
        )
    }

    fn error(from: &str, to: &str) -> String {
        assert!(approved().contains(from));
        Config::parse(&approved().replacen(from, to, 1)).unwrap_err()
    }

    #[test]
    fn the_default_is_the_approved_list() {
        assert_eq!(Config::parse(&approved()).unwrap(), Config::default());
        let on = |event: Event| Config::default().accessories.into_iter().filter(|rule| has(rule, event)).map(|rule| rule.id).collect::<Vec<_>>();
        use AccessoryId::*;
        assert_eq!(on(Event::NewYear), [SantaHat, Mittens]);
        assert_eq!(on(Event::Winter), [Mittens, FireSnow, Scarf]);
        assert_eq!([Event::Spring, Event::Summer, Event::Autumn].map(on), [[Wreath], [StrawHat], [MapleLeaf]]);
        assert_eq!([Event::Offline, Event::Drive].map(on), [[Wifi], [Usb]]);
        assert_eq!(on(Event::Always), [FireRed, None, Crown]);
        assert!(on(Event::Focus).is_empty());
        let mittens = Config::default().accessories.into_iter().find(|rule| rule.id == Mittens).unwrap();
        assert_eq!((mittens.style, mittens.styles), (Option::None, BTreeMap::from([(Event::NewYear.into(), Some(Style::Red.into()))])));
    }

    #[test]
    fn a_new_thing_of_one_s_own_is_on_top_and_not_worn_by_itself() {
        let own: DrawnId = "my-lamp".to_owned().try_into().unwrap();
        let thing =
            |parts: &str| OwnThing::parse(&format!(r#"{{ "format": 1, "name": "x", "parts": {parts}, "colors": {{}}, "looks": [{{ "id": "usual", "name": "x" }}] }}"#)).unwrap();
        let mut config = Config::default();
        config.outfits = vec![Outfit { name: "x".to_owned(), color: config.color, accessories: config.accessories.clone() }];
        let before = config.clone();
        config.fit(&BTreeMap::from([(own.clone(), thing(r#"["top"]"#))]));
        assert!(config.wears(&config.outfits[0]));
        let at = config.accessories.iter().position(|rule| rule.id == own.thing()).unwrap();
        assert!(at == 0 && config.accessories[at].when.is_empty());
        // The parts are those of the file.
        config.fit(&BTreeMap::from([(own.clone(), thing(r#"["neck"]"#))]));
        assert_eq!(config.accessories[at].parts, [Part::Neck]);
        config.check().unwrap();
        config.forget(&own.own().unwrap());
        assert_eq!(config, before);
    }

    #[test]
    fn a_thing_of_the_app_s_can_be_changed_and_is_as_it_was_again() {
        let scarf: DrawnId = "scarf".to_owned().try_into().unwrap();
        let mut config = Config::default();
        config.accessories.swap(0, 5);
        config.outfits = vec![Outfit { name: "x".to_owned(), color: config.color, accessories: config.accessories.clone() }];
        let before = config.clone();
        let mut changed = factory(&scarf).unwrap().clone();
        changed.parts = vec![Part::Neck, Part::Face];
        config.fit(&BTreeMap::from([(scarf.clone(), changed)]));
        let at = config.accessories.iter().position(|rule| rule.id == AccessoryId::Scarf).unwrap();
        assert!([&config.accessories, &config.outfits[0].accessories].iter().all(|list| list[at].parts.len() == 2 && list.len() == before.accessories.len()));
        config.accessories[at].when = vec![Event::Always.into()];
        config.accessories[at].style = Some(Look::try_from("dots".to_owned()).unwrap());
        config.check().unwrap();
        config.reset(&scarf.thing());
        assert_eq!(config, before);
    }

    #[test]
    fn what_is_written_reads_back() {
        assert_eq!(Config::parse(&Config::default().to_text()).unwrap(), Config::default());
    }

    #[test]
    fn a_short_file_is_filled_with_the_defaults() {
        assert_eq!(Config::parse(r#"{ "color": "white" }"#).unwrap(), Config { color: Color::White, ..Config::default() });
        assert_eq!(Config::parse(r#"{ "color": "chinchilla" }"#).unwrap().color, Color::Chinchilla);
    }

    #[test]
    fn it_is_of_the_usual_size_and_seen_by_all_until_told_otherwise() {
        let config = Config::parse("{}").unwrap();
        assert_eq!((config.size, config.size.cell(), config.hidden), (Size::Normal, 4., false));
        let config = Config::parse(r#"{ "size": "large", "hidden": true }"#).unwrap();
        assert_eq!((config.size.cell(), config.hidden), (6., true));
        assert_eq!(Config::parse(r#"{ "size": "small" }"#).unwrap().size.cell(), 3.);
    }

    #[test]
    fn an_older_file_gets_the_new_things_and_keeps_the_rest() {
        // Git may end the lines of the list as Windows does.
        let new = approved().replace('\r', "");
        let (from, to) = (new.find(r#"{ "id": "graduation-cap""#).unwrap(), new.find(r#"{ "id": "none""#).unwrap());
        let old = format!("{}{}", &new[..from], &new[to..]);
        assert_eq!(Config::parse(&old).unwrap(), Config::default());
        // The crown was there: whoever took its line out does not get it back on the head.
        let bare = Config::parse(&old.replacen(
            r#",
  { "id": "crown", "parts": ["top"], "when": ["always"] }"#,
            "",
            1,
        ))
        .unwrap();
        assert!(bare.accessories.iter().all(|rule| rule.id != AccessoryId::Crown));
        // Those taken off stay off.
        let off = Config::parse(&approved().replacen(r#"["new-year", "winter"]"#, "[]", 1)).unwrap();
        assert!(off.accessories.iter().any(|rule| rule.id == AccessoryId::Mittens && rule.when.is_empty()));
    }

    /// Whoever has chosen a hat gets it whatever day it is; before 0.7.1 the holidays took it off.
    #[test]
    fn in_an_older_file_what_was_chosen_comes_up_once() {
        let rule = |id: &str, when: &[&str]| -> AccessoryRule {
            serde_json::from_value(serde_json::json!({ "id": id, "parts": if id.starts_with("fire") { ["fire"] } else { ["top"] }, "when": when })).unwrap()
        };
        let list = [
            rule("wifi", &["offline"]),
            rule("santa-hat", &["new-year"]),
            rule("ushanka", &["always"]),
            rule("fire-red", &["always"]),
            rule("fire-snow", &["winter"]),
            rule("my-lamp", &["always"]),
            rule("none", &["always"]),
            rule("crown", &[]),
        ];
        let read = |list: Vec<AccessoryRule>| Config::parse(&Config { accessories: list, ..Config::default() }.to_text()).unwrap().accessories;
        let ids = |list: &[AccessoryRule]| list.iter().map(|rule| rule.id.to_string()).collect::<Vec<_>>();
        let new = read(list.into());
        let old = |id: &String| ["wifi", "santa-hat", "ushanka", "fire-red", "fire-snow", "my-lamp", "none", "crown"].contains(&id.as_str());
        assert_eq!(ids(&new).into_iter().filter(old).collect::<Vec<_>>(), ["my-lamp", "ushanka", "fire-red", "wifi", "santa-hat", "fire-snow", "none", "crown"]);
        let mut own = new;
        own.rotate_right(1);
        own.swap(3, 9);
        assert_eq!(read(own.clone()), own);
    }

    /// What the user had chosen themselves in 0.4.1 stays on in winter, and the red fire, which nobody chose, makes way for snow.
    #[test]
    fn in_an_older_file_the_seasons_do_not_take_off_what_was_chosen() {
        let rule = |id, part, when: &[Event]| AccessoryRule {
            id: ThingId::App(id),
            parts: vec![part],
            when: when.iter().map(|event| (*event).into()).collect(),
            style: None,
            styles: BTreeMap::new(),
        };
        let (winter, always) = ([Event::Winter], [Event::Always]);
        let list = vec![
            rule(AccessoryId::Scarf, Part::Neck, &winter),
            rule(AccessoryId::BowTie, Part::Neck, &always),
            rule(AccessoryId::FireSnow, Part::Fire, &winter),
            rule(AccessoryId::FireRed, Part::Fire, &always),
            rule(AccessoryId::None, Part::Top, &always),
        ];
        let read = |list: &Vec<AccessoryRule>| Config::parse(&Config { accessories: list.clone(), ..Config::default() }.to_text()).unwrap().accessories;
        let at = |list: &[AccessoryRule], id| list.iter().position(|rule| rule.id == id).unwrap();
        let new = read(&list);
        assert!(at(&new, AccessoryId::BowTie) < at(&new, AccessoryId::Scarf));
        assert!(at(&new, AccessoryId::Usb) < at(&new, AccessoryId::None));
        assert!(at(&new, AccessoryId::FireSnow) < at(&new, AccessoryId::FireRed));
        assert!(at(&new, AccessoryId::FireDisco) < at(&new, AccessoryId::FireSnow));
        // Only once: from then on the order is the user's.
        let mut own = new;
        let scarf = own.remove(at(&own, AccessoryId::Scarf));
        own.insert(0, scarf);
        assert_eq!(read(&own), own);
    }

    #[test]
    fn an_outfit_is_a_list_like_any_other() {
        let new = Config::default();
        let old: Vec<AccessoryRule> = new.accessories.iter().filter(|rule| rule.id != AccessoryId::Mask).cloned().collect();
        let with = |name: &str, accessories: Vec<AccessoryRule>| Config { outfits: vec![Outfit { name: name.to_owned(), color: Color::Ginger, accessories }], ..Config::default() };
        // The new things are added there, too.
        let read = Config::parse(&with("Work", old).to_text()).unwrap();
        assert_eq!(read.outfits[0].accessories.len(), new.accessories.len());
        assert_eq!(Config::parse(&read.to_text()).unwrap(), read);
        assert!(!read.wears(&read.outfits[0]));
        assert!(Config { color: Color::Ginger, ..with("Work", new.accessories.clone()) }.wears(&with("Work", new.accessories.clone()).outfits[0]));
        let bare = new.accessories.iter().filter(|rule| rule.id != AccessoryId::None).cloned().collect();
        let error = with("Work", bare).check().unwrap_err();
        assert!(error.contains("Work") && error.contains("none"), "{error}");
        for name in ["", " ", " a", &"я".repeat(41)] {
            assert!(with(name, new.accessories.clone()).check().is_err());
        }
        let mut many = with("0", new.accessories.clone());
        for n in 1..12 {
            many.outfits.push(Outfit { name: n.to_string(), ..many.outfits[0].clone() });
        }
        assert!(many.check().is_ok());
        many.outfits.push(Outfit { name: "12".to_owned(), ..many.outfits[0].clone() });
        assert!(many.check().is_err());
        many.outfits.truncate(2);
        many.outfits[1].name = "0".to_owned();
        assert!(many.check().unwrap_err().contains("twice"));
    }

    #[test]
    fn a_file_from_the_time_when_it_purred_aloud_is_read() {
        let old = Config::parse(r#"{ "purr": false, "color": "white" }"#).unwrap();
        assert_eq!(old.color, Color::White);
        assert!(!old.to_text().contains("purr"));
    }

    #[test]
    fn a_bad_file_says_what_is_wrong() {
        assert!(error("new-year", "birthday").contains("birthday"));
        assert!(error("clickThrough", "clickTrough").contains("clickTrough"));
        assert!(error(r#""id": "crown""#, r#""id": "airpods""#).contains("airpods"));
        assert!(error(r#""id": "none""#, r#""id": "crown""#).contains("crown"));
        assert!(error(r#"{ "id": "none", "parts": ["ears", "top", "face", "paws", "neck", "fire", "desk", "side"], "when": ["always"] },"#, "").contains("none"));
        assert!(error(r#""fire", "desk", "side"], "when": ["always"]"#, r#""fire", "desk", "side"], "when": []"#).contains("none"));
        assert!(!Config::parse("").unwrap_err().is_empty());
    }

    #[test]
    fn a_thing_has_only_its_own_looks() {
        let scarf = r#""parts": ["neck"], "when": ["winter"] }"#;
        let styled = |style: &str| approved().replacen(scarf, &format!(r#""parts": ["neck"], "when": ["winter"], "style": "{style}" }}"#), 1);
        let config = Config::parse(&styled("black-white")).unwrap();
        assert!(config.accessories.iter().any(|rule| rule.id == AccessoryId::Scarf && rule.style == Some(Style::BlackWhite.into())));
        // One that the user has added is in the thing's file, and the file may be gone.
        assert!(Config::parse(&styled("dots")).is_ok());
        assert!(error(r#""style": "mono""#, r#""style": "ghost""#).contains("headphones"));
        // As it was before 0.3.0.
        assert!(Config::parse(&approved().replacen(r#""style": "mono""#, r#""style": "max""#, 1)).is_ok());
        // The same for a look of its own on some days, and it may be the first one again.
        let mittens = r#"{ "new-year": "red" }"#;
        assert!(error(mittens, r#"{ "new-year": "max" }"#).contains("max"));
        assert!(error(mittens, r#"{ "always": "red" }"#).contains("style"));
        assert!(error(mittens, r#"{ "birthday": "red" }"#).contains("birthday"));
        let plain = Config::parse(&approved().replacen(mittens, r#"{ "new-year": null }"#, 1)).unwrap();
        assert_eq!(Config::parse(&plain.to_text()).unwrap(), plain);
        assert!(plain.accessories.iter().any(|rule| rule.styles.get(&Event::NewYear.into()) == Some(&None)));
    }

    #[test]
    fn things_and_triggers_of_one_s_own_are_taken_by_their_names() {
        let line = |line: &str| Config::parse(&approved().replacen("[\n", &format!("[\n  {line},\n"), 1));
        let own = line(r#"{ "id": "my-lamp", "parts": ["top"], "when": ["my-spotify", "winter"], "style": "off", "styles": { "my-spotify": "on" } }"#).unwrap();
        assert_eq!(own.accessories[0].id.to_string(), "my-lamp");
        assert_eq!(Config::parse(&own.to_text()).unwrap(), own);
        for bad in [r#"{ "id": "lamp", "parts": [], "when": [] }"#, r#"{ "id": "my-../x", "parts": [], "when": [] }"#, r#"{ "id": "my-a", "parts": [], "when": ["spotify"] }"#] {
            assert!(line(bad).is_err(), "{bad}");
        }
        assert!(line(r#"{ "id": "usb", "parts": ["side"], "when": [], "style": "my-look" }"#).is_err());
    }
}
