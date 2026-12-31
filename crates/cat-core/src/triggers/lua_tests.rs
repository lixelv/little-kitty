use std::time::{Duration, Instant};

use super::*;
use crate::{Media, Medium, Playback};

fn at(uptime: f64) -> Clock {
    Clock { year: 2026, month: 12, day: 28, hour: 21, minute: 5, second: 9, weekday: 1, uptime }
}

fn load(text: &str) -> Result<Script, String> {
    Script::load(text, &Facts::default(), &at(0.))
}

/// The body of a trigger that is asked once.
fn ask(body: &str, facts: &Facts) -> Result<bool, String> {
    Script::load(&format!("trigger('a', function() {body} end)"), facts, &at(0.))?.see(facts, &at(0.))
}

fn app(id: &str) -> RunningApp {
    RunningApp { id: id.to_owned(), name: id.to_owned() }
}

#[test]
fn a_trigger_says_whether_it_is_on_and_remembers() {
    let mut script = load("local n = 0\ntrigger('Every second one', function() n = n + 1 return n % 2 == 0 end)").unwrap();
    assert_eq!(script.name(), "Every second one");
    let facts = Facts::default();
    assert_eq!([1., 2., 3., 4.].map(|t| script.see(&facts, &at(t)).unwrap()), [false, true, false, true]);
    // `system.battery and system.battery.level < 0.2` without a battery.
    assert_eq!(ask("return system.battery and system.battery.level < 0.2", &facts), Ok(false));
    assert!(ask("return 5", &facts).unwrap_err().contains("true or false"));
}

#[test]
fn a_file_has_one_trigger() {
    let one = "trigger('a', function() return true end)\n";
    assert!(load("").unwrap_err().contains("does not call trigger"));
    assert!(load(&one.repeat(2)).unwrap_err().contains("only once"));
    assert!(load("trigger('  ', function() end)").is_err());
    let mut late = load("trigger('a', function() trigger('b', function() end) end)").unwrap();
    assert!(late.see(&Facts::default(), &at(1.)).unwrap_err().contains("only once"));
    assert!(load(&format!("{one}--{}", "a".repeat(MOST_TEXT))).unwrap_err().contains("64 KB"));
}

#[test]
fn it_reads_all_the_facts() {
    let facts = Facts {
        online: false,
        media: Media { playback: Playback::Paused, medium: Medium::Video, fullscreen: true },
        apps: Apps { running: vec![app("com.spotify.client")], front: Some("com.apple.Safari".to_owned()) },
        battery: Some(Battery { level: 0.5, charging: true }),
        locked: Some(false),
        drive: true,
        airpods: Some(true),
        focus: Some(false),
        screenshot: Some(true),
        worn: ["bow".to_owned()].into(),
        switched: ["work".to_owned()].into(),
    };
    for yes in [
        "system.shortcuts.on('work') and system.shortcuts.on(' work ') and not system.shortcuts.on('play')",
        "system.clock.year == 2026 and system.clock.month == 12 and system.clock.day == 28",
        "system.clock.hour == 21 and system.clock.minute == 5 and system.clock.second == 9 and system.clock.weekday == 1 and system.clock.uptime == 0",
        "not system.network.online",
        "system.media.playback == 'paused' and system.media.medium == 'video' and system.media.fullscreen",
        "system.apps.running('com.spotify.CLIENT') and not system.apps.running('spotify') and system.apps.front == 'com.apple.Safari'",
        "system.battery.level == 0.5 and system.battery.charging",
        "system.screen.locked == false and system.drive.present and system.airpods.connected and system.focus == false",
        "cat.thing('bow'):worn() and not cat.thing('crown'):worn()",
        "string.rep('ab', 2, '-') == 'ab-ab' and ('x'):upper() == 'X' and #string.rep('', 9) == 0",
    ] {
        assert_eq!(ask(&format!("return {yes}"), &facts), Ok(true), "{yes}");
    }
    // Where the system cannot tell.
    assert_eq!(ask("return system.battery == nil and system.focus == nil and system.screen.locked == nil and system.airpods.connected == nil", &Facts::default()), Ok(true));
}

/// Whatever is added to `system` has to be added here, and thought about.
#[test]
fn it_is_told_nothing_else() {
    let facts = Facts {
        battery: Some(Battery { level: 1., charging: false }),
        locked: Some(true),
        airpods: Some(true),
        focus: Some(true),
        apps: Apps { front: Some("a".to_owned()), ..Apps::default() },
        ..Facts::default()
    };
    let all = "local all = {} for k, v in pairs(system) do if type(v) == 'table' then for name in pairs(v) do all[#all + 1] = k .. '.' .. name end else all[#all + 1] = k end end table.sort(all) print(table.concat(all, ' '))";
    // A line is cut after 200 letters, so by halves.
    let mut said = String::new();
    for half in ["1, 10", "11, #all"] {
        let text = format!("trigger('a', function() {} end)", all.replace("table.concat(all, ' ')", &format!("table.concat(all, ' ', {half})")));
        let mut script = Script::load(&text, &facts, &at(0.)).unwrap();
        script.see(&facts, &at(0.)).unwrap();
        said = format!("{said} {}", script.said().join(" "));
    }
    assert_eq!(
        said.trim(),
        "airpods.connected apps.front apps.running battery.charging battery.level clock.day clock.hour clock.minute clock.month clock.second clock.uptime clock.weekday clock.year drive.present focus media.fullscreen media.medium media.playback network.online screen.locked shortcuts.on"
    );
}

#[test]
fn it_hears_of_changes_once() {
    let mut script = load(
        "local heard = {}\nfor _, name in ipairs({'app.opened', 'app.closed', 'network.lost', 'network.back', 'drive.in', 'drive.out', 'screen.locked', 'screen.unlocked'}) do
           on(name, function(app) print(name, app) end)
         end
         trigger('a', function() return false end)",
    )
    .unwrap();
    let quiet = Facts { locked: Some(false), ..Facts::default() };
    let busy = Facts { online: false, drive: true, locked: Some(true), apps: Apps { running: vec![app("com.Spotify")], front: None }, ..Facts::default() };
    script.see(&quiet, &at(1.)).unwrap();
    assert!(script.said().is_empty());
    for facts in [&busy, &busy, &quiet] {
        script.see(facts, &at(2.)).unwrap();
    }
    assert_eq!(
        script.said(),
        ["app.opened com.Spotify", "network.lost nil", "drive.in nil", "screen.locked nil", "app.closed com.Spotify", "network.back nil", "drive.out nil", "screen.unlocked nil"]
    );
    assert!(load("on('key.down', function() end)").unwrap_err().contains("key.down"));
}

#[test]
fn after_waits_and_comes_once() {
    let mut script = load("after(2, function() print('two') end) after(1, function() print('one') end) trigger('a', function() return false end)").unwrap();
    let facts = Facts::default();
    assert_eq!(script.due(), Some(1.));
    script.see(&facts, &at(0.9)).unwrap();
    assert!(script.said().is_empty());
    script.see(&facts, &at(5.)).unwrap();
    script.see(&facts, &at(9.)).unwrap();
    assert_eq!(script.said(), ["one", "two"]);
    assert_eq!(script.due(), None);
    let mut greedy = load("trigger('a', function() after(1e9, function() end) end)").unwrap();
    let ends = (0..40).find_map(|t| greedy.see(&facts, &at(f64::from(t))).err());
    assert!(ends.unwrap().contains("after"));
}

#[test]
fn it_orders_things_about() {
    let mut script = load("trigger('a', function() local lamp = cat.thing('my-lamp') lamp:look('off') lamp:look(nil) lamp:play('blink') lamp:fill(7) return true end)").unwrap();
    script.see(&Facts::default(), &at(1.)).unwrap();
    let thing = || "my-lamp".to_owned();
    let look = |look: Option<&str>| Order::Look { thing: thing(), look: look.map(str::to_owned) };
    assert_eq!(script.orders(), [look(Some("off")), look(None), Order::Play { thing: thing(), play: "blink".to_owned() }, Order::Fill { thing: thing(), share: 1. }]);
    assert!(script.orders().is_empty());
}

#[test]
fn whatever_never_ends_is_stopped() {
    let trigger = "trigger('a', function() end)";
    let forever = [
        "while true do end",
        "local function f() return f() end f()",
        "while true do ('x'):rep(4000000) end",
        "local t = {} for i = 1, 100000 do t[i] = i end while true do table.sort(t, function(a, b) return a > b end) end",
    ];
    for body in forever {
        for (text, waits) in [
            (format!("{body} {trigger}"), false),
            (format!("trigger('a', function() {body} end)"), true),
            (format!("after(0, function() {body} end) {trigger}"), true),
            (format!("on('network.lost', function() {body} end) {trigger}"), true),
        ] {
            let start = Instant::now();
            let mut script = load(&text);
            if waits {
                let error = script.as_mut().unwrap().see(&Facts { online: false, ..Facts::default() }, &at(1.)).unwrap_err();
                assert!(error.contains("50 ms"), "{error}: {text}");
            } else {
                assert!(script.is_err_and(|error| error.contains("50 ms")), "{text}");
            }
            // A second in the app. Not optimised and on a busy machine of GitHub's it has taken four.
            assert!(start.elapsed() < Duration::from_secs(20), "{:?}: {text}", start.elapsed());
        }
    }
}

#[test]
fn memory_has_an_end() {
    for body in [
        "local t = {} while true do t[#t + 1] = {} end",
        "local s = 'a' while true do s = s .. s end",
        "return ('ab'):rep(1 << 40) == ''",
        "local t = {} for i = 1, 1e9 do t[i] = i end",
    ] {
        let error = ask(body, &Facts::default()).unwrap_err();
        assert!(error.contains("memory") || error.contains("too long") || error.contains("50 ms"), "{error}: {body}");
    }
}

#[test]
fn nothing_outside_can_be_reached() {
    for name in [
        "io",
        "os",
        "package",
        "debug",
        "coroutine",
        "require",
        "load",
        "loadfile",
        "loadstring",
        "dofile",
        "collectgarbage",
        "pcall",
        "xpcall",
        "warn",
        "getmetatable",
        "setmetatable",
        "string.find",
        "string.match",
        "string.gmatch",
        "string.gsub",
        "string.dump",
        "string.pack",
        "table.move",
        "('').find",
        "('').gsub",
        "('').dump",
    ] {
        assert_eq!(ask(&format!("return {name} == nil"), &Facts::default()), Ok(true), "{name}");
    }
    // Compiled chunks are never checked by Lua itself.
    let chunk = mlua::Lua::new().load("return 1").into_function().unwrap().dump(true);
    assert!(load(&String::from_utf8_lossy(&chunk)).is_err());
}

#[test]
fn a_mistake_is_told_with_its_line() {
    assert!(load("trigger('a', function()\n  return ture +\nend)").unwrap_err().starts_with("Line 3: "));
    let mut script = load("trigger('a', function()\n  return system.nothing.here\nend)").unwrap();
    let error = script.see(&Facts::default(), &at(1.)).unwrap_err();
    assert!(error.starts_with("Line 2: ") && !error.contains("traceback"), "{error}");
}

#[test]
fn what_it_prints_is_short() {
    let mut script = load("trigger('a', function() for i = 1, 30 do print(i, ('я'):rep(500)) end end)").unwrap();
    script.see(&Facts::default(), &at(1.)).unwrap();
    let said = script.said();
    assert_eq!((said.len(), said[0].chars().count()), (20, 200));
    assert!(said[19].starts_with("30 "));
}
