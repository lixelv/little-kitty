use std::collections::{BTreeMap, BTreeSet};
use std::path::PathBuf;
use std::sync::Mutex;

use cat_core::{Clock, Config, DEFAULTS, DrawnId, ENDING, Facts, Kitty, Offer, OwnId, OwnThing, RunningApp, Script, Sensors, Template, TriggerId, name_of, template_of};
use serde::Serialize;
use serde_json::Value;
use tauri::ipc::{InvokeBody, Request};
use tauri::{AppHandle, Emitter, Manager, State};

use crate::state::{self, AppState, Core, SENSORS, lock};
use crate::{follow, mcp, palette, panel, tray, update};

/// Off the main thread: at first it waits for the triggers.
#[tauri::command(async)]
pub fn get_state(app: AppHandle) -> AppState {
    state::first(&app)
}

/// The things that are on the cat now, for the triggers.
#[tauri::command]
pub fn wears(app: AppHandle, things: BTreeSet<String>) {
    state::wears(&app, things);
}

#[tauri::command]
pub fn save_config(app: AppHandle, config: Config) -> Result<(), String> {
    state::save(&app, config)
}

/// A trigger's file, and the form that has written it.
#[derive(Serialize)]
pub struct TriggerFile {
    text: String,
    form: Option<(String, Template)>,
}

#[tauri::command]
pub fn read_trigger(core: State<'_, Core>, id: TriggerId) -> Result<TriggerFile, String> {
    let text = match &id {
        TriggerId::Own(id) => core.triggers.read(id)?,
        TriggerId::App(event) => DEFAULTS.iter().find(|(other, _)| other == event).map(|(_, text)| (*text).to_owned()).unwrap_or_default(),
    };
    Ok(TriggerFile { form: template_of(&text), text })
}

/// The script that a form makes.
#[tauri::command]
pub fn write_template(name: String, template: Template) -> Result<String, String> {
    template.lua(&name)
}

/// Written over the one with this id, or a new one, named as the script calls itself. A script with a mistake is kept, too:
/// the page shows what is wrong.
#[tauri::command(async)]
pub fn save_trigger(core: State<'_, Core>, id: Option<OwnId>, text: String) -> Result<OwnId, String> {
    let name = Script::load(&text, &Facts::default(), &Clock::default()).map_or_else(|_| String::new(), |script| script.name().to_owned());
    let id = core.triggers.write(id, &name, &text)?;
    state::ask(&core);
    Ok(id)
}

#[tauri::command]
pub fn delete_trigger(core: State<'_, Core>, id: OwnId) -> Result<(), String> {
    core.triggers.delete(&id)?;
    state::ask(&core);
    Ok(())
}

/// Written over the one with this id, or a new one. One with a mistake is not kept: the page makes none. A thing of the app's comes
/// without what is locked, and is kept with it.
#[tauri::command(async)]
pub fn save_thing(app: AppHandle, core: State<'_, Core>, id: Option<DrawnId>, thing: OwnThing) -> Result<DrawnId, String> {
    let id = core.shop(|shop| shop.save(id, thing, false))?;
    state::see_things(&app);
    Ok(id)
}

/// `only`: there is nothing in it to bring back, unless somebody else has changed it.
#[tauri::command(async)]
pub fn delete_thing(app: AppHandle, id: DrawnId, only: Option<OwnThing>) -> Result<(), String> {
    state::delete_thing(&app, &id, only.as_ref())
}

/// What the settings have tried on last.
static TRIED: Mutex<Option<DrawnId>> = Mutex::new(None);

/// On the cat itself, for half a minute.
#[tauri::command]
pub fn try_on(app: AppHandle, core: State<'_, Core>, id: DrawnId, look: Option<String>) -> Result<(), String> {
    core.shop(|shop| shop.show(&id))?;
    mcp::try_on(&app, &id, look.as_deref())?;
    *lock(&TRIED) = Some(id);
    Ok(())
}

/// It is not needed on the cat any more. Another thing that is tried on stays.
#[tauri::command]
pub fn end_trial(app: AppHandle, id: DrawnId) {
    let _ = app.emit_to(panel::LABEL, "trial-over", id);
}

/// The window of the settings is gone. Its page cannot tell of it: it is gone before its words arrive.
pub fn settings_closed(app: &AppHandle) {
    let tried = lock(&TRIED).take();
    if let Some(id) = tried {
        end_trial(app.clone(), id);
    }
}

/// What can be brought back as it was before the last change, and how it was called.
#[derive(Serialize)]
pub struct Kept {
    things: BTreeMap<DrawnId, String>,
    triggers: BTreeMap<OwnId, String>,
    /// The triggers that belong to these things only.
    privates: BTreeMap<DrawnId, String>,
}
#[tauri::command(async)]
pub fn kept(core: State<'_, Core>) -> Kept {
    let things = lock(&core.things).files.clone();
    Kept {
        things: things.names_to_restore(|text| OwnThing::parse(text).ok().map(|thing| thing.name)),
        triggers: core.triggers.names_to_restore(name_of),
        privates: core.privates.names_to_restore(name_of),
    }
}

/// The triggers that belong to one thing only; none is an empty text.
#[tauri::command(async)]
pub fn read_private(core: State<'_, Core>, id: DrawnId) -> Result<String, String> {
    if core.privates.has(&id) { core.privates.read(&id) } else { Ok(String::new()) }
}

/// One with a mistake is kept, too: the page shows what is wrong. An empty text takes them away.
#[tauri::command(async)]
pub fn save_private(core: State<'_, Core>, id: DrawnId, text: String) -> Result<(), String> {
    core.shop(|shop| shop.save_private(&id, &text, false))?;
    state::ask(&core);
    Ok(())
}

#[tauri::command(async)]
pub fn restore_private(core: State<'_, Core>, id: DrawnId) -> Result<(), String> {
    core.privates.restore(&id)?;
    state::ask(&core);
    Ok(())
}

#[tauri::command(async)]
pub fn restore_thing(app: AppHandle, core: State<'_, Core>, id: DrawnId) -> Result<(), String> {
    core.shop(|shop| shop.restore(&id))?;
    state::see_things(&app);
    Ok(())
}

#[tauri::command(async)]
pub fn restore_trigger(core: State<'_, Core>, id: OwnId) -> Result<(), String> {
    core.triggers.restore(&id)?;
    state::ask(&core);
    Ok(())
}

/// Writes the thing and its triggers into one file among the downloads, and shows it there. `named`: a thing of the app's as the
/// page has it, with its names in the language that is spoken.
#[tauri::command(async)]
pub fn export_thing(app: AppHandle, core: State<'_, Core>, id: DrawnId, named: Option<OwnThing>) -> Result<PathBuf, String> {
    let kept = core.shop(|shop| shop.show(&id))?;
    let thing = named.filter(|_| id.own().is_none()).unwrap_or(kept);
    thing.check()?;
    let config = core.config();
    let kitty = Kitty::pack(&id, &thing, config.accessories.iter().find(|rule| rule.id == id.thing()), &core.triggers, &core.privates)?;
    let folder = app.path().download_dir().map_err(|error| error.to_string())?;
    // Whatever a name has that a file may not.
    let name: String = thing.name.chars().map(|c| if c.is_alphanumeric() || " -_().,!".contains(c) { c } else { '-' }).collect();
    let name = name.trim_matches(['.', ' ']);
    let name = if name.is_empty() { id.as_str() } else { name };
    let file = (1..).map(|n| folder.join(if n == 1 { format!("{name}.{ENDING}") } else { format!("{name} {n}.{ENDING}") })).find(|file| !file.exists()).ok_or("")?;
    std::fs::write(&file, kitty.to_text()).map_err(|error| error.to_string())?;
    let _ = update::reveal(&file);
    Ok(file)
}

/// The text of the file that was opened with the app, once.
#[tauri::command]
pub fn opened_kitty(core: State<'_, Core>) -> Result<Option<String>, String> {
    lock(&core.opened).take().transpose()
}

/// The text of a file that was dropped on the settings.
#[tauri::command(async)]
pub fn read_kitty(file: PathBuf) -> Result<String, String> {
    state::read_kitty(&file)
}

/// What is in it. Nothing of it is kept or run.
#[tauri::command]
pub fn look_at_kitty(text: String) -> Result<Offer, String> {
    Ok(Kitty::parse(&text)?.offer())
}

#[tauri::command(async)]
pub fn add_kitty(app: AppHandle, text: String) -> Result<OwnId, String> {
    state::add_kitty(&app, &Kitty::parse(&text)?)
}

/// What the user tells Claude Code once, to let it know of the cat.
#[tauri::command]
pub fn mcp_command() -> Result<String, String> {
    let app = std::env::current_exe().map_err(|error| error.to_string())?;
    Ok(format!("claude mcp add --scope user littlekitty -- \"{}\" mcp", app.display()))
}

/// The cat's page has drawn what it was asked to.
#[tauri::command]
pub fn shot(png: String) {
    mcp::drawn(png);
}

/// What a trigger can wait for: the apps that are open and those that are installed.
#[tauri::command(async)]
pub fn known_apps() -> Vec<RunningApp> {
    let mut apps = SENSORS.apps().running;
    for app in SENSORS.installed() {
        if !apps.iter().any(|other| other.id == app.id) {
            apps.push(app);
        }
    }
    apps.sort_by_key(|app| app.name.to_lowercase());
    apps
}

/// macOS asks by itself only once, so the right page of its settings is opened as well.
#[tauri::command]
pub fn request_input() -> Result<(), String> {
    SENSORS.request_input();
    #[cfg(target_os = "macos")]
    std::process::Command::new("open").arg("x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent").spawn().map_err(|e| e.to_string())?;
    Ok(())
}

/// Where the links for the triggers of the kind "Shortcut" go.
#[tauri::command]
pub fn open_shortcuts() -> Result<(), String> {
    #[cfg(target_os = "macos")]
    std::process::Command::new("open").arg("shortcuts://").spawn().map_err(|e| e.to_string())?;
    Ok(())
}

/// Puts a link into the clipboard that turns such a trigger on, off or the other way round.
#[tauri::command]
pub fn copy_link(way: &str, key: &str) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        use std::io::Write;
        use std::process::{Command, Stdio};

        let link = crate::links::link(way, key).ok_or("no such link")?;
        let mut copy = Command::new("/usr/bin/pbcopy").stdin(Stdio::piped()).spawn().map_err(|e| e.to_string())?;
        // Dropped at once: pbcopy waits for the end.
        copy.stdin.take().ok_or("no input")?.write_all(link.as_bytes()).map_err(|e| e.to_string())?;
        if !copy.wait().map_err(|e| e.to_string())?.success() {
            return Err("pbcopy failed".into());
        }
    }
    #[cfg(windows)]
    let _ = (way, key);
    Ok(())
}

/// Asked by the system once, too.
#[tauri::command]
pub fn request_bluetooth() -> Result<(), String> {
    #[cfg(target_os = "macos")]
    if SENSORS.bluetooth() == cat_core::Bluetooth::Denied {
        std::process::Command::new("open").arg("x-apple.systempreferences:com.apple.preference.security?Privacy_Bluetooth").spawn().map_err(|e| e.to_string())?;
    }
    SENSORS.request_bluetooth();
    Ok(())
}

/// Async, so that the open menu does not hold up the page's other calls.
#[tauri::command]
pub async fn show_menu(app: AppHandle) -> Result<(), String> {
    palette::close(&app);
    tray::pop_up(&app).map_err(|e| e.to_string())
}

/// Screenshots are saved at once, without a thumbnail in the corner. That it is so comes with the state.
#[tauri::command]
pub fn instant_shots() {
    SENSORS.save_shots_at_once();
}

/// macOS asks only once, after that it is a switch in the system settings.
#[tauri::command]
pub fn request_shots() -> Result<(), String> {
    #[cfg(target_os = "macos")]
    std::process::Command::new("open").arg("x-apple.systempreferences:com.apple.preference.security?Privacy_FilesAndFolders").spawn().map_err(|e| e.to_string())?;
    Ok(())
}

/// The answer comes with the state.
#[tauri::command]
pub fn check_update(app: AppHandle) {
    std::thread::spawn(move || state::check(&app, true));
}

/// The stick was pressed on. One that has no folder yet is not opened.
#[tauri::command(async)]
pub fn open_drive() -> Result<(), String> {
    state::SENSORS.drive().map_or(Ok(()), update::open)
}

/// What went wrong comes with the state.
#[tauri::command]
pub fn install_update(app: AppHandle) {
    std::thread::spawn(move || state::install(&app));
}

#[tauri::command]
pub fn open_releases() -> Result<(), String> {
    update::open_page()
}

/// The user has seen it come: from now on it can be worn. Written down off the main thread, the window must not wait.
#[tauri::command(async)]
pub fn take_prize(app: AppHandle, prize: String) {
    state::take(&app, &prize);
}

/// Everything can be worn at once, from now on.
#[tauri::command(async)]
pub fn open_all(app: AppHandle) {
    state::open_all(&app);
}

/// The cat was pressed: it hangs at once, and `follow` tells when it is let go.
#[tauri::command]
pub fn grab(count: u32) {
    follow::GRABS.store(count, std::sync::atomic::Ordering::Relaxed);
}

/// What the cat holds is pulled out of its paws: a PNG of it and its place in the window. False if there is nothing to take.
#[tauri::command]
pub fn give(app: AppHandle, picture: Vec<u8>, place: (f64, f64, f64, f64)) -> bool {
    panel::give(&app, state::shot(&app), &picture, place)
}

/// A right click on the cat, that looks like this.
#[tauri::command]
pub fn open_palette(app: AppHandle, look: Value) -> Result<(), String> {
    palette::ask(&app, look).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn palette_look(app: AppHandle) -> Value {
    palette::look(&app)
}

/// Its page has drawn the cat.
#[tauri::command]
pub fn show_palette(app: AppHandle) {
    palette::show(&app);
}

#[tauri::command]
pub fn close_palette(app: AppHandle) {
    palette::close(&app);
}

#[tauri::command]
pub fn feel(app: AppHandle, id: Option<String>) {
    palette::feel(&app, id);
}

/// See `palette::keep` for what is in it.
#[tauri::command]
pub fn keep_sticker(app: AppHandle, request: Request<'_>) -> Result<PathBuf, String> {
    match request.body() {
        InvokeBody::Raw(named) => palette::keep(&app, named),
        InvokeBody::Json(_) => Err("not a picture".into()),
    }
}

/// A sticker is pulled out of the palette: a PNG to go with the pointer and its place in the window. False if it cannot be.
#[tauri::command]
pub fn give_sticker(app: AppHandle, file: PathBuf, picture: Vec<u8>, place: (f64, f64, f64, f64)) -> bool {
    palette::is_ours(&app, &file) && panel::give_sticker(&app, file, &picture, place)
}
