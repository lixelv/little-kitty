//! Runs all the triggers on a thread of its own: neither the cat nor the sensors ever wait for a script.
use std::collections::{BTreeMap, BTreeSet};
use std::panic::{AssertUnwindSafe, catch_unwind};
use std::sync::mpsc::{Receiver, RecvTimeoutError, Sender, channel};
use std::thread;
use std::time::{Duration, Instant};

use serde::Serialize;

use super::{Apps, Clock, DEFAULTS, Facts, Order, Script};
use crate::own_files::Stamp;
use crate::{DrawnId, Event, Lang, OwnFiles, OwnId, TriggerId, say};

/// Of the user's own.
pub const MOST_TRIGGERS: usize = 100;
/// So many seconds the list of apps holds: a script that is woken more often does not have it made again.
const HOLDS: f64 = 0.5;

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
    /// Without `apps`: the engine asks for them itself, if a trigger wants them.
    pub facts: Facts,
    /// Those of the user's own that are switched off.
    pub off: BTreeSet<OwnId>,
    /// The things there are.
    pub things: BTreeMap<String, Can>,
    /// What is wrong with a script is said in it.
    pub lang: Lang,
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

/// The file of a thing with triggers that no other thing has. The same as `PrivateTriggers` in src/rules.ts.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize)]
pub struct PrivateView {
    pub triggers: Vec<PrivateTrigger>,
    pub error: Option<String>,
    pub said: Vec<String>,
}
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct PrivateTrigger {
    pub name: String,
    pub on: bool,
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
    /// Those that belong to one thing each.
    pub privates: BTreeMap<DrawnId, PrivateView>,
    pub orders: BTreeMap<String, Orders>,
    /// The triggers that ask whether a Focus is on.
    pub reads_focus: BTreeSet<TriggerId>,
    /// One of a thing's own asks for it, too.
    pub privates_read_focus: bool,
    /// The same for screenshots.
    pub reads_shots: BTreeSet<TriggerId>,
    pub privates_read_shots: bool,
    /// What links can switch: the names that the triggers that run have asked for.
    pub switches: BTreeSet<String>,
}

pub struct Engine {
    ask: Sender<Question>,
}

impl Engine {
    /// `files` are the user's own, `privates` those that belong to one thing each, `clock` tells the time without `uptime`, `apps` which apps are open: a list that is not cheap.
    /// `tell` hears of whatever changes, on the engine's thread.
    pub fn start(
        files: OwnFiles,
        privates: OwnFiles<DrawnId>,
        supported: &'static [Event],
        clock: impl Fn() -> Clock + Send + 'static,
        apps: impl Fn() -> Apps + Send + 'static,
        tell: impl Fn(Outcome) + Send + 'static,
    ) -> Engine {
        let (ask, asked) = channel();
        thread::spawn(move || Triggers::new(files, privates, supported, Box::new(apps)).serve(&asked, &clock, &tell));
        Engine { ask }
    }

    /// Asks them all. What comes of it is told later.
    pub fn see(&self, question: Question) {
        let _ = self.ask.send(question);
    }
}

/// Whose a script is. Those of all come first, the app's own before the user's, then those of one thing.
#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord)]
enum Whose {
    Everybody(TriggerId),
    Thing(DrawnId),
}

struct Line {
    whose: Whose,
    text: String,
    stamp: Stamp,
    enabled: bool,
    script: Option<Script>,
    name: String,
    on: bool,
    error: Option<String>,
}

/// Who ordered it, and what. The last one counts.
type Said<T> = Vec<(Whose, T)>;

#[derive(Default)]
struct Told {
    look: Said<String>,
    fill: Said<f64>,
    play: Option<(String, u32)>,
}

struct Triggers {
    files: OwnFiles,
    privates: OwnFiles<DrawnId>,
    lines: Vec<Line>,
    told: BTreeMap<String, Told>,
    played: u32,
    ask_apps: Box<dyn Fn() -> Apps>,
    /// Those that are open, and when that was. None while no trigger wants to know.
    apps: Option<(f64, Apps)>,
    lang: Lang,
}

impl Triggers {
    fn new(files: OwnFiles, privates: OwnFiles<DrawnId>, supported: &[Event], ask_apps: Box<dyn Fn() -> Apps>) -> Triggers {
        let line = |(event, text): &(Event, &str)| Line::new(Whose::Everybody((*event).into()), (*text).to_owned(), (None, 0));
        let lines = DEFAULTS.iter().filter(|(event, _)| supported.contains(event)).map(line).collect();
        Triggers { files, privates, lines, told: BTreeMap::new(), played: 0, ask_apps, apps: None, lang: crate::lang() }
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
        // What is wrong is said anew. Those of the app have no errors.
        if std::mem::replace(&mut self.lang, question.lang) != question.lang {
            self.lines.retain(|line| line.error.is_none());
        }
        self.read_folder();
        for line in &mut self.lines {
            let enabled = match &line.whose {
                Whose::Everybody(TriggerId::Own(id)) => !question.off.contains(id),
                Whose::Everybody(TriggerId::App(_)) => true,
                // Without the thing there is nothing to put on.
                Whose::Thing(id) => question.things.contains_key(id.as_str()),
            };
            // Switched on again it begins anew, whatever was wrong with it.
            if enabled != line.enabled {
                line.stop(None);
                line.enabled = enabled;
            }
        }
        // Before any of them runs: a new one must not take a list that nobody has made for one without apps.
        let mut facts = question.facts.clone();
        if let Some(apps) = self.open_apps(clock.uptime) {
            facts.apps = apps;
        }
        for i in 0..self.lines.len() {
            let line = &mut self.lines[i];
            let orders = line.see(&facts, clock);
            let whose = line.whose.clone();
            if line.script.is_none() {
                forget(&mut self.told, &whose);
            }
            for order in orders {
                if let Err(why) = self.obey(&whose, order, &question.things) {
                    self.lines[i].note(why);
                }
            }
        }
        self.outcome()
    }

    /// None if no trigger asks: making the list costs more than all the rest that is asked in a second.
    fn open_apps(&mut self, now: f64) -> Option<Apps> {
        if !self.lines.iter().any(Line::wants_apps) {
            self.apps = None;
        } else if self.apps.as_ref().is_none_or(|(at, _)| now - at >= HOLDS) {
            self.apps = Some((now, (self.ask_apps)()));
        }
        self.apps.as_ref().map(|(_, apps)| apps.clone())
    }

    /// Whatever has changed there is read again.
    fn read_folder(&mut self) {
        let own = |(id, stamp): (OwnId, Stamp)| (Whose::Everybody(TriggerId::Own(id)), stamp);
        let private = |(id, stamp): (DrawnId, Stamp)| (Whose::Thing(id), stamp);
        let files: Vec<(Whose, Stamp)> = self.files.list().into_iter().map(own).chain(self.privates.list().into_iter().map(private)).collect();
        self.lines.retain(|line| {
            let stays = matches!(&line.whose, Whose::Everybody(TriggerId::App(_))) || files.iter().any(|(whose, stamp)| *whose == line.whose && *stamp == line.stamp);
            if !stays {
                forget(&mut self.told, &line.whose);
            }
            stays
        });
        for (whose, stamp) in files {
            if self.lines.iter().any(|line| line.whose == whose) {
                continue;
            }
            let text = match &whose {
                Whose::Everybody(TriggerId::Own(id)) => self.files.read(id),
                Whose::Thing(id) => self.privates.read(id),
                Whose::Everybody(TriggerId::App(_)) => continue,
            };
            let (text, error) = text.map_or_else(|error| (String::new(), Some(error)), |text| (text, None));
            let mut line = Line::new(whose, text, stamp);
            line.error = error;
            // The app's own come first, then the user's by their names.
            let is_app = |line: &Line| matches!(line.whose, Whose::Everybody(TriggerId::App(_)));
            let at = self.lines.iter().position(|other| !is_app(other) && other.whose > line.whose).unwrap_or(self.lines.len());
            self.lines.insert(at, line);
        }
    }

    fn obey(&mut self, by: &Whose, order: Order, things: &BTreeMap<String, Can>) -> Result<(), String> {
        fn say<T>(said: &mut Said<T>, by: &Whose, what: Option<T>) {
            said.retain(|(other, _)| other != by);
            said.extend(what.map(|what| (by.clone(), what)));
        }
        let Some(can) = things.get(order.thing()) else {
            return Err(say!(no_thing(order.thing())));
        };
        if let Whose::Thing(id) = by
            && id.as_str() != order.thing()
        {
            return Err(say!(only_own_thing(id)));
        }
        let told = self.told.entry(order.thing().to_owned()).or_default();
        match order {
            Order::Look { look: Some(look), thing } if !can.looks.contains(&look) => return Err(say!(thing_without_look(&thing, &look))),
            Order::Look { look, .. } => say(&mut told.look, by, look),
            Order::Fill { thing, .. } if !can.fills => return Err(say!(thing_does_not_fill(&thing))),
            Order::Fill { share, .. } => say(&mut told.fill, by, Some(share)),
            Order::Play { play, thing } if !can.plays.contains(&play) => return Err(say!(thing_without_move(&thing, &play))),
            Order::Play { play, .. } => {
                self.played += 1;
                told.play = Some((play, self.played));
            }
        }
        Ok(())
    }

    /// The triggers for all things that have this word in them.
    fn read_by_all(&self, word: &str) -> BTreeSet<TriggerId> {
        self.lines.iter().filter(|line| line.text.contains(word)).filter_map(|line| if let Whose::Everybody(id) = &line.whose { Some(id.clone()) } else { None }).collect()
    }

    fn read_by_one(&self, word: &str) -> bool {
        self.lines.iter().any(|line| line.enabled && line.text.contains(word) && matches!(line.whose, Whose::Thing(_)))
    }

    fn outcome(&self) -> Outcome {
        let last = |told: &Told| Orders { look: told.look.last().map(|(_, look)| look.clone()), fill: told.fill.last().map(|(_, share)| *share), play: told.play.clone() };
        Outcome {
            triggers: self.lines.iter().filter_map(Line::view).collect(),
            privates: self.lines.iter().filter_map(Line::private_view).collect(),
            orders: self.told.iter().map(|(thing, told)| (thing.clone(), last(told))).filter(|(_, orders)| *orders != Orders::default()).collect(),
            reads_focus: self.read_by_all("focus"),
            privates_read_focus: self.read_by_one("focus"),
            reads_shots: self.read_by_all("screenshot"),
            privates_read_shots: self.read_by_one("screenshot"),
            switches: self.lines.iter().filter_map(|line| line.script.as_ref()).flat_map(Script::switches).cloned().collect(),
        }
    }
}

fn forget(told: &mut BTreeMap<String, Told>, whose: &Whose) {
    for told in told.values_mut() {
        told.look.retain(|(by, _)| by != whose);
        told.fill.retain(|(by, _)| by != whose);
    }
}

impl Line {
    fn new(whose: Whose, text: String, stamp: Stamp) -> Line {
        let name = if let Whose::Everybody(id) = &whose { id.to_string() } else { String::new() };
        Line { name, whose, text, stamp, enabled: true, script: None, on: false, error: None }
    }

    /// It runs and has a word about apps in it: `system.apps`, `on("app.opened", …)`.
    fn wants_apps(&self) -> bool {
        self.enabled && self.error.is_none() && self.text.contains("app")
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
                let script = match &self.whose {
                    Whose::Everybody(_) => Script::load(&self.text, facts, clock)?,
                    Whose::Thing(id) => Script::load_private(&self.text, id.as_str(), facts, clock)?,
                };
                script.name().clone_into(&mut self.name);
                self.script = Some(script);
            }
            let script = self.script.as_mut().ok_or("")?;
            Ok::<_, String>((script.see(facts, clock)?, script.orders()))
        }));
        match seen.unwrap_or_else(|_| Err(say!(SCRIPT_BROKE).to_owned())) {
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

    fn view(&self) -> Option<TriggerView> {
        let Whose::Everybody(id) = &self.whose else { return None };
        Some(TriggerView {
            id: id.clone(),
            name: self.name.clone(),
            on: self.on,
            enabled: self.enabled,
            error: self.error.clone(),
            said: self.script.as_ref().map(Script::said).unwrap_or_default(),
        })
    }

    fn private_view(&self) -> Option<(DrawnId, PrivateView)> {
        let Whose::Thing(id) = &self.whose else { return None };
        let named = |script: &Script| script.triggers().map(|(name, on)| PrivateTrigger { name: name.to_owned(), on }).collect();
        self.enabled.then(|| {
            let view = PrivateView {
                triggers: self.script.as_ref().map(named).unwrap_or_default(),
                error: self.error.clone(),
                said: self.script.as_ref().map(Script::said).unwrap_or_default(),
            };
            (id.clone(), view)
        })
    }
}

#[cfg(test)]
mod tests {
    use std::cell::{Cell, RefCell};
    use std::fs;
    use std::rc::Rc;
    use std::sync::Arc;

    use super::super::{Chosen, MOST_TEXT, RunningApp, Template, own_triggers, private_triggers};
    use super::*;
    use crate::own_files::tests::Home;

    fn write(home: &Home, id: &str, text: &str) {
        home.write(&format!("{id}.lua"), text);
    }

    fn triggers(home: &Home) -> Triggers {
        Triggers::new(own_triggers(home.0.clone()), private_triggers(home.0.join("things")), &[Event::Always, Event::Offline], Box::new(Apps::default))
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

    const YES: &str = "trigger('Yes', function() return true end)";

    #[test]
    fn files_come_change_break_and_go() {
        let home = Home::new();
        let mut triggers = triggers(&home);
        let ask = question();
        assert_eq!(on(&triggers.see(&ask, &at(0.))), ["always"]);
        write(&home, "my-b", YES);
        write(&home, "my-a", "trigger('No', function() return false end)");
        write(&home, "Other name", "nonsense");
        let outcome = triggers.see(&ask, &at(1.));
        assert_eq!(on(&outcome), ["always", "my-b"]);
        assert_eq!(outcome.triggers.iter().map(|trigger| trigger.name.as_str()).collect::<Vec<_>>(), ["Always", "No network", "No", "Yes"]);
        write(&home, "my-a", "trigger('Yes by now', function() return true end) -- longer");
        assert_eq!(on(&triggers.see(&ask, &at(2.))), ["always", "my-a", "my-b"]);
        write(&home, "my-a", "trigger('Yes by now',");
        let outcome = triggers.see(&ask, &at(3.));
        assert_eq!(on(&outcome), ["always", "my-b"]);
        assert!(view(&outcome, "my-a").error.as_ref().unwrap().starts_with("Line 1"));
        fs::remove_file(home.0.join("my-a.lua")).unwrap();
        assert_eq!(triggers.see(&ask, &at(4.)).triggers.len(), 3);
        write(&home, "my-long", &"-".repeat(MOST_TEXT + 1));
        assert!(view(&triggers.see(&ask, &at(5.)), "my-long").error.as_ref().unwrap().contains("64 KB"));
    }

    #[test]
    fn in_another_language_what_is_wrong_is_read_again() {
        let home = Home::new();
        write(&home, "my-a", "trigger('Broken',");
        write(&home, "my-b", "local n = 0 trigger('Counts', function() n = n + 1 return n > 1 end)");
        let mut triggers = triggers(&home);
        triggers.see(&question(), &at(0.));
        let before = triggers.lines.len();
        let outcome = triggers.see(&Question { lang: Lang::Ru, ..question() }, &at(1.));
        assert_eq!(triggers.lines.len(), before);
        assert!(view(&outcome, "my-a").error.is_some());
        // One that works has not begun anew.
        assert_eq!(on(&outcome), ["always", "my-b"]);
    }

    #[test]
    fn switched_off_it_is_quiet_and_on_again_it_starts_anew() {
        let home = Home::new();
        write(&home, "my-a", "local n = 0 cat.thing('my-lamp'):look('off') trigger('Once', function() n = n + 1 if n > 2 then error('enough') end return true end)");
        let mut triggers = triggers(&home);
        let ask = question();
        let off = Question { off: [OwnId::try_from("my-a".to_owned()).unwrap()].into(), ..question() };
        assert_eq!(triggers.see(&ask, &at(0.)).orders["my-lamp"].look.as_deref(), Some("off"));
        triggers.see(&ask, &at(1.));
        // An error stays, and nothing of what it ordered does.
        for t in [2., 3.] {
            let outcome = triggers.see(&ask, &at(t));
            assert!(view(&outcome, "my-a").error.as_ref().unwrap().contains("enough") && outcome.orders.is_empty());
        }
        let outcome = triggers.see(&off, &at(4.));
        assert!(!view(&outcome, "my-a").enabled && view(&outcome, "my-a").error.is_none() && outcome.orders.is_empty());
        assert_eq!(on(&triggers.see(&ask, &at(5.))), ["always", "my-a"]);
    }

    #[test]
    fn the_last_order_counts() {
        let home = Home::new();
        let when = |n: u32, order: &str| format!("local n = 0 trigger('t', function() n = n + 1 if n == {n} then cat.thing('my-lamp'){order} end end)");
        write(&home, "my-a", &when(1, ":look('off')"));
        write(&home, "my-b", &format!("{}\n", when(2, ":look('on')")));
        write(&home, "my-c", &format!("{}\n\n", when(3, ":fill(0.5) cat.thing('my-lamp'):play('blink') cat.thing('bow'):look('red') cat.thing('hat'):look('red')")));
        let mut triggers = triggers(&home);
        let ask = question();
        let look = |outcome: &Outcome| outcome.orders["my-lamp"].look.clone();
        assert_eq!(look(&triggers.see(&ask, &at(0.))).as_deref(), Some("off"));
        assert_eq!(look(&triggers.see(&ask, &at(1.))).as_deref(), Some("on"));
        let outcome = triggers.see(&ask, &at(2.));
        assert_eq!(outcome.orders["my-lamp"], Orders { look: Some("on".to_owned()), fill: Some(0.5), play: Some(("blink".to_owned(), 1)) });
        assert_eq!(outcome.orders.len(), 1);
        assert_eq!(view(&outcome, "my-c").said, ["the thing “bow” has no look “red”", "there is no thing “hat”"]);
        // Without the last one the one before it counts again.
        fs::remove_file(home.0.join("my-b.lua")).unwrap();
        assert_eq!(look(&triggers.see(&ask, &at(3.))).as_deref(), Some("off"));
    }

    #[test]
    fn it_answers_while_others_misbehave_and_wakes_for_what_waits() {
        let home = Home::new();
        write(&home, "my-loop", "trigger('a', function() while true do end end)");
        write(&home, "my-greedy", "trigger('b', function() local t = {} while true do t[#t + 1] = {} end end)");
        write(&home, "my-late", "local late = false after(0.2, function() late = true end) trigger('c', function() return late end)");
        let (told, heard) = channel();
        let tell = Arc::new(told);
        let engine = Engine::start(
            own_triggers(home.0.clone()),
            private_triggers(home.0.join("things")),
            &[Event::Always],
            || at(0.),
            Apps::default,
            move |outcome| tell.send(outcome).unwrap(),
        );
        engine.see(question());
        let first = heard.recv_timeout(Duration::from_secs(20)).unwrap();
        assert!(on(&first).contains(&"always".to_owned()));
        assert!(view(&first, "my-loop").error.is_some() && view(&first, "my-greedy").error.is_some());
        // Nobody asks again.
        let last = if on(&first).contains(&"my-late".to_owned()) { first } else { heard.recv_timeout(Duration::from_secs(20)).unwrap() };
        assert_eq!(on(&last), ["always", "my-late"]);
    }

    #[test]
    fn a_thing_has_triggers_of_its_own() {
        let home = Home::new();
        fs::create_dir_all(home.0.join("things")).unwrap();
        let mut triggers = triggers(&home);
        let lamp = |outcome: &Outcome| outcome.privates[&DrawnId::try_from("my-lamp".to_owned()).unwrap()].clone();
        let named = |view: &PrivateView| view.triggers.iter().map(|trigger| (trigger.name.clone(), trigger.on)).collect::<Vec<_>>();
        write(
            &home,
            "things/my-lamp",
            "trigger('Night', function() return system.clock.hour >= 22 end) trigger('Now', function() thing:look('off') cat.thing('bow'):look('red') return true end)",
        );
        // There is no such thing, and a trigger of all does not take another one's place.
        write(&home, "things/my-gone", YES);
        write(&home, "my-lamp", YES);
        let outcome = triggers.see(&question(), &at(0.));
        assert_eq!(named(&lamp(&outcome)), [("Night".to_owned(), false), ("Now".to_owned(), true)]);
        assert_eq!((outcome.privates.len(), on(&outcome)), (1, vec!["always".to_owned(), "my-lamp".to_owned()]));
        assert_eq!(outcome.orders.keys().collect::<Vec<_>>(), ["my-lamp"]);
        assert!(lamp(&outcome).said[0].contains("my-lamp"));
        // It may also only order the thing about.
        write(&home, "things/my-lamp", "thing:look('on')");
        let outcome = triggers.see(&question(), &at(1.));
        assert!(lamp(&outcome).triggers.is_empty() && lamp(&outcome).error.is_none());
        assert_eq!(outcome.orders["my-lamp"].look.as_deref(), Some("on"));
        write(&home, "things/my-lamp", &"trigger('One', function() end)\n".repeat(21));
        let error = lamp(&triggers.see(&question(), &at(2.))).error.unwrap();
        assert!(error.contains("at most 20"), "{error}");
        write(&home, "things/my-lamp", "trigger('Quiet', function() return system.focus end)");
        assert!(triggers.see(&question(), &at(3.)).privates_read_focus);
        fs::remove_file(home.0.join("things/my-lamp.lua")).unwrap();
        let outcome = triggers.see(&question(), &at(4.));
        assert!(outcome.privates.is_empty() && !outcome.privates_read_focus && outcome.orders.is_empty());
    }

    #[test]
    fn whatever_links_can_switch_is_known() {
        let home = Home::new();
        fs::create_dir_all(home.0.join("things")).unwrap();
        let mut triggers = triggers(&home);
        write(&home, "my-work", "trigger('Work', function() return system.shortcuts.on('w') end)");
        write(&home, "my-bad", "trigger('Bad', function() return system.shortcuts.on('') end)");
        write(&home, "things/my-lamp", "trigger('Late', function() return system.clock.uptime > 0 and system.shortcuts.on('l') end) trigger('Never', function() end)");
        let seen = |outcome: &Outcome| outcome.switches.iter().cloned().collect::<Vec<_>>();
        let outcome = triggers.see(&question(), &at(0.));
        assert_eq!(seen(&outcome), ["w"]);
        assert!(outcome.triggers.iter().any(|trigger| trigger.name == "Bad" && trigger.error.is_some()));
        // Once asked for, it stays.
        assert_eq!(seen(&triggers.see(&question(), &at(1.))), ["l", "w"]);
        assert_eq!(seen(&triggers.see(&question(), &at(0.))), ["l", "w"]);
        let mut on = question();
        on.facts.switched = ["w".to_owned()].into();
        assert!(triggers.see(&on, &at(2.)).triggers.iter().any(|trigger| trigger.name == "Work" && trigger.on));
        on.off = [OwnId::try_from("my-work".to_owned()).unwrap()].into();
        assert_eq!(seen(&triggers.see(&on, &at(3.))), ["l"]);
    }

    #[test]
    fn whoever_reads_the_focus_is_known() {
        let home = Home::new();
        write(&home, "my-a", "trigger('a', function() return system.focus end)");
        write(&home, "my-b", YES);
        write(&home, "my-c", "trigger('c', function() return system.screenshot end)");
        let shots = triggers(&home).see(&question(), &at(0.)).reads_shots;
        assert!(shots.contains(&Event::Screenshot.into()) || shots.len() == 1, "{shots:?}");
        assert_eq!(triggers(&home).see(&question(), &at(0.)).reads_focus.into_iter().map(|id| id.to_string()).collect::<Vec<_>>(), ["my-a"]);
    }

    /// Triggers on a computer where these apps are open, and how many times that was asked.
    fn with_apps(home: &Home, ids: &[&str]) -> (Triggers, Rc<RefCell<Apps>>, Rc<Cell<u32>>) {
        let open = Rc::new(RefCell::new(running(ids)));
        let asked = Rc::new(Cell::new(0));
        let (apps, count) = (open.clone(), asked.clone());
        let ask = move || {
            count.set(count.get() + 1);
            apps.borrow().clone()
        };
        (Triggers::new(own_triggers(home.0.clone()), private_triggers(home.0.join("things")), &DEFAULTS.map(|(event, _)| event), Box::new(ask)), open, asked)
    }

    fn running(ids: &[&str]) -> Apps {
        Apps { running: ids.iter().map(|id| RunningApp { id: (*id).to_owned(), name: (*id).to_owned() }).collect(), front: ids.first().map(|id| (*id).to_owned()) }
    }

    #[test]
    fn the_apps_are_asked_for_only_when_a_trigger_wants_them() {
        let home = Home::new();
        let (mut triggers, _, asked) = with_apps(&home, &["music"]);
        let ask = question();
        // Nothing of the app's own, nor a form about something else.
        write(&home, "my-a", &Template::Time { from: 0, to: 60, days: vec![1] }.lua("Night").unwrap());
        triggers.see(&ask, &at(0.));
        assert_eq!(asked.get(), 0);
        let off = |id: &str| Question { off: [OwnId::try_from(id.to_owned()).unwrap()].into(), ..question() };
        write(&home, "my-b", &Template::AppOpen { apps: vec![Chosen { id: "music".to_owned(), name: "Music".to_owned() }] }.lua("Music").unwrap());
        triggers.see(&off("my-b"), &at(1.));
        assert_eq!(asked.get(), 0);
        // The first time it runs it already knows.
        assert!(on(&triggers.see(&ask, &at(2.))).contains(&"my-b".to_owned()));
        assert_eq!(asked.get(), 1);
        // Woken early it takes the same list, a second later a new one.
        triggers.see(&ask, &at(2.1));
        assert_eq!(asked.get(), 1);
        triggers.see(&ask, &at(3.));
        assert_eq!(asked.get(), 2);
        triggers.see(&off("my-b"), &at(4.));
        // One that turns out broken asks only that once.
        write(&home, "my-b", "trigger('app',");
        triggers.see(&ask, &at(5.));
        triggers.see(&ask, &at(6.));
        assert_eq!(asked.get(), 3);
    }

    #[test]
    fn no_app_seems_opened_or_closed_when_a_trigger_comes_or_goes() {
        let home = Home::new();
        let (mut triggers, open, _) = with_apps(&home, &["music", "mail"]);
        let ask = question();
        let hears = "for _, what in ipairs({ 'app.opened', 'app.closed' }) do on(what, function(id) print(what, id) end) end trigger('Hears', function() return system.apps.front == 'music' end)";
        triggers.see(&ask, &at(0.));
        write(&home, "my-a", hears);
        for t in [1., 2.] {
            let outcome = triggers.see(&ask, &at(t));
            assert!(view(&outcome, "my-a").on && view(&outcome, "my-a").said.is_empty());
        }
        // Another one comes, then the first is changed on the disk: nor then.
        write(&home, "my-b", hears);
        triggers.see(&ask, &at(3.));
        write(&home, "my-a", &format!("{hears} -- longer"));
        let outcome = triggers.see(&ask, &at(4.));
        assert!(["my-a", "my-b"].iter().all(|id| view(&outcome, id).said.is_empty()));
        *open.borrow_mut() = running(&["music", "notes"]);
        let outcome = triggers.see(&ask, &at(5.));
        assert_eq!(view(&outcome, "my-a").said, ["app.opened notes", "app.closed mail"]);
        // Both are switched off, much happens meanwhile, and they begin anew.
        let off = Question { off: ["my-a", "my-b"].map(|id| OwnId::try_from(id.to_owned()).unwrap()).into(), ..question() };
        triggers.see(&off, &at(6.));
        *open.borrow_mut() = running(&["music"]);
        let outcome = triggers.see(&ask, &at(7.));
        assert!(view(&outcome, "my-a").on && view(&outcome, "my-a").said.is_empty());
    }
}
