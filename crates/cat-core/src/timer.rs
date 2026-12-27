//! One timer, with something to remind of or without. It is a file, so that it outlives the app and can be set from a terminal.
use std::fs;
use std::path::PathBuf;
use std::time::Duration;

use serde::{Deserialize, Serialize};

use crate::store::write_whole;

const LONGEST: u64 = 24 * 60 * 60;
/// What fits into the bubble, in characters.
const WORDS: usize = 80;

/// How long to wait: `10m`, `1h30m`, `90s`, or in Russian letters; a bare number is minutes. None if it makes no sense or is more than a day.
pub fn parse_wait(text: &str) -> Option<Duration> {
    let text = text.trim().to_lowercase();
    let mut rest = text.as_str();
    let mut seconds: u64 = 0;
    // From the longest unit to the shortest, each once.
    let mut above = u64::MAX;
    while !rest.is_empty() {
        let end = rest.find(|c: char| !c.is_ascii_digit()).unwrap_or(rest.len());
        let number: u64 = rest[..end].parse().ok()?;
        let after = &rest[end..];
        let letters = after.find(|c: char| c.is_ascii_digit()).unwrap_or(after.len());
        let unit = match after[..letters].trim() {
            "h" | "ч" => 3600,
            "m" | "min" | "м" | "мин" => 60,
            "s" | "с" | "сек" => 1,
            "" if above == u64::MAX => 60,
            _ => return None,
        };
        if unit >= above {
            return None;
        }
        above = unit;
        seconds = seconds.checked_add(number.checked_mul(unit)?)?;
        rest = &after[letters..];
    }
    (1..=LONGEST).contains(&seconds).then(|| Duration::from_secs(seconds))
}

/// Times are Unix seconds: the computer may sleep, or the app may be started anew.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Timer {
    pub started: u64,
    pub ends: u64,
    #[serde(default)]
    pub text: Option<String>,
}

impl Timer {
    pub fn new(now: u64, wait: Duration, text: Option<&str>) -> Timer {
        let text: Option<String> = text.map(|text| text.split_whitespace().collect::<Vec<_>>().join(" ").chars().take(WORDS).collect());
        Timer { started: now, ends: now + wait.as_secs(), text: text.filter(|text| !text.is_empty()) }
    }
}

/// The same as `Timer` in src/rules.ts. It changes once a minute.
#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct TimerView {
    /// Minutes, a begun one is whole.
    pub left: u64,
    /// How much of the sand is still above, from 0 to 1.
    pub share: f32,
    pub text: Option<String>,
    pub rang: bool,
}

pub struct TimerStore {
    path: PathBuf,
    timer: Option<Timer>,
}

impl TimerStore {
    pub fn open(path: PathBuf) -> TimerStore {
        let mut store = TimerStore { path, timer: None };
        store.reload();
        store
    }

    /// Somebody may have set it from a terminal. A file that makes no sense is taken away.
    pub fn reload(&mut self) {
        self.timer = fs::read_to_string(&self.path).ok().and_then(|text| {
            let timer = serde_json::from_str::<Timer>(&text).ok().filter(|timer| timer.ends > timer.started);
            if timer.is_none() {
                let _ = fs::remove_file(&self.path);
            }
            timer
        });
    }

    /// Instead of the one before.
    pub fn set(&mut self, timer: Timer) -> Result<(), String> {
        let text = serde_json::to_string(&timer).map_err(|e| e.to_string())?;
        write_whole(&self.path, &text).map_err(|e| e.to_string())?;
        self.timer = Some(timer);
        Ok(())
    }

    pub fn stop(&mut self) {
        let _ = fs::remove_file(&self.path);
        self.timer = None;
    }

    pub fn view(&self, now: u64) -> Option<TimerView> {
        let Timer { started, ends, text } = self.timer.as_ref()?;
        let minutes = |seconds: u64| seconds.div_ceil(60);
        // The clock may have been put back.
        let left = minutes(ends.saturating_sub(now)).min(minutes(ends - started));
        Some(TimerView { left, share: left as f32 / minutes(ends - started) as f32, text: text.clone(), rang: *ends <= now })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_wait_is_written_as_people_write_it() {
        for (text, seconds) in [("10m", 600), ("10м", 600), ("10", 600), ("10 мин", 600), ("1h30m", 5400), ("1ч30м", 5400), ("1ч 30м", 5400), ("90s", 90), ("24h", 86_400), ("2H", 7200)] {
            assert_eq!(parse_wait(text), Some(Duration::from_secs(seconds)), "{text}");
        }
        for text in ["", "0m", "-5m", "чай", "25h", "10m10", "30m1h", "1m1m", "1.5h", "99999999999999999999h", "9999999999999999h", "m"] {
            assert_eq!(parse_wait(text), None, "{text}");
        }
    }

    fn file(name: &str) -> PathBuf {
        let folder = std::env::temp_dir().join(format!("cat-timer-{}-{name}", std::process::id()));
        let _ = fs::remove_dir_all(&folder);
        folder.join("timer.json")
    }

    #[test]
    fn it_outlives_the_app_and_rings_until_it_is_stopped() {
        let path = file("rings");
        let mut store = TimerStore::open(path.clone());
        assert_eq!(store.view(1000), None);
        store.set(Timer::new(1000, Duration::from_secs(600), Some("  чай \n готов "))).unwrap();
        assert_eq!(store.view(1000), Some(TimerView { left: 10, share: 1., text: Some("чай готов".into()), rang: false }));
        assert_eq!(store.view(1001).unwrap().left, 10);
        assert_eq!(store.view(1300).unwrap().share, 0.5);
        // The computer slept, and the app was started anew.
        let mut again = TimerStore::open(path.clone());
        assert_eq!(again.view(9999), Some(TimerView { left: 0, share: 0., text: Some("чай готов".into()), rang: true }));
        again.stop();
        assert_eq!(again.view(9999), None);
        store.reload();
        assert_eq!(store.view(9999), None);
    }

    #[test]
    fn a_broken_file_is_no_timer() {
        let path = file("broken");
        fs::create_dir_all(path.parent().unwrap()).unwrap();
        for text in ["{", "[]", r#"{"started":5,"ends":5}"#] {
            fs::write(&path, text).unwrap();
            assert_eq!(TimerStore::open(path.clone()).view(9), None, "{text}");
            assert!(!path.exists(), "{text}");
        }
    }

    #[test]
    fn a_long_text_is_cut_and_an_empty_one_is_none() {
        let minute = Duration::from_secs(60);
        assert_eq!(Timer::new(0, minute, Some(&"я".repeat(200))).text.unwrap().chars().count(), WORDS);
        assert_eq!(Timer::new(0, minute, Some("  ")).text, None);
    }

    /// The names that `Timer` in src/rules.ts has.
    #[test]
    fn the_page_knows_these_names() {
        let json = serde_json::to_string(&TimerView { left: 3, share: 0.5, text: None, rang: false }).unwrap();
        assert_eq!(json, r#"{"left":3,"share":0.5,"text":null,"rang":false}"#);
    }
}
