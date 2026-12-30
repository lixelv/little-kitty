//! The language that the app speaks. What it says is in `texts`: the same names in a file for each language.
use std::sync::atomic::{AtomicU8, Ordering};

use serde::{Deserialize, Serialize};

/// The same as `Lang` in src/texts/languages.ts.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Lang {
    #[default]
    En,
    Ru,
    De,
    Es,
    Fr,
    Ja,
    Zh,
    Ko,
}

/// What the user has chosen.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Language {
    /// As the system has it.
    #[default]
    System,
    En,
    Ru,
    De,
    Es,
    Fr,
    Ja,
    Zh,
    Ko,
}

impl Lang {
    /// In the order of the lists.
    pub const ALL: [Lang; 8] = [Lang::En, Lang::Ru, Lang::De, Lang::Es, Lang::Fr, Lang::Ja, Lang::Zh, Lang::Ko];

    /// Its tag, as in config.json.
    pub fn tag(self) -> &'static str {
        match self {
            Lang::En => "en",
            Lang::Ru => "ru",
            Lang::De => "de",
            Lang::Es => "es",
            Lang::Fr => "fr",
            Lang::Ja => "ja",
            Lang::Zh => "zh",
            Lang::Ko => "ko",
        }
    }

    /// Of a tag like "ru-RU" or "en_US"; English for a language that the app does not speak.
    pub fn of(tag: &str) -> Lang {
        let language = tag.split(['-', '_']).next().unwrap_or_default();
        Lang::ALL.into_iter().find(|lang| language.eq_ignore_ascii_case(lang.tag())).unwrap_or_default()
    }
}

impl From<Lang> for Language {
    fn from(lang: Lang) -> Language {
        match lang {
            Lang::En => Language::En,
            Lang::Ru => Language::Ru,
            Lang::De => Language::De,
            Lang::Es => Language::Es,
            Lang::Fr => Language::Fr,
            Lang::Ja => Language::Ja,
            Lang::Zh => Language::Zh,
            Lang::Ko => Language::Ko,
        }
    }
}

impl Language {
    pub fn or(self, system: Lang) -> Lang {
        Lang::ALL.into_iter().find(|lang| self == Language::from(*lang)).unwrap_or(system)
    }

    /// Whoever has chosen the language of the system goes on with the system when that one is changed; another choice stays.
    pub fn settled(self, system: Lang) -> Language {
        if self.or(system) == system { Language::System } else { self }
    }
}

/// Its place in `Lang::ALL`.
static SPOKEN: AtomicU8 = AtomicU8::new(0);

pub fn lang() -> Lang {
    Lang::ALL[usize::from(SPOKEN.load(Ordering::Relaxed))]
}

/// Whether it was another one before.
pub fn set_lang(lang: Lang) -> bool {
    SPOKEN.swap(lang as u8, Ordering::Relaxed) != lang as u8
}

/// A text in the language of the app: `say!(QUIT)`, `say!(update_to(version))`.
#[macro_export]
macro_rules! say {
    ($text:ident) => {
        match $crate::lang() {
            $crate::Lang::En => $crate::texts::en::$text,
            $crate::Lang::Ru => $crate::texts::ru::$text,
            $crate::Lang::De => $crate::texts::de::$text,
            $crate::Lang::Es => $crate::texts::es::$text,
            $crate::Lang::Fr => $crate::texts::fr::$text,
            $crate::Lang::Ja => $crate::texts::ja::$text,
            $crate::Lang::Zh => $crate::texts::zh::$text,
            $crate::Lang::Ko => $crate::texts::ko::$text,
        }
    };
    ($text:ident($($with:expr),* $(,)?)) => {
        match $crate::lang() {
            $crate::Lang::En => $crate::texts::en::$text($($with),*),
            $crate::Lang::Ru => $crate::texts::ru::$text($($with),*),
            $crate::Lang::De => $crate::texts::de::$text($($with),*),
            $crate::Lang::Es => $crate::texts::es::$text($($with),*),
            $crate::Lang::Fr => $crate::texts::fr::$text($($with),*),
            $crate::Lang::Ja => $crate::texts::ja::$text($($with),*),
            $crate::Lang::Zh => $crate::texts::zh::$text($($with),*),
            $crate::Lang::Ko => $crate::texts::ko::$text($($with),*),
        }
    };
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_tag_is_known_by_its_language() {
        for (tag, lang) in [
            ("ru", Lang::Ru),
            ("ru-RU", Lang::Ru),
            ("ru_UA", Lang::Ru),
            ("RU", Lang::Ru),
            ("de-AT", Lang::De),
            ("es-419", Lang::Es),
            ("fr_CA", Lang::Fr),
            ("ja-JP", Lang::Ja),
            ("zh-Hans-CN", Lang::Zh),
            ("zh-TW", Lang::Zh),
            ("ko", Lang::Ko),
        ] {
            assert_eq!(Lang::of(tag), lang, "{tag}");
        }
        for tag in ["en", "en-RU", "rue", "uk-UA", "be", "it-IT", ""] {
            assert_eq!(Lang::of(tag), Lang::En, "{tag}");
        }
    }

    #[test]
    fn a_language_is_written_as_its_tag() {
        for (at, lang) in Lang::ALL.into_iter().enumerate() {
            assert_eq!(lang as usize, at);
            assert_eq!(serde_json::to_value(lang).unwrap(), lang.tag());
            assert_eq!(serde_json::to_value(Language::from(lang)).unwrap(), lang.tag());
        }
    }

    #[test]
    fn what_was_chosen_goes_before_the_system() {
        assert_eq!([Language::System, Language::En, Language::Ru].map(|chosen| chosen.or(Lang::Ru)), [Lang::Ru, Lang::En, Lang::Ru]);
    }

    #[test]
    fn the_language_of_the_system_is_followed_and_another_one_is_kept() {
        // Chosen while the system had it, it changes with the system.
        assert_eq!(Language::Ru.settled(Lang::Ru).or(Lang::De), Lang::De);
        assert_eq!(Language::System.settled(Lang::Ru).or(Lang::De), Lang::De);
        // Another one stays whatever the system has then.
        assert_eq!(Language::Fr.settled(Lang::Ru).or(Lang::De), Lang::Fr);
    }
}
