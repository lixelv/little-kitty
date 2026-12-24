use serde::{Deserialize, Serialize};

/// What an accessory can be worn at. `Always` and `NewYear` are the page's own; a system reports the rest.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Event {
    Always,
    NewYear,
    AudioPlaying,
    AirpodsConnected,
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
    /// Some releases may have been missed: nothing is held any more.
    Reset,
}

/// Told about an event and the text the key writes in the current layout, empty when it writes none. The text is for `StatsStore` alone.
pub type OnInput = Box<dyn Fn(InputEvent, &str) + Send>;

/// What a system must tell about itself: macOS in `mac-sensors`, Windows in `win-sensors`.
pub trait Sensors: Send + Sync + 'static {
    /// The events this system can notice.
    fn supported(&self) -> &'static [Event];
    fn audio_apps(&self) -> Vec<AudioApp>;
    fn airpods_connected(&self) -> bool;
    fn input_allowed(&self) -> bool;
    fn request_input(&self);
    /// A password is being typed and the system hides it: no key reaches us, and neither do releases.
    fn secure_input(&self) -> bool;
    /// Whether the focus is in a password field. True when that cannot be told.
    fn password_field(&self) -> bool;
    /// False without the permission.
    fn start_input(&self, on: OnInput) -> bool;
}
