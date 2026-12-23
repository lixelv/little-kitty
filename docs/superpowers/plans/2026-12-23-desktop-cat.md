# Desktop Cat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** приложение для macOS, в котором котик из polycode живёт поверх всех окон, печатает вместе с пользователем и сам надевает аксессуары.

**Architecture:** страница на canvas рисует котика и решает, что на нём надето. Rust слушает систему: клавиши, звук, AirPods, и хранит `config.json`. Всё, что не зависит от macOS, лежит в крейте `cat-core` и тестируется на Linux; датчики macOS стоят за трейтом `Sensors`, чтобы потом добавить Windows.

**Tech Stack:** Tauri 2.13, tauri-nspanel 2.1, objc2-core-graphics / objc2-core-audio 0.3, TypeScript ~6.0.3, Vite 8, React 19 (только окно настроек), Vitest 4 (пятому нужен Node 22, на VM стоит 20).

**Spec:** `CLAUDE.md` в корне проекта

## Global Constraints

- Только macOS, `minimumSystemVersion` `14.2` (уточняет Задача 1). Windows сейчас не собирается, но `cat-core` и `src/` не содержат ничего от macOS.
- Идентификатор `com.lixelv.desktop-cat`, имя `Desktop Cat`.
- Нажатия не пишутся в файлы и журналы, сетевых запросов нет, в CSP только `'self'`.
- Цвета котика и аксессуаров только из палитр `BLACK`/`WHITE`/`HEADPHONES` в `art/cat-art.ts`; одобренный рисунок не меняется.
- Пороги звука: 2 с до включения, 3 с до выключения. Новый год: с 1 декабря по 10 января включительно.
- Интерфейс на русском. Других `.md`, кроме `CLAUDE.md` и этого плана, не создавать.
- В коммитах нет упоминаний Claude и трейлеров. Ничего не пушить.

## Review Focus

1. Отпускание клавиши потерялось (поле пароля, macOS отключила перехват): лапа поднимается, а не залипает. Задачи 3 и 6.
2. Редактор сохраняет `config.json` в два приёма, и файл на миг пуст: котик остаётся в прежнем наряде, файл не перезаписывается. Задача 5.
3. Пауза между треками или короткий звук уведомления: наушники не мигают. Задача 5.
4. Идёт звонок, а музыка играет в другом приложении: наушники надеты. Задача 5.
5. Внешний экран отключили, в том числе стоявший слева, с отрицательными координатами: котик на видимом экране. Задача 5.

## Файлы

```
Cargo.toml                    workspace: crates/*, src-tauri
crates/cat-core/src/          без Tauri и macOS, тесты на Linux
  sensors.rs                  трейт Sensors, Event, InputEvent, AudioApp
  keycodes.rs                 код клавиши macOS → KeyboardEvent.code, модификаторы
  airpods.rs                  модель AirPods по ModelUID
  audio.rs                    AudioTracker: пороги и исключения
  config.rs                   Config: разбор, проверка, значения по умолчанию
  store.rs                    ConfigStore: последняя верная версия, запись
  place.rs                    место окна на видимом экране
crates/mac-sensors/src/       lib.rs, audio.rs, bluetooth.rs, input.rs; examples/probe.rs
src-tauri/src/                main.rs, panel.rs, tray.rs, state.rs, commands.rs
src/cat/                      cat-art.ts, held-keys.ts, tempo.ts, brain.ts, main.ts
src/rules.ts                  какие аксессуары надеты
src/settings/                 main.tsx, settings.tsx, accessory-list.tsx
cat.html, settings.html       две страницы Vite
art/                          сборка GIF, берёт рисунок из src/cat/cat-art.ts
```

---

### Task 1: датчики macOS и проверка на Mac

**Files:**
- Create: `Cargo.toml`, `.gitignore`, `crates/cat-core/{Cargo.toml,src/lib.rs,src/sensors.rs,src/keycodes.rs,src/airpods.rs}`, `crates/mac-sensors/{Cargo.toml,src/*.rs,examples/probe.rs}`
- Test: `#[cfg(test)]` в `keycodes.rs` и `airpods.rs`

**Interfaces, produces** (`cat_core`, всё с `serde`, `rename_all = "kebab-case"`):

```rust
pub enum Event { Always, NewYear, AudioPlaying, AirpodsConnected }
pub struct AudioApp { pub bundle_id: String, pub output: bool, pub input: bool }
#[serde(tag = "kind")]
pub enum InputEvent {
    KeyDown { code: &'static str, repeat: bool, meta: bool, ctrl: bool, alt: bool },
    KeyUp { code: &'static str },
    Buttons { held: u8 },          // 1 левая, 2 правая, как PointerEvent.buttons
    Reset,                          // отпустить всё
}
pub trait Sensors: Send + Sync + 'static {
    fn supported(&self) -> &'static [Event];
    fn audio_apps(&self) -> Vec<AudioApp>;
    fn airpods_connected(&self) -> bool;
    fn input_allowed(&self) -> bool;
    fn request_input(&self);
    fn secure_input(&self) -> bool;
    /// false, если разрешения нет
    fn start_input(&self, on: Box<dyn Fn(InputEvent) + Send>) -> bool;
}
pub fn code_of(keycode: u16) -> Option<&'static str>;
pub struct Modifiers;               // fn changed(&mut self, keycode: u16, flags: u64) -> Option<InputEvent>
pub fn is_airpods(model_uid: &str) -> bool;
```
`mac_sensors::MacSensors` реализует `Sensors`.

- [ ] **Step 1:** `git init`, первый коммит с `CLAUDE.md`, `art/`, планом. Поставить Rust через rustup, `rustup target add aarch64-apple-darwin`.
- [ ] **Step 2: падающие тесты**

```rust
#[test] fn keys_have_browser_codes() {
    assert_eq!(code_of(0), Some("KeyA"));   assert_eq!(code_of(12), Some("KeyQ"));
    assert_eq!(code_of(49), Some("Space")); assert_eq!(code_of(36), Some("Enter"));
    assert_eq!(code_of(51), Some("Backspace")); assert_eq!(code_of(55), Some("MetaLeft"));
    assert_eq!(code_of(999), None);
}
// Обе Shift зажаты: флаг остаётся, пока не отпущена вторая.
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

- [ ] **Step 3:** `cargo test -p cat-core`, ожидается FAIL (функций нет).
- [ ] **Step 4:** реализовать `cat-core`. Полная раскладка ANSI из `HIToolbox/Events.h`. Модели AirPods: `2002 200f 2013 200e 2014 2024 2019 201b 2027`, производитель `4c`. По источникам подтверждены только `2014` и `2024`, остальные по памяти: сверить с Step 7.
- [ ] **Step 5:** `cargo test -p cat-core`, ожидается PASS.
- [ ] **Step 6:** реализовать `mac-sensors`:
  - звук: `kAudioHardwarePropertyProcessObjectList`, для каждого `kAudioProcessPropertyBundleID`, `…IsRunningOutput`, `…IsRunningInput`; ошибка чтения одного процесса пропускает его;
  - AirPods: `kAudioHardwarePropertyDevices`, транспорт `Bluetooth` или `BluetoothLE`, затем `is_airpods(kAudioDevicePropertyModelUID)`;
  - ввод: `CGEvent::tap_create` с `ListenOnly` в своём потоке с `CFRunLoop`; `KeyDown`, `KeyUp`, `FlagsChanged`, нажатия и отпускания левой и правой кнопки. На `TapDisabledByTimeout`/`…ByUserInput` включить перехват снова и послать `Reset`;
  - `secure_input`: `IsSecureEventInputEnabled` из Carbon; разрешение: `CGPreflightListenEventAccess`, `CGRequestListenEventAccess`.
  - `examples/probe.rs` 60 секунд раз в секунду печатает версию macOS, приложения со звуком (output/input), все Bluetooth-устройства с `ModelUID`, а из ввода только число нажатий, без самих клавиш.
- [ ] **Step 7:** `cargo check -p mac-sensors --examples --target aarch64-apple-darwin`, ожидается без ошибок. Коммит `sensors: keys, audio and AirPods on macOS`.
- [ ] **Step 8, на Mac пользователя:** клонировать репозиторий с VM по SSH, `cargo run -p mac-sensors --example probe`. Пользователь включает YouTube, ставит паузу, звонит, получает уведомление, подключает AirPods. **Ожидается:** YouTube это `output` без `input`; звонок это оба; запрос на запись звука не появился; `ModelUID` AirPods имеет вид `<модель> 4c` и модель есть в списке.

**Стоп:** если звук не виден, macOS просит запись звука или AirPods не отличить, остановиться и принести пользователю варианты. Результаты записать в `CLAUDE.md`.

---

### Task 2: окно поверх всего и постоянная подпись

**Files:** Create `package.json`, `vite.config.ts`, `tsconfig.json`, `cat.html`, `src/cat/main.ts`, `src-tauri/{Cargo.toml,build.rs,tauri.conf.json,capabilities/cat.json,icons/}`, `src-tauri/src/{main.rs,panel.rs}`

**Interfaces, produces:** `panel::open(app: &AppHandle) -> tauri::Result<()>` (окно с меткой `"cat"`, 88×124 точки, клетка 4 точки); `panel::set_click_through(app: &AppHandle, on: bool)`.

- [ ] **Step 1:** страница рисует `drawCat` из `art/cat-art.ts` в позе `idle` без анимации, фон прозрачный.
- [ ] **Step 2:** `panel::open` через `PanelBuilder`: `level(PanelLevel::ScreenSaver)`, `StyleMask::empty().borderless().nonactivating_panel()`, `CollectionBehavior::new().can_join_all_spaces().full_screen_auxiliary().stationary().ignores_cycle()`, `transparent(true)`, `has_shadow(false)`, `hides_on_deactivate(false)`, `no_activate(true)`; окну `accept_first_mouse(true)` и отключить background throttling. Политика приложения `Accessory`. В `tauri.conf.json` `macOSPrivateApi: true`.
- [ ] **Step 3:** `npm run build` и `cargo check -p desktop-cat --target aarch64-apple-darwin` проходят. Если на Linux мешает сборка C-кода зависимостей, задать `CC_aarch64_apple_darwin=true AR_aarch64_apple_darwin=true` (для `check` объектные файлы не нужны). Коммит `window: the cat above everything`.
- [ ] **Step 4, на Mac:** в «Связке ключей» создать самоподписанный сертификат для подписи кода `desktop-cat`, собрать `APPLE_SIGNING_IDENTITY=desktop-cat npm run tauri build`, запустить `.app`. **Ожидается:** котик виден над полноэкранным Safari и на всех рабочих столах, фон прозрачный, фокус у прежнего окна остаётся, иконки в Dock нет.
- [ ] **Step 5, на Mac:** выдать «Мониторинг ввода», изменить любую строку, пересобрать. **Ожидается:** `CGPreflightListenEventAccess` по-прежнему `true` (временно вывести в консоль).

**Стоп:** если Step 4 не выполняется, вернуться к пользователю. Если не выполняется Step 5, записать в `CLAUDE.md` и продолжать: разрешение придётся выдавать после каждого обновления.

---

### Task 3: котик и его поведение

**Files:**
- Create: `src/cat/{cat-art,held-keys,tempo,brain}.ts`; `art/cat-art.ts` переезжает в `src/cat/`, пути в `art/frames.mjs` и `art/render.py` поправить
- Test: `src/cat/{cat-art,held-keys,tempo,brain}.test.ts` (первые три перенести из polycode)

**Interfaces, produces:**

```ts
type Accessory = "airpods" | "santa-hat" | "crown" | "headphones-max" | "headphones-mono"
type InputEvent = { kind: "key-down"; code: string; repeat: boolean; meta: boolean; ctrl: boolean; alt: boolean }
  | { kind: "key-up"; code: string } | { kind: "buttons"; held: number } | { kind: "reset" }
createBrain(now: number): {
  input(e: InputEvent, now: number): void
  pointer(dx: number, dy: number, now: number): void   // от середины морды, в точках
  tick(now: number): void                               // раз в 100 мс
  view(now: number, wear: Accessory[], light: boolean): CatView
}
```

- [ ] **Step 1: падающие тесты** в `cat-art.test.ts`, вместе с перенесёнными:

```ts
test("an ear moves only when a button holds it", () => {
  const top = (t: number) => JSON.stringify([...drawn({ tick: t })].filter(([at]) => Number(at.split(",")[1]) <= 11))
  // В тик 53 котик моргает, но это ниже ушек.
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

- [ ] **Step 2: падающие тесты** в `brain.test.ts` (`key(code)` это `key-down` без модификаторов):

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

- [ ] **Step 3:** `npx vitest run`, ожидается FAIL.
- [ ] **Step 4:** перенести код. Из `cat-art.ts` убрать `mood`, `lift` и всё, что нужно только им. `brain.ts` это логика `polycode/frontend/src/components/cat.tsx` без DOM. Печатью считаются буквы, цифры, знаки, `Space`, `Enter`, `Backspace`, `Tab` без Ctrl, Alt и Cmd, по `code`.
- [ ] **Step 5:** `npx vitest run` и `npx tsc -b`, ожидается PASS. Пересобрать GIF, `headphones.png` и `small.png` должны совпасть с одобренными попиксельно. Коммит `cat: drawing and behaviour`.

---

### Task 4: правила аксессуаров

**Files:** Create `src/rules.ts`; Test `src/rules.test.ts`

**Interfaces, produces** (поля как в `config.json`):

```ts
type EventId = "always" | "new-year" | "audio-playing" | "airpods-connected"
type Part = "ears" | "top"
type AccessoryId = "airpods" | "headphones" | "santa-hat" | "none" | "crown"
interface AccessoryRule { id: AccessoryId; parts: Part[]; when: EventId[]; style?: "max" | "mono" }
interface Config { color: "system" | "black" | "white"; clickThrough: boolean; audio: { ignore: string[] }; accessories: AccessoryRule[] }
interface AppState { config: Config; configError: string | null; events: EventId[]; supported: EventId[]; inputAllowed: boolean; playingApps: string[] }
activeEvents(system: EventId[], date: Date): Set<EventId>        // добавляет always и new-year
worn(rules: AccessoryRule[], active: Set<EventId>): AccessoryId[]  // без "none"
drawnAs(rules: AccessoryRule[], ids: AccessoryId[]): Accessory[]   // headphones → headphones-<style>, по умолчанию max
```

- [ ] **Step 1: падающие тесты** (`rules` это список по умолчанию из спецификации):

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

- [ ] **Step 2:** FAIL. **Step 3:** реализовать. **Step 4:** `npx vitest run`, PASS. **Step 5:** коммит `rules: what the cat wears`.

---

### Task 5: config.json, звук и место окна

**Files:** Create `crates/cat-core/src/{audio,config,store,place}.rs`, тесты там же

**Interfaces, produces:**

```rust
impl AudioTracker { pub fn update(&mut self, apps: &[AudioApp], ignore: &[String], now: Duration) -> bool }
pub struct Config { … }                       // те же поля, что Config в Task 4; serde camelCase, deny_unknown_fields
impl Config { pub fn parse(text: &str) -> Result<Config, String>; }   // Default = список из спецификации
impl ConfigStore {
    pub fn open(path: PathBuf) -> ConfigStore;                         // нет файла: создаёт со значениями по умолчанию
    pub fn config(&self) -> &Config;  pub fn error(&self) -> Option<&str>;
    pub fn reload(&mut self) -> bool;                                  // true, если что-то изменилось
    pub fn save(&mut self, config: Config) -> Result<(), String>;      // временный файл и rename
}
pub struct Rect { pub x: f64, pub y: f64, pub w: f64, pub h: f64 }
pub fn visible_place(saved: Option<(f64, f64)>, size: (f64, f64), screens: &[Rect]) -> (f64, f64);
```

- [ ] **Step 1: падающие тесты**

```rust
// m музыка (output), c звонок (output + input), x приложение из ignore.
// plays: (с какой секунды, что звучит); heard: (секунда, ответ update); шаг опроса 0.5 с.
fn check(plays: &[(f64, &str)], heard: &[(f64, bool)]) { /* прогнать трекер и сравнить assert_eq! */ }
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
    // без none; none с другим условием; airpods дважды; неизвестное событие "birthday"
    // → Err, и в тексте есть "none", "none", "airpods", "birthday" соответственно
}
#[test] fn a_half_written_file_changes_nothing() {
    // записать "" и "{\"color\":" → reload() держит прежний config(), error() is Some, файл на диске не тронут, save() → Err
    // записать верный файл → error() is None, config() новый
}
#[test] fn the_cat_comes_back_to_a_screen() {
    let main = Rect { x: 0., y: 0., w: 1440., h: 900. }; let left = Rect { x: -1920., y: 0., w: 1920., h: 1080. };
    let size = (88., 124.);
    assert_eq!(visible_place(Some((-500., 300.)), size, &[main, left]), (-500., 300.));
    assert_eq!(visible_place(Some((-500., 300.)), size, &[main]), (0., 300.));
    assert_eq!(visible_place(Some((1400., 880.)), size, &[main]), (1352., 776.));
    assert_eq!(visible_place(None, size, &[main]), (1328., 752.));   // правый нижний угол, отступ 24
}
```
(`Rect` это `Copy`.)

- [ ] **Step 2:** `cargo test -p cat-core`, FAIL. **Step 3:** реализовать. **Step 4:** PASS. **Step 5:** коммит `core: config, audio and place`.

---

### Task 6: живой котик

**Files:** Create `src-tauri/src/{state,commands}.rs`; Modify `src-tauri/src/{main,panel}.rs`, `src/cat/main.ts`

**Interfaces:**
- Consumes: `Sensors`, `AudioTracker`, `ConfigStore`, `visible_place`, `createBrain`, `activeEvents`, `worn`, `drawnAs`.
- Produces: события Tauri `state` (`AppState`), `input` (`InputEvent`, только окну `cat`), `pointer` (`{dx, dy}`); команды `get_state() -> AppState`, `save_config(config) -> Result<(), String>`, `request_input()`.

- [ ] **Step 1:** `state.rs`: поток раз в секунду опрашивает звук, AirPods, разрешение и `secure_input` и шлёт `state`, только если он изменился. Пока `secure_input` истинно, один раз послать `Reset`. Как только разрешение появилось, запустить перехват без перезапуска приложения. Папку с `config.json` смотрит `notify` с задержкой 200 мс.
- [ ] **Step 2:** указатель: раз в 100 мс `NSEvent::mouseLocation` относительно рамки панели, событие только при движении. Середина морды это 39 % ширины и 50 % высоты.
- [ ] **Step 3:** место окна хранится в `window.json` рядом с `config.json`, запись через 500 мс после конца перетаскивания; при запуске и когда список экранов изменился (сверять в том же посекундном опросе) вызвать `visible_place`.
- [ ] **Step 4:** `main.ts`: рисовать сразу на каждое нажатие и по тику 100 мс; наряд пересчитывать каждый тик через `activeEvents(state.events, new Date())`, чтобы шапка появилась в полночь; `light` по `color` и `prefers-color-scheme`; `pointerdown` вызывает `startDragging()`.
- [ ] **Step 5:** `npx vitest run`, `npx tsc -b`, `cargo test -p cat-core`, `cargo check` как в Task 2. Коммит `app: the cat reacts to the system`.
- [ ] **Step 6, на Mac:** печать в другом приложении двигает лапы; зажать клавишу и перейти в поле пароля, лапа поднимается; YouTube надевает наушники через 2 с; AirPods надеваются без музыки; перетаскивание переживает перезапуск.

---

### Task 7: меню и настройки

**Files:** Create `settings.html`, `src/settings/*.tsx`, `src/settings/edit.ts`, `src-tauri/src/tray.rs`; Test `src/settings/edit.test.ts`

**Interfaces, produces:** `move(rules, from, to)`, `toggleEvent(rules, id, event)`, `setStyle(rules, style)`, `setIgnored(config, bundleId, on)`; все возвращают новую копию.

- [ ] **Step 1: падающие тесты:** `move` ставит корону первой и сохраняет порядок остальных; `toggleEvent` добавляет и убирает событие, а для `none` возвращает список без изменений; `setIgnored` не создаёт дублей.
- [ ] **Step 2:** FAIL, реализовать, PASS.
- [ ] **Step 3:** окно настроек 480×640, метка `settings`:
  - список аксессуаров: перетаскивание мышью и кнопки «выше/ниже», условия галочками (только из `supported`), у наушников выбор «AirPods Max» или «Минимализм», метка «надето», всё ниже «Ничего» серое;
  - цвет «Как в системе / Чёрный / Белый», «Пропускать клики»;
  - звук: играющие сейчас приложения с кнопкой «Не считать музыкой» и список исключений;
  - без разрешения строка «Котик не видит клавиши» и кнопка «Разрешить», которая вызывает `request_input` и открывает `x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent`;
  - при `configError` его текст, а управление отключено, чтобы не перезаписать файл.
- [ ] **Step 4:** меню у часов: «Настройки…», «Пропускать клики» с галочкой (пишет `clickThrough` в `config.json`), «Выход».
- [ ] **Step 5:** проверить страницу в Chromium с подставленным `get_state`, снимки светлой и тёмной темы; тесты и проверки типов проходят. Коммит `settings: order, conditions, colour`.

---

### Task 8: приёмка на Mac

- [ ] **Step 1:** пройти список «Готово, когда» из спецификации, каждый пункт отметить результатом. Декабрь проверять как есть, июнь сменой даты системы.
- [ ] **Step 2:** правка `config.json` руками видна сразу; файл с ошибкой не меняет котика и не перезаписывается.
- [ ] **Step 3:** процессор в «Мониторинге системы» за минуту покоя: вместе с процессом WebKit до 2 % одного ядра. Если больше, рисовать кадр только при изменении.
- [ ] **Step 4:** обновить `CLAUDE.md` проекта (устройство, команды, что узнали на Mac) и строку в `/root/projects/CLAUDE.md`. Коммит `docs: how it works and how to build`.
