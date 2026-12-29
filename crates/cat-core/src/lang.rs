//! The language that the app speaks. What it says is in `texts`: the same names in `en.rs` and in `ru.rs`.
use std::sync::atomic::{AtomicBool, Ordering};

use serde::{Deserialize, Serialize};

/// The same as `Lang` in src/texts/index.ts.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Lang {
    #[default]
    En,
    Ru,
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
}

impl Lang {
    /// Of a tag like "ru-RU" or "en_US": Russian for Russian, English for everything else.
    pub fn of(tag: &str) -> Lang {
        let language = tag.split(['-', '_']).next().unwrap_or_default();
        if language.eq_ignore_ascii_case("ru") { Lang::Ru } else { Lang::En }
    }
}

impl Language {
    pub fn or(self, system: Lang) -> Lang {
        match self {
            Language::System => system,
            Language::En => Lang::En,
            Language::Ru => Lang::Ru,
        }
    }
}

static RUSSIAN: AtomicBool = AtomicBool::new(false);

pub fn lang() -> Lang {
    if RUSSIAN.load(Ordering::Relaxed) { Lang::Ru } else { Lang::En }
}

/// Whether it was another one before.
pub fn set_lang(lang: Lang) -> bool {
    let russian = lang == Lang::Ru;
    RUSSIAN.swap(russian, Ordering::Relaxed) != russian
}

/// A text in the language of the app: `say!(QUIT)`, `say!(update_to(version))`.
#[macro_export]
macro_rules! say {
    ($text:ident) => {
        match $crate::lang() {
            $crate::Lang::En => $crate::texts::en::$text,
            $crate::Lang::Ru => $crate::texts::ru::$text,
        }
    };
    ($text:ident($($with:expr),* $(,)?)) => {
        match $crate::lang() {
            $crate::Lang::En => $crate::texts::en::$text($($with),*),
            $crate::Lang::Ru => $crate::texts::ru::$text($($with),*),
        }
    };
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_russian_is_russian() {
        for tag in ["ru", "ru-RU", "ru_UA", "RU", "ru-Cyrl-RU"] {
            assert_eq!(Lang::of(tag), Lang::Ru, "{tag}");
        }
        for tag in ["en", "en-RU", "rue", "uk-UA", "be", "de-DE", ""] {
            assert_eq!(Lang::of(tag), Lang::En, "{tag}");
        }
    }

    #[test]
    fn what_was_chosen_goes_before_the_system() {
        assert_eq!([Language::System, Language::En, Language::Ru].map(|chosen| chosen.or(Lang::Ru)), [Lang::Ru, Lang::En, Lang::Ru]);
    }
}
