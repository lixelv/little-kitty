//! One trigger: a Lua file with a state of its own, that can neither reach anything outside nor hold anybody up.
use std::cell::{Cell, RefCell};
use std::rc::Rc;
use std::time::{Duration, Instant};

use mlua::{Error, Function, HookTriggers, Lua, LuaOptions, StdLib, Table, Value, VmState};

use super::facts::{Clock, Facts, News};

/// As long as a file may be.
pub const MOST_TEXT: usize = 64 * 1024;
const MEMORY: usize = 4 * 1024 * 1024;
/// For one call from here into the script.
const TIME: Duration = Duration::from_millis(50);
/// On a busy computer a script may wait for its turn: one that has done less than this is not to blame, unless it takes this long.
const STEPS: u32 = 20_000;
const AT_WORST: Duration = Duration::from_secs(1);
/// Instructions between two looks at the clock. A single one may move four megabytes, so there cannot be many.
const EVERY: u32 = 50;
/// Of `after` and of `on`, each.
const MOST_WAITING: usize = 32;
const MOST_ORDERS: usize = 64;
const LINES: usize = 20;
const LINE: usize = 200;
const NAME: usize = 60;
/// What errors call the file.
const CHUNK: &str = "line";

/// All that is left of the standard library. `setmetatable` and `table.move` can keep C code busy without end, `pcall` could catch
/// the error that stops a script, patterns can take ages on a short text.
const GLOBALS: [&str; 17] =
    ["assert", "error", "ipairs", "next", "pairs", "rawequal", "rawget", "rawlen", "rawset", "select", "tonumber", "tostring", "type", "math", "string", "table", "utf8"];
const STRING: [&str; 8] = ["byte", "char", "format", "len", "lower", "reverse", "sub", "upper"];
const TABLE: [&str; 6] = ["concat", "insert", "pack", "remove", "sort", "unpack"];

/// What a script wants of a thing.
#[derive(Clone, Debug, PartialEq)]
pub enum Order {
    /// None gives back what the settings say.
    Look {
        thing: String,
        look: Option<String>,
    },
    Play {
        thing: String,
        play: String,
    },
    Fill {
        thing: String,
        share: f64,
    },
}

impl Order {
    pub fn thing(&self) -> &str {
        match self {
            Order::Look { thing, .. } | Order::Play { thing, .. } | Order::Fill { thing, .. } => thing,
        }
    }
}

/// What the script's own functions share with us.
#[derive(Debug, Default)]
struct Shared {
    facts: Facts,
    uptime: f64,
    trigger: Option<(String, Function)>,
    /// The file has been read: from now on nothing calls `trigger`.
    loaded: bool,
    on: Vec<(String, Function)>,
    after: Vec<(f64, Function)>,
    orders: Vec<Order>,
    said: Vec<String>,
}

type Ours = Rc<RefCell<Shared>>;

#[derive(Debug)]
pub struct Script {
    lua: Lua,
    shared: Ours,
    name: String,
    run: Function,
    started: Rc<Cell<Instant>>,
    steps: Rc<Cell<u32>>,
}

fn fail<T>(what: impl Into<String>) -> mlua::Result<T> {
    Err(Error::runtime(what.into()))
}

/// In the user's words, with the line if there is one.
fn explain(error: &Error) -> String {
    let text = match error {
        Error::MemoryError(_) => return "Скрипту не хватило памяти: можно не больше 4 МБ.".to_owned(),
        Error::CallbackError { cause, .. } => return explain(cause),
        Error::SyntaxError { message, .. } => message.clone(),
        Error::RuntimeError(message) => message.clone(),
        other => other.to_string(),
    };
    let text = text.split("\nstack traceback:").next().unwrap_or(&text).trim();
    let text = text.strip_prefix("runtime error: ").unwrap_or(text);
    match text.strip_prefix(CHUNK).and_then(|rest| rest.strip_prefix(':')).and_then(|rest| rest.split_once(": ")) {
        Some((line, what)) => format!("Строка {line}: {what}"),
        None => text.to_owned(),
    }
}

impl Script {
    /// Reads the file and runs it once: it must call `trigger` exactly once.
    pub fn load(text: &str, facts: &Facts, clock: &Clock) -> Result<Script, String> {
        if text.len() > MOST_TEXT {
            return Err("Файл больше 64 КБ.".to_owned());
        }
        let shared: Ours = Rc::default();
        let (started, steps) = (Rc::new(Cell::new(Instant::now())), Rc::new(Cell::new(0)));
        let lua = open(&shared, &started, &steps).map_err(|error| explain(&error))?;
        shared.borrow_mut().facts = facts.clone();
        tell(&lua, &shared, clock).map_err(|error| explain(&error))?;
        started.set(Instant::now());
        steps.set(0);
        lua.load(text).set_name(format!("={CHUNK}")).set_mode(mlua::chunk::ChunkMode::Text).exec().map_err(|error| explain(&error))?;
        let trigger = {
            let mut shared = shared.borrow_mut();
            shared.loaded = true;
            shared.trigger.take()
        };
        let Some((name, run)) = trigger else {
            return Err("В файле нет вызова trigger(название, функция).".to_owned());
        };
        Ok(Script { lua, shared, name, run, started, steps })
    }

    pub fn name(&self) -> &str {
        &self.name
    }

    /// Runs what waited for this and asks the script whether it is on.
    pub fn see(&mut self, facts: &Facts, clock: &Clock) -> Result<bool, String> {
        self.look(facts, clock).map_err(|error| explain(&error))
    }

    fn look(&mut self, facts: &Facts, clock: &Clock) -> mlua::Result<bool> {
        let before = std::mem::replace(&mut self.shared.borrow_mut().facts, facts.clone());
        tell(&self.lua, &self.shared, clock)?;
        for news in News::between(&before, facts) {
            let listeners: Vec<Function> = self.shared.borrow().on.iter().filter(|(name, _)| name == news.name()).map(|(_, run)| run.clone()).collect();
            for run in listeners {
                self.call::<Value>(&run, news.app())?;
            }
        }
        let due: Vec<Function> = {
            let mut shared = self.shared.borrow_mut();
            let (mut due, waiting): (Vec<_>, Vec<_>) = std::mem::take(&mut shared.after).into_iter().partition(|(at, _)| *at <= clock.uptime);
            shared.after = waiting;
            due.sort_by(|a, b| a.0.total_cmp(&b.0));
            due.into_iter().map(|(_, run)| run).collect()
        };
        for run in due {
            self.call::<Value>(&run, None)?;
        }
        match self.call(&self.run, None)? {
            Value::Boolean(on) => Ok(on),
            Value::Nil => Ok(false),
            other => fail(format!("функция триггера должна вернуть true или false, а вернула {}", other.type_name())),
        }
    }

    fn call<R: mlua::FromLuaMulti>(&self, run: &Function, app: Option<&str>) -> mlua::Result<R> {
        self.started.set(Instant::now());
        self.steps.set(0);
        run.call(app)
    }

    /// When the next `after` is due, in the clock's `uptime`.
    pub fn due(&self) -> Option<f64> {
        self.shared.borrow().after.iter().map(|(at, _)| *at).min_by(f64::total_cmp)
    }

    /// What it has asked for since the last time.
    pub fn orders(&mut self) -> Vec<Order> {
        std::mem::take(&mut self.shared.borrow_mut().orders)
    }

    /// The last lines of `print`.
    pub fn said(&self) -> Vec<String> {
        self.shared.borrow().said.clone()
    }

    /// A note for whoever wrote it, among what it printed.
    pub fn note(&self, line: String) {
        say(&mut self.shared.borrow_mut(), line);
    }
}

fn say(shared: &mut Shared, line: String) {
    let line: String = line.chars().take(LINE).collect();
    if shared.said.last() == Some(&line) {
        return;
    }
    if shared.said.len() == LINES {
        shared.said.remove(0);
    }
    shared.said.push(line);
}

fn keep(table: &Table, names: &[&str]) -> mlua::Result<()> {
    let extra: Vec<String> = table.pairs::<String, Value>().filter_map(|pair| pair.ok().map(|(name, _)| name)).filter(|name| !names.contains(&name.as_str())).collect();
    extra.into_iter().try_for_each(|name| table.raw_set(name, Value::Nil))
}

fn open(shared: &Ours, started: &Rc<Cell<Instant>>, steps: &Rc<Cell<u32>>) -> mlua::Result<Lua> {
    let lua = Lua::new_with(StdLib::MATH | StdLib::STRING | StdLib::TABLE | StdLib::UTF8, LuaOptions::default())?;
    let globals = lua.globals();
    keep(&globals, &GLOBALS)?;
    keep(&globals.get("table")?, &TABLE)?;
    let string: Table = globals.get("string")?;
    keep(&string, &STRING)?;
    // Lua's own repeats even an empty text as often as it is told.
    string.set(
        "rep",
        lua.create_function(|lua, (text, times, between): (mlua::LuaString, i64, Option<mlua::LuaString>)| {
            let (text, between) = (text.as_bytes(), between.as_ref().map(|b| b.as_bytes().to_vec()).unwrap_or_default());
            let times = usize::try_from(times).unwrap_or(0);
            if times == 0 || text.is_empty() && between.is_empty() {
                return lua.create_string("");
            }
            if (text.len() + between.len()).saturating_mul(times) > MEMORY {
                return fail("получится слишком длинная строка");
            }
            lua.create_string(vec![&text[..]; times].join(&between[..]))
        })?,
    )?;
    ours(&lua, &globals, shared)?;
    let (started, steps) = (started.clone(), steps.clone());
    lua.set_global_hook(HookTriggers::new().every_nth_instruction(EVERY), move |_, _| {
        steps.set(steps.get().saturating_add(EVERY));
        let took = started.get().elapsed();
        if took > AT_WORST || took > TIME && steps.get() > STEPS {
            return fail("скрипт считает слишком долго, на один раз ему даётся 50 мс");
        }
        Ok(VmState::Continue)
    })?;
    lua.set_memory_limit(MEMORY)?;
    Ok(lua)
}

/// `trigger`, `on`, `after`, `print` and `cat`.
fn ours(lua: &Lua, globals: &Table, shared: &Ours) -> mlua::Result<()> {
    let ours = shared.clone();
    globals.set(
        "trigger",
        lua.create_function(move |_, (name, run): (String, Function)| {
            let mut shared = ours.borrow_mut();
            let name = name.trim();
            if shared.loaded || shared.trigger.is_some() {
                return fail("trigger можно вызвать только один раз в файле");
            }
            if !(1..=NAME).contains(&name.chars().count()) {
                return fail(format!("название триггера должно быть от 1 до {NAME} знаков"));
            }
            shared.trigger = Some((name.to_owned(), run));
            Ok(())
        })?,
    )?;
    let ours = shared.clone();
    globals.set(
        "on",
        lua.create_function(move |_, (event, run): (String, Function)| {
            if !News::NAMES.contains(&event.as_str()) {
                return fail(format!("события «{event}» нет, есть {}", News::NAMES.join(", ")));
            }
            let mut shared = ours.borrow_mut();
            if shared.on.len() == MOST_WAITING {
                return fail(format!("on можно вызвать не больше {MOST_WAITING} раз"));
            }
            shared.on.push((event, run));
            Ok(())
        })?,
    )?;
    let ours = shared.clone();
    globals.set(
        "after",
        lua.create_function(move |_, (seconds, run): (f64, Function)| {
            let mut shared = ours.borrow_mut();
            if !seconds.is_finite() || seconds < 0. {
                return fail("after ждёт число секунд, не меньше нуля");
            }
            if shared.after.len() == MOST_WAITING {
                return fail(format!("after ждёт уже {MOST_WAITING} раза, больше нельзя"));
            }
            let at = shared.uptime + seconds;
            shared.after.push((at, run));
            Ok(())
        })?,
    )?;
    let ours = shared.clone();
    globals.set(
        "print",
        lua.create_function(move |_, what: mlua::Variadic<Value>| {
            let words = what.iter().map(|value| value.to_string()).collect::<mlua::Result<Vec<_>>>()?;
            say(&mut ours.borrow_mut(), words.join(" "));
            Ok(())
        })?,
    )?;
    let ours = shared.clone();
    let cat = lua.create_table()?;
    cat.set("thing", lua.create_function(move |lua, id: String| thing(lua, id, &ours))?)?;
    globals.set("cat", cat)
}

fn thing(lua: &Lua, id: String, shared: &Ours) -> mlua::Result<Table> {
    fn order(shared: &Ours, order: Order) -> mlua::Result<()> {
        let mut shared = shared.borrow_mut();
        if shared.orders.len() == MOST_ORDERS {
            return fail(format!("за один раз можно не больше {MOST_ORDERS} приказов вещам"));
        }
        shared.orders.push(order);
        Ok(())
    }
    let table = lua.create_table()?;
    let (ours, thing) = (shared.clone(), id.clone());
    table.set("look", lua.create_function(move |_, (_, look): (Table, Option<String>)| order(&ours, Order::Look { thing: thing.clone(), look }))?)?;
    let (ours, thing) = (shared.clone(), id.clone());
    table.set("play", lua.create_function(move |_, (_, play): (Table, String)| order(&ours, Order::Play { thing: thing.clone(), play }))?)?;
    let (ours, thing) = (shared.clone(), id.clone());
    table.set(
        "fill",
        lua.create_function(move |_, (_, share): (Table, f64)| {
            if share.is_nan() {
                return fail("fill ждёт число от 0 до 1");
            }
            order(&ours, Order::Fill { thing: thing.clone(), share: share.clamp(0., 1.) })
        })?,
    )?;
    let ours = shared.clone();
    table.set("worn", lua.create_function(move |_, _: Table| Ok(ours.borrow().facts.worn.contains(&id)))?)?;
    Ok(table)
}

/// `system`, as it is now.
fn tell(lua: &Lua, shared: &Ours, clock: &Clock) -> mlua::Result<()> {
    shared.borrow_mut().uptime = clock.uptime;
    let (globals, now) = (lua.globals(), shared.borrow());
    let facts = &now.facts;
    let of = |pairs: Vec<(&str, Value)>| lua.create_table_from(pairs);
    let word = |what: &dyn erased::Word| lua.create_string(what.word()).map(Value::String);
    let maybe = |what: Option<bool>| what.map_or(Value::Nil, Value::Boolean);
    let number = |what: u32| Value::Integer(what.into());
    let system = lua.create_table()?;
    system.set(
        "clock",
        of(vec![
            ("year", Value::Integer(clock.year.into())),
            ("month", number(clock.month)),
            ("day", number(clock.day)),
            ("hour", number(clock.hour)),
            ("minute", number(clock.minute)),
            ("second", number(clock.second)),
            ("weekday", number(clock.weekday)),
            ("uptime", Value::Number(clock.uptime)),
        ])?,
    )?;
    system.set("network", of(vec![("online", Value::Boolean(facts.online))])?)?;
    system.set("media", of(vec![("playback", word(&facts.media.playback)?), ("medium", word(&facts.media.medium)?), ("fullscreen", Value::Boolean(facts.media.fullscreen))])?)?;
    let ours = shared.clone();
    let running = lua.create_function(move |_, id: String| Ok(ours.borrow().facts.apps.is_running(&id)))?;
    let front = facts.apps.front.as_ref().map(|id| lua.create_string(id)).transpose()?.map_or(Value::Nil, Value::String);
    system.set("apps", of(vec![("running", Value::Function(running)), ("front", front)])?)?;
    if let Some(battery) = facts.battery {
        system.set("battery", of(vec![("level", Value::Number(battery.level)), ("charging", Value::Boolean(battery.charging))])?)?;
    }
    system.set("screen", of(vec![("locked", maybe(facts.locked))])?)?;
    system.set("drive", of(vec![("present", Value::Boolean(facts.drive))])?)?;
    system.set("airpods", of(vec![("connected", maybe(facts.airpods))])?)?;
    system.set("focus", maybe(facts.focus))?;
    system.set("screenshot", maybe(facts.screenshot))?;
    globals.set("system", system)
}

/// The names that the pages know, for Lua.
mod erased {
    pub trait Word {
        fn word(&self) -> String;
    }
    impl<T: serde::Serialize> Word for T {
        fn word(&self) -> String {
            crate::ids::name(self)
        }
    }
}
