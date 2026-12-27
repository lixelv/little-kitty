use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::Event;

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
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum AccessoryId {
    Airpods,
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
    pub id: AccessoryId,
    pub parts: Vec<Part>,
    pub when: Vec<Event>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub style: Option<Style>,
    /// How it looks while one of its conditions holds, if not as usual; without a style, as it did at first.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub styles: BTreeMap<Event, Option<Style>>,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct AudioConfig {
    /// Bundle ids of apps whose sound is not music.
    pub ignore: Vec<String>,
}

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
    pub audio: AudioConfig,
    pub accessories: Vec<AccessoryRule>,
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
            audio: AudioConfig::default(),
            accessories: accessories(),
        }
    }
}

/// As it is written in the file.
fn name(what: impl Serialize) -> String {
    serde_json::to_value(what).ok().and_then(|name| name.as_str().map(str::to_owned)).unwrap_or_default()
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

impl Config {
    pub fn parse(text: &str) -> Result<Config, String> {
        let mut config: Config = serde_json::from_str(text).map_err(|e| e.to_string())?;
        config.check()?;
        // Older files do not know the new things. Whoever wants one never leaves it without conditions.
        for new in accessories().into_iter().filter(|rule| !rule.id.is_old()) {
            if let Some(none) = config.accessories.iter().position(|rule| rule.id == AccessoryId::None)
                && config.accessories.iter().all(|rule| rule.id != new.id)
            {
                config.accessories.insert(none, new);
            }
        }
        Ok(config)
    }

    pub fn check(&self) -> Result<(), String> {
        for (i, rule) in self.accessories.iter().enumerate() {
            if self.accessories[..i].iter().any(|other| other.id == rule.id) {
                return Err(format!("«{}» в списке дважды", name(rule.id)));
            }
            if let Some(style) = rule.styles.values().chain([&rule.style]).flatten().find(|style| !rule.id.styles().contains(style)) {
                return Err(format!("у «{}» нет вида «{}»", name(rule.id), name(style)));
            }
        }
        if let Some(rule) = self.accessories.iter().find(|rule| rule.styles.contains_key(&Event::Always)) {
            return Err(format!("у «{}» вид на «always» пишется в «style»", name(rule.id)));
        }
        match self.accessories.iter().find(|rule| rule.id == AccessoryId::None) {
            Some(none) if none.when == [Event::Always] => Ok(()),
            Some(_) => Err("у «none» может быть только условие «always»".to_owned()),
            None => Err("в списке нет «none»".to_owned()),
        }
    }

    /// The file's text.
    pub fn to_text(&self) -> String {
        let mut text = serde_json::to_string_pretty(self).expect("settings are plain data");
        text.push('\n');
        text
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The whole file as it is written at first.
    fn approved() -> String {
        format!(r#"{{ "color": "system", "clickThrough": false, "autostart": true, "clipboard": true, "size": "normal", "hidden": false, "audio": {{ "ignore": [] }}, "accessories": {ACCESSORIES} }}"#)
    }

    fn error(from: &str, to: &str) -> String {
        assert!(approved().contains(from));
        Config::parse(&approved().replacen(from, to, 1)).unwrap_err()
    }

    #[test]
    fn the_default_is_the_approved_list() {
        assert_eq!(Config::parse(&approved()).unwrap(), Config::default());
        let on = |event: Event| Config::default().accessories.into_iter().filter(|rule| rule.when.contains(&event)).map(|rule| rule.id).collect::<Vec<_>>();
        use AccessoryId::*;
        assert_eq!(on(Event::NewYear), [SantaHat, Mittens]);
        assert_eq!(on(Event::Winter), [Mittens, FireSnow, Scarf]);
        assert_eq!([Event::Spring, Event::Summer, Event::Autumn, Event::Focus].map(on), [[Wreath], [StrawHat], [MapleLeaf], [Mask]]);
        assert_eq!(on(Event::Always), [FireRed, None, Crown]);
        let mittens = Config::default().accessories.into_iter().find(|rule| rule.id == Mittens).unwrap();
        assert_eq!((mittens.style, mittens.styles), (Option::None, BTreeMap::from([(Event::NewYear, Some(Style::Red))])));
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
    fn a_bad_file_says_what_is_wrong() {
        assert!(error("new-year", "birthday").contains("birthday"));
        assert!(error("clickThrough", "clickTrough").contains("clickTrough"));
        assert!(error(r#""id": "crown""#, r#""id": "airpods""#).contains("airpods"));
        assert!(error(r#""id": "none""#, r#""id": "crown""#).contains("crown"));
        assert!(error(r#"{ "id": "none", "parts": ["ears", "top", "face", "paws", "neck", "fire"], "when": ["always"] },"#, "").contains("none"));
        assert!(error(r#""neck", "fire"], "when": ["always"]"#, r#""neck", "fire"], "when": []"#).contains("none"));
        assert!(!Config::parse("").unwrap_err().is_empty());
    }

    #[test]
    fn a_thing_has_only_its_own_looks() {
        let scarf = r#""parts": ["neck"], "when": ["winter"] }"#;
        let styled = |style: &str| approved().replacen(scarf, &format!(r#""parts": ["neck"], "when": ["winter"], "style": "{style}" }}"#), 1);
        let config = Config::parse(&styled("black-white")).unwrap();
        assert!(config.accessories.iter().any(|rule| rule.id == AccessoryId::Scarf && rule.style == Some(Style::BlackWhite)));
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
        assert!(plain.accessories.iter().any(|rule| rule.styles.get(&Event::NewYear) == Some(&None)));
    }
}
