//! What happens around the cat, told by the system the moment it does: the layout, the volume, the network, a USB stick.
use std::time::Duration;

use serde::Serialize;

/// A sensor's own words.
#[derive(Clone, Debug, PartialEq)]
pub enum Signal {
    /// The input language: its code, and what it calls itself.
    Layout { language: String, name: String },
    /// The volume of the output is that now.
    Volume { level: f32, muted: bool },
    /// The sound goes elsewhere now; None if the volume of that cannot be changed.
    Output(Option<(f32, bool)>),
    Online(bool),
    /// Is a stick in, and is anything written on it?
    Stick(Stick),
    /// It was pulled out without a word.
    Pulled,
}

/// The same as in src/rules.ts. Another `count` is another change; 0 is how it was when the cat came.
#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Layout {
    pub language: String,
    pub name: String,
    pub count: u32,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
pub struct Volume {
    /// From 0 to 1.
    pub level: f32,
    pub muted: bool,
    pub count: u32,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Stick {
    #[default]
    None,
    In,
    /// Something is being written.
    Busy,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
pub struct Drive {
    pub state: Stick,
    /// How many times one was pulled out.
    pub pulled: u32,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Signals {
    pub layout: Option<Layout>,
    pub volume: Option<Volume>,
    pub online: bool,
    pub drive: Drive,
}

impl Default for Signals {
    fn default() -> Self {
        // Until somebody says otherwise there is a network.
        Signals { layout: None, volume: None, online: true, drive: Drive::default() }
    }
}

impl Signals {
    /// Whether that is news.
    pub fn hear(&mut self, signal: Signal) -> bool {
        let before = self.clone();
        match signal {
            Signal::Layout { language, name } => {
                let count = match &self.layout {
                    Some(now) if now.language == language && now.name == name => now.count,
                    Some(now) => now.count + 1,
                    None => 0,
                };
                self.layout = Some(Layout { language, name, count });
            }
            Signal::Volume { level, muted } => {
                // The system may tell of the same step more than once.
                let level = rounded(level);
                self.volume = Some(match self.volume {
                    Some(now) if now.level == level && now.muted == muted => now,
                    Some(now) => Volume { level, muted, count: now.count + 1 },
                    None => Volume { level, muted, count: 0 },
                });
            }
            Signal::Output(output) => {
                let count = self.volume.map_or(0, |now| now.count);
                self.volume = output.map(|(level, muted)| Volume { level: rounded(level), muted, count });
            }
            Signal::Online(online) => self.online = online,
            Signal::Stick(state) => self.drive.state = state,
            Signal::Pulled => self.drive.pulled += 1,
        }
        *self != before
    }
}

/// A blink of the network is no news, nor is one that comes back for a moment.
#[derive(Debug, Default)]
pub struct Outage {
    /// Since when it is not as it is said to be.
    since: Option<Duration>,
    on: bool,
}

impl Outage {
    const GONE: Duration = Duration::from_secs(5);
    const BACK: Duration = Duration::from_secs(3);

    /// Is there no network? Asked again and again, with the time.
    pub fn see(&mut self, online: bool, now: Duration) -> bool {
        if online != self.on {
            self.since = None;
        } else if now.saturating_sub(*self.since.get_or_insert(now)) >= if self.on { Self::BACK } else { Self::GONE } {
            (self.on, self.since) = (!self.on, None);
        }
        self.on
    }
}

fn rounded(level: f32) -> f32 {
    (level.clamp(0., 1.) * 100.).round() / 100.
}

/// Is a disk with this protocol one that a hand has put in?
pub fn is_stick(protocol: &str, internal: bool, network: bool) -> bool {
    !network && (protocol == "Secure Digital" || (!internal && protocol == "USB"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_a_real_outage_counts() {
        let mut outage = Outage::default();
        let mut see = |online, second| outage.see(online, Duration::from_secs(second));
        assert_eq!([(false, 0), (false, 4), (true, 5), (false, 6), (false, 10)].map(|(online, at)| see(online, at)), [false; 5]);
        assert!(see(false, 11));
        // It comes back for a moment, and then for good.
        assert_eq!([(true, 12), (true, 14), (false, 15), (true, 16), (true, 18)].map(|(online, at)| see(online, at)), [true; 5]);
        assert!(!see(true, 19));
    }

    fn layout(language: &str, name: &str) -> Signal {
        Signal::Layout { language: language.into(), name: name.into() }
    }

    #[test]
    fn another_language_is_another_count_and_the_first_is_no_change() {
        let mut signals = Signals::default();
        assert!(signals.hear(layout("ru", "русский")));
        assert_eq!(signals.layout.as_ref().unwrap().count, 0);
        // Two layouts of one language.
        assert!(!signals.hear(layout("ru", "русский")));
        assert!(signals.hear(layout("en", "English")));
        assert!(signals.hear(layout("ru", "русский")));
        assert_eq!(signals.layout.unwrap().count, 2);
    }

    #[test]
    fn the_volume_is_counted_by_its_steps_but_not_when_the_sound_goes_elsewhere() {
        let mut signals = Signals::default();
        assert!(signals.hear(Signal::Output(Some((0.5, false)))));
        assert_eq!(signals.volume, Some(Volume { level: 0.5, muted: false, count: 0 }));
        assert!(!signals.hear(Signal::Volume { level: 0.501, muted: false }));
        assert!(signals.hear(Signal::Volume { level: 0.56, muted: false }));
        assert!(signals.hear(Signal::Volume { level: 0.56, muted: true }));
        assert_eq!(signals.volume.unwrap().count, 2);
        signals.hear(Signal::Output(Some((0.2, false))));
        assert_eq!(signals.volume.unwrap().count, 2);
        signals.hear(Signal::Output(None));
        assert_eq!(signals.volume, None);
    }

    #[test]
    fn a_stick_is_what_a_hand_puts_in() {
        assert!(is_stick("USB", false, false));
        assert!(is_stick("Secure Digital", true, false));
        assert!(!is_stick("Disk Image", false, false));
        assert!(!is_stick("Virtual Interface", false, false));
        assert!(!is_stick("Apple Fabric", true, false));
        assert!(!is_stick("USB", true, false));
        assert!(!is_stick("USB", false, true));
    }

    /// The names that src/rules.ts has.
    #[test]
    fn the_page_knows_these_names() {
        assert_eq!(serde_json::to_string(&Drive { state: Stick::Busy, pulled: 1 }).unwrap(), r#"{"state":"busy","pulled":1}"#);
        assert_eq!(serde_json::to_string(&Volume { level: 0.5, muted: true, count: 3 }).unwrap(), r#"{"level":0.5,"muted":true,"count":3}"#);
    }
}
