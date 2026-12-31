use std::collections::BTreeMap;
use std::time::Duration;

use crate::sensors::same_app;
use crate::{AudioApp, Media, Medium, Playback, Player, Shows, Source};

/// Shorter than that is no music.
const START: Duration = Duration::from_secs(2);
/// When the system does not tell who the player is, a notification has to be told from music by how long it lasts.
const LONG: Duration = Duration::from_secs(10);
/// The gap between two tracks is shorter.
const STOP: Duration = Duration::from_secs(3);
/// Paused for longer, it is as good as closed.
const FORGET: Duration = Duration::from_secs(600);
/// A video lets the screen go dark for a moment as it starts.
const BLINK: Duration = Duration::from_secs(3);

/// Whether there is sound, without what is too short to count.
#[derive(Default)]
struct Sound {
    on: bool,
    /// Since when it has been the opposite of `on`.
    changing: Option<Duration>,
}

impl Sound {
    fn update(&mut self, sounds: bool, now: Duration) -> bool {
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

/// What plays: by which apps have sound open, and by what the system says of the one that played last, asked again and again.
#[derive(Default)]
pub struct MediaTracker {
    sound: Sound,
    /// The processes that keep their sound open while they are paused. Another app may have played since.
    paused: Vec<u32>,
    /// The processes with sound open that the system has called the player. A messenger that has rung is none.
    known: Vec<u32>,
    /// Since when a process has had its sound open.
    open: BTreeMap<u32, Duration>,
    /// One that is no player, but shows a video, like a game.
    shown: Option<u32>,
    /// One that may turn out to be so.
    guess: Option<Source>,
    playback: Playback,
    /// It is silent already, though that may be too short to count.
    silent: bool,
    /// Since when it has been paused.
    since: Duration,
    source: Option<Source>,
    /// When a video was last seen.
    video: Option<Duration>,
    medium: Medium,
}

/// An app that also listens to the microphone is in a call.
fn counts(app: &AudioApp, ignore: &[String]) -> bool {
    app.output && !app.input && !ignore.contains(&app.bundle_id)
}

/// The helpers of WebKit are all called the same, whichever app they play for.
fn is_player(app: &AudioApp, player: &Player) -> bool {
    player.pid != 0 && (app.pid == player.pid || (!app.bundle_id.starts_with("com.apple.WebKit") && same_app(&app.bundle_id, &player.app)))
}

impl MediaTracker {
    /// Is it worth asking the system about the player?
    pub fn asks(&self, apps: &[AudioApp], ignore: &[String]) -> bool {
        self.playback == Playback::Paused || apps.iter().any(|app| counts(app, ignore))
    }

    /// `now` is any clock that only goes forward, and `tells` whether the system says who the player is, if there is one. Returns
    /// whose windows to look at for `see`.
    pub fn update(&mut self, apps: &[AudioApp], player: Option<&Player>, tells: bool, ignore: &[String], now: Duration) -> Option<&Source> {
        let is_open = |pid: u32| apps.iter().any(|app| app.output && app.pid == pid);
        self.known.retain(|pid| is_open(*pid));
        self.open.retain(|pid, _| is_open(*pid));
        self.shown = self.shown.filter(|pid| is_open(*pid));
        for app in apps.iter().filter(|app| app.output) {
            self.open.entry(app.pid).or_insert(now);
        }
        self.paused.retain(|pid| apps.iter().any(|app| app.output && app.pid == *pid));
        if let Some(player) = player {
            for app in apps.iter().filter(|app| app.output && is_player(app, player)) {
                self.paused.retain(|pid| *pid != app.pid);
                if !player.playing {
                    self.paused.push(app.pid);
                } else if !self.known.contains(&app.pid) {
                    self.known.push(app.pid);
                }
            }
        }
        let plays = |app: &&AudioApp| {
            self.known.contains(&app.pid)
                || self.shown == Some(app.pid)
                || player.is_some_and(|player| player.pid == 0 && player.playing)
                || (!tells && self.open.get(&app.pid).is_some_and(|since| now.saturating_sub(*since) >= LONG))
        };
        let (sounding, others): (Vec<&AudioApp>, Vec<&AudioApp>) = apps.iter().filter(|app| counts(app, ignore) && !self.paused.contains(&app.pid)).partition(plays);
        // One by one, a second each.
        let other = (!others.is_empty()).then(|| others[now.as_secs() as usize % others.len()]);
        self.guess = other.map(|app| Source { apps: vec![app.bundle_id.clone()], pids: vec![app.pid] });
        self.silent = sounding.is_empty();
        let on = self.sound.update(!sounding.is_empty(), now);
        if on {
            self.playback = Playback::Playing;
            let of_player = |app: &&&AudioApp| player.is_some_and(|player| is_player(app, player));
            let as_before = |app: &&&AudioApp| self.source.as_ref().is_some_and(|source| source.apps.first() == Some(&app.bundle_id) && source.pids.first() == Some(&app.pid));
            if let Some(app) = sounding.iter().find(of_player).or_else(|| sounding.iter().find(as_before)).or(sounding.first()) {
                let player = player.filter(|player| is_player(app, player));
                let source = Source {
                    apps: [Some(&app.bundle_id), player.map(|p| &p.app), player.and_then(|p| p.owner.as_ref())].into_iter().flatten().cloned().collect(),
                    pids: [Some(app.pid), player.map(|p| p.pid)].into_iter().flatten().filter(|pid| *pid != 0).collect(),
                };
                if self.source.as_ref().is_none_or(|before| before.apps.first() != source.apps.first() || before.pids.first() != source.pids.first()) {
                    self.video = None;
                }
                self.source = Some(source);
            }
        } else if self.playback != Playback::None {
            if self.playback == Playback::Playing {
                self.since = now;
            }
            let waits = player.is_some_and(|p| !p.playing && (p.pid == 0 || self.source.as_ref().is_some_and(|source| source.pids.contains(&p.pid))));
            // About to go on: it will be heard in a moment.
            let returns = !sounding.is_empty() && self.playback == Playback::Paused;
            if (waits || returns) && now.saturating_sub(self.since) < FORGET {
                self.playback = Playback::Paused;
            } else {
                (self.playback, self.source, self.video) = (Playback::None, None, None);
            }
        }
        self.source.as_ref().or(self.guess.as_ref())
    }

    /// The same moment, with what is to be seen of the source.
    pub fn see(&mut self, shows: Shows, now: Duration) -> Media {
        match self.playback {
            Playback::None => {
                if shows.video && self.shown.is_none() {
                    self.shown = self.guess.as_ref().and_then(|guess| guess.pids.first().copied());
                }
                return Media::default();
            }
            // A paused video lets the screen go dark, but it is still one.
            Playback::Paused => {}
            Playback::Playing if self.silent => {}
            Playback::Playing => {
                if shows.video {
                    self.video = Some(now);
                }
                if self.video.is_some_and(|at| now.saturating_sub(at) < BLINK) {
                    self.medium = Medium::Video;
                } else if self.shown.is_some() && self.source.as_ref().and_then(|source| source.pids.first().copied()) == self.shown {
                    // Without the video it is nothing to us.
                    self.shown = None;
                } else {
                    self.medium = Medium::Sound;
                }
            }
        }
        Media { playback: self.playback, medium: self.medium, fullscreen: shows.fullscreen }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// m plays music, c is a call (it plays and listens), x plays but is on the list of exceptions, t is a messenger, no player.
    fn app(kind: char) -> AudioApp {
        AudioApp { bundle_id: format!("app.{kind}"), pid: kind as u32, output: true, input: kind == 'c' }
    }

    /// `plays`: from which second, what sounds. `heard`: at which second, what the tracker must say. It is asked twice a second.
    fn check(plays: &[(f64, &str)], heard: &[(f64, bool)]) {
        let mut tracker = MediaTracker::default();
        let mut answers = heard.iter().peekable();
        for step in 0..=20 {
            let second = f64::from(step) / 2.;
            let apps: Vec<AudioApp> = plays.iter().rev().find(|(from, _)| *from <= second).map(|(_, kinds)| kinds.chars().map(app).collect()).unwrap_or_default();
            let now = Duration::from_secs_f64(second);
            let player = apps.iter().find(|app| app.bundle_id != "app.t" && !app.input).map(|app| player(&app.bundle_id, app.pid, true));
            tracker.update(&apps, player.as_ref(), true, &["app.x".to_owned()], now);
            let on = tracker.see(Shows::default(), now).playback == Playback::Playing;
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

    // Telegram keeps its sound open for as long as it likes.
    #[test]
    fn a_messenger_is_no_music_however_long_it_rings() {
        check(&[(0., "t")], &[(2., false), (10., false)]);
        check(&[(0., "tm"), (5., "t")], &[(2., true), (8., false), (10., false)]);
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

    const FILM: Shows = Shows { video: true, fullscreen: true };
    const WINDOW: Shows = Shows { video: false, fullscreen: true };
    const NOTHING: Shows = Shows { video: false, fullscreen: false };

    /// Safari's helper, which is what has the sound open.
    fn webkit(pid: u32) -> AudioApp {
        AudioApp { bundle_id: "com.apple.WebKit.GPU".to_owned(), pid, output: true, input: false }
    }

    fn player(app: &str, pid: u32, playing: bool) -> Player {
        Player { app: app.to_owned(), owner: None, pid, playing }
    }

    /// Asks once a second in `seconds`, always the same, and gives what it says in the end.
    fn go(tracker: &mut MediaTracker, seconds: std::ops::RangeInclusive<u64>, apps: &[AudioApp], player: Option<Player>, shows: Shows) -> Media {
        let mut media = Media::default();
        for now in seconds.map(Duration::from_secs) {
            tracker.update(apps, player.as_ref(), true, &[], now);
            media = tracker.see(shows, now);
        }
        media
    }

    const fn media(playback: Playback, medium: Medium, fullscreen: bool) -> Media {
        Media { playback, medium, fullscreen }
    }

    // Safari keeps its sound open for minutes after a pause.
    #[test]
    fn a_pause_is_noticed_while_the_sound_is_open() {
        let (mut tracker, apps) = (MediaTracker::default(), [webkit(7)]);
        let says = |playing| Some(player("com.apple.WebKit.GPU", 7, playing));
        assert_eq!(go(&mut tracker, 0..=5, &apps, says(true), FILM), media(Playback::Playing, Medium::Video, true));
        assert_eq!(go(&mut tracker, 6..=8, &apps, says(false), WINDOW).playback, Playback::Playing);
        // A paused film is still a film, in a window or not.
        assert_eq!(go(&mut tracker, 9..=60, &apps, says(false), WINDOW), media(Playback::Paused, Medium::Video, true));
        assert_eq!(go(&mut tracker, 61..=62, &apps, says(false), NOTHING), media(Playback::Paused, Medium::Video, false));
        assert_eq!(go(&mut tracker, 63..=64, &apps, says(true), FILM).playback, Playback::Paused);
        assert_eq!(go(&mut tracker, 65..=66, &apps, says(true), FILM), media(Playback::Playing, Medium::Video, true));
        assert_eq!(go(&mut tracker, 67..=80, &[], None, NOTHING), Media::default());
    }

    #[test]
    fn what_was_paused_before_the_cat_came_is_nothing() {
        assert_eq!(go(&mut MediaTracker::default(), 0..=20, &[webkit(7)], Some(player("com.apple.WebKit.GPU", 7, false)), WINDOW), Media::default());
    }

    #[test]
    fn a_long_pause_is_the_end() {
        let (mut tracker, apps) = (MediaTracker::default(), [webkit(7)]);
        go(&mut tracker, 0..=5, &apps, Some(player("com.apple.WebKit.GPU", 7, true)), FILM);
        let paused = || Some(player("com.apple.WebKit.GPU", 7, false));
        assert_eq!(go(&mut tracker, 6..=600, &apps, paused(), WINDOW).playback, Playback::Paused);
        assert_eq!(go(&mut tracker, 601..=700, &apps, paused(), WINDOW), Media::default());
    }

    // Some close their sound at once.
    #[test]
    fn a_pause_is_known_without_any_sound_too() {
        let mut tracker = MediaTracker::default();
        go(&mut tracker, 0..=5, &[app('m')], Some(player("app.m", 1, true)), NOTHING);
        assert_eq!(go(&mut tracker, 6..=20, &[], Some(player("app.m", 1, false)), NOTHING), media(Playback::Paused, Medium::Sound, false));
        assert!(tracker.asks(&[], &[]));
    }

    // The system tells only of the last one that played.
    #[test]
    fn an_app_stays_paused_when_another_plays_after_it() {
        let mut tracker = MediaTracker::default();
        let both = [webkit(7), app('m')];
        go(&mut tracker, 0..=5, &both[..1], Some(player("com.apple.WebKit.GPU", 7, true)), NOTHING);
        go(&mut tracker, 6..=10, &both[..1], Some(player("com.apple.WebKit.GPU", 7, false)), NOTHING);
        assert_eq!(go(&mut tracker, 11..=20, &both, Some(player("app.m", 1, true)), NOTHING).playback, Playback::Playing);
        assert_eq!(go(&mut tracker, 21..=30, &both, Some(player("app.m", 1, false)), NOTHING).playback, Playback::Paused);
    }

    #[test]
    fn another_app_with_the_same_helper_goes_on() {
        let (mut tracker, both) = (MediaTracker::default(), [webkit(7), webkit(8)]);
        go(&mut tracker, 0..=5, &both, Some(player("com.apple.WebKit.GPU", 8, true)), NOTHING);
        assert_eq!(go(&mut tracker, 6..=20, &both, Some(player("com.apple.WebKit.GPU", 7, false)), NOTHING).playback, Playback::Playing);
    }

    #[test]
    fn a_browser_is_known_by_its_helper() {
        let helper = AudioApp { bundle_id: "com.google.Chrome.helper".to_owned(), pid: 2, output: true, input: false };
        let mut tracker = MediaTracker::default();
        go(&mut tracker, 0..=5, std::slice::from_ref(&helper), Some(player("com.google.Chrome", 1, true)), FILM);
        assert_eq!(go(&mut tracker, 6..=10, &[helper], Some(player("com.google.Chrome", 1, false)), WINDOW), media(Playback::Paused, Medium::Video, true));
    }

    // A macOS that no longer tells who plays: then only what lasts is music.
    #[test]
    fn when_the_system_does_not_tell_long_sound_is_enough() {
        let mut tracker = MediaTracker::default();
        let mut ask = |second| {
            tracker.update(&[app('m')], None, false, &[], Duration::from_secs(second));
            tracker.see(NOTHING, Duration::from_secs(second)).playback
        };
        assert!((0..=11).all(|second| ask(second) == Playback::None));
        assert_eq!(ask(12), Playback::Playing);
    }

    #[test]
    fn sound_of_no_player_counts_only_with_a_video() {
        assert_eq!(go(&mut MediaTracker::default(), 0..=20, &[app('m')], None, NOTHING), Media::default());
        assert_eq!(go(&mut MediaTracker::default(), 0..=20, &[app('m')], Some(player("other", 9, false)), WINDOW), Media::default());
        let mut tracker = MediaTracker::default();
        assert_eq!(go(&mut tracker, 0..=5, &[app('m')], None, FILM), media(Playback::Playing, Medium::Video, true));
        // It has shown it all, but its sound stays open.
        assert!((6..=20).all(|second| go(&mut tracker, second..=second, &[app('m')], None, NOTHING).medium != Medium::Sound || second > 8));
        assert_eq!(go(&mut tracker, 21..=22, &[app('m')], None, NOTHING), Media::default());
    }

    // It was the messenger that rang while the film stood still.
    #[test]
    fn a_short_sound_does_not_end_a_paused_film() {
        let (mut tracker, says) = (MediaTracker::default(), |playing| Some(player("com.apple.WebKit.GPU", 7, playing)));
        go(&mut tracker, 0..=5, &[webkit(7)], says(true), FILM);
        go(&mut tracker, 6..=20, &[webkit(7)], says(false), WINDOW);
        assert_eq!(go(&mut tracker, 21..=25, &[webkit(7), app('t')], says(false), WINDOW), media(Playback::Paused, Medium::Video, true));
        assert_eq!(go(&mut tracker, 26..=30, &[webkit(7)], says(false), WINDOW), media(Playback::Paused, Medium::Video, true));
    }

    #[test]
    fn a_video_may_let_go_of_the_screen_for_a_moment() {
        let (mut tracker, apps) = (MediaTracker::default(), [webkit(7)]);
        let says = || Some(player("com.apple.WebKit.GPU", 7, true));
        go(&mut tracker, 0..=5, &apps, says(), FILM);
        assert_eq!(go(&mut tracker, 6..=7, &apps, says(), WINDOW).medium, Medium::Video);
        assert_eq!(go(&mut tracker, 8..=9, &apps, says(), WINDOW).medium, Medium::Sound);
    }

    // On Windows nobody knows whose the player is, but what is silent is not in the list.
    #[test]
    fn a_player_of_nobody_tells_of_a_pause() {
        let mut tracker = MediaTracker::default();
        assert_eq!(go(&mut tracker, 0..=5, &[app('m')], Some(player("app.m", 0, true)), FILM).playback, Playback::Playing);
        assert_eq!(go(&mut tracker, 6..=10, &[], Some(player("app.m", 0, false)), WINDOW), media(Playback::Paused, Medium::Video, true));
    }

    #[test]
    fn a_source_owns_its_helpers_and_nobody_else() {
        let source = Source { apps: vec!["com.apple.WebKit.GPU".to_owned(), "com.apple.Safari".to_owned()], pids: vec![7] };
        assert!(source.owns(7, None) && source.owns(1, Some("com.apple.Safari")) && source.owns(1, Some("com.apple.safari.helper")));
        assert!(!source.owns(1, None) && !source.owns(1, Some("com.apple.SafariTechnologyPreview")) && !source.owns(1, Some("")));
    }
}
