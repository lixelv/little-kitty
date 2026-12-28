//! What happens around the cat, told by the system the moment it does: the network, a USB stick.
use std::time::Duration;

use serde::Serialize;

/// A sensor's own words.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Signal {
    Online(bool),
    /// Is a stick in, and is anything written on it?
    Stick(Stick),
    /// It was pulled out without a word.
    Pulled,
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

/// The same as in src/rules.ts.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
pub struct Drive {
    pub state: Stick,
    /// How many times one was pulled out.
    pub pulled: u32,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Signals {
    pub online: bool,
    pub drive: Drive,
}

impl Default for Signals {
    fn default() -> Self {
        // Until somebody says otherwise there is a network.
        Signals { online: true, drive: Drive::default() }
    }
}

impl Signals {
    /// Whether that is news.
    pub fn hear(&mut self, signal: Signal) -> bool {
        let before = *self;
        match signal {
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
    }
}
