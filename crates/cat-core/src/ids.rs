//! What config.json calls things, their looks and triggers: the app's own by its lists, the user's by the name of their file.
use std::fmt;

use serde::de::value::{Error, StrDeserializer};
use serde::de::{DeserializeOwned, IntoDeserializer};
use serde::{Deserialize, Deserializer, Serialize, Serializer};

use crate::{Style, ThingId, is_simple, say};

/// Every id of the user's own begins so, and none of the app's.
pub const OWN: &str = "my-";
const LONGEST: usize = 60;

/// Lowercase Latin letters, digits and hyphens: it is a file's name on any system, and never a path.
fn is_plain(text: &str) -> bool {
    (1..=LONGEST).contains(&text.len()) && text.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
}

/// "my-lamp": the name of a file, without its ending.
#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(try_from = "String", into = "String")]
pub struct OwnId(String);

impl OwnId {
    pub fn as_str(&self) -> &str {
        &self.0
    }

    /// From a name in any language; one that is `taken` gets a number.
    pub fn from_name(name: &str, taken: impl Fn(&OwnId) -> bool) -> OwnId {
        let mut latin = String::new();
        for letter in name.to_lowercase().chars() {
            match letter {
                'a'..='z' | '0'..='9' => latin.push(letter),
                _ => match RUSSIAN.iter().find(|(from, _)| from.contains(letter)) {
                    Some((from, to)) => latin.push_str(to.split(' ').nth(from.chars().position(|c| c == letter).unwrap_or(0)).unwrap_or("")),
                    None if letter == 'ъ' || letter == 'ь' => {}
                    None if !latin.is_empty() && !latin.ends_with('-') => latin.push('-'),
                    None => {}
                },
            }
        }
        latin.truncate(LONGEST - 10);
        let latin = latin.trim_matches('-');
        let latin = if latin.is_empty() { "new" } else { latin };
        let numbered = |n: u32| OwnId(if n == 1 { format!("{OWN}{latin}") } else { format!("{OWN}{latin}-{n}") });
        (1..).map(numbered).find(|id| !taken(id)).expect("numbers do not end")
    }
}

/// Letters and what each becomes, one after another.
const RUSSIAN: [(&str, &str); 2] = [("абвгдеёзийклмнопрстуфхцыэі", "a b v g d e e z i y k l m n o p r s t u f h c y e i"), ("жчшщюяїє", "zh ch sh sch yu ya yi ye")];

impl TryFrom<String> for OwnId {
    type Error = String;
    fn try_from(text: String) -> Result<OwnId, String> {
        match text.strip_prefix(OWN) {
            Some(rest) if is_plain(rest) => Ok(OwnId(text)),
            _ => Err(say!(bad_id(&text, OWN, LONGEST))),
        }
    }
}

impl From<OwnId> for String {
    fn from(id: OwnId) -> String {
        id.0
    }
}

impl fmt::Display for OwnId {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

/// One of the app's list, or one of the user's own.
#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum Id<T> {
    App(T),
    Own(OwnId),
}

impl<T: DeserializeOwned> Id<T> {
    pub fn read(text: &str) -> Result<Id<T>, String> {
        if text.starts_with(OWN) {
            return OwnId::try_from(text.to_owned()).map(Id::Own);
        }
        let name: StrDeserializer<Error> = text.into_deserializer();
        T::deserialize(name).map(Id::App).map_err(|error| error.to_string())
    }
}

impl<'de, T: DeserializeOwned> Deserialize<'de> for Id<T> {
    fn deserialize<D: Deserializer<'de>>(from: D) -> Result<Id<T>, D::Error> {
        Id::read(&String::deserialize(from)?).map_err(serde::de::Error::custom)
    }
}

impl<T: Serialize> Serialize for Id<T> {
    fn serialize<S: Serializer>(&self, to: S) -> Result<S::Ok, S::Error> {
        match self {
            Id::App(id) => id.serialize(to),
            Id::Own(id) => id.serialize(to),
        }
    }
}

impl<T> From<T> for Id<T> {
    fn from(id: T) -> Id<T> {
        Id::App(id)
    }
}

impl<T: PartialEq> PartialEq<T> for Id<T> {
    fn eq(&self, other: &T) -> bool {
        matches!(self, Id::App(id) if id == other)
    }
}

impl<T: Serialize> fmt::Display for Id<T> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&name(self))
    }
}

/// What a file can draw: a thing of the user's own, or a simple one of the app's that the user has changed.
#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(try_from = "String", into = "String")]
pub struct DrawnId(String);

impl DrawnId {
    pub fn as_str(&self) -> &str {
        &self.0
    }

    /// Is it the user's own?
    pub fn own(&self) -> Option<OwnId> {
        OwnId::try_from(self.0.clone()).ok()
    }

    /// As the lists of things call it.
    pub fn thing(&self) -> ThingId {
        ThingId::read(&self.0).expect("it was checked when it was made")
    }
}

impl TryFrom<String> for DrawnId {
    type Error = String;
    fn try_from(text: String) -> Result<DrawnId, String> {
        if is_simple(&text) {
            return Ok(DrawnId(text));
        }
        if matches!(ThingId::read(&text), Ok(Id::App(_))) {
            return Err(say!(not_changeable(&text)));
        }
        OwnId::try_from(text).map(DrawnId::from)
    }
}

impl From<OwnId> for DrawnId {
    fn from(id: OwnId) -> DrawnId {
        DrawnId(id.0)
    }
}

impl From<DrawnId> for String {
    fn from(id: DrawnId) -> String {
        id.0
    }
}

impl fmt::Display for DrawnId {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

/// How a thing looks. What looks the user's own things have is known by their files.
#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(try_from = "String", into = "String")]
pub struct Look(String);

impl Look {
    pub fn as_str(&self) -> &str {
        &self.0
    }
}

impl TryFrom<String> for Look {
    type Error = String;
    fn try_from(text: String) -> Result<Look, String> {
        if is_plain(&text) { Ok(Look(text)) } else { Err(say!(bad_look(&text))) }
    }
}

impl From<Look> for String {
    fn from(look: Look) -> String {
        look.0
    }
}

impl From<Style> for Look {
    fn from(style: Style) -> Look {
        Look(name(style))
    }
}

impl fmt::Display for Look {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

/// As it is written in the file.
pub(crate) fn name(what: impl Serialize) -> String {
    serde_json::to_value(what).ok().and_then(|name| name.as_str().map(str::to_owned)).unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{Event, ThingId, TriggerId};

    fn own(text: &str) -> Result<OwnId, String> {
        OwnId::try_from(text.to_owned())
    }

    #[test]
    fn an_own_id_is_never_a_path() {
        for good in ["my-lamp", "my-2", "my-a-b"] {
            assert_eq!(own(good).unwrap().as_str(), good);
        }
        for bad in ["my-", "lamp", "my-../x", "my-a/b", "my-a\\b", "my-Lamp", "my-лампа", "my-a.lua", "my-a b", &format!("my-{}", "a".repeat(61))] {
            assert!(own(bad).is_err(), "{bad}");
        }
    }

    #[test]
    fn a_name_becomes_an_id_that_nobody_has() {
        let id = |name: &str| OwnId::from_name(name, |_| false).0;
        assert_eq!(
            [id("Лампа"), id("Открыт Spotify!"), id("Ёжик щёлкает"), id("  — "), id("дом 2")],
            ["my-lampa", "my-otkryt-spotify", "my-ezhik-schelkaet", "my-new", "my-dom-2"]
        );
        assert!(own(&id(&"щ".repeat(200))).is_ok());
        assert_eq!(OwnId::from_name("Лампа", |id| ["my-lampa", "my-lampa-2"].contains(&id.as_str())).0, "my-lampa-3");
    }

    #[test]
    fn only_simple_things_of_the_app_can_be_changed() {
        let drawn = |text: &str| DrawnId::try_from(text.to_owned());
        assert!(drawn("my-lamp").unwrap().own().is_some());
        assert!(drawn("scarf").unwrap().own().is_none() && drawn("scarf").unwrap().thing() == crate::AccessoryId::Scarf);
        for bad in ["fire-red", "popcorn", "headphones", "airpods", "mittens", "mask", "desk-blue", "none"] {
            assert!(drawn(bad).unwrap_err().contains("cannot be changed"), "{bad}");
        }
        assert!(drawn("lamp").is_err() && drawn("../scarf").is_err());
    }

    #[test]
    fn the_app_s_ids_are_checked_and_one_s_own_are_not() {
        let read = |text: &str| serde_json::from_str::<TriggerId>(&format!("\"{text}\""));
        assert_eq!(read("new-year").unwrap(), Event::NewYear);
        assert_eq!(read("my-spotify").unwrap().to_string(), "my-spotify");
        assert!(read("spotify").is_err() && read("my-../x").is_err());
        assert!(serde_json::from_str::<ThingId>("\"lamp\"").is_err());
        assert_eq!(serde_json::to_string(&TriggerId::from(Event::KnowledgeDay)).unwrap(), "\"knowledge-day\"");
    }
}
