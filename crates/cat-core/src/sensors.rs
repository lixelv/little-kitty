use std::path::PathBuf;
use std::sync::Arc;

use serde::{Deserialize, Serialize};

use crate::{Apps, Battery, ClipKind, Clock, RunningApp, Signal};

/// What an accessory can be worn at. `Always` and those of the calendar are the page's own; a system reports the rest.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Event {
    Always,
    NewYear,
    Spring,
    Summer,
    Autumn,
    Winter,
    /// The first of September.
    KnowledgeDay,
    /// The last three days of October.
    Halloween,
    /// Only sound: music.
    AudioPlaying,
    /// These two also while it is paused.
    VideoPlaying,
    VideoFullscreen,
    AirpodsConnected,
    /// "Do Not Disturb", or another Focus.
    Focus,
    /// There has been no network for a while.
    Offline,
    /// A USB stick or a card is in.
    Drive,
    /// The screen was photographed a moment ago.
    Screenshot,
}

/// Which AirPods are in the ears; both also when nobody knows.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Buds {
    #[default]
    Both,
    Left,
    Right,
}

/// May the app listen to Bluetooth?
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Bluetooth {
    #[default]
    Unasked,
    Denied,
    Allowed,
}

/// An app that has sound open right now.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct AudioApp {
    pub bundle_id: String,
    /// 0 when it is not one process.
    pub pid: u32,
    /// It plays.
    pub output: bool,
    /// It listens to the microphone.
    pub input: bool,
}

/// What the system's own "Now Playing" is about: one app, the last that played.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Player {
    pub app: String,
    /// The app the user knows it as, if it is another one: Safari plays in a helper.
    pub owner: Option<String>,
    /// 0 when nobody knows: then it says nothing about the apps that have sound open.
    pub pid: u32,
    /// Otherwise it is paused.
    pub playing: bool,
}

/// Whose sound it is, for a look at its windows.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Source {
    pub apps: Vec<String>,
    pub pids: Vec<u32>,
}

impl Source {
    /// Is that process one of its own? `app` is what the process is called, if anybody knows.
    pub fn owns(&self, pid: u32, app: Option<&str>) -> bool {
        self.pids.contains(&pid) || app.is_some_and(|app| self.apps.iter().any(|own| same_app(own, app)))
    }
}

/// An app and its helpers: "com.google.Chrome" and "com.google.chrome.helper".
pub(crate) fn same_app(a: &str, b: &str) -> bool {
    let (a, b) = (a.to_lowercase(), b.to_lowercase());
    let within = |long: &str, short: &str| !short.is_empty() && long.strip_prefix(short).is_some_and(|rest| rest.is_empty() || rest.starts_with('.'));
    within(&a, &b) || within(&b, &a)
}

/// What is to be seen of a source.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Shows {
    pub video: bool,
    pub fullscreen: bool,
}

/// Whether something plays on this computer.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Playback {
    #[default]
    None,
    Playing,
    /// What has just played was paused and may go on.
    Paused,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Medium {
    /// Only sound; also when nobody knows.
    #[default]
    Sound,
    Video,
}

/// What plays. The same as `Media` in src/rules.ts, where it says what the pages may count on.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
pub struct Media {
    pub playback: Playback,
    pub medium: Medium,
    /// The app that plays has a window over a whole screen.
    pub fullscreen: bool,
}

impl Media {
    /// The events that it means.
    pub fn events(self) -> Vec<Event> {
        match (self.playback, self.medium) {
            (Playback::Playing, Medium::Sound) => vec![Event::AudioPlaying],
            (Playback::Playing | Playback::Paused, Medium::Video) if self.fullscreen => vec![Event::VideoPlaying, Event::VideoFullscreen],
            (Playback::Playing | Playback::Paused, Medium::Video) => vec![Event::VideoPlaying],
            _ => Vec::new(),
        }
    }
}

/// What the page is told about the keyboard and the mouse. Codes are those of the browser's `KeyboardEvent.code`.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(tag = "kind", rename_all = "kebab-case")]
pub enum InputEvent {
    KeyDown {
        code: &'static str,
        repeat: bool,
        meta: bool,
        ctrl: bool,
        alt: bool,
    },
    KeyUp {
        code: &'static str,
    },
    /// 1 is the left button, 2 the right one, 4 the middle one, 8 back, 16 forward, as in `PointerEvent.buttons`.
    Buttons {
        held: u8,
    },
    /// The wheel turns, or two fingers scroll. Where to and how far nobody needs to know.
    Scroll,
    /// Some releases may have been missed: nothing is held any more.
    Reset,
}

/// What a system must tell about itself: macOS in `mac-sensors`, Windows in `win-sensors`.
pub trait Sensors: Send + Sync + 'static {
    /// The events this system can notice.
    fn supported(&self) -> &'static [Event];
    /// The first of the languages that the user has chosen for the system, like "en-US".
    fn language(&self) -> String;
    fn audio_apps(&self) -> Vec<AudioApp>;
    /// None also when the system does not tell.
    fn player(&self) -> Option<Player>;
    /// False once it has been found out that the system does not tell of the player.
    fn tells_player(&self) -> bool {
        true
    }
    /// Nothing plays: `player` will not be asked for a while.
    fn forget_player(&self);
    fn shows(&self, source: &Source) -> Shows;
    /// The AirPods connected to this computer. None if there are none, or if it is known that neither is in an ear.
    fn airpods(&self) -> Option<Buds>;
    /// Is a Focus on? Asked every second; when nothing is worn for it, it is not `wanted`, and nobody need listen.
    fn focus(&self, _wanted: bool) -> bool {
        false
    }
    /// The user's own time; `uptime` is not its business.
    fn now(&self) -> Clock;
    /// The apps that are open, and the one in front.
    fn apps(&self) -> Apps;
    /// Those that can be opened, as far as the system tells.
    fn installed(&self) -> Vec<RunningApp> {
        Vec::new()
    }
    fn battery(&self) -> Option<Battery>;
    /// Is the screen locked? None when nobody knows.
    fn locked(&self) -> Option<bool>;
    fn bluetooth(&self) -> Bluetooth;
    /// The system asks the user.
    fn request_bluetooth(&self);
    fn input_allowed(&self) -> bool;
    fn request_input(&self);
    /// A password is being typed and the system hides it: no key reaches us, and neither do releases.
    fn secure_input(&self) -> bool;
    /// False without the permission.
    fn start_input(&self, on: Box<dyn Fn(InputEvent) + Send>) -> bool;
    /// The permission was taken back: what listened is dead for good, and `start_input` may be called once it is given again.
    fn stop_input(&self) {}
    /// Tells what happens around the cat, from any thread, and first how things are. Called once, on the main thread.
    fn start_signals(&self, tell: Arc<dyn Fn(Signal) + Send + Sync>);
    /// Where the stick that came last can be opened.
    fn drive(&self) -> Option<PathBuf>;
    /// The clipboard's own number of what is in it: another one after every copy.
    fn clip_changes(&self) -> u64;
    /// Without looking at the contents. None while somebody else holds the clipboard: ask again.
    fn clip_kind(&self) -> Option<ClipKind>;
    /// Copies what has just been dropped on the cat. False if it cannot hold that.
    fn keep_dropped(&self, files: &[PathBuf]) -> bool;
    /// Tells of every picture of the screen that is saved from now on. Called on the main thread, again when it may open another folder.
    fn start_shots(&self, _on: Box<dyn Fn(PathBuf)>) {}
    /// Where they are saved; None if the app may not look there. The system may ask the user first, and this waits for the answer.
    fn shots_folder(&self) -> Option<PathBuf> {
        Some(PathBuf::new())
    }
    /// The system shows a screenshot in the corner for a few seconds before it saves it.
    fn shots_wait(&self) -> bool {
        false
    }
    /// From now on it saves them at once.
    fn save_shots_at_once(&self) {}
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn headphones_are_for_music_and_popcorn_for_a_film() {
        use {Event::*, Medium::*};
        let events = |playback, medium, fullscreen| Media { playback, medium, fullscreen }.events();
        assert_eq!(events(Playback::Playing, Sound, false), [AudioPlaying]);
        // Music from an app over the whole screen is still music.
        assert_eq!(events(Playback::Playing, Sound, true), [AudioPlaying]);
        assert_eq!(events(Playback::Paused, Sound, false), []);
        assert_eq!(events(Playback::Playing, Video, false), [VideoPlaying]);
        for playback in [Playback::Playing, Playback::Paused] {
            assert_eq!(events(playback, Video, true), [VideoPlaying, VideoFullscreen]);
        }
        assert_eq!(events(Playback::None, Sound, false), []);
    }

    /// The names that `Media` in src/rules.ts has.
    #[test]
    fn the_page_knows_these_names() {
        let json = |media: Media| serde_json::to_string(&media).unwrap();
        assert_eq!(json(Media::default()), r#"{"playback":"none","medium":"sound","fullscreen":false}"#);
        assert_eq!(json(Media { playback: Playback::Playing, medium: Medium::Video, fullscreen: true }), r#"{"playback":"playing","medium":"video","fullscreen":true}"#);
        assert_eq!(serde_json::to_string(&Playback::Paused).unwrap(), r#""paused""#);
    }
}
