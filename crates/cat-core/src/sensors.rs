use serde::{Deserialize, Serialize};

/// What an accessory can be worn at. `Always` and those of the calendar are the page's own; a system reports the rest.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Event {
    Always,
    NewYear,
    Winter,
    /// The first of September.
    KnowledgeDay,
    /// The last three days of October.
    Halloween,
    AudioPlaying,
    AirpodsConnected,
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
    /// It plays.
    pub output: bool,
    /// It listens to the microphone.
    pub input: bool,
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
    fn audio_apps(&self) -> Vec<AudioApp>;
    /// The AirPods connected to this computer. None if there are none, or if it is known that neither is in an ear.
    fn airpods(&self) -> Option<Buds>;
    fn bluetooth(&self) -> Bluetooth;
    /// The system asks the user.
    fn request_bluetooth(&self);
    fn input_allowed(&self) -> bool;
    fn request_input(&self);
    /// A password is being typed and the system hides it: no key reaches us, and neither do releases.
    fn secure_input(&self) -> bool;
    /// False without the permission.
    fn start_input(&self, on: Box<dyn Fn(InputEvent) + Send>) -> bool;
}
