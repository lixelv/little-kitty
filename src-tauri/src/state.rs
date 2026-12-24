//! What the app knows: the settings and the system's events. The pages are told when something changes.
use std::sync::mpsc::{self, RecvTimeoutError};
use std::sync::{Mutex, MutexGuard, PoisonError};
use std::thread;
use std::time::{Duration, Instant};

use cat_core::{AudioApp, AudioTracker, Config, ConfigStore, Event, InputEvent, Sensors, StatsStore};
use chrono::Datelike;
#[cfg(target_os = "macos")]
use mac_sensors::MacSensors;
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};

#[cfg(windows)]
use win_sensors::WinSensors;

use crate::{autostart, panel, tray};

#[cfg(target_os = "macos")]
pub const SENSORS: MacSensors = MacSensors;
#[cfg(windows)]
pub const SENSORS: WinSensors = WinSensors;
const POLL: Duration = Duration::from_secs(1);
/// The totals are written this often, and at the exit.
const WRITE: Duration = Duration::from_secs(60);

/// The same as `AppState` in src/rules.ts.
#[derive(Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppState {
    config: Config,
    config_error: Option<String>,
    events: Vec<Event>,
    supported: &'static [Event],
    input_allowed: bool,
    playing_apps: Vec<String>,
}

/// What the sensors said last.
#[derive(Default)]
struct Seen {
    events: Vec<Event>,
    input_allowed: bool,
    playing_apps: Vec<String>,
}

pub struct Core {
    store: Mutex<ConfigStore>,
    stats: Mutex<StatsStore>,
    seen: Mutex<Seen>,
    told: Mutex<Option<AppState>>,
}

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(PoisonError::into_inner)
}

impl Core {
    pub fn new(store: ConfigStore, stats: StatsStore) -> Core {
        Core { store: Mutex::new(store), stats: Mutex::new(stats), seen: Mutex::default(), told: Mutex::default() }
    }

    pub fn config(&self) -> Config {
        lock(&self.store).config().clone()
    }

    pub fn state(&self) -> AppState {
        let (config, config_error) = {
            let store = lock(&self.store);
            (store.config().clone(), store.error().map(str::to_owned))
        };
        let seen = lock(&self.seen);
        AppState { config, config_error, events: seen.events.clone(), supported: SENSORS.supported(), input_allowed: seen.input_allowed, playing_apps: seen.playing_apps.clone() }
    }
}

/// Tells the pages, the window and the menu, if there is something new.
pub fn tell(app: &AppHandle) {
    let core = app.state::<Core>();
    let state = core.state();
    let before = lock(&core.told).replace(state.clone());
    if before.as_ref() == Some(&state) {
        return;
    }
    let click_through = state.config.click_through;
    // Not while the app is being developed: it would be the unfinished one that starts.
    if !cfg!(debug_assertions) && before.as_ref().is_none_or(|b| b.config.autostart != state.config.autostart) {
        let _ = autostart::set(state.config.autostart);
    }
    if before.is_none_or(|b| b.config.click_through != click_through) {
        let handle = app.clone();
        let _ = app.run_on_main_thread(move || {
            panel::set_click_through(&handle, click_through);
            tray::show_click_through(&handle, click_through);
        });
    }
    let _ = app.emit("state", state);
}

pub fn save(app: &AppHandle, config: Config) -> Result<(), String> {
    let saved = lock(&app.state::<Core>().store).save(config);
    // Told after a failure too: it may have found the file broken.
    tell(app);
    saved
}

/// The apps with music in them, for the list of exceptions.
fn playing(apps: &[AudioApp]) -> Vec<String> {
    let mut ids: Vec<String> = apps.iter().filter(|app| app.output && !app.input && !app.bundle_id.is_empty()).map(|app| app.bundle_id.clone()).collect();
    ids.sort();
    ids.dedup();
    ids
}

pub fn year() -> i32 {
    chrono::Local::now().year()
}

/// What cannot be written now is written next time: the totals are still in memory.
pub fn save_stats(app: &AppHandle) {
    let _ = lock(&app.state::<Core>().stats).save(year());
}

/// Counts away from the keyboard's own thread: asking about a password field may take a while.
fn count(app: AppHandle) -> mpsc::Sender<(InputEvent, String)> {
    let (tell, told) = mpsc::channel::<(InputEvent, String)>();
    thread::spawn(move || {
        let mut written = Instant::now();
        loop {
            match told.recv_timeout(WRITE) {
                Ok((event, text)) => lock(&app.state::<Core>().stats).hear(&event, &text, || SENSORS.password_field()),
                Err(RecvTimeoutError::Timeout) => {}
                Err(RecvTimeoutError::Disconnected) => return save_stats(&app),
            }
            if written.elapsed() >= WRITE {
                save_stats(&app);
                written = Instant::now();
            }
        }
    });
    tell
}

/// The page is told only of the event: what was written is none of its business.
fn send(app: &AppHandle, counter: &mpsc::Sender<(InputEvent, String)>, event: InputEvent, text: &str) {
    let _ = counter.send((event.clone(), text.to_owned()));
    let _ = app.emit_to(panel::LABEL, "input", event);
}

/// Asks the system once a second. The file with the settings is read as often, so an edit by hand shows at once.
pub fn watch(app: AppHandle) {
    thread::spawn(move || {
        let start = Instant::now();
        let counter = count(app.clone());
        let mut audio = AudioTracker::default();
        let mut listening = false;
        let mut secure = false;
        loop {
            let core = app.state::<Core>();
            lock(&core.store).reload();
            let ignore = core.config().audio.ignore;
            let apps = SENSORS.audio_apps();
            let mut events = Vec::new();
            if audio.update(&apps, &ignore, start.elapsed()) {
                events.push(Event::AudioPlaying);
            }
            if SENSORS.airpods_connected() {
                events.push(Event::AirpodsConnected);
            }
            let input_allowed = SENSORS.input_allowed();
            *lock(&core.seen) = Seen { events, input_allowed, playing_apps: playing(&apps) };
            if input_allowed && !listening {
                let (handle, counter) = (app.clone(), counter.clone());
                listening = SENSORS.start_input(Box::new(move |event, text| send(&handle, &counter, event, text)));
            }
            // In a password field macOS gives no keys, releases neither.
            let was = std::mem::replace(&mut secure, SENSORS.secure_input());
            if secure && !was {
                send(&app, &counter, InputEvent::Reset, "");
            }
            tell(&app);
            thread::sleep(POLL);
        }
    });
}
