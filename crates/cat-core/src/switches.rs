//! What the links for Shortcuts have switched on. It stays so when the app starts anew: the computer may have been restarted in between.
use std::collections::BTreeSet;
use std::path::PathBuf;
use std::{fs, io};

use crate::store::write_whole;

pub struct SwitchStore {
    path: PathBuf,
    on: BTreeSet<String>,
}

impl SwitchStore {
    /// A file that cannot be read is as good as none: everything is off.
    pub fn open(path: PathBuf) -> SwitchStore {
        let on = fs::read_to_string(&path).ok().and_then(|text| serde_json::from_str(&text).ok()).unwrap_or_default();
        SwitchStore { path, on }
    }

    pub fn on(&self) -> &BTreeSet<String> {
        &self.on
    }

    /// None is the other way round. Says how it is now.
    pub fn set(&mut self, key: &str, on: Option<bool>) -> io::Result<bool> {
        let on = on.unwrap_or(!self.on.contains(key));
        let mut next = self.on.clone();
        if if on { next.insert(key.to_owned()) } else { next.remove(key) } {
            write_whole(&self.path, &serde_json::to_string(&next)?)?;
            self.on = next;
        }
        Ok(on)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::own_files::tests::Home;

    #[test]
    fn what_is_on_stays_on() {
        let home = Home::new();
        let path = home.0.join("switches.json");
        let mut store = SwitchStore::open(path.clone());
        assert!(store.set("a", None).unwrap() && store.set("b", Some(true)).unwrap() && store.set("b", Some(true)).unwrap());
        assert!(!store.set("a", None).unwrap() && !store.set("c", Some(false)).unwrap());
        assert_eq!(SwitchStore::open(path.clone()).on(), &BTreeSet::from(["b".to_owned()]));
        fs::write(&path, "nonsense").unwrap();
        assert!(SwitchStore::open(path).on().is_empty());
    }
}
