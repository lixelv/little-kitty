//! All that a trigger may know. Nothing about keys, the clipboard, files or titles belongs here.
use std::collections::BTreeSet;

use crate::Media;

/// The user's own time.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Clock {
    pub year: i32,
    pub month: u32,
    pub day: u32,
    pub hour: u32,
    pub minute: u32,
    pub second: u32,
    /// 1 is Monday.
    pub weekday: u32,
    /// Seconds since the app started.
    pub uptime: f64,
}

/// An app with windows of its own.
#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord, serde::Serialize)]
pub struct RunningApp {
    /// The bundle id on macOS, on Windows the name of its file.
    pub id: String,
    pub name: String,
}

#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Apps {
    pub running: Vec<RunningApp>,
    pub front: Option<String>,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Battery {
    /// 0 to 1.
    pub level: f64,
    pub charging: bool,
}

/// How things are on this computer; None is what the system cannot tell.
#[derive(Clone, Debug, PartialEq)]
pub struct Facts {
    pub online: bool,
    pub media: Media,
    /// Empty unless the trigger has a word about them: see `Question`.
    pub apps: Apps,
    pub battery: Option<Battery>,
    pub locked: Option<bool>,
    pub drive: bool,
    pub airpods: Option<bool>,
    pub focus: Option<bool>,
    /// One has just been made. Only that: neither the picture nor its name.
    pub screenshot: Option<bool>,
    /// The things that are on the cat.
    pub worn: BTreeSet<String>,
    /// What links, opened by Shortcuts, have switched on, by the names that scripts ask with.
    pub switched: BTreeSet<String>,
}

impl Default for Facts {
    fn default() -> Self {
        Facts {
            online: true,
            media: Media::default(),
            apps: Apps::default(),
            battery: None,
            locked: None,
            drive: false,
            airpods: None,
            focus: None,
            screenshot: None,
            worn: BTreeSet::new(),
            switched: BTreeSet::new(),
        }
    }
}

/// What has changed, for `on` in a script.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) enum News<'a> {
    AppOpened(&'a str),
    AppClosed(&'a str),
    NetworkLost,
    NetworkBack,
    DriveIn,
    DriveOut,
    ScreenLocked,
    ScreenUnlocked,
}

impl<'a> News<'a> {
    pub const NAMES: [&'static str; 8] = ["app.opened", "app.closed", "network.lost", "network.back", "drive.in", "drive.out", "screen.locked", "screen.unlocked"];

    pub fn name(self) -> &'static str {
        Self::NAMES[match self {
            News::AppOpened(_) => 0,
            News::AppClosed(_) => 1,
            News::NetworkLost => 2,
            News::NetworkBack => 3,
            News::DriveIn => 4,
            News::DriveOut => 5,
            News::ScreenLocked => 6,
            News::ScreenUnlocked => 7,
        }]
    }

    pub fn app(self) -> Option<&'a str> {
        match self {
            News::AppOpened(id) | News::AppClosed(id) => Some(id),
            _ => None,
        }
    }

    pub fn between(before: &'a Facts, now: &'a Facts) -> Vec<News<'a>> {
        let mut news = Vec::new();
        let missing = |from: &'a Facts, to: &'a Facts| from.apps.running.iter().filter(|app| !to.apps.is_running(&app.id)).map(|app| app.id.as_str());
        news.extend(missing(now, before).map(News::AppOpened));
        news.extend(missing(before, now).map(News::AppClosed));
        match (before.online, now.online) {
            (true, false) => news.push(News::NetworkLost),
            (false, true) => news.push(News::NetworkBack),
            _ => {}
        }
        match (before.drive, now.drive) {
            (false, true) => news.push(News::DriveIn),
            (true, false) => news.push(News::DriveOut),
            _ => {}
        }
        match (before.locked, now.locked) {
            (Some(false), Some(true)) => news.push(News::ScreenLocked),
            (Some(true), Some(false)) => news.push(News::ScreenUnlocked),
            _ => {}
        }
        news
    }
}

impl Apps {
    /// Whether the letters are large or small does not matter.
    pub fn is_running(&self, id: &str) -> bool {
        self.running.iter().any(|app| same(&app.id, id))
    }
}

fn same(a: &str, b: &str) -> bool {
    a.to_lowercase() == b.to_lowercase()
}
