//! The forms: each writes a script, and reads back only what it wrote itself.
use serde::{Deserialize, Serialize};

use crate::say;
use crate::texts::en::Comments;
use crate::texts::{de, en, es, fr, ja, ko, ru, zh};

/// The same as `Template` in src/rules.ts.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "kebab-case", deny_unknown_fields)]
pub enum Template {
    /// `app` is its id, `title` only for the form.
    AppOpen {
        app: String,
        title: String,
    },
    AppClosed {
        app: String,
        title: String,
    },
    AppFront {
        app: String,
        title: String,
    },
    /// Minutes since midnight. `from` belongs to one of the `days`, from Monday, 1, and the end may be on the next.
    Time {
        from: u32,
        to: u32,
        days: Vec<u32>,
    },
    /// Every year, both ends are in.
    Dates {
        from: Day,
        to: Day,
    },
    /// Not more than so many percent.
    Battery {
        below: u32,
        charging: Option<bool>,
    },
    Locked,
    Offline {
        seconds: u32,
    },
    Media {
        video: bool,
        fullscreen: bool,
    },
    Drive,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
pub struct Day {
    pub month: u32,
    pub day: u32,
}

impl Template {
    fn check(&self) -> Result<(), String> {
        let is_day = |day: &Day| (1..=12).contains(&day.month) && (1..=31).contains(&day.day);
        match self {
            Template::AppOpen { app, .. } | Template::AppClosed { app, .. } | Template::AppFront { app, .. } if app.trim().is_empty() => Err(say!(PICK_AN_APP)),
            Template::Time { days, .. } if days.is_empty() => Err(say!(PICK_A_DAY)),
            Template::Time { from, to, days } if *from >= 24 * 60 || *to >= 24 * 60 || days.iter().any(|day| !(1..=7).contains(day)) => Err(say!(NO_SUCH_TIME)),
            Template::Dates { from, to } if !is_day(from) || !is_day(to) => Err(say!(NO_SUCH_DATE)),
            Template::Battery { below, .. } if !(1..=100).contains(below) => Err(say!(BATTERY_RANGE)),
            Template::Offline { seconds } if *seconds > 24 * 60 * 60 => Err(say!(OFFLINE_TOO_LONG)),
            _ => Ok(()),
        }
        .map_err(str::to_owned)
    }

    /// The whole file.
    pub fn lua(&self, name: &str) -> Result<String, String> {
        self.check()?;
        self.written(name, &say!(FORM))
    }

    fn written(&self, name: &str, comments: &Comments) -> Result<String, String> {
        let name = quoted(name.trim());
        let form = serde_json::to_string(self).map_err(|error| error.to_string())?;
        let (before, body) = self.body(comments);
        let before = if before.is_empty() { before } else { format!("{before}\n") };
        let body: Vec<String> = body.lines().map(|line| if line.is_empty() { String::new() } else { format!("  {line}") }).collect();
        Ok(format!("-- {}\n-- {form}\n{before}\ntrigger({name}, function()\n{}\nend)\n", comments.above, body.join("\n")))
    }

    /// What stands above the trigger, and what is in it.
    fn body(&self, comments: &Comments) -> (String, String) {
        let simple = |body: &str| (String::new(), body.to_owned());
        match self {
            Template::AppOpen { app, .. } => simple(&format!("return system.apps.running({})", quoted(app))),
            Template::AppClosed { app, .. } => simple(&format!("return not system.apps.running({})", quoted(app))),
            Template::AppFront { app, .. } => simple(&format!("return system.apps.front == {}", quoted(app))),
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
            Template::Dates { from, to } => (
                format!("-- {}\nlocal from, to = {}, {}", comments.dates, from.month * 100 + from.day, to.month * 100 + to.day),
                "local today = system.clock.month * 100 + system.clock.day\nif from <= to then\n  return today >= from and today <= to\nend\nreturn today >= from or today <= to"
                    .to_owned(),
            ),
            Template::Battery { below, charging } => {
                let charging = match charging {
                    None => "",
                    Some(true) => " and battery.charging",
                    Some(false) => " and not battery.charging",
                };
                simple(&format!("local battery = system.battery\nif not battery then\n  return false\nend\nreturn math.floor(battery.level * 100 + 0.5) <= {below}{charging}"))
            }
            Template::Locked => simple("return system.screen.locked"),
            Template::Offline { seconds } => (
                "local since".to_owned(),
                format!(
                    "if system.network.online then\n  since = nil\n  return false\nend\nlocal now = system.clock.uptime\nsince = since or now\nreturn now - since >= {seconds}"
                ),
            ),
            Template::Media { video: false, .. } => simple("return system.media.playback == \"playing\" and system.media.medium == \"sound\""),
            Template::Media { video: true, fullscreen } => simple(&format!(
                "-- {}\nreturn system.media.playback ~= \"none\" and system.media.medium == \"video\"{}",
                comments.paused,
                if *fullscreen { " and system.media.fullscreen" } else { "" }
            )),
            Template::Drive => simple("return system.drive.present"),
        }
    }
}

/// A form knows its file in any language.
const FORMS: [Comments; 8] = [en::FORM, ru::FORM, de::FORM, es::FORM, fr::FORM, ja::FORM, zh::FORM, ko::FORM];

/// Only if the form would write the very same file, in one of the languages.
pub fn template_of(text: &str) -> Option<(String, Template)> {
    let comments = FORMS.into_iter().find(|comments| text.lines().next().and_then(|line| line.strip_prefix("-- ")) == Some(comments.above))?;
    let template: Template = serde_json::from_str(text.lines().nth(1)?.strip_prefix("-- ")?).ok()?;
    template.check().ok()?;
    let name = unquoted(text.lines().find_map(|line| line.strip_prefix("trigger("))?.strip_suffix(", function()")?)?;
    (template.written(&name, &comments).ok()? == text).then_some((name, template))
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
    use crate::{Apps, Battery, Clock, Facts, Media, Medium, Playback, RunningApp, Script};

    fn is_on(template: &Template, facts: &Facts, clock: Clock) -> bool {
        Script::load(&template.lua("Trial").unwrap(), facts, &clock).unwrap().see(facts, &clock).unwrap()
    }

    fn at(hour: u32, minute: u32, weekday: u32) -> Clock {
        Clock { hour, minute, weekday, ..Clock::default() }
    }

    fn app(id: &str) -> String {
        id.to_owned()
    }

    #[test]
    fn a_form_reads_only_what_it_wrote() {
        let title = || "A name \"in quotes\"\n\\ and a line".to_owned();
        let all = [
            Template::AppOpen { app: app("com.spotify.client"), title: title() },
            Template::AppClosed { app: app("a\"b"), title: title() },
            Template::AppFront { app: app("spotify.exe"), title: title() },
            Template::Time { from: 0, to: 1439, days: vec![1, 7] },
            Template::Dates { from: Day { month: 12, day: 1 }, to: Day { month: 1, day: 10 } },
            Template::Battery { below: 20, charging: None },
            Template::Battery { below: 100, charging: Some(false) },
            Template::Locked,
            Template::Offline { seconds: 60 },
            Template::Media { video: false, fullscreen: false },
            Template::Media { video: true, fullscreen: true },
            Template::Drive,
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
        let all = [
            Template::Time { from: 540, to: 1080, days: vec![1, 2] },
            Template::Dates { from: Day { month: 12, day: 1 }, to: Day { month: 1, day: 10 } },
            Template::Media { video: true, fullscreen: true },
            Template::Drive,
        ];
        for template in all {
            for comments in FORMS {
                let text = template.written("Name", &comments).unwrap();
                assert!(text.starts_with(&format!("-- {}\n-- {{", comments.above)));
                assert_eq!(template_of(&text), Some(("Name".to_owned(), template.clone())), "{text}");
            }
        }
    }

    #[test]
    fn apps_are_open_closed_and_in_front() {
        let facts = Facts { apps: Apps { running: vec![RunningApp { id: app("com.a"), name: app("A") }], front: Some(app("com.a")) }, ..Facts::default() };
        let (yes, no) = (|| (app("com.a"), app("A")), || (app("com.b"), app("B")));
        let ask = |make: fn((String, String)) -> Template, what| is_on(&make(what), &facts, Clock::default());
        let open = |(app, title)| Template::AppOpen { app, title };
        let closed = |(app, title)| Template::AppClosed { app, title };
        let front = |(app, title)| Template::AppFront { app, title };
        assert!(ask(open, yes()) && !ask(open, no()) && !ask(closed, yes()) && ask(closed, no()) && ask(front, yes()) && !ask(front, no()));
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
    fn dates_go_over_new_year() {
        let on = |from: (u32, u32), to: (u32, u32), (month, day): (u32, u32)| {
            let day_of = |(month, day)| Day { month, day };
            is_on(&Template::Dates { from: day_of(from), to: day_of(to) }, &Facts::default(), Clock { month, day, ..Clock::default() })
        };
        assert!(on((12, 1), (1, 10), (12, 31)) && on((12, 1), (1, 10), (1, 10)) && !on((12, 1), (1, 10), (1, 11)));
        assert!(on((3, 8), (3, 8), (3, 8)) && !on((3, 8), (3, 8), (3, 9)));
    }

    #[test]
    fn the_battery_the_lock_the_stick_and_what_plays() {
        let battery = |level, charging| Facts { battery: Some(Battery { level, charging }), ..Facts::default() };
        let on = |template: &Template, facts: &Facts| is_on(template, facts, Clock::default());
        let low = Template::Battery { below: 7, charging: Some(false) };
        assert!(on(&low, &battery(0.07, false)) && !on(&low, &battery(0.08, false)) && !on(&low, &battery(0.05, true)) && !on(&low, &Facts::default()));
        assert!(on(&Template::Locked, &Facts { locked: Some(true), ..Facts::default() }) && !on(&Template::Locked, &Facts::default()));
        assert!(on(&Template::Drive, &Facts { drive: true, ..Facts::default() }) && !on(&Template::Drive, &Facts::default()));
        let plays = |playback, medium, fullscreen| Facts { media: Media { playback, medium, fullscreen }, ..Facts::default() };
        let (sound, video, film) =
            (Template::Media { video: false, fullscreen: false }, Template::Media { video: true, fullscreen: false }, Template::Media { video: true, fullscreen: true });
        assert!(on(&sound, &plays(Playback::Playing, Medium::Sound, false)) && !on(&sound, &plays(Playback::Paused, Medium::Sound, false)));
        assert!(on(&video, &plays(Playback::Paused, Medium::Video, false)) && !on(&video, &plays(Playback::Playing, Medium::Sound, false)));
        assert!(on(&film, &plays(Playback::Playing, Medium::Video, true)) && !on(&film, &plays(Playback::Playing, Medium::Video, false)));
    }

    #[test]
    fn without_a_network_for_so_long() {
        let text = Template::Offline { seconds: 60 }.lua("No network").unwrap();
        let facts = |online| Facts { online, ..Facts::default() };
        let mut script = Script::load(&text, &facts(true), &Clock::default()).unwrap();
        let mut on = |online, uptime| script.see(&facts(online), &Clock { uptime, ..Clock::default() }).unwrap();
        assert!(!on(true, 0.) && !on(false, 10.) && !on(false, 69.) && on(false, 70.) && !on(true, 71.) && !on(false, 72.));
    }

    #[test]
    fn a_form_that_makes_no_sense_writes_nothing() {
        for template in [
            Template::AppOpen { app: app(" "), title: app("") },
            Template::Time { from: 0, to: 0, days: vec![] },
            Template::Time { from: 1440, to: 0, days: vec![1] },
            Template::Dates { from: Day { month: 13, day: 1 }, to: Day { month: 1, day: 1 } },
            Template::Battery { below: 0, charging: None },
        ] {
            assert!(template.lua("x").is_err());
        }
    }
}
