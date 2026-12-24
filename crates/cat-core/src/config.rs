use serde::{Deserialize, Serialize};

use crate::Event;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Color {
    #[default]
    System,
    Black,
    White,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Part {
    Ears,
    Top,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum AccessoryId {
    Airpods,
    Headphones,
    SantaHat,
    None,
    Crown,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum HeadphoneStyle {
    Max,
    Mono,
}

/// The first of the list is on top: the page puts them on (`src/rules.ts`).
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct AccessoryRule {
    pub id: AccessoryId,
    pub parts: Vec<Part>,
    pub when: Vec<Event>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub style: Option<HeadphoneStyle>,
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
    pub audio: AudioConfig,
    pub accessories: Vec<AccessoryRule>,
}

impl Default for Config {
    fn default() -> Self {
        use AccessoryId::{Airpods, Crown, Headphones, SantaHat};
        use Part::{Ears, Top};
        let rule = |id, parts: &[Part], when, style| AccessoryRule { id, parts: parts.to_vec(), when: vec![when], style };
        Config {
            color: Color::System,
            click_through: false,
            autostart: true,
            audio: AudioConfig::default(),
            accessories: vec![
                rule(Airpods, &[Ears], Event::AirpodsConnected, None),
                rule(Headphones, &[Ears, Top], Event::AudioPlaying, Some(HeadphoneStyle::Max)),
                rule(SantaHat, &[Top], Event::NewYear, None),
                rule(AccessoryId::None, &[Ears, Top], Event::Always, None),
                rule(Crown, &[Top], Event::Always, None),
            ],
        }
    }
}

impl AccessoryId {
    /// As it is written in the file.
    fn name(self) -> &'static str {
        match self {
            AccessoryId::Airpods => "airpods",
            AccessoryId::Headphones => "headphones",
            AccessoryId::SantaHat => "santa-hat",
            AccessoryId::None => "none",
            AccessoryId::Crown => "crown",
        }
    }
}

impl Config {
    pub fn parse(text: &str) -> Result<Config, String> {
        let config: Config = serde_json::from_str(text).map_err(|e| e.to_string())?;
        config.check()?;
        Ok(config)
    }

    pub fn check(&self) -> Result<(), String> {
        for (i, rule) in self.accessories.iter().enumerate() {
            if self.accessories[..i].iter().any(|other| other.id == rule.id) {
                return Err(format!("«{}» в списке дважды", rule.id.name()));
            }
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

    const APPROVED: &str = r#"{
        "color": "system",
        "clickThrough": false,
        "autostart": true,
        "audio": { "ignore": [] },
        "accessories": [
            { "id": "airpods",    "parts": ["ears"],        "when": ["airpods-connected"] },
            { "id": "headphones", "parts": ["ears", "top"], "when": ["audio-playing"], "style": "max" },
            { "id": "santa-hat",  "parts": ["top"],         "when": ["new-year"] },
            { "id": "none",       "parts": ["ears", "top"], "when": ["always"] },
            { "id": "crown",      "parts": ["top"],         "when": ["always"] }
        ]
    }"#;

    fn error(from: &str, to: &str) -> String {
        assert!(APPROVED.contains(from));
        Config::parse(&APPROVED.replacen(from, to, 1)).unwrap_err()
    }

    #[test]
    fn the_default_is_the_approved_list() {
        assert_eq!(Config::parse(APPROVED).unwrap(), Config::default());
    }

    #[test]
    fn what_is_written_reads_back() {
        assert_eq!(Config::parse(&Config::default().to_text()).unwrap(), Config::default());
    }

    #[test]
    fn a_short_file_is_filled_with_the_defaults() {
        assert_eq!(Config::parse(r#"{ "color": "white" }"#).unwrap(), Config { color: Color::White, ..Config::default() });
    }

    #[test]
    fn a_bad_file_says_what_is_wrong() {
        assert!(error("new-year", "birthday").contains("birthday"));
        assert!(error("clickThrough", "clickTrough").contains("clickTrough"));
        assert!(error(r#""id": "crown""#, r#""id": "airpods""#).contains("airpods"));
        assert!(error(r#""id": "none""#, r#""id": "crown""#).contains("crown"));
        assert!(error(r#"{ "id": "none",       "parts": ["ears", "top"], "when": ["always"] },"#, "").contains("none"));
        assert!(error(r#""parts": ["ears", "top"], "when": ["always"]"#, r#""parts": ["ears", "top"], "when": []"#).contains("none"));
        assert!(!Config::parse("").unwrap_err().is_empty());
    }
}
