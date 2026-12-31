//! Links that turn the triggers of the kind "Shortcut" on and off: `littlekitty://toggle?trigger=a1b2c3d4`. The Shortcuts app opens them with its
//! own action "Open URLs". Actions of our own would need a certificate from Apple: without one the system does not let Shortcuts talk to the app.
use tauri::{AppHandle, Manager, Url};

use crate::state::{self, Core, lock};

/// As in links.mjs.
const SCHEME: &str = match option_env!("KITTY_ID") {
    Some(_) => "littlekitty-dev",
    None => "littlekitty",
};
/// None is the other way round.
const WAYS: [(&str, Option<bool>); 3] = [("on", Some(true)), ("off", Some(false)), ("toggle", None)];

/// For the clipboard, `None` if there is no such way.
pub fn link(way: &str, key: &str) -> Option<String> {
    let (way, _) = WAYS.iter().find(|(name, _)| *name == way)?;
    Url::parse_with_params(&format!("{SCHEME}://{way}"), [("trigger", key)]).ok().map(Into::into)
}

/// Who takes the links is a small app inside ours, see crates/mac-links. The system does not look for it there by itself.
pub fn take() {
    let helper = std::env::current_exe().ok().and_then(|exe| Some(exe.parent()?.parent()?.join("Helpers/Links.app")));
    if let Some(helper) = helper.filter(|helper| helper.exists()) {
        mac_sensors::register_app(&helper);
    }
}

fn read(link: &Url) -> Option<(String, Option<bool>)> {
    let (_, on) = WAYS.iter().find(|(name, _)| link.scheme() == SCHEME && link.host_str() == Some(name))?;
    let (_, key) = link.query_pairs().find(|(name, _)| name == "trigger")?;
    Some((key.into_owned(), *on))
}

/// Any page or program can open a link, so one for a trigger that is not there does nothing at all.
pub fn follow(app: &AppHandle, link: &Url) {
    let Some((key, on)) = read(link) else { return };
    let app = app.clone();
    // The triggers may not have said anything yet, if it is the link that has started the app.
    std::thread::spawn(move || {
        let core = app.state::<Core>();
        if state::switches(&core).contains(&key) && lock(&core.switches).set(&key, on).is_ok() {
            // At once, not with the next second.
            state::ask(&core);
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_link_says_what_it_was_made_of() {
        for (way, on) in WAYS {
            for key in ["a1b2c3d4", "my work & play = 100%", "仕事"] {
                let link = link(way, key).unwrap();
                assert!(link.is_ascii(), "{link}");
                assert_eq!(read(&Url::parse(&link).unwrap()), Some((key.to_owned(), on)));
            }
        }
        assert_eq!(link("away", "a"), None);
    }

    #[test]
    fn other_links_say_nothing() {
        for link in [format!("{SCHEME}://on"), format!("{SCHEME}://quit?trigger=a"), "https://on?trigger=a".into(), "file:///on?trigger=a".into()] {
            assert_eq!(read(&Url::parse(&link).unwrap()), None, "{link}");
        }
    }

    #[test]
    fn the_system_knows_the_scheme() {
        assert!(include_str!("../links.mjs").contains(&format!("\"{SCHEME}\"")));
        // With the scheme in the app itself the system would bring it to the front.
        assert!(!include_str!("../Info.plist").contains("CFBundleURLTypes"));
    }
}
