//! What the app knows: the settings and the system's events. The pages are told when something changes.
use std::cell::Cell;
use std::collections::{BTreeMap, BTreeSet};
use std::fs::File;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Condvar, Mutex, MutexGuard, PoisonError};
use std::thread;
use std::time::{Duration, Instant};

use cat_core::{
    AudioApp, Bluetooth, Buds, Clip, ClipFrom, ClipTracker, Config, ConfigStore, DrawnId, Drive, Engine, Event, Facts, Id, InputEvent, Kitty, Lang, Media, MediaTracker, Orders,
    Outage, Outcome, OwnFiles, OwnId, OwnThing, PRIZES, PrivateView, Prize, ProgressStore, Question, Sensors, Signals, Stick, SwitchStore, ThingStore, TriggerId, TriggerView,
    Workshop, app_things, lang, say, set_lang,
};
#[cfg(target_os = "macos")]
use mac_sensors::MacSensors;
use serde::{Serialize, Serializer};
use tauri::{AppHandle, Emitter, Manager};

#[cfg(windows)]
use win_sensors::WinSensors;

use crate::update::{self, Check, Update};
use crate::{autostart, follow, mcp, palette, panel, tray};

#[cfg(target_os = "macos")]
pub const SENSORS: MacSensors = MacSensors;
#[cfg(windows)]
pub const SENSORS: WinSensors = WinSensors;
const POLL: Duration = Duration::from_secs(1);
/// For so long a screenshot is news to the triggers.
const SHOT: Duration = Duration::from_secs(10);

/// The same as `AppState` in src/rules.ts.
#[derive(Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppState {
    lang: Lang,
    /// The language of the system.
    system_lang: Lang,
    config: Config,
    config_error: Option<String>,
    /// The ids of the triggers that are on.
    events: Vec<TriggerId>,
    triggers: Vec<TriggerView>,
    /// Those that belong to one thing each.
    privates: BTreeMap<DrawnId, PrivateView>,
    /// What triggers have told the things.
    orders: BTreeMap<String, Orders>,
    /// The user's own, and those of the app's that the user has changed.
    #[serde(serialize_with = "inside")]
    things: Things,
    /// What is wrong with their files.
    broken_things: BTreeMap<DrawnId, String>,
    media: Media,
    clip: Clip,
    /// A screenshot is saved only after a few seconds.
    shots_wait: bool,
    /// The app may not look where they are saved, so the cat does not hear of them.
    shots_denied: bool,
    drive: Drive,
    buds: Buds,
    bluetooth: Bluetooth,
    input_allowed: bool,
    playing_apps: Vec<String>,
    update: Option<Update>,
    check: Check,
    progress: Opened,
    prizes: &'static [Prize],
}

type Things = Arc<BTreeMap<DrawnId, OwnThing>>;
fn inside<S: Serializer>(things: &Things, to: S) -> Result<S::Ok, S::Error> {
    things.as_ref().serialize(to)
}

/// What typing has opened. The same as `Progress` in src/rules.ts.
#[derive(Clone, PartialEq, Serialize)]
struct Opened {
    /// Whole ones: the pages are told no oftener.
    minutes: u32,
    open: Vec<String>,
    all: bool,
    /// Earned, but the user has not seen it come yet.
    due: Option<&'static str>,
}

/// What the sensors said last.
#[derive(Default)]
struct Seen {
    /// None until the system has been asked: a guess would look like news to the triggers.
    facts: Option<Facts>,
    media: Media,
    buds: Buds,
    bluetooth: Bluetooth,
    input_allowed: bool,
    playing_apps: Vec<String>,
    shots_wait: bool,
}

pub struct Core {
    /// The language of the system.
    system: Lang,
    store: Mutex<ConfigStore>,
    progress: Mutex<ProgressStore>,
    /// When keys went down since the last look, not which: the keyboard does not wait while the progress is written.
    pressed: Mutex<Vec<Duration>>,
    seen: Mutex<Seen>,
    clip: Mutex<ClipTracker>,
    /// The last screenshot, for as long as the cat holds it.
    shot: Mutex<Option<PathBuf>>,
    shots_denied: AtomicBool,
    /// When the last one was made.
    shot_at: Mutex<Option<Instant>>,
    signals: Mutex<Signals>,
    engine: Engine,
    /// The user's own.
    pub triggers: OwnFiles,
    /// Beside the things that they belong to.
    pub privates: OwnFiles<DrawnId>,
    pub things: Mutex<ThingStore>,
    /// The text of a file that was opened with the app, until the settings have asked for it.
    pub opened: Mutex<Option<Result<String, String>>>,
    /// What the triggers said last; None until they have said anything.
    outcome: Mutex<Option<Outcome>>,
    answered: Condvar,
    /// What links have switched on.
    pub switches: Mutex<SwitchStore>,
    /// The things that the page has put on the cat.
    worn: Mutex<BTreeSet<String>>,
    update: Mutex<Option<Update>>,
    check: Mutex<Check>,
    told: Mutex<Option<AppState>>,
    /// Held while the pages are told: many threads do it, and the last word must be the newest.
    telling: Mutex<()>,
}

pub fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(PoisonError::into_inner)
}

impl Core {
    pub fn new(
        system: Lang,
        (store, progress, switches): (ConfigStore, ProgressStore, SwitchStore),
        engine: Engine,
        triggers: OwnFiles,
        privates: OwnFiles<DrawnId>,
        things: ThingStore,
    ) -> Core {
        Core {
            system,
            store: Mutex::new(store),
            progress: Mutex::new(progress),
            pressed: Mutex::default(),
            seen: Mutex::default(),
            clip: Mutex::default(),
            shot: Mutex::default(),
            shots_denied: AtomicBool::default(),
            shot_at: Mutex::default(),
            signals: Mutex::default(),
            engine,
            triggers,
            privates,
            things: Mutex::new(things),
            opened: Mutex::default(),
            outcome: Mutex::default(),
            answered: Condvar::new(),
            switches: Mutex::new(switches),
            worn: Mutex::default(),
            update: Mutex::default(),
            check: Mutex::default(),
            told: Mutex::default(),
            telling: Mutex::default(),
        }
    }

    pub fn config(&self) -> Config {
        let mut config = lock(&self.store).config().clone();
        config.fit(&lock(&self.things).things());
        config
    }

    pub fn is_open(&self, prize: &str) -> bool {
        lock(&self.progress).progress().has(prize)
    }

    /// Does something with the files of the things.
    pub fn shop<T>(&self, run: impl FnOnce(&Workshop) -> T) -> T {
        let things = lock(&self.things).files.clone();
        run(&Workshop { things: &things, privates: &self.privates, opened: &|prize| self.is_open(prize) })
    }

    /// Speaks the language that the settings ask for. What is wrong with the things was said in the one before.
    fn speak(&self) {
        let language = lock(&self.store).config().language;
        if set_lang(language.or(self.system)) {
            lock(&self.things).retell();
        }
    }

    pub fn state(&self) -> AppState {
        let config_error = {
            let store = lock(&self.store);
            store.error().map(|error| format!("{}\n{error}", store.path().display()))
        };
        let (things, broken_things) = {
            let store = lock(&self.things);
            (store.things(), store.errors())
        };
        let progress = {
            let store = lock(&self.progress);
            let progress = store.progress();
            Opened { minutes: progress.minutes as u32, open: progress.open.clone(), all: progress.all, due: store.due().map(|prize| prize.id) }
        };
        let drive = lock(&self.signals).drive;
        let Outcome { triggers, privates, orders, .. } = lock(&self.outcome).clone().unwrap_or_default();
        let seen = lock(&self.seen);
        AppState {
            lang: lang(),
            system_lang: self.system,
            config: self.config(),
            config_error,
            events: triggers.iter().filter(|trigger| trigger.on).map(|trigger| trigger.id.clone()).collect(),
            triggers,
            privates,
            orders,
            things,
            broken_things,
            media: seen.media,
            clip: lock(&self.clip).clip(),
            shots_wait: seen.shots_wait,
            shots_denied: self.shots_denied.load(Ordering::Relaxed),
            drive,
            buds: seen.buds,
            bluetooth: seen.bluetooth,
            input_allowed: seen.input_allowed,
            playing_apps: seen.playing_apps.clone(),
            update: lock(&self.update).clone(),
            check: *lock(&self.check),
            progress,
            prizes: PRIZES,
        }
    }
}

/// How long a page waits for the triggers' first word: without it the cat would have nothing on.
const FIRST: Duration = Duration::from_secs(2);

/// For a page that has just opened.
pub fn first(app: &AppHandle) -> AppState {
    let core = app.state::<Core>();
    drop(core.answered.wait_timeout_while(lock(&core.outcome), FIRST, |outcome| outcome.is_none()));
    core.state()
}

/// What links can switch, once the triggers have said anything.
#[cfg(target_os = "macos")]
pub fn switches(core: &Core) -> BTreeSet<String> {
    let (outcome, _) = core.answered.wait_timeout_while(lock(&core.outcome), FIRST, |outcome| outcome.is_none()).unwrap_or_else(PoisonError::into_inner);
    outcome.as_ref().map(|outcome| outcome.switches.clone()).unwrap_or_default()
}

/// The triggers have something new to say.
pub fn answer(app: &AppHandle, outcome: Outcome) {
    let core = app.state::<Core>();
    *lock(&core.outcome) = Some(outcome);
    core.answered.notify_all();
    tell(app);
}

/// The page has dressed the cat.
pub fn wears(app: &AppHandle, things: BTreeSet<String>) {
    let core = app.state::<Core>();
    *lock(&core.worn) = things;
    ask(&core);
}

/// Asks the triggers how things are now. They answer on a thread of their own.
pub fn ask(core: &Core) {
    let Some(mut facts) = lock(&core.seen).facts.clone() else { return };
    facts.drive = lock(&core.signals).drive.state != Stick::None;
    facts.screenshot = SENSORS.supported().contains(&Event::Screenshot).then(|| lock(&core.shot_at).is_some_and(|at| at.elapsed() < SHOT));
    facts.worn = lock(&core.worn).clone();
    facts.switched = lock(&core.switches).on().clone();
    let mut things = app_things();
    things.extend(lock(&core.things).things().iter().map(|(id, thing)| (id.to_string(), thing.can())));
    core.engine.see(Question { facts, off: core.config().triggers_off, things, lang: lang() });
}

/// Tells the pages, the window and the menu, if there is something new.
pub fn tell(app: &AppHandle) {
    let core = app.state::<Core>();
    let telling = lock(&core.telling);
    let state = core.state();
    let before = lock(&core.told).replace(state.clone());
    if before.as_ref() == Some(&state) {
        return;
    }
    let _ = app.emit("state", state.clone());
    drop(telling);
    let click_through = state.config.click_through;
    let spoken = before.as_ref().map(|b| b.lang);
    let worn = before.as_ref().map(|b| (b.config.color, b.config.accessories.clone(), b.config.outfits.clone()));
    // Not while the app is being developed: it would be the unfinished one that starts.
    if !cfg!(debug_assertions) && before.as_ref().is_none_or(|b| b.config.autostart != state.config.autostart) {
        let _ = autostart::set(state.config.autostart);
    }
    if before.as_ref().map_or(state.config.mcp, |b| b.config.mcp != state.config.mcp) {
        mcp::set(app, state.config.mcp);
    }
    // At first the windows are made as they should be.
    if let Some(before) = &before {
        if before.config.size != state.config.size {
            let handle = app.clone();
            let _ = app.run_on_main_thread(move || follow::resize(&handle));
        }
        if before.config.hidden != state.config.hidden {
            for window in [panel::LABEL, palette::LABEL].iter().filter_map(|label| app.get_webview_window(label)) {
                let _ = window.set_content_protected(state.config.hidden);
            }
        }
    }
    if before.is_none_or(|b| b.config.click_through != click_through) {
        let handle = app.clone();
        let _ = app.run_on_main_thread(move || {
            panel::set_click_through(&handle, click_through);
            tray::show_click_through(&handle, click_through);
        });
    }
    if spoken != Some(state.lang) {
        let handle = app.clone();
        let _ = app.run_on_main_thread(move || tray::speak(&handle));
    }
    let dressed = |config: &Config| (config.color, config.accessories.clone(), config.outfits.clone());
    if worn.as_ref() != Some(&dressed(&state.config)) {
        let (handle, config) = (app.clone(), state.config.clone());
        let _ = app.run_on_main_thread(move || tray::show_outfits(&handle, &config));
    }
}

/// Asks GitHub for a newer version. The pages see that it is being asked only when the user did it: without a network
/// it is tried too often. Whether there was an answer.
pub fn check(app: &AppHandle, by_user: bool) -> bool {
    let core = app.state::<Core>();
    if by_user && std::mem::replace(&mut *lock(&core.check), Check::Checking) == Check::Checking {
        return true;
    }
    tell(app);
    let start = Instant::now();
    let found = update::look(&app.package_info().version.to_string());
    if by_user {
        // Too quick an answer looks as if nothing was pressed.
        thread::sleep(Duration::from_millis(500).saturating_sub(start.elapsed()));
    }
    {
        let mut check = lock(&core.check);
        // The user's own question is answered by its own answer.
        if by_user || *check != Check::Checking {
            *check = match found {
                Ok(Some(_)) => Check::Idle,
                Ok(None) => Check::Latest,
                Err(_) => Check::Failed,
            };
        }
    }
    let answered = found.is_ok();
    if let Ok(Some(version)) = found {
        offer(app, version);
    }
    tell(app);
    answered
}

/// There is a newer version. One that is being installed is left in peace.
fn offer(app: &AppHandle, version: String) {
    {
        let core = app.state::<Core>();
        let mut update = lock(&core.update);
        if update.as_ref().is_some_and(|u| u.installing || u.version == version) {
            return;
        }
        *update = Some(Update { version: version.clone(), installing: false, error: None });
    }
    let handle = app.clone();
    let _ = app.run_on_main_thread(move || tray::show_update(&handle, &version));
    tell(app);
}

/// The newer version there is.
pub fn offered(app: &AppHandle) -> Option<String> {
    lock(&app.state::<Core>().update).as_ref().map(|update| update.version.clone())
}

/// Installs what was offered, once at a time. On success the app does not come back from here.
pub fn install(app: &AppHandle) {
    let change = |installing, error| {
        let core = app.state::<Core>();
        let mut update = lock(&core.update);
        let offered = update.as_mut().filter(|u| u.installing != installing)?;
        (offered.installing, offered.error) = (installing, error);
        Some(offered.version.clone())
    };
    let Some(version) = change(true, None) else { return };
    tell(app);
    if let Err(error) = update::install(app, &version) {
        change(false, Some(error));
        tell(app);
    }
}

pub fn save(app: &AppHandle, mut config: Config) -> Result<(), String> {
    let core = app.state::<Core>();
    config.language = config.language.settled(core.system);
    let saved = lock(&core.store).save(config);
    core.speak();
    ask(&core);
    // Told after a failure too: it may have found the file broken.
    tell(app);
    saved
}

/// The files of the user's own things have changed.
pub fn see_things(app: &AppHandle) {
    let core = app.state::<Core>();
    lock(&core.things).reload();
    ask(&core);
    tell(app);
}

/// Keeps a thing and its triggers that have come in a file.
pub fn add_kitty(app: &AppHandle, kitty: &Kitty) -> Result<OwnId, String> {
    let core = app.state::<Core>();
    let rule = kitty.unpack(&lock(&core.things).files, &core.triggers, &core.privates)?;
    let Id::Own(id) = rule.id.clone() else { return Err(String::new()) };
    lock(&core.things).reload();
    let mut config = core.config();
    config.add(rule);
    save(app, config)?;
    Ok(id)
}

/// A file was opened with the app: the settings show what is in it.
pub fn open_kitty(app: &AppHandle, file: &Path) {
    *lock(&app.state::<Core>().opened) = Some(read_kitty(file));
    tray::open_settings(app);
    let _ = app.emit("kitty", ());
}

pub fn read_kitty(file: &Path) -> Result<String, String> {
    if file.extension().is_none_or(|ending| !ending.eq_ignore_ascii_case(cat_core::ENDING)) {
        return Err(say!(not_a_kitty(cat_core::ENDING)));
    }
    // More than that would not be read anyway.
    let mut text = String::new();
    File::open(file).and_then(|file| file.take(4 * 1024 * 1024).read_to_string(&mut text)).map_err(|error| error.to_string())?;
    Ok(text)
}

/// The thing goes with its triggers, and its lines in the lists. It can be brought back, without them. One of the app's is as it
/// came and is worn as at first.
/// With `only` it goes for good, and only while its file still is just that.
pub fn delete_thing(app: &AppHandle, id: &DrawnId, only: Option<&OwnThing>) -> Result<(), String> {
    let core = app.state::<Core>();
    let files = lock(&core.things).files.clone();
    match only {
        Some(thing) if files.read(id).and_then(|text| OwnThing::parse(&text)).as_ref() != Ok(thing) => return Ok(()),
        Some(_) => files.erase(id),
        None => core.shop(|shop| shop.delete(id))?,
    }
    lock(&core.things).reload();
    let mut config = core.config();
    match id.own() {
        Some(id) => config.forget(&id),
        None => config.reset(&id.thing()),
    }
    save(app, config)
}

/// The cat has shown the user what they have earned.
pub fn take(app: &AppHandle, prize: &str) {
    lock(&app.state::<Core>().progress).take(prize);
    tell(app);
}

/// Opens everything at once, or goes back to what was earned.
pub fn open_all(app: &AppHandle) {
    lock(&app.state::<Core>().progress).open_all();
    tell(app);
}

/// Has something been copied? Asked on the main thread, ten times a second.
pub fn look_at_clip(app: &AppHandle) {
    let core = app.state::<Core>();
    let on = lock(&core.store).config().clipboard;
    let new = lock(&core.clip).see(on, SENSORS.clip_changes(), || SENSORS.clip_kind());
    if new {
        *lock(&core.shot) = None;
        tell(app);
    }
}

/// The screenshot in the cat's paws.
pub fn shot(app: &AppHandle) -> Option<PathBuf> {
    let core = app.state::<Core>();
    (lock(&core.clip).clip().from == ClipFrom::Shot).then(|| lock(&core.shot).clone()).flatten()
}

/// Tells the pages at once of what the system tells at once.
pub fn listen(app: &AppHandle) {
    let app = app.clone();
    SENSORS.start_signals(Arc::new(move |signal| {
        let core = app.state::<Core>();
        let news = lock(&core.signals).hear(signal);
        if news {
            ask(&core);
            tell(&app);
        }
    }));
}

/// Screenshots, wherever the user may let the app look. On a thread of its own: macOS asks the user, and the answer may take long.
pub fn watch_shots(app: AppHandle) {
    thread::spawn(move || {
        let mut looks_in = None;
        loop {
            let core = app.state::<Core>();
            let config = core.config();
            // Without the clipboard only for whatever is worn for it: macOS asks the user for the folder.
            let wanted = lock(&core.outcome).as_ref().is_some_and(|outcome| outcome.privates_read_shots || config.waits_for(&outcome.reads_shots));
            if config.clipboard || wanted {
                let folder = SENSORS.shots_folder();
                let denied = folder.is_none();
                if folder.is_some() && folder != looks_in {
                    let shots = app.clone();
                    // What was hidden from a search stays so, it takes a new one.
                    let _ = app.run_on_main_thread(move || {
                        SENSORS.start_shots(Box::new(move |file| {
                            let core = shots.state::<Core>();
                            *lock(&core.shot_at) = Some(Instant::now());
                            ask(&core);
                            if lock(&core.clip).shot() {
                                *lock(&core.shot) = Some(file);
                                tell(&shots);
                            }
                        }));
                    });
                }
                looks_in = folder;
                if core.shots_denied.swap(denied, Ordering::Relaxed) != denied {
                    tell(&app);
                }
            }
            thread::sleep(POLL);
        }
    });
}

/// Something was dropped on the cat: from now on it is in the clipboard.
pub fn keep_dropped(app: &AppHandle, files: &[PathBuf]) {
    let core = app.state::<Core>();
    if !lock(&core.store).config().clipboard || !SENSORS.keep_dropped(files) {
        return;
    }
    lock(&core.clip).expect_drop();
    look_at_clip(app);
}

/// The last minutes, before the app quits.
pub fn save_progress(app: &AppHandle) {
    save_minutes(&app.state::<Core>(), Duration::MAX);
}

fn save_minutes(core: &Core, now: Duration) {
    let pressed = std::mem::take(&mut *lock(&core.pressed));
    let mut progress = lock(&core.progress);
    for at in pressed {
        progress.key(at);
    }
    progress.save_at_times(now);
}

/// The apps with music in them, for the list of exceptions.
fn playing(apps: &[AudioApp]) -> Vec<String> {
    let mut ids: Vec<String> = apps.iter().filter(|app| app.output && !app.input && !app.bundle_id.is_empty()).map(|app| app.bundle_id.clone()).collect();
    ids.sort();
    ids.dedup();
    ids
}

/// The page hears of the wheel no more often.
const SCROLL: Duration = Duration::from_millis(100);

fn send(app: &AppHandle, event: InputEvent) {
    let _ = app.emit_to(panel::LABEL, "input", event);
}

/// Asks the system once a second. The file with the settings is read as often, so an edit by hand shows at once.
pub fn watch(app: AppHandle) {
    thread::spawn(move || {
        let start = Instant::now();
        let mut audio = MediaTracker::default();
        let mut outage = Outage::default();
        let mut listening = false;
        let mut secure = false;
        loop {
            let core = app.state::<Core>();
            lock(&core.store).reload();
            core.speak();
            lock(&core.things).reload();
            let config = core.config();
            let ignore = config.audio.ignore.clone();
            let apps = SENSORS.audio_apps();
            let player = if audio.asks(&apps, &ignore) {
                SENSORS.player()
            } else {
                SENSORS.forget_player();
                None
            };
            let now = start.elapsed();
            let shows = audio.update(&apps, player.as_ref(), SENSORS.tells_player(), &ignore, now).map(|source| SENSORS.shows(source)).unwrap_or_default();
            let media = audio.see(shows, now);
            let buds = SENSORS.airpods();
            let can = |event| SENSORS.supported().contains(&event);
            // Only while something is worn for it.
            let wanted = {
                let outcome = lock(&core.outcome);
                outcome.as_ref().is_some_and(|outcome| outcome.privates_read_focus || config.waits_for(&outcome.reads_focus))
            };
            let focus = SENSORS.focus(wanted);
            let online = lock(&core.signals).online;
            let facts = Facts {
                online: !outage.see(online, now),
                media,
                battery: SENSORS.battery(),
                locked: SENSORS.locked(),
                airpods: can(Event::AirpodsConnected).then_some(buds.is_some()),
                focus: (wanted && can(Event::Focus)).then_some(focus),
                ..Facts::default()
            };
            let input_allowed = SENSORS.input_allowed();
            *lock(&core.seen) = Seen {
                facts: Some(facts),
                media,
                buds: buds.unwrap_or_default(),
                bluetooth: SENSORS.bluetooth(),
                input_allowed,
                playing_apps: playing(&apps),
                shots_wait: SENSORS.shots_wait(),
            };
            ask(&core);
            if input_allowed && !listening {
                let handle = app.clone();
                let scrolled = Cell::new(None::<Instant>);
                listening = SENSORS.start_input(Box::new(move |event| {
                    // Counted, not remembered: which key it was does not matter.
                    if matches!(event, InputEvent::KeyDown { repeat: false, .. }) {
                        lock(&handle.state::<Core>().pressed).push(start.elapsed());
                    }
                    // A trackpad tells of it a hundred times a second.
                    if event == InputEvent::Scroll {
                        if scrolled.get().is_some_and(|at| at.elapsed() < SCROLL) {
                            return;
                        }
                        scrolled.set(Some(Instant::now()));
                    }
                    let closes = matches!(event, InputEvent::KeyDown { code: "Escape", .. } | InputEvent::Buttons { held: 1.. });
                    if closes && palette::is_open(&handle) {
                        let (app, escape) = (handle.clone(), matches!(event, InputEvent::KeyDown { .. }));
                        let _ = handle.run_on_main_thread(move || if escape { palette::close(&app) } else { palette::press(&app) });
                    }
                    send(&handle, event);
                }));
            }
            if !input_allowed && listening {
                SENSORS.stop_input();
                listening = false;
                // Whatever was held will not be let go.
                send(&app, InputEvent::Reset);
            }
            // In a password field macOS gives no keys, releases neither.
            let was = std::mem::replace(&mut secure, SENSORS.secure_input());
            if secure && !was {
                send(&app, InputEvent::Reset);
            }
            save_minutes(&core, start.elapsed());
            tell(&app);
            thread::sleep(POLL);
        }
    });
}
