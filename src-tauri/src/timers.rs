//! The timer: from the menu, the settings or a terminal.
use std::ffi::OsString;
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use cat_core::{Timer, TimerStore, parse_wait};

pub const FILE: &str = "timer.json";
/// The command in a terminal, a link to the app itself.
const COMMAND: &str = "littlekitty";
const USAGE: &str = "Поставить котику таймер: littlekitty in 10m чай\nВремя: 10m, 1h30m, 90s, не больше суток. Текст можно не писать.";

pub fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs()
}

/// The folder of the settings, before there is an app to ask.
fn folder() -> Option<PathBuf> {
    #[cfg(target_os = "macos")]
    let support = std::env::home_dir()?.join("Library/Application Support");
    #[cfg(windows)]
    let support = PathBuf::from(std::env::var_os("APPDATA")?);
    Some(support.join("com.lixelv.desktop-cat"))
}

/// Started as a command it does what it was told and there is no other cat: the code to quit with. None: it is to be a cat.
pub fn command(args: impl Iterator<Item = OsString>) -> Option<i32> {
    let mut args = args.map(|arg| arg.to_string_lossy().into_owned());
    let own = args.next().unwrap_or_default();
    let rest: Vec<String> = args.collect();
    let said = match rest.first().map(String::as_str) {
        Some("in") => set(&rest[1..], folder()),
        // By the name of the link: whoever types it alone wants to know what it can do.
        None if Path::new(&own).file_stem().is_some_and(|name| name == COMMAND) => Err(USAGE.to_owned()),
        // The system may have words of its own for an app.
        _ => return None,
    };
    match said {
        Ok(said) => {
            println!("{said}");
            Some(0)
        }
        Err(said) => {
            eprintln!("{said}");
            Some(1)
        }
    }
}

fn set(args: &[String], folder: Option<PathBuf>) -> Result<String, String> {
    let (wait, text) = args.split_first().ok_or(USAGE)?;
    let wait = parse_wait(wait).ok_or_else(|| format!("Не понял время «{wait}».\n{USAGE}"))?;
    let timer = Timer::new(now(), wait, Some(&text.join(" ")));
    let said = match &timer.text {
        Some(text) => format!("Напомню через {}: {text}", in_words(wait)),
        None => format!("Напомню через {}", in_words(wait)),
    };
    TimerStore::open(folder.ok_or("Не нашёл папку настроек.")?.join(FILE)).set(timer).map_err(|e| format!("Не получилось записать таймер: {e}"))?;
    Ok(said)
}

fn in_words(wait: Duration) -> String {
    let seconds = wait.as_secs();
    let parts = [(seconds / 3600, "ч"), (seconds / 60 % 60, "мин"), (seconds % 60, "с")];
    parts.iter().filter(|(n, _)| *n > 0).map(|(n, unit)| format!("{n} {unit}")).collect::<Vec<_>>().join(" ")
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(line: &str) -> impl Iterator<Item = OsString> {
        line.split(' ').map(OsString::from).collect::<Vec<_>>().into_iter()
    }

    #[test]
    fn a_command_is_not_a_second_cat() {
        assert_eq!(command(args("/usr/local/bin/littlekitty")), Some(1));
        assert_eq!(command(args("/x/littlekitty in чай")), Some(1));
        assert_eq!(command(args("/x/LittleKitty in")), Some(1));
        assert_eq!(command(args("/Applications/LittleKitty.app/Contents/MacOS/LittleKitty")), None);
        assert_eq!(command(args("/x/LittleKitty -psn_0_1")), None);
    }

    #[test]
    fn it_says_what_it_has_set() {
        let folder = std::env::temp_dir().join(format!("cat-command-{}", std::process::id()));
        let words = |line: &str| set(&line.split(' ').map(str::to_owned).collect::<Vec<_>>(), Some(folder.clone()));
        assert_eq!(words("1h30m чай готов").unwrap(), "Напомню через 1 ч 30 мин: чай готов");
        assert_eq!(words("90s").unwrap(), "Напомню через 1 мин 30 с");
        assert!(folder.join(FILE).exists());
        assert!(words("завтра").unwrap_err().starts_with("Не понял время «завтра»."));
    }
}
