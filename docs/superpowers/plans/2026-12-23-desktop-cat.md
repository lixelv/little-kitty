# Desktop Cat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** an app for macOS in which the cat of polycode lives on top of all windows, types along with the user and puts on accessories by itself.

**Architecture:** a page with a canvas draws the cat and decides what it wears. Rust listens to the system: keys, sound, AirPods, and keeps `config.json`. All that does not depend on macOS is in the crate `cat-core` and is tested on Linux; the sensors of macOS are behind the trait `Sensors`, so that Windows can be added later.

**Tech Stack:** Tauri 2.13, tauri-nspanel 2.1, objc2-core-graphics / objc2-core-audio 0.3, TypeScript ~6.0.3, Vite 8, React 19 (only the settings window), Vitest 4 (the fifth needs Node 22, the VM has 20).

**Spec:** `CLAUDE.md` in the root of the project

## Global Constraints

- macOS only, `minimumSystemVersion` `14.2` (Task 1 makes it exact). Windows is not built now, but `cat-core` and `src/` have nothing of macOS in them.
- The identifier `com.lixelv.desktop-cat`, the name `Desktop Cat`.
- Key presses are not written to files and logs, there are no network requests, the CSP has only `'self'`.
- The colours of the cat and the accessories only from the palettes `BLACK`/`WHITE`/`HEADPHONES` in `art/cat-art.ts`; the approved drawing does not change.
- The bounds of sound: 2 s before it turns on, 3 s before it turns off. New Year: from December 1 to January 10 inclusive.
- The interface is in Russian. Create no other `.md` than `CLAUDE.md` and this plan.
- No mention of Claude and no trailers in commits. Push nothing.

## Review Focus

1. The release of a key was lost (a password field, macOS turned the tap off): the paw goes up and does not stick. Tasks 3 and 6.
2. An editor saves `config.json` in two steps, and the file is empty for a moment: the cat keeps what it wears, the file is not overwritten. Task 5.
3. A pause between tracks or the short sound of a notification: the headphones do not flicker. Task 5.
4. A call is on, and music plays in another app: the headphones are worn. Task 5.
5. An external screen was unplugged, also one at the left, with negative coordinates: the cat is on a visible screen. Task 5.

## Files

```
Cargo.toml                    workspace: crates/*, src-tauri
crates/cat-core/src/          without Tauri and macOS, tests on Linux
  sensors.rs                  the trait Sensors, Event, InputEvent, AudioApp
  keycodes.rs                 a macOS key code → KeyboardEvent.code, modifiers
  airpods.rs                  the AirPods model by ModelUID
  audio.rs                    AudioTracker: bounds and exceptions
  config.rs                   Config: parsing, checking, defaults
  store.rs                    ConfigStore: the last good version, writing
  place.rs                    the place of the window on a visible screen
crates/mac-sensors/src/       lib.rs, audio.rs, bluetooth.rs, input.rs; examples/probe.rs
src-tauri/src/                main.rs, panel.rs, tray.rs, state.rs, commands.rs
src/cat/                      cat-art.ts, held-keys.ts, tempo.ts, brain.ts, main.ts
src/rules.ts                  which accessories are worn
src/settings/                 main.tsx, settings.tsx, accessory-list.tsx
cat.html, settings.html       two pages of Vite
art/                          making GIFs, takes the drawing from src/cat/cat-art.ts
```

---

### Task 1: the sensors of macOS and a check on the Mac

**Files:**
- Create: `Cargo.toml`, `.gitignore`, `crates/cat-core/{Cargo.toml,src/lib.rs,src/sensors.rs,src/keycodes.rs,src/airpods.rs}`, `crates/mac-sensors/{Cargo.toml,src/*.rs,examples/probe.rs}`
- Test: `#[cfg(test)]` in `keycodes.rs` and `airpods.rs`

**Interfaces, produces** (`cat_core`, all with `serde`, `rename_all = "kebab-case"`):

```rust
pub enum Event { Always, NewYear, AudioPlaying, AirpodsConnected }
pub struct AudioApp { pub bundle_id: String, pub output: bool, pub input: bool }
#[serde(tag = "kind")]
pub enum InputEvent {
    KeyDown { code: &'static str, repeat: bool, meta: bool, ctrl: bool, alt: bool },
    KeyUp { code: &'static str },
    Buttons { held: u8 },          // 1 left, 2 right, as PointerEvent.buttons
    Reset,                          // let go of everything
}
pub trait Sensors: Send + Sync + 'static {
    fn supported(&self) -> &'static [Event];
    fn audio_apps(&self) -> Vec<AudioApp>;
    fn airpods_connected(&self) -> bool;
    fn input_allowed(&self) -> bool;
    fn request_input(&self);
    fn secure_input(&self) -> bool;
    /// false if there is no permission
    fn start_input(&self, on: Box<dyn Fn(InputEvent) + Send>) -> bool;
}
pub fn code_of(keycode: u16) -> Option<&'static str>;
pub struct Modifiers;               // fn changed(&mut self, keycode: u16, flags: u64) -> Option<InputEvent>
pub fn is_airpods(model_uid: &str) -> bool;
```
`mac_sensors::MacSensors` implements `Sensors`.

- [ ] **Step 1:** `git init`, the first commit with `CLAUDE.md`, `art/` and the plan. Install Rust through rustup, `rustup target add aarch64-apple-darwin`.
- [ ] **Step 2: failing tests**

```rust
#[test] fn keys_have_browser_codes() {
    assert_eq!(code_of(0), Some("KeyA"));   assert_eq!(code_of(12), Some("KeyQ"));
    assert_eq!(code_of(49), Some("Space")); assert_eq!(code_of(36), Some("Enter"));
    assert_eq!(code_of(51), Some("Backspace")); assert_eq!(code_of(55), Some("MetaLeft"));
    assert_eq!(code_of(999), None);
}
// Both Shift keys are held: the flag stays until the second is let go.
#[test] fn a_modifier_goes_up_while_its_twin_is_held() {
    const SHIFT: u64 = 0x20000; let mut m = Modifiers::default();
    assert!(matches!(m.changed(56, SHIFT), Some(InputEvent::KeyDown { code: "ShiftLeft", .. })));
    assert!(matches!(m.changed(60, SHIFT), Some(InputEvent::KeyDown { code: "ShiftRight", .. })));
    assert!(matches!(m.changed(56, SHIFT), Some(InputEvent::KeyUp { code: "ShiftLeft" })));
    assert!(matches!(m.changed(60, 0), Some(InputEvent::KeyUp { code: "ShiftRight" })));
}
#[test] fn airpods_are_known_by_model_and_max_are_not_airpods() {
    for uid in ["2014 4c", "2024 4c"] { assert!(is_airpods(uid)); }
    for uid in ["200a 4c", "201f 4c", "2014 5d", "", "MacBook Pro Speakers"] { assert!(!is_airpods(uid)); }
}
```

- [ ] **Step 3:** `cargo test -p cat-core`, FAIL is expected (the functions are not there).
- [ ] **Step 4:** implement `cat-core`. The full ANSI layout from `HIToolbox/Events.h`. AirPods models: `2002 200f 2013 200e 2014 2024 2019 201b 2027`, the maker `4c`. Only `2014` and `2024` are confirmed by sources, the others are from memory: compare with Step 7.
- [ ] **Step 5:** `cargo test -p cat-core`, PASS is expected.
- [ ] **Step 6:** implement `mac-sensors`:
  - sound: `kAudioHardwarePropertyProcessObjectList`, for each `kAudioProcessPropertyBundleID`, `…IsRunningOutput`, `…IsRunningInput`; an error in reading one process skips it;
  - AirPods: `kAudioHardwarePropertyDevices`, the transport `Bluetooth` or `BluetoothLE`, then `is_airpods(kAudioDevicePropertyModelUID)`;
  - input: `CGEvent::tap_create` with `ListenOnly` in a thread of its own with a `CFRunLoop`; `KeyDown`, `KeyUp`, `FlagsChanged`, presses and releases of the left and the right button. On `TapDisabledByTimeout`/`…ByUserInput` turn the tap on again and send `Reset`;
  - `secure_input`: `IsSecureEventInputEnabled` of Carbon; the permission: `CGPreflightListenEventAccess`, `CGRequestListenEventAccess`.
  - `examples/probe.rs` prints once a second for 60 seconds the version of macOS, the apps with sound (output/input), all Bluetooth devices with `ModelUID`, and of the input only the number of presses, without the keys themselves.
- [ ] **Step 7:** `cargo check -p mac-sensors --examples --target aarch64-apple-darwin`, no errors are expected. Commit `sensors: keys, audio and AirPods on macOS`.
- [ ] **Step 8, on the user's Mac:** clone the repository from the VM over SSH, `cargo run -p mac-sensors --example probe`. The user turns on YouTube, pauses it, makes a call, gets a notification, connects AirPods. **Expected:** YouTube is `output` without `input`; a call is both; no request to record sound appeared; the `ModelUID` of AirPods looks like `<model> 4c`, and the model is in the list.

**Stop:** if sound is not seen, macOS asks for recording sound or AirPods cannot be told, stop and bring the user options. Write the results into `CLAUDE.md`.

---

### Task 2: a window on top of everything and a lasting signature

**Files:** Create `package.json`, `vite.config.ts`, `tsconfig.json`, `cat.html`, `src/cat/main.ts`, `src-tauri/{Cargo.toml,build.rs,tauri.conf.json,capabilities/cat.json,icons/}`, `src-tauri/src/{main.rs,panel.rs}`

**Interfaces, produces:** `panel::open(app: &AppHandle) -> tauri::Result<()>` (a window with the label `"cat"`, 88×124 points, a cell of 4 points); `panel::set_click_through(app: &AppHandle, on: bool)`.

- [ ] **Step 1:** the page draws `drawCat` from `art/cat-art.ts` in the pose `idle` without animation, the background is transparent.
- [ ] **Step 2:** `panel::open` through `PanelBuilder`: `level(PanelLevel::ScreenSaver)`, `StyleMask::empty().borderless().nonactivating_panel()`, `CollectionBehavior::new().can_join_all_spaces().full_screen_auxiliary().stationary().ignores_cycle()`, `transparent(true)`, `has_shadow(false)`, `hides_on_deactivate(false)`, `no_activate(true)`; for the window `accept_first_mouse(true)`, and turn off background throttling. The policy of the app is `Accessory`. In `tauri.conf.json` `macOSPrivateApi: true`.
- [ ] **Step 3:** `npm run build` and `cargo check -p desktop-cat --target aarch64-apple-darwin` pass. If building the C code of dependencies is in the way on Linux, set `CC_aarch64_apple_darwin=true AR_aarch64_apple_darwin=true` (`check` needs no object files). Commit `window: the cat above everything`.
- [ ] **Step 4, on the Mac:** make a self-signed certificate for code signing `desktop-cat` in Keychain Access, build `APPLE_SIGNING_IDENTITY=desktop-cat npm run tauri build`, start the `.app`. **Expected:** the cat is seen over a full-screen Safari and on all desktops, the background is transparent, the focus stays with the window that had it, there is no icon in the Dock.
- [ ] **Step 5, on the Mac:** give Input Monitoring, change any line, build again. **Expected:** `CGPreflightListenEventAccess` is still `true` (print it to the console for the time being).

**Stop:** if Step 4 does not hold, go back to the user. If Step 5 does not hold, write it into `CLAUDE.md` and go on: the permission will have to be given after every update.

---

### Task 3: the cat and its behaviour

**Files:**
- Create: `src/cat/{cat-art,held-keys,tempo,brain}.ts`; `art/cat-art.ts` moves to `src/cat/`, correct the paths in `art/frames.mjs` and `art/render.py`
- Test: `src/cat/{cat-art,held-keys,tempo,brain}.test.ts` (move the first three from polycode)

**Interfaces, produces:**

```ts
type Accessory = "airpods" | "santa-hat" | "crown" | "headphones-max" | "headphones-mono"
type InputEvent = { kind: "key-down"; code: string; repeat: boolean; meta: boolean; ctrl: boolean; alt: boolean }
  | { kind: "key-up"; code: string } | { kind: "buttons"; held: number } | { kind: "reset" }
createBrain(now: number): {
  input(e: InputEvent, now: number): void
  pointer(dx: number, dy: number, now: number): void   // from the middle of the face, in points
  tick(now: number): void                               // once in 100 ms
  view(now: number, wear: Accessory[], light: boolean): CatView
}
```

- [ ] **Step 1: failing tests** in `cat-art.test.ts`, together with those that were moved:

```ts
test("an ear moves only when a button holds it", () => {
  const top = (t: number) => JSON.stringify([...drawn({ tick: t })].filter(([at]) => Number(at.split(",")[1]) <= 11))
  // In tick 53 the cat blinks, but that is below the ears.
  expect(new Set(Array.from({ length: 140 }, (_, t) => top(t))).size).toBe(1)
})
test("a cup goes down one cell with its ear, on its side only", () => {
  const cup = (ears: [boolean, boolean], left: boolean) => Math.max(...[...drawn({ wear: ["headphones-mono"], ears })]
    .filter(([at, c]) => c === "#ededed" && (Number(at.split(",")[0]) < 8) === left).map(([at]) => Number(at.split(",")[1])))
  expect(cup([true, false], true) - cup([false, false], true)).toBe(1)
  expect(cup([true, false], false)).toBe(cup([false, false], false))
})
test("every accessory stays on the canvas in every state", () => {
  for (const w of ["airpods", "santa-hat", "crown", "headphones-max", "headphones-mono"] as const)
    for (const state of ["idle", "rest", "warm", "flow"] as const) for (const light of [false, true])
      for (let tick = 0; tick < 60; tick++) drawn({ state, tick, light, wear: [w], ears: [tick % 2 === 0, tick % 3 === 0] })
})
```

- [ ] **Step 2: failing tests** in `brain.test.ts` (`key(code)` is a `key-down` without modifiers):

```ts
test("a lost key release does not leave the paw down", () => {
  const b = createBrain(0); b.input(key("KeyA"), 0)
  expect(b.view(500, [], false).press).not.toBeNull()
  b.input({ kind: "reset" }, 600)
  expect(b.view(800, [], false).press).toBeNull()
})
test("fast typing burns, shortcuts do not", () => {
  const type = (ctrl: boolean) => { const b = createBrain(0); for (let t = 0; t < 10_000; t += 200) { b.input({ ...key("KeyA"), ctrl }, t); b.input({ kind: "key-up", code: "KeyA" }, t + 50); b.tick(t) } return b.view(10_000, [], false).state }
  expect(type(false)).toBe("flow"); expect(type(true)).toBe("idle")
})
test("it sleeps after a minute of nothing and the pointer wakes it", () => {
  const b = createBrain(0); b.tick(61_000)
  expect(b.view(61_000, [], false).state).toBe("rest")
  b.pointer(300, 0, 61_500); b.tick(61_600)
  expect(b.view(61_600, [], false)).toMatchObject({ state: "idle", look: [1, 0] })
})
test("mouse buttons hold the ears", () => {
  const b = createBrain(0); b.input({ kind: "buttons", held: 2 }, 0)
  expect(b.view(0, [], false).ears).toEqual([false, true])
})
```

- [ ] **Step 3:** `npx vitest run`, FAIL is expected.
- [ ] **Step 4:** move the code. Take `mood`, `lift` and all that only they need out of `cat-art.ts`. `brain.ts` is the logic of `polycode/frontend/src/components/cat.tsx` without the DOM. Typing is letters, digits, signs, `Space`, `Enter`, `Backspace`, `Tab` without Ctrl, Alt and Cmd, by `code`.
- [ ] **Step 5:** `npx vitest run` and `npx tsc -b`, PASS is expected. Make the GIFs again, `headphones.png` and `small.png` must be the same as the approved ones pixel by pixel. Commit `cat: drawing and behaviour`.

---

### Task 4: the rules of accessories

**Files:** Create `src/rules.ts`; Test `src/rules.test.ts`

**Interfaces, produces** (the fields as in `config.json`):

```ts
type EventId = "always" | "new-year" | "audio-playing" | "airpods-connected"
type Part = "ears" | "top"
type AccessoryId = "airpods" | "headphones" | "santa-hat" | "none" | "crown"
interface AccessoryRule { id: AccessoryId; parts: Part[]; when: EventId[]; style?: "max" | "mono" }
interface Config { color: "system" | "black" | "white"; clickThrough: boolean; audio: { ignore: string[] }; accessories: AccessoryRule[] }
interface AppState { config: Config; configError: string | null; events: EventId[]; supported: EventId[]; inputAllowed: boolean; playingApps: string[] }
activeEvents(system: EventId[], date: Date): Set<EventId>        // adds always and new-year
worn(rules: AccessoryRule[], active: Set<EventId>): AccessoryId[]  // without "none"
drawnAs(rules: AccessoryRule[], ids: AccessoryId[]): Accessory[]   // headphones → headphones-<style>, max by default
```

- [ ] **Step 1: failing tests** (`rules` is the default list of the spec):

```ts
const wear = (system: EventId[], date = "2026-12-20", list = rules) => worn(list, activeEvents(system, new Date(date + "T12:00")))
test("December", () => {
  expect(wear([])).toEqual(["santa-hat"])
  expect(wear(["audio-playing"])).toEqual(["headphones"])
  expect(wear(["airpods-connected"])).toEqual(["airpods", "santa-hat"])
  expect(wear(["airpods-connected", "audio-playing"])).toEqual(["airpods", "santa-hat"])
})
test("the hat's first and last days", () => {
  expect(["2026-11-30", "2026-12-01", "2027-01-10", "2027-01-11"].map((d) => wear([], d).length)).toEqual([0, 1, 1, 0])
})
test("nothing under `none` is worn, and the crown is once it is above", () => {
  expect(wear([], "2026-06-01")).toEqual([])
  const raised = [rules[4], ...rules.slice(0, 4)]
  expect(wear(["audio-playing"], "2026-06-01", raised)).toEqual(["crown"])
  expect(wear(["airpods-connected"], "2026-06-01", raised)).toEqual(["crown", "airpods"])
})
test("an accessory without conditions is never worn", () => {
  expect(wear([], "2026-12-20", rules.map((r) => (r.id === "santa-hat" ? { ...r, when: [] } : r)))).toEqual([])
})
```

- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** `npx vitest run`, PASS. **Step 5:** commit `rules: what the cat wears`.

---

### Task 5: config.json, sound and the place of the window

**Files:** Create `crates/cat-core/src/{audio,config,store,place}.rs`, the tests are there too

**Interfaces, produces:**

```rust
impl AudioTracker { pub fn update(&mut self, apps: &[AudioApp], ignore: &[String], now: Duration) -> bool }
pub struct Config { … }                       // the same fields as Config in Task 4; serde camelCase, deny_unknown_fields
impl Config { pub fn parse(text: &str) -> Result<Config, String>; }   // Default = the list of the spec
impl ConfigStore {
    pub fn open(path: PathBuf) -> ConfigStore;                         // no file: makes one with the defaults
    pub fn config(&self) -> &Config;  pub fn error(&self) -> Option<&str>;
    pub fn reload(&mut self) -> bool;                                  // true if something has changed
    pub fn save(&mut self, config: Config) -> Result<(), String>;      // a temporary file and rename
}
pub struct Rect { pub x: f64, pub y: f64, pub w: f64, pub h: f64 }
pub fn visible_place(saved: Option<(f64, f64)>, size: (f64, f64), screens: &[Rect]) -> (f64, f64);
```

- [ ] **Step 1: failing tests**

```rust
// m music (output), c a call (output + input), x an app from ignore.
// plays: (from which second, what sounds); heard: (second, the answer of update); a poll every 0.5 s.
fn check(plays: &[(f64, &str)], heard: &[(f64, bool)]) { /* run the tracker and compare with assert_eq! */ }
#[test] fn a_notification_is_too_short()     { check(&[(0., "m"), (1.5, "")], &[(1., false), (2., false), (5., false)]); }
#[test] fn a_gap_between_tracks_is_nothing() { check(&[(0., "m"), (5., ""), (7.5, "m")], &[(1.5, false), (2., true), (7., true), (9., true)]); }
#[test] fn it_ends_after_three_seconds()     { check(&[(0., "m"), (5., "")], &[(7.5, true), (8., false)]); }
#[test] fn a_call_alone_is_not_music()       { check(&[(0., "c")], &[(2., false), (10., false)]); }
#[test] fn music_beside_a_call_is()          { check(&[(0., "cm")], &[(2., true), (10., true)]); }
#[test] fn an_ignored_app_is_not_heard()     { check(&[(0., "x")], &[(2., false), (10., false)]); }
```

```rust
#[test] fn the_default_round_trips() { let c = Config::default(); assert_eq!(Config::parse(&serde_json::to_string(&c).unwrap()).unwrap(), c); }
#[test] fn bad_files_say_what_is_wrong() {
    // without none; none with another condition; airpods twice; an unknown event "birthday"
    // → Err, and the text has "none", "none", "airpods", "birthday" respectively
}
#[test] fn a_half_written_file_changes_nothing() {
    // write "" and "{\"color\":" → reload() keeps the former config(), error() is Some, the file on the disk is untouched, save() → Err
    // write a good file → error() is None, config() is new
}
#[test] fn the_cat_comes_back_to_a_screen() {
    let main = Rect { x: 0., y: 0., w: 1440., h: 900. }; let left = Rect { x: -1920., y: 0., w: 1920., h: 1080. };
    let size = (88., 124.);
    assert_eq!(visible_place(Some((-500., 300.)), size, &[main, left]), (-500., 300.));
    assert_eq!(visible_place(Some((-500., 300.)), size, &[main]), (0., 300.));
    assert_eq!(visible_place(Some((1400., 880.)), size, &[main]), (1352., 776.));
    assert_eq!(visible_place(None, size, &[main]), (1328., 752.));   // the lower right corner, 24 away from the edges
}
```
(`Rect` is `Copy`.)

- [ ] **Step 2:** `cargo test -p cat-core`, FAIL. **Step 3:** implement. **Step 4:** PASS. **Step 5:** commit `core: config, audio and place`.

---

### Task 6: a live cat

**Files:** Create `src-tauri/src/{state,commands}.rs`; Modify `src-tauri/src/{main,panel}.rs`, `src/cat/main.ts`

**Interfaces:**
- Consumes: `Sensors`, `AudioTracker`, `ConfigStore`, `visible_place`, `createBrain`, `activeEvents`, `worn`, `drawnAs`.
- Produces: the Tauri events `state` (`AppState`), `input` (`InputEvent`, only to the window `cat`), `pointer` (`{dx, dy}`); the commands `get_state() -> AppState`, `save_config(config) -> Result<(), String>`, `request_input()`.

- [ ] **Step 1:** `state.rs`: once a second a thread polls sound, AirPods, the permission and `secure_input` and sends `state` only if it has changed. While `secure_input` is true, send `Reset` once. As soon as the permission is there, start the tap without restarting the app. `notify` watches the folder of `config.json` with a delay of 200 ms.
- [ ] **Step 2:** the pointer: once in 100 ms `NSEvent::mouseLocation` relative to the frame of the panel, an event only when it moves. The middle of the face is at 39 % of the width and 50 % of the height.
- [ ] **Step 3:** the place of the window is kept in `window.json` beside `config.json`, written 500 ms after the end of a drag; at the start and when the list of screens has changed (compare in the same poll of every second) call `visible_place`.
- [ ] **Step 4:** `main.ts`: draw at once on every press and on a tick of 100 ms; work out what is worn on every tick through `activeEvents(state.events, new Date())`, so that the hat appears at midnight; `light` by `color` and `prefers-color-scheme`; `pointerdown` calls `startDragging()`.
- [ ] **Step 5:** `npx vitest run`, `npx tsc -b`, `cargo test -p cat-core`, `cargo check` as in Task 2. Commit `app: the cat reacts to the system`.
- [ ] **Step 6, on the Mac:** typing in another app moves the paws; hold a key and go to a password field, the paw goes up; YouTube puts on the headphones after 2 s; AirPods are put on without music; the dragged place survives a restart.

---

### Task 7: the menu and the settings

**Files:** Create `settings.html`, `src/settings/*.tsx`, `src/settings/edit.ts`, `src-tauri/src/tray.rs`; Test `src/settings/edit.test.ts`

**Interfaces, produces:** `move(rules, from, to)`, `toggleEvent(rules, id, event)`, `setStyle(rules, style)`, `setIgnored(config, bundleId, on)`; all return a new copy.

- [ ] **Step 1: failing tests:** `move` puts the crown first and keeps the order of the others; `toggleEvent` adds and removes an event, and for `none` returns the list unchanged; `setIgnored` makes no doubles.
- [ ] **Step 2:** FAIL, implement, PASS.
- [ ] **Step 3:** the settings window 480×640, the label `settings`:
  - the list of accessories: dragging with the mouse and the buttons "up/down", conditions as checkboxes (only from `supported`), for headphones the choice "AirPods Max" or "Minimal", the mark "worn", all below "Nothing" is grey;
  - the colour "As in the system / Black / White", "Let clicks through";
  - sound: the apps that play now with the button "Not music", and the list of exceptions;
  - without the permission the row "The cat does not see the keys" and the button "Allow", which calls `request_input` and opens `x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent`;
  - with `configError` its text, and the controls are off, so as not to overwrite the file.
- [ ] **Step 4:** the menu by the clock: "Settings…", "Let clicks through" with a check mark (writes `clickThrough` to `config.json`), "Quit".
- [ ] **Step 5:** check the page in Chromium with a made-up `get_state`, screenshots of the light and the dark theme; the tests and the type checks pass. Commit `settings: order, conditions, colour`.

---

### Task 8: acceptance on the Mac

- [ ] **Step 1:** go through the list "Done when" of the spec, mark every point with its result. Check December as it is, June by changing the date of the system.
- [ ] **Step 2:** an edit of `config.json` by hand is seen at once; a file with a mistake does not change the cat and is not overwritten.
- [ ] **Step 3:** the processor in Activity Monitor during a minute at rest: together with the process of WebKit up to 2 % of one core. If it is more, draw a frame only when it has changed.
- [ ] **Step 4:** update `CLAUDE.md` of the project (the layout, the commands, what was learned on the Mac) and the line in `/root/projects/CLAUDE.md`. Commit `docs: how it works and how to build`.
