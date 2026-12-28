use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};

use crate::ids::name;
use crate::{AudioApp, Can, Event, Id, Look, Media, OwnId, OwnThing, Playback, ThingId, TriggerId};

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

/// config.json. What a file leaves out is as by default.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase", deny_unknown_fields)]
pub struct Config {
    pub color: Color,
    pub click_through: bool,
    /// Start with the system.
    pub autostart: bool,
    /// The cat holds what was copied.
    pub clipboard: bool,
    pub size: Size,
    /// Those who are shown the screen do not see the cat.
    pub hidden: bool,
    /// It purrs aloud when it is petted.
    pub purr: bool,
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
            color: Color::System,
            click_through: false,
            autostart: true,
            clipboard: true,
            size: Size::Normal,
            hidden: false,
            purr: true,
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
            return Err(format!("наборов больше {MOST_OUTFITS}"));
        }
        for (i, outfit) in self.outfits.iter().enumerate() {
            let name = &outfit.name;
            if name.trim().is_empty() || name.trim() != name || name.chars().count() > NAME_LENGTH {
                return Err(format!("имя набора «{name}» не подходит: нужно от 1 до {NAME_LENGTH} знаков, без пробелов по краям"));
            }
            if self.outfits[..i].iter().any(|other| other.name == *name) {
                return Err(format!("набор «{name}» записан дважды"));
            }
            check_list(&outfit.accessories).map_err(|error| format!("в наборе «{name}»: {error}"))?;
        }
        Ok(())
    }

    /// A line for each of the user's own things, right above "none" and without triggers, with the parts it has now.
    pub fn fit(&mut self, things: &BTreeMap<OwnId, OwnThing>) {
        for list in self.outfits.iter_mut().map(|outfit| &mut outfit.accessories).chain([&mut self.accessories]) {
            for (id, thing) in things {
                if let Some(rule) = list.iter_mut().find(|rule| matches!(&rule.id, Id::Own(own) if own == id)) {
                    rule.parts.clone_from(&thing.parts);
                } else {
                    let at = list.iter().position(|rule| rule.id == AccessoryId::None).unwrap_or(list.len());
                    list.insert(at, AccessoryRule { id: Id::Own(id.clone()), parts: thing.parts.clone(), when: Vec::new(), style: None, styles: BTreeMap::new() });
                }
            }
        }
    }

    /// Only one thing can be on a part of the body always: when one that is worn always takes a part that it did not have
    /// `before`, whatever was there gives way. True if anything has.
    pub fn give_way(&mut self, before: &BTreeMap<OwnId, OwnThing>, now: &BTreeMap<OwnId, OwnThing>) -> bool {
        let always = TriggerId::from(Event::Always);
        let mut changed = false;
        for (id, thing) in now {
            let new: Vec<Part> = before.get(id).map(|old| thing.parts.iter().filter(|part| !old.parts.contains(part)).copied().collect()).unwrap_or_default();
            for list in self.outfits.iter_mut().map(|outfit| &mut outfit.accessories).chain([&mut self.accessories]) {
                let own = Id::Own(id.clone());
                if new.is_empty() || !list.iter().any(|rule| rule.id == own && rule.when.contains(&always)) {
                    continue;
                }
                for rule in list.iter_mut().filter(|rule| rule.id != own && rule.id != AccessoryId::None && rule.parts.iter().any(|part| new.contains(part))) {
                    let had = rule.when.len();
                    rule.when.retain(|when| *when != always);
                    changed |= rule.when.len() < had;
                }
            }
        }
        changed
    }

    /// A thing that has come with its triggers. Under what was there before.
    pub fn add(&mut self, rule: AccessoryRule) {
        self.accessories.retain(|other| other.id != rule.id);
        let at = self.accessories.iter().position(|rule| rule.id == AccessoryId::None).unwrap_or(self.accessories.len());
        self.accessories.insert(at, rule);
    }

    /// The thing is gone, and its lines with it.
    pub fn forget(&mut self, id: &OwnId) {
        for list in self.outfits.iter_mut().map(|outfit| &mut outfit.accessories).chain([&mut self.accessories]) {
            list.retain(|rule| !matches!(&rule.id, Id::Own(own) if own == id));
        }
    }

    /// Is this what is worn now?
    pub fn wears(&self, outfit: &Outfit) -> bool {
        self.color == outfit.color && self.accessories == outfit.accessories
    }

    /// May the cat be heard? Not over music, and not where somebody listens to the microphone. Over what is paused, yes.
    pub fn may_purr(&self, media: Media, apps: &[AudioApp]) -> bool {
        self.purr && media.playback != Playback::Playing && !apps.iter().any(|app| app.input)
    }

    /// The file's text.
    pub fn to_text(&self) -> String {
        let mut text = serde_json::to_string_pretty(self).expect("settings are plain data");
        text.push('\n');
        text
    }
}

const SEASONS: [Event; 4] = [Event::Spring, Event::Summer, Event::Autumn, Event::Winter];

/// Older files do not know the new things. Whoever wants one never leaves it without conditions.
fn add_new(list: &mut Vec<AccessoryRule>) {
    // Before 0.5.0 the clothes of a season lay over what the user had chosen.
    if list.iter().all(|rule| rule.id != AccessoryId::Wreath) {
        let end = list.iter().position(|rule| rule.id == AccessoryId::None).unwrap_or(0);
        for at in 1..end {
            // The red fire was there by itself, and in winter it is to snow.
            if !has(&list[at], Event::Always) || list[at].id == AccessoryId::FireRed {
                continue;
            }
            let seasonal = |rule: &AccessoryRule| {
                !rule.when.is_empty() && rule.when.iter().all(|event| SEASONS.iter().any(|season| event == season)) && rule.parts.iter().any(|part| list[at].parts.contains(part))
            };
            if let Some(to) = list[..at].iter().position(seasonal) {
                list[to..=at].rotate_right(1);
            }
        }
    }
    for new in accessories().into_iter().filter(|rule| !matches!(&rule.id, Id::App(id) if id.is_old())) {
        if let Some(none) = list.iter().position(|rule| rule.id == AccessoryId::None)
            && list.iter().all(|rule| rule.id != new.id)
        {
            // The sign is over whatever is on the head, or it would never be seen.
            let hat = list[..none].iter().position(|rule| new.id == AccessoryId::Wifi && rule.parts.contains(&Part::Top));
            list.insert(hat.unwrap_or(none), new);
        }
    }
}

fn has(rule: &AccessoryRule, event: Event) -> bool {
    rule.when.iter().any(|id| *id == event)
}

fn check_list(list: &[AccessoryRule]) -> Result<(), String> {
    for (i, rule) in list.iter().enumerate() {
        if list[..i].iter().any(|other| other.id == rule.id) {
            return Err(format!("«{}» в списке дважды", rule.id));
        }
        // What looks an own thing has is in its file, and that may change.
        let Id::App(id) = &rule.id else { continue };
        if let Some(look) = rule.styles.values().chain([&rule.style]).flatten().find(|look| !id.styles().iter().any(|style| Look::from(*style) == **look)) {
            return Err(format!("у «{}» нет вида «{look}»", rule.id));
        }
    }
    if let Some(rule) = list.iter().find(|rule| rule.styles.contains_key(&TriggerId::from(Event::Always))) {
        return Err(format!("у «{}» вид на «always» пишется в «style»", rule.id));
    }
    match list.iter().find(|rule| rule.id == AccessoryId::None) {
        Some(none) if none.when.len() == 1 && has(none, Event::Always) => Ok(()),
        Some(_) => Err("у «none» может быть только условие «always»".to_owned()),
        None => Err("в списке нет «none»".to_owned()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The whole file as it is written at first.
    fn approved() -> String {
        format!(
            r#"{{ "color": "system", "clickThrough": false, "autostart": true, "clipboard": true, "size": "normal", "hidden": false, "purr": true, "audio": {{ "ignore": [] }}, "accessories": {ACCESSORIES}, "outfits": [] }}"#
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
        assert_eq!([Event::Spring, Event::Summer, Event::Autumn, Event::Focus].map(on), [[Wreath], [StrawHat], [MapleLeaf], [Mask]]);
        assert_eq!([Event::Offline, Event::Drive].map(on), [[Wifi], [Usb]]);
        assert_eq!(on(Event::Always), [FireRed, None, Crown]);
        let mittens = Config::default().accessories.into_iter().find(|rule| rule.id == Mittens).unwrap();
        assert_eq!((mittens.style, mittens.styles), (Option::None, BTreeMap::from([(Event::NewYear.into(), Some(Style::Red.into()))])));
    }

    #[test]
    fn a_thing_of_one_s_own_gets_a_line_that_changes_nothing() {
        let own: OwnId = "my-lamp".to_owned().try_into().unwrap();
        let thing =
            |parts: &str| OwnThing::parse(&format!(r#"{{ "format": 1, "name": "x", "parts": {parts}, "colors": {{}}, "looks": [{{ "id": "usual", "name": "x" }}] }}"#)).unwrap();
        let mut config = Config::default();
        config.outfits = vec![Outfit { name: "x".to_owned(), color: config.color, accessories: config.accessories.clone() }];
        let before = config.clone();
        config.fit(&BTreeMap::from([(own.clone(), thing(r#"["top"]"#))]));
        assert!(config.wears(&config.outfits[0]));
        let at = config.accessories.iter().position(|rule| rule.id == Id::Own(own.clone())).unwrap();
        assert!(config.accessories[at + 1].id == AccessoryId::None && config.accessories[at].when.is_empty());
        // The parts are those of the file.
        config.fit(&BTreeMap::from([(own.clone(), thing(r#"["neck"]"#))]));
        assert_eq!(config.accessories[at].parts, [Part::Neck]);
        config.check().unwrap();
        config.forget(&own);
        assert_eq!(config, before);
    }

    #[test]
    fn a_part_has_one_thing_for_always_when_a_thing_grows() {
        let things = |scarf: &str| -> BTreeMap<OwnId, OwnThing> {
            [("my-hat", r#"["top"]"#), ("my-scarf", scarf)]
                .map(|(id, parts)| {
                    let text = format!(r#"{{ "format": 1, "name": "x", "parts": {parts}, "colors": {{}}, "looks": [{{ "id": "usual", "name": "x" }}] }}"#);
                    (id.to_owned().try_into().unwrap(), OwnThing::parse(&text).unwrap())
                })
                .into()
        };
        let (always, winter) = (TriggerId::from(Event::Always), TriggerId::from(Event::Winter));
        let (small, large) = (things(r#"["neck"]"#), things(r#"["neck", "top"]"#));
        let mut config = Config::default();
        config.fit(&small);
        for rule in config.accessories.iter_mut().filter(|rule| matches!(rule.id, Id::Own(_))) {
            rule.when = vec![winter.clone(), always.clone()];
        }
        config.outfits = vec![Outfit { name: "x".to_owned(), color: config.color, accessories: config.accessories.clone() }];
        let when = |list: &[AccessoryRule], id: &str| list.iter().find(|rule| rule.id.to_string() == id).unwrap().when.clone();
        let before = config.clone();
        // Nothing new, or less than there was.
        assert!(!config.give_way(&small, &small) && !config.give_way(&large, &small) && !config.give_way(&BTreeMap::new(), &large));
        assert_eq!(config, before);
        config.fit(&large);
        assert!(config.give_way(&small, &large));
        for list in [&config.accessories, &config.outfits[0].accessories] {
            assert_eq!(when(list, "my-hat"), [winter.clone()]);
            assert_eq!(when(list, "my-scarf"), [winter.clone(), always.clone()]);
            // The crown lies under "none" and is on the head, too; "none" itself and the fire stay.
            assert!(when(list, "crown").is_empty());
            assert_eq!((when(list, "none"), when(list, "fire-red")), (vec![always.clone()], vec![always.clone()]));
        }
        // One that is not worn always takes nothing from anybody.
        let mut idle = before;
        idle.accessories.iter_mut().filter(|rule| rule.id.to_string() == "my-scarf").for_each(|rule| rule.when.clear());
        idle.outfits.clear();
        idle.fit(&large);
        assert!(!idle.give_way(&small, &large));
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

    #[test]
    fn in_an_older_file_the_sign_of_the_network_lies_over_the_hats() {
        let rule = |id, part| AccessoryRule { id: ThingId::App(id), parts: vec![part], when: vec![Event::Always.into()], style: None, styles: BTreeMap::new() };
        let list = vec![rule(AccessoryId::BowTie, Part::Neck), rule(AccessoryId::Crown, Part::Top), rule(AccessoryId::None, Part::Top)];
        let new = Config::parse(&Config { accessories: list, ..Config::default() }.to_text()).unwrap().accessories;
        assert_eq!(new[..3].iter().map(|rule| rule.id.clone()).collect::<Vec<_>>(), [AccessoryId::BowTie, AccessoryId::Wifi, AccessoryId::Crown]);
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
        let read = Config::parse(&with("Работа", old).to_text()).unwrap();
        assert_eq!(read.outfits[0].accessories.len(), new.accessories.len());
        assert_eq!(Config::parse(&read.to_text()).unwrap(), read);
        assert!(!read.wears(&read.outfits[0]));
        assert!(Config { color: Color::Ginger, ..with("Работа", new.accessories.clone()) }.wears(&with("Работа", new.accessories.clone()).outfits[0]));
        let bare = new.accessories.iter().filter(|rule| rule.id != AccessoryId::None).cloned().collect();
        let error = with("Работа", bare).check().unwrap_err();
        assert!(error.contains("Работа") && error.contains("none"), "{error}");
        for name in ["", " ", " a", &"ы".repeat(41)] {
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
        assert!(many.check().unwrap_err().contains("дважды"));
    }

    #[test]
    fn it_purrs_only_where_nobody_minds() {
        let app = |input| AudioApp { bundle_id: "a".to_owned(), pid: 1, output: true, input };
        let media = |playback| Media { playback, ..Media::default() };
        let config = Config::default();
        assert!(config.may_purr(media(Playback::None), &[app(false)]));
        assert!(config.may_purr(media(Playback::Paused), &[]));
        assert!(!config.may_purr(media(Playback::Playing), &[app(false)]));
        assert!(!config.may_purr(media(Playback::None), &[app(false), app(true)]));
        assert!(!Config { purr: false, ..config }.may_purr(media(Playback::None), &[]));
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
        assert!(Config::parse(&styled("max")).unwrap_err().contains("scarf"));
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
