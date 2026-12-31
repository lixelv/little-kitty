//! The forms: each writes a script, and reads back only what it wrote itself.
use serde::{Deserialize, Serialize};

use super::lua::{SWITCH, is_switch};
use crate::say;
use crate::texts::en::Comments;
use crate::texts::{de, en, es, fr, ja, ko, ru, zh};

/// The same as `Template` in src/rules.ts.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "kebab-case", deny_unknown_fields)]
pub enum Template {
    /// Any of them is open.
    AppOpen { apps: Vec<Chosen> },
    /// Any of them is in front.
    AppFront { apps: Vec<Chosen> },
    /// Minutes since midnight. `from` belongs to one of the `days`, from Monday, 1, and the end may be on the next.
    Time { from: u32, to: u32, days: Vec<u32> },
    /// Both ends are in. Without years, every year.
    Dates { from: Moment, to: Moment },
    /// Percent, both ends are in.
    Battery { from: u32, to: u32, charging: Option<bool> },
    /// Links turn it on and off, from Shortcuts above all. The key stays when the trigger gets another name, so that they still find it.
    Shortcut { key: String },
}

/// The name is only for the form.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Chosen {
    pub id: String,
    pub name: String,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Moment {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub year: Option<u32>,
    pub month: u32,
    pub day: u32,
    /// Minutes since midnight.
    pub time: u32,
}

const DAY: u32 = 24 * 60;

impl Moment {
    fn is_there(&self) -> bool {
        let leap = self.year.is_none_or(|year| year % 4 == 0 && (year % 100 != 0 || year % 400 == 0));
        let days = match self.month {
            2 if leap => 29,
            2 => 28,
            4 | 6 | 9 | 11 => 30,
            1..=12 => 31,
            _ => 0,
        };
        (1..=days).contains(&self.day) && self.time < DAY && self.year.is_none_or(|year| (2000..10_000).contains(&year))
    }

    /// As one number, so that a later one is larger.
    fn number(&self) -> u64 {
        [self.month, self.day, self.time / 60, self.time % 60].iter().fold(self.year.unwrap_or(0).into(), |number, part| number * 100 + u64::from(*part))
    }
}

/// What stands above the trigger, and what is in it.
type Body = (String, String);

impl Template {
    fn check(&self) -> Result<(), String> {
        match self {
            Template::AppOpen { apps } | Template::AppFront { apps } if apps.is_empty() || apps.iter().any(|app| app.id.trim().is_empty()) => Err(say!(PICK_AN_APP)),
            Template::Time { days, .. } if days.is_empty() => Err(say!(PICK_A_DAY)),
            Template::Time { from, to, days } if *from >= DAY || *to >= DAY || days.iter().any(|day| !(1..=7).contains(day)) => Err(say!(NO_SUCH_TIME)),
            Template::Dates { from, to } if !from.is_there() || !to.is_there() || from.year.is_some() != to.year.is_some() => Err(say!(NO_SUCH_DATE)),
            Template::Dates { from, to } if from.year.is_some() && from.number() > to.number() => Err(say!(ENDS_BEFORE)),
            Template::Battery { from, to, .. } if from > to || *to > 100 => Err(say!(BATTERY_RANGE)),
            Template::Shortcut { key } if key.trim() != key || !is_switch(key) => return Err(say!(switch_name(SWITCH))),
            _ => Ok(()),
        }
        .map_err(str::to_owned)
    }

    /// The whole file.
    pub fn lua(&self, name: &str) -> Result<String, String> {
        self.check()?;
        let comments = say!(FORM);
        written(self, self.body(&comments), name, &comments)
    }

    fn body(&self, comments: &Comments) -> Body {
        match self {
            Template::AppOpen { apps } => any_app(apps, |app| format!("system.apps.running({app})")),
            Template::AppFront { apps } => any_app(apps, |app| format!("system.apps.front == {app}")),
            Template::Time { from, to, days } => {
                let days: Vec<&str> = (1..=7).map(|day| if days.contains(&day) { "true" } else { "false" }).collect();
                let (from, to) = (format!("{} * 60 + {}", from / 60, from % 60), format!("{} * 60 + {}", to / 60, to % 60));
                (
                    format!("local from, to = {from}, {to}\n-- {}\nlocal days = {{ {} }}", comments.monday, days.join(", ")),
                    format!(
                        "local clock = system.clock\nlocal now = clock.hour * 60 + clock.minute\nif from < to then\n  return days[clock.weekday] and now >= from and now < to\nend\n-- {}\nif now >= from then\n  return days[clock.weekday]\nend\nreturn now < to and days[(clock.weekday + 5) % 7 + 1]",
                        comments.midnight
                    ),
                )
            }
            Template::Dates { from, to } => {
                let above = format!("-- {}\nlocal from, to = {}, {}", comments.moments, from.number(), to.number());
                let day = if from.year.is_some() { "(clock.year * 100 + clock.month) * 100 + clock.day" } else { "clock.month * 100 + clock.day" };
                let over = if from.number() <= to.number() { "return now >= from and now <= to" } else { "return now >= from or now <= to" };
                (above, format!("local clock = system.clock\nlocal today = {day}\nlocal now = (today * 100 + clock.hour) * 100 + clock.minute\n{over}"))
            }
            Template::Battery { from, to, charging } => simple(&format!(
                "local battery = system.battery\nif not battery then\n  return false\nend\nlocal level = math.floor(battery.level * 100 + 0.5)\nreturn level >= {from} and level <= {to}{}",
                and_charging(*charging)
            )),
            Template::Shortcut { key } => simple(&format!("return system.shortcuts.on({})", quoted(key))),
        }
    }
}

fn simple(body: &str) -> Body {
    (String::new(), body.to_owned())
}

fn and_charging(charging: Option<bool>) -> &'static str {
    match charging {
        None => "",
        Some(true) => " and battery.charging",
        Some(false) => " and not battery.charging",
    }
}

fn any_app(apps: &[Chosen], is: impl Fn(&str) -> String) -> Body {
    if let [app] = apps {
        return simple(&format!("return {}", is(&quoted(&app.id))));
    }
    let ids: Vec<String> = apps.iter().map(|app| quoted(&app.id)).collect();
    (format!("local apps = {{ {} }}", ids.join(", ")), format!("for _, app in ipairs(apps) do\n  if {} then\n    return true\n  end\nend\nreturn false", is("app")))
}

fn written(form: &impl Serialize, (before, body): Body, name: &str, comments: &Comments) -> Result<String, String> {
    let name = quoted(name.trim());
    let form = serde_json::to_string(form).map_err(|error| error.to_string())?;
    let before = if before.is_empty() { before } else { format!("{before}\n") };
    let body: Vec<String> = body.lines().map(|line| if line.is_empty() { String::new() } else { format!("  {line}") }).collect();
    Ok(format!("-- {}\n-- {form}\n{before}\ntrigger({name}, function()\n{}\nend)\n", comments.above, body.join("\n")))
}

/// What the forms wrote before 0.7.1 and the ones of today can still say.
#[derive(Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "kebab-case", deny_unknown_fields)]
enum Old {
    AppOpen { app: String, title: String },
    AppFront { app: String, title: String },
    Dates { from: YearDay, to: YearDay },
    Battery { below: u32, charging: Option<bool> },
}

#[derive(Serialize, Deserialize)]
struct YearDay {
    month: u32,
    day: u32,
}

impl Old {
    fn body(&self, comments: &Comments) -> Body {
        match self {
            Old::AppOpen { app, .. } => simple(&format!("return system.apps.running({})", quoted(app))),
            Old::AppFront { app, .. } => simple(&format!("return system.apps.front == {}", quoted(app))),
            Old::Dates { from, to } => (
                format!("-- {}\nlocal from, to = {}, {}", comments.dates, from.month * 100 + from.day, to.month * 100 + to.day),
                "local today = system.clock.month * 100 + system.clock.day\nif from <= to then\n  return today >= from and today <= to\nend\nreturn today >= from or today <= to"
                    .to_owned(),
            ),
            Old::Battery { below, charging } => simple(&format!(
                "local battery = system.battery\nif not battery then\n  return false\nend\nreturn math.floor(battery.level * 100 + 0.5) <= {below}{}",
                and_charging(*charging)
            )),
        }
    }

    fn today(self) -> Template {
        let one = |id, name| vec![Chosen { id, name }];
        let moment = |YearDay { month, day }, time| Moment { year: None, month, day, time };
        match self {
            Old::AppOpen { app, title } => Template::AppOpen { apps: one(app, title) },
            Old::AppFront { app, title } => Template::AppFront { apps: one(app, title) },
            Old::Dates { from, to } => Template::Dates { from: moment(from, 0), to: moment(to, DAY - 1) },
            Old::Battery { below, charging } => Template::Battery { from: 0, to: below, charging },
        }
    }
}

/// A form knows its file in any language.
const FORMS: [Comments; 8] = [en::FORM, ru::FORM, de::FORM, es::FORM, fr::FORM, ja::FORM, zh::FORM, ko::FORM];

/// Only if the form would write the very same file, in one of the languages, or has written it before.
pub fn template_of(text: &str) -> Option<(String, Template)> {
    let comments = FORMS.into_iter().find(|comments| text.lines().next().and_then(|line| line.strip_prefix("-- ")) == Some(comments.above))?;
    let form = text.lines().nth(1)?.strip_prefix("-- ")?;
    let name = unquoted(text.lines().find_map(|line| line.strip_prefix("trigger("))?.strip_suffix(", function()")?)?;
    let template = if let Ok(template) = serde_json::from_str::<Template>(form) {
        (template.check().is_ok() && written(&template, template.body(&comments), &name, &comments).ok()? == text).then_some(template)
    } else {
        let old: Old = serde_json::from_str(form).ok()?;
        (written(&old, old.body(&comments), &name, &comments).ok()? == text).then(|| old.today()).filter(|template| template.check().is_ok())
    };
    Some((name, template?))
}

/// As Lua writes text.
fn quoted(text: &str) -> String {
    let mut quoted = String::from("\"");
    for letter in text.chars() {
        match letter {
            '"' | '\\' => quoted.extend(['\\', letter]),
            letter if letter.is_ascii_control() => quoted.push_str(&format!("\\{:03}", letter as u32)),
            letter => quoted.push(letter),
        }
    }
    quoted + "\""
}

fn unquoted(text: &str) -> Option<String> {
    let mut letters = text.strip_prefix('"')?.strip_suffix('"')?.chars();
    let mut plain = String::new();
    while let Some(letter) = letters.next() {
        plain.push(match letter {
            '\\' => match letters.next()? {
                digit @ '0'..='9' => {
                    let digits: String = [digit, letters.next()?, letters.next()?].iter().collect();
                    char::from(digits.parse::<u8>().ok()?)
                }
                other => other,
            },
            letter => letter,
        });
    }
    Some(plain)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{Apps, Battery, Clock, Facts, RunningApp, Script};

    fn is_on(template: &Template, facts: &Facts, clock: Clock) -> bool {
        Script::load(&template.lua("Trial").unwrap(), facts, &clock).unwrap().see(facts, &clock).unwrap()
    }

    fn at(hour: u32, minute: u32, weekday: u32) -> Clock {
        Clock { hour, minute, weekday, ..Clock::default() }
    }

    fn app(id: &str) -> String {
        id.to_owned()
    }

    fn chosen(ids: &[&str]) -> Vec<Chosen> {
        ids.iter().map(|id| Chosen { id: app(id), name: "A name \"in quotes\"\n\\ and a line".to_owned() }).collect()
    }

    fn moment(month: u32, day: u32, time: u32) -> Moment {
        Moment { year: None, month, day, time }
    }

    #[test]
    fn a_form_reads_only_what_it_wrote() {
        let all = [
            Template::AppOpen { apps: chosen(&["com.spotify.client"]) },
            Template::AppOpen { apps: chosen(&["com.spotify.client", "a\"b"]) },
            Template::AppFront { apps: chosen(&["spotify.exe", "x"]) },
            Template::Time { from: 0, to: 1439, days: vec![1, 7] },
            Template::Dates { from: moment(12, 1, 0), to: moment(1, 10, 1439) },
            Template::Dates { from: Moment { year: Some(2027), ..moment(1, 1, 60) }, to: Moment { year: Some(2027), ..moment(1, 2, 0) } },
            Template::Battery { from: 0, to: 20, charging: None },
            Template::Battery { from: 40, to: 100, charging: Some(false) },
            Template::Shortcut { key: app("a1b2 \"c\"") },
        ];
        for template in all {
            for name in ["Simply", "With \"quotes\", function()", "Two\nlines\\n", "\") error(\"x"] {
                let text = template.lua(name).unwrap();
                assert_eq!(template_of(&text), Some((name.to_owned(), template.clone())), "{text}");
                assert_eq!(Script::load(&text, &Facts::default(), &Clock::default()).unwrap().name(), name);
                assert_eq!(template_of(&text.replacen("return", "return ", 1)), None);
                assert_eq!(template_of(&format!("{text}\n")), None);
            }
        }
    }

    /// The files of 0.6.0 to 0.6.2 were all written in Russian, and the language can be changed at any time.
    #[test]
    fn a_form_reads_what_it_wrote_in_another_language() {
        for template in [Template::Time { from: 540, to: 1080, days: vec![1, 2] }, Template::Dates { from: moment(12, 1, 0), to: moment(1, 10, 0) }] {
            for comments in FORMS {
                let text = written(&template, template.body(&comments), "Name", &comments).unwrap();
                assert!(text.starts_with(&format!("-- {}\n-- {{", comments.above)));
                assert_eq!(template_of(&text), Some(("Name".to_owned(), template.clone())), "{text}");
            }
        }
    }

    #[test]
    fn a_form_reads_what_it_wrote_before_and_can_still_say() {
        let old = [
            r#"{"kind":"app-open","app":"com.a","title":"A"}"#,
            r#"{"kind":"app-front","app":"com.a","title":"A"}"#,
            r#"{"kind":"dates","from":{"month":12,"day":1},"to":{"month":1,"day":10}}"#,
            r#"{"kind":"battery","below":20,"charging":false}"#,
        ];
        let one = || vec![Chosen { id: app("com.a"), name: app("A") }];
        let new = [
            Template::AppOpen { apps: one() },
            Template::AppFront { apps: one() },
            Template::Dates { from: moment(12, 1, 0), to: moment(1, 10, 1439) },
            Template::Battery { from: 0, to: 20, charging: Some(false) },
        ];
        for (old, new) in old.into_iter().zip(new) {
            for comments in FORMS {
                let form: Old = serde_json::from_str(old).unwrap();
                let text = written(&form, form.body(&comments), "Name", &comments).unwrap();
                assert_eq!(text.lines().nth(1), Some(format!("-- {old}").as_str()));
                assert_eq!(template_of(&text), Some(("Name".to_owned(), new.clone())));
                assert_eq!(template_of(&text.replacen("return", "return ", 1)), None);
            }
        }
        // This one is code from now on.
        let closed =
            format!("-- {}\n-- {}\n\ntrigger(\"x\", function()\n  return not system.apps.running(\"a\")\nend)\n", en::FORM.above, r#"{"kind":"app-closed","app":"a","title":"A"}"#);
        assert_eq!(template_of(&closed), None);
    }

    #[test]
    fn any_of_the_apps_is_enough() {
        let facts = Facts { apps: Apps { running: vec![RunningApp { id: app("com.a"), name: app("A") }], front: Some(app("com.a")) }, ..Facts::default() };
        for (ids, on) in [(&["com.a"][..], true), (&["com.b"], false), (&["com.b", "com.a"], true), (&["com.b", "com.c"], false)] {
            for template in [Template::AppOpen { apps: chosen(ids) }, Template::AppFront { apps: chosen(ids) }] {
                assert_eq!(is_on(&template, &facts, Clock::default()), on, "{template:?}");
            }
        }
    }

    #[test]
    fn hours_go_over_midnight_with_the_day_they_began() {
        let facts = Facts::default();
        let day = Template::Time { from: 9 * 60 + 30, to: 18 * 60, days: vec![1, 2, 3, 4, 5] };
        assert!(is_on(&day, &facts, at(9, 30, 1)) && is_on(&day, &facts, at(17, 59, 5)));
        assert!(!is_on(&day, &facts, at(9, 29, 1)) && !is_on(&day, &facts, at(18, 0, 1)) && !is_on(&day, &facts, at(12, 0, 6)));
        // From Friday to Saturday, and from Sunday to Monday.
        let night = Template::Time { from: 22 * 60, to: 7 * 60, days: vec![5, 7] };
        assert!(is_on(&night, &facts, at(23, 0, 5)) && is_on(&night, &facts, at(6, 59, 6)) && is_on(&night, &facts, at(0, 0, 1)));
        assert!(!is_on(&night, &facts, at(6, 0, 5)) && !is_on(&night, &facts, at(23, 0, 6)) && !is_on(&night, &facts, at(7, 0, 6)));
    }

    #[test]
    fn dates_go_over_new_year_and_have_a_time() {
        let on = |from: Moment, to: Moment, (month, day, hour): (u32, u32, u32)| {
            is_on(&Template::Dates { from, to }, &Facts::default(), Clock { year: 2026, month, day, hour, ..Clock::default() })
        };
        let winter = |date| on(moment(12, 31, 18 * 60), moment(1, 10, 6 * 60), date);
        assert!(winter((12, 31, 18)) && winter((1, 1, 0)) && winter((1, 10, 5)));
        assert!(!winter((12, 31, 17)) && !winter((1, 10, 7)) && !winter((7, 1, 12)));
        let day = |date| on(moment(3, 8, 0), moment(3, 8, 1439), date);
        assert!(day((3, 8, 0)) && day((3, 8, 23)) && !day((3, 9, 0)));
        // Once, and not every year.
        let of = |year, moment| Moment { year: Some(year), ..moment };
        let once = |year| on(of(year, moment(3, 1, 0)), of(year, moment(5, 1, 0)), (4, 1, 0));
        assert!(once(2026) && !once(2027) && !once(2025));
        assert!(on(of(2025, moment(12, 1, 0)), of(2026, moment(2, 1, 0)), (1, 5, 0)));
    }

    #[test]
    fn the_battery_is_between_two_levels() {
        let battery = |level, charging| Facts { battery: Some(Battery { level, charging }), ..Facts::default() };
        let on = |template: &Template, facts: &Facts| is_on(template, facts, Clock::default());
        let low = Template::Battery { from: 3, to: 7, charging: Some(false) };
        assert!(on(&low, &battery(0.07, false)) && on(&low, &battery(0.03, false)));
        assert!(!on(&low, &battery(0.08, false)) && !on(&low, &battery(0.02, false)) && !on(&low, &battery(0.05, true)) && !on(&low, &Facts::default()));
    }

    #[test]
    fn shortcuts_switch_only_their_own() {
        let facts = Facts { switched: [app("a")].into(), ..Facts::default() };
        assert!(is_on(&Template::Shortcut { key: app("a") }, &facts, Clock::default()));
        assert!(!is_on(&Template::Shortcut { key: app("b") }, &facts, Clock::default()));
    }

    #[test]
    fn a_form_that_makes_no_sense_writes_nothing() {
        let of = |year, moment| Moment { year, ..moment };
        for template in [
            Template::AppOpen { apps: vec![] },
            Template::AppFront { apps: chosen(&["a", " "]) },
            Template::Time { from: 0, to: 0, days: vec![] },
            Template::Time { from: 1440, to: 0, days: vec![1] },
            Template::Dates { from: moment(13, 1, 0), to: moment(1, 1, 0) },
            Template::Dates { from: moment(2, 30, 0), to: moment(3, 1, 0) },
            Template::Dates { from: of(Some(2027), moment(2, 29, 0)), to: of(Some(2027), moment(3, 1, 0)) },
            Template::Dates { from: of(Some(2027), moment(2, 1, 0)), to: of(None, moment(3, 1, 0)) },
            Template::Dates { from: of(Some(2027), moment(3, 1, 0)), to: of(Some(2027), moment(2, 1, 0)) },
            Template::Battery { from: 30, to: 20, charging: None },
            Template::Battery { from: 0, to: 101, charging: None },
            Template::Shortcut { key: app("") },
            Template::Shortcut { key: app(" a") },
            Template::Shortcut { key: "a".repeat(61) },
        ] {
            assert!(template.lua("x").is_err(), "{template:?}");
        }
        assert!(Template::Dates { from: moment(2, 29, 0), to: moment(2, 29, 5) }.lua("x").is_ok());
    }
}
