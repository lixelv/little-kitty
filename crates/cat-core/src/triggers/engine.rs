//! Runs all the triggers on a thread of its own: neither the cat nor the sensors ever wait for a script.
use std::collections::{BTreeMap, BTreeSet};
use std::fs;
use std::panic::{AssertUnwindSafe, catch_unwind};
use std::path::{Path, PathBuf};
use std::sync::mpsc::{Receiver, RecvTimeoutError, Sender, channel};
use std::thread;
use std::time::{Duration, Instant, SystemTime};

use serde::Serialize;

use super::{Clock, DEFAULTS, Facts, MOST_TEXT, Order, Script};
use crate::{Event, OwnId, TriggerId};

/// Of the user's own.
pub const MOST_TRIGGERS: usize = 100;

/// What a thing can be told to do.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Can {
    pub looks: BTreeSet<String>,
    pub plays: BTreeSet<String>,
    pub fills: bool,
}

/// All that the triggers are asked with.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Question {
    pub facts: Facts,
    /// Those of the user's own that are switched off.
    pub off: BTreeSet<OwnId>,
    /// The things there are.
    pub things: BTreeMap<String, Can>,
}

/// A trigger as the settings show it. The same as `Trigger` in src/rules.ts.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct TriggerView {
    pub id: TriggerId,
    pub name: String,
    pub on: bool,
    /// Not switched off.
    pub enabled: bool,
    /// Why it does not run.
    pub error: Option<String>,
    /// The last lines that it printed.
    pub said: Vec<String>,
}

/// What a thing has been told. The same as `Orders` in src/rules.ts.
#[derive(Clone, Debug, Default, PartialEq, Serialize)]
pub struct Orders {
    pub look: Option<String>,
    pub fill: Option<f64>,
    /// A movement, and a number that is another one every time.
    pub play: Option<(String, u32)>,
}

#[derive(Clone, Debug, Default, PartialEq)]
pub struct Outcome {
    pub triggers: Vec<TriggerView>,
    pub orders: BTreeMap<String, Orders>,
    /// The triggers that ask whether a Focus is on.
    pub reads_focus: BTreeSet<TriggerId>,
}

pub struct Engine {
    ask: Sender<Question>,
}

impl Engine {
    /// `folder` is where the user's own are, `clock` tells the time without `uptime`, `tell` hears of whatever changes, on the engine's thread.
    pub fn start(folder: PathBuf, supported: &'static [Event], clock: impl Fn() -> Clock + Send + 'static, tell: impl Fn(Outcome) + Send + 'static) -> Engine {
        let (ask, asked) = channel();
        thread::spawn(move || Triggers::new(folder, supported).serve(&asked, &clock, &tell));
        Engine { ask }
    }

    /// Asks them all. What comes of it is told later.
    pub fn see(&self, question: Question) {
        let _ = self.ask.send(question);
    }
}

/// When a file was written, and how long it is.
type Stamp = (Option<SystemTime>, u64);

struct Line {
    id: TriggerId,
    text: String,
    stamp: Stamp,
    enabled: bool,
    script: Option<Script>,
    name: String,
    on: bool,
    error: Option<String>,
}

/// Who ordered it, and what. The last one counts.
type Said<T> = Vec<(TriggerId, T)>;

#[derive(Default)]
struct Told {
    look: Said<String>,
    fill: Said<f64>,
    play: Option<(String, u32)>,
}

struct Triggers {
    folder: PathBuf,
    lines: Vec<Line>,
    told: BTreeMap<String, Told>,
    played: u32,
}

impl Triggers {
    fn new(folder: PathBuf, supported: &[Event]) -> Triggers {
        let line = |(event, text): &(Event, &str)| Line::new((*event).into(), (*text).to_owned(), (None, 0));
        Triggers { folder, lines: DEFAULTS.iter().filter(|(event, _)| supported.contains(event)).map(line).collect(), told: BTreeMap::new(), played: 0 }
    }

    fn serve(mut self, asked: &Receiver<Question>, clock: &dyn Fn() -> Clock, tell: &dyn Fn(Outcome)) {
        let start = Instant::now();
        let mut last: Option<(Question, Outcome)> = None;
        loop {
            // Between two questions only somebody's `after` may be due.
            let wait = self.due().map_or(Duration::from_secs(3600), |due| Duration::from_secs_f64((due - start.elapsed().as_secs_f64()).clamp(0.01, 3600.)));
            let question = match asked.recv_timeout(wait) {
                // Whatever has piled up is answered at once.
                Ok(question) => asked.try_iter().last().unwrap_or(question),
                Err(RecvTimeoutError::Timeout) => match &last {
                    Some((question, _)) => question.clone(),
                    None => continue,
                },
                Err(RecvTimeoutError::Disconnected) => return,
            };
            let outcome = self.see(&question, &Clock { uptime: start.elapsed().as_secs_f64(), ..clock() });
            if last.as_ref().is_none_or(|(_, before)| *before != outcome) {
                tell(outcome.clone());
            }
            last = Some((question, outcome));
        }
    }

    fn due(&self) -> Option<f64> {
        self.lines.iter().filter_map(|line| line.script.as_ref()?.due()).min_by(f64::total_cmp)
    }

    fn see(&mut self, question: &Question, clock: &Clock) -> Outcome {
        self.read_folder();
        for i in 0..self.lines.len() {
            let line = &mut self.lines[i];
            let enabled = !matches!(&line.id, TriggerId::Own(id) if question.off.contains(id));
            // Switched on again it begins anew, whatever was wrong with it.
            if enabled != line.enabled {
                line.stop(None);
                line.enabled = enabled;
            }
            let orders = line.see(&question.facts, clock);
            let id = line.id.clone();
            if line.script.is_none() {
                self.forget(&id);
            }
            for order in orders {
                if let Err(why) = self.obey(&id, order, &question.things) {
                    self.lines[i].note(why);
                }
            }
        }
        self.outcome()
    }

    /// Whatever has changed there is read again.
    fn read_folder(&mut self) {
        let mut files = own_files(&self.folder);
        files.truncate(MOST_TRIGGERS);
        self.lines.retain(|line| match &line.id {
            TriggerId::App(_) => true,
            TriggerId::Own(id) => {
                let stays = files.iter().any(|(other, stamp)| other == id && *stamp == line.stamp);
                if !stays {
                    forget(&mut self.told, &line.id);
                }
                stays
            }
        });
        for (id, stamp) in files {
            let id = TriggerId::Own(id);
            if self.lines.iter().any(|line| line.id == id) {
                continue;
            }
            let text = if stamp.1 > MOST_TEXT as u64 {
                Err("Файл больше 64 КБ.".to_owned())
            } else {
                fs::read_to_string(self.folder.join(format!("{id}.lua"))).map_err(|e| e.to_string())
            };
            let (text, error) = text.map_or_else(|error| (String::new(), Some(error)), |text| (text, None));
            let mut line = Line::new(id, text, stamp);
            line.error = error;
            // The app's own come first, then the user's by their names.
            let at = self.lines.iter().position(|other| matches!(other.id, TriggerId::Own(_)) && other.id > line.id).unwrap_or(self.lines.len());
            self.lines.insert(at, line);
        }
    }

    fn forget(&mut self, id: &TriggerId) {
        forget(&mut self.told, id);
    }

    fn obey(&mut self, by: &TriggerId, order: Order, things: &BTreeMap<String, Can>) -> Result<(), String> {
        fn say<T>(said: &mut Said<T>, by: &TriggerId, what: Option<T>) {
            said.retain(|(other, _)| other != by);
            said.extend(what.map(|what| (by.clone(), what)));
        }
        let Some(can) = things.get(order.thing()) else {
            return Err(format!("вещи «{}» нет", order.thing()));
        };
        let told = self.told.entry(order.thing().to_owned()).or_default();
        match order {
            Order::Look { look: Some(look), thing } if !can.looks.contains(&look) => return Err(format!("у вещи «{thing}» нет вида «{look}»")),
            Order::Look { look, .. } => say(&mut told.look, by, look),
            Order::Fill { thing, .. } if !can.fills => return Err(format!("вещь «{thing}» не наполняется")),
            Order::Fill { share, .. } => say(&mut told.fill, by, Some(share)),
            Order::Play { play, thing } if !can.plays.contains(&play) => return Err(format!("у вещи «{thing}» нет движения «{play}»")),
            Order::Play { play, .. } => {
                self.played += 1;
                told.play = Some((play, self.played));
            }
        }
        Ok(())
    }

    fn outcome(&self) -> Outcome {
        let last = |told: &Told| Orders { look: told.look.last().map(|(_, look)| look.clone()), fill: told.fill.last().map(|(_, share)| *share), play: told.play.clone() };
        Outcome {
            triggers: self.lines.iter().map(Line::view).collect(),
            orders: self.told.iter().map(|(thing, told)| (thing.clone(), last(told))).filter(|(_, orders)| *orders != Orders::default()).collect(),
            reads_focus: self.lines.iter().filter(|line| line.text.contains("focus")).map(|line| line.id.clone()).collect(),
        }
    }
}

fn forget(told: &mut BTreeMap<String, Told>, id: &TriggerId) {
    for told in told.values_mut() {
        told.look.retain(|(by, _)| by != id);
        told.fill.retain(|(by, _)| by != id);
    }
}

/// The user's files by their names; whatever else lies there is left alone.
pub(crate) fn own_files(folder: &Path) -> Vec<(OwnId, Stamp)> {
    let mut files: Vec<_> = fs::read_dir(folder)
        .into_iter()
        .flatten()
        .flatten()
        .filter_map(|entry| {
            let id = OwnId::try_from(entry.file_name().to_str()?.strip_suffix(".lua")?.to_owned()).ok()?;
            let about = fs::metadata(entry.path()).ok().filter(fs::Metadata::is_file)?;
            Some((id, (about.modified().ok(), about.len())))
        })
        .collect();
    files.sort();
    files
}

impl Line {
    fn new(id: TriggerId, text: String, stamp: Stamp) -> Line {
        Line { name: id.to_string(), id, text, stamp, enabled: true, script: None, on: false, error: None }
    }

    fn stop(&mut self, error: Option<String>) {
        (self.script, self.on, self.error) = (None, false, error);
    }

    /// What it orders. One that went wrong stays as it is until its file changes, or somebody switches it.
    fn see(&mut self, facts: &Facts, clock: &Clock) -> Vec<Order> {
        if !self.enabled || self.error.is_some() {
            return Vec::new();
        }
        let seen = catch_unwind(AssertUnwindSafe(|| {
            if self.script.is_none() {
                let script = Script::load(&self.text, facts, clock)?;
                script.name().clone_into(&mut self.name);
                self.script = Some(script);
            }
            let script = self.script.as_mut().ok_or("")?;
            Ok::<_, String>((script.see(facts, clock)?, script.orders()))
        }));
        match seen.unwrap_or_else(|_| Err("Скрипт сломался.".to_owned())) {
            Ok((on, orders)) => {
                self.on = on;
                orders
            }
            Err(error) => {
                self.stop(Some(error));
                Vec::new()
            }
        }
    }

    fn note(&self, what: String) {
        if let Some(script) = &self.script {
            script.note(what);
        }
    }

    fn view(&self) -> TriggerView {
        TriggerView {
            id: self.id.clone(),
            name: self.name.clone(),
            on: self.on,
            enabled: self.enabled,
            error: self.error.clone(),
            said: self.script.as_ref().map(Script::said).unwrap_or_default(),
        }
    }
}

#[cfg(test)]
mod tests {
    use std::sync::Arc;
    use std::sync::atomic::{AtomicU32, Ordering};

    use super::*;

    struct Home(PathBuf);
    impl Home {
        fn new() -> Home {
            static COUNT: AtomicU32 = AtomicU32::new(0);
            let folder = std::env::temp_dir().join(format!("cat-triggers-{}-{}", std::process::id(), COUNT.fetch_add(1, Ordering::Relaxed)));
            fs::create_dir_all(&folder).unwrap();
            Home(folder)
        }
        fn write(&self, id: &str, text: &str) {
            fs::write(self.0.join(format!("{id}.lua")), text).unwrap();
        }
        fn triggers(&self) -> Triggers {
            Triggers::new(self.0.clone(), &[Event::Always, Event::Offline])
        }
    }
    impl Drop for Home {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    fn at(uptime: f64) -> Clock {
        Clock { month: 7, day: 7, uptime, ..Clock::default() }
    }

    fn question() -> Question {
        let can = Can { looks: ["off", "on", "back"].map(str::to_owned).into(), plays: ["blink".to_owned()].into(), fills: true };
        Question { things: [("wifi".to_owned(), can.clone()), ("my-lamp".to_owned(), can), ("bow".to_owned(), Can::default())].into(), ..Question::default() }
    }

    fn on(outcome: &Outcome) -> Vec<String> {
        outcome.triggers.iter().filter(|trigger| trigger.on).map(|trigger| trigger.id.to_string()).collect()
    }

    fn view<'a>(outcome: &'a Outcome, id: &str) -> &'a TriggerView {
        outcome.triggers.iter().find(|trigger| trigger.id.to_string() == id).unwrap()
    }

    const YES: &str = "trigger('Да', function() return true end)";

    #[test]
    fn files_come_change_break_and_go() {
        let home = Home::new();
        let mut triggers = home.triggers();
        let ask = question();
        assert_eq!(on(&triggers.see(&ask, &at(0.))), ["always"]);
        home.write("my-b", YES);
        home.write("my-a", "trigger('Нет', function() return false end)");
        home.write("Other name", "nonsense");
        let outcome = triggers.see(&ask, &at(1.));
        assert_eq!(on(&outcome), ["always", "my-b"]);
        assert_eq!(outcome.triggers.iter().map(|trigger| trigger.name.as_str()).collect::<Vec<_>>(), ["Всегда", "Нет сети", "Нет", "Да"]);
        home.write("my-a", "trigger('Уже да', function() return true end) -- longer");
        assert_eq!(on(&triggers.see(&ask, &at(2.))), ["always", "my-a", "my-b"]);
        home.write("my-a", "trigger('Уже да',");
        let outcome = triggers.see(&ask, &at(3.));
        assert_eq!(on(&outcome), ["always", "my-b"]);
        assert!(view(&outcome, "my-a").error.as_ref().unwrap().starts_with("Строка 1"));
        fs::remove_file(home.0.join("my-a.lua")).unwrap();
        assert_eq!(triggers.see(&ask, &at(4.)).triggers.len(), 3);
        home.write("my-long", &"-".repeat(MOST_TEXT + 1));
        assert!(view(&triggers.see(&ask, &at(5.)), "my-long").error.as_ref().unwrap().contains("64 КБ"));
    }

    #[test]
    fn switched_off_it_is_quiet_and_on_again_it_starts_anew() {
        let home = Home::new();
        home.write("my-a", "local n = 0 cat.thing('my-lamp'):look('off') trigger('Раз', function() n = n + 1 if n > 2 then error('хватит') end return true end)");
        let mut triggers = home.triggers();
        let ask = question();
        let off = Question { off: [OwnId::try_from("my-a".to_owned()).unwrap()].into(), ..question() };
        assert_eq!(triggers.see(&ask, &at(0.)).orders["my-lamp"].look.as_deref(), Some("off"));
        triggers.see(&ask, &at(1.));
        // An error stays, and nothing of what it ordered does.
        for t in [2., 3.] {
            let outcome = triggers.see(&ask, &at(t));
            assert!(view(&outcome, "my-a").error.as_ref().unwrap().contains("хватит") && outcome.orders.is_empty());
        }
        let outcome = triggers.see(&off, &at(4.));
        assert!(!view(&outcome, "my-a").enabled && view(&outcome, "my-a").error.is_none() && outcome.orders.is_empty());
        assert_eq!(on(&triggers.see(&ask, &at(5.))), ["always", "my-a"]);
    }

    #[test]
    fn the_last_order_counts() {
        let home = Home::new();
        let when = |n: u32, order: &str| format!("local n = 0 trigger('t', function() n = n + 1 if n == {n} then cat.thing('my-lamp'){order} end end)");
        home.write("my-a", &when(1, ":look('off')"));
        home.write("my-b", &format!("{}\n", when(2, ":look('on')")));
        home.write("my-c", &format!("{}\n\n", when(3, ":fill(0.5) cat.thing('my-lamp'):play('blink') cat.thing('bow'):look('red') cat.thing('hat'):look('red')")));
        let mut triggers = home.triggers();
        let ask = question();
        let look = |outcome: &Outcome| outcome.orders["my-lamp"].look.clone();
        assert_eq!(look(&triggers.see(&ask, &at(0.))).as_deref(), Some("off"));
        assert_eq!(look(&triggers.see(&ask, &at(1.))).as_deref(), Some("on"));
        let outcome = triggers.see(&ask, &at(2.));
        assert_eq!(outcome.orders["my-lamp"], Orders { look: Some("on".to_owned()), fill: Some(0.5), play: Some(("blink".to_owned(), 1)) });
        assert_eq!(outcome.orders.len(), 1);
        assert_eq!(view(&outcome, "my-c").said, ["у вещи «bow» нет вида «red»", "вещи «hat» нет"]);
        // Without the last one the one before it counts again.
        fs::remove_file(home.0.join("my-b.lua")).unwrap();
        assert_eq!(look(&triggers.see(&ask, &at(3.))).as_deref(), Some("off"));
    }

    #[test]
    fn it_answers_while_others_misbehave_and_wakes_for_what_waits() {
        let home = Home::new();
        home.write("my-loop", "trigger('a', function() while true do end end)");
        home.write("my-greedy", "trigger('b', function() local t = {} while true do t[#t + 1] = {} end end)");
        home.write("my-late", "local late = false after(0.2, function() late = true end) trigger('c', function() return late end)");
        let (told, heard) = channel();
        let tell = Arc::new(told);
        let engine = Engine::start(home.0.clone(), &[Event::Always], || at(0.), move |outcome| tell.send(outcome).unwrap());
        engine.see(question());
        let first = heard.recv_timeout(Duration::from_secs(20)).unwrap();
        assert!(on(&first).contains(&"always".to_owned()));
        assert!(view(&first, "my-loop").error.is_some() && view(&first, "my-greedy").error.is_some());
        // Nobody asks again.
        let last = if on(&first).contains(&"my-late".to_owned()) { first } else { heard.recv_timeout(Duration::from_secs(20)).unwrap() };
        assert_eq!(on(&last), ["always", "my-late"]);
    }

    #[test]
    fn whoever_reads_the_focus_is_known() {
        let home = Home::new();
        home.write("my-a", "trigger('a', function() return system.focus end)");
        home.write("my-b", YES);
        assert_eq!(home.triggers().see(&question(), &at(0.)).reads_focus.into_iter().map(|id| id.to_string()).collect::<Vec<_>>(), ["my-a"]);
    }
}
