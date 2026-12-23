use std::time::Duration;

use crate::AudioApp;

/// A notification is shorter.
const START: Duration = Duration::from_secs(2);
/// The gap between two tracks is shorter.
const STOP: Duration = Duration::from_secs(3);

/// Whether music plays: by which apps have sound open, asked again and again.
#[derive(Default)]
pub struct AudioTracker {
    on: bool,
    /// Since when it has been the opposite of `on`.
    changing: Option<Duration>,
}

impl AudioTracker {
    /// `now` is any clock that only goes forward. An app that also listens to the microphone is in a call.
    pub fn update(&mut self, apps: &[AudioApp], ignore: &[String], now: Duration) -> bool {
        let sounds = apps.iter().any(|app| app.output && !app.input && !ignore.contains(&app.bundle_id));
        if sounds == self.on {
            self.changing = None;
        } else {
            let since = *self.changing.get_or_insert(now);
            if now.saturating_sub(since) >= if self.on { STOP } else { START } {
                self.on = sounds;
                self.changing = None;
            }
        }
        self.on
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// m plays music, c is a call (it plays and listens), x plays but is on the list of exceptions.
    fn app(kind: char) -> AudioApp {
        AudioApp { bundle_id: format!("app.{kind}"), output: true, input: kind == 'c' }
    }

    /// `plays`: from which second, what sounds. `heard`: at which second, what the tracker must say. It is asked twice a second.
    fn check(plays: &[(f64, &str)], heard: &[(f64, bool)]) {
        let mut tracker = AudioTracker::default();
        let mut answers = heard.iter().peekable();
        for step in 0..=20 {
            let second = f64::from(step) / 2.;
            let apps: Vec<AudioApp> = plays.iter().rev().find(|(from, _)| *from <= second).map(|(_, kinds)| kinds.chars().map(app).collect()).unwrap_or_default();
            let on = tracker.update(&apps, &["app.x".to_owned()], Duration::from_secs_f64(second));
            if let Some((_, expected)) = answers.next_if(|(at, _)| *at == second) {
                assert_eq!(on, *expected, "at {second} s");
            }
        }
        assert!(answers.next().is_none(), "a second that was never asked");
    }

    #[test]
    fn music_is_heard_after_two_seconds() {
        check(&[(0., "m")], &[(1.5, false), (2., true), (10., true)]);
    }

    #[test]
    fn a_notification_is_too_short() {
        check(&[(0., "m"), (1.5, "")], &[(1., false), (2., false), (5., false)]);
    }

    #[test]
    fn notifications_do_not_add_up() {
        check(&[(0., "m"), (1.5, ""), (3., "m"), (4.5, "")], &[(4., false), (6., false)]);
    }

    #[test]
    fn a_gap_between_tracks_is_nothing() {
        check(&[(0., "m"), (5., ""), (7.5, "m")], &[(1.5, false), (2., true), (7., true), (9., true)]);
    }

    #[test]
    fn it_ends_after_three_seconds_of_silence() {
        check(&[(0., "m"), (5., "")], &[(7.5, true), (8., false)]);
    }

    #[test]
    fn a_call_alone_is_not_music() {
        check(&[(0., "c")], &[(2., false), (10., false)]);
    }

    #[test]
    fn music_beside_a_call_is() {
        check(&[(0., "cm")], &[(2., true), (10., true)]);
    }

    #[test]
    fn an_exception_is_not_heard() {
        check(&[(0., "x")], &[(2., false), (10., false)]);
    }
}
