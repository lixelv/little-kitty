use std::fs::{self, File};
use std::io::{self, ErrorKind, Write};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};

use crate::Config;

/// Whole or not at all: beside it first, then in its place.
pub(crate) fn write_whole(path: &Path, text: &str) -> io::Result<()> {
    // The file may be a link to where the user keeps their settings.
    let path = fs::canonicalize(path).unwrap_or_else(|_| path.to_owned());
    if let Some(folder) = path.parent() {
        fs::create_dir_all(folder)?;
    }
    // One file at a time: of two writes of the same one the second would find nothing beside it.
    static ONE: Mutex<()> = Mutex::new(());
    let _one = ONE.lock().unwrap_or_else(PoisonError::into_inner);
    // By its whole name: a thing and its triggers are `my-lamp.json` and `my-lamp.lua`, and may be written at the same time.
    let mut beside = path.clone().into_os_string();
    beside.push(".new");
    let mut file = File::create(&beside)?;
    file.write_all(text.as_bytes())?;
    // On the disk before it takes the place: the power may go.
    file.sync_all()?;
    drop(file);
    fs::rename(beside, path)
}

/// config.json and the last good settings read from it.
pub struct ConfigStore {
    path: PathBuf,
    config: Config,
    error: Option<String>,
}

impl ConfigStore {
    /// Without a file it writes one with the defaults.
    pub fn open(path: PathBuf) -> ConfigStore {
        let mut store = ConfigStore { path, config: Config::default(), error: None };
        if store.path.exists() {
            store.reload();
        } else if let Err(e) = store.write(&store.config) {
            store.error = Some(e.to_string());
        }
        store
    }

    pub fn config(&self) -> &Config {
        &self.config
    }

    pub fn path(&self) -> &Path {
        &self.path
    }

    /// What is wrong with the file. While there is an error it is not written over.
    pub fn error(&self) -> Option<&str> {
        self.error.as_deref()
    }

    /// Reads the file again. True when the settings or the error are not what they were.
    pub fn reload(&mut self) -> bool {
        let read = match fs::read_to_string(&self.path) {
            Ok(text) => Config::parse(&text),
            // Being replaced by an editor, or deleted: there is nothing to spoil, and the next save writes it anew.
            Err(e) if e.kind() == ErrorKind::NotFound => return self.error.take().is_some(),
            Err(e) => Err(e.to_string()),
        };
        let (config, error) = match read {
            Ok(config) => (config, None),
            Err(e) => (self.config.clone(), Some(e)),
        };
        let changed = config != self.config || error != self.error;
        self.config = config;
        self.error = error;
        changed
    }

    pub fn save(&mut self, config: Config) -> Result<(), String> {
        config.check()?;
        self.reload();
        if let Some(error) = &self.error {
            return Err(error.clone());
        }
        self.write(&config).map_err(|e| e.to_string())?;
        self.config = config;
        Ok(())
    }

    fn write(&self, config: &Config) -> io::Result<()> {
        write_whole(&self.path, &config.to_text())
    }
}

#[cfg(test)]
mod tests {
    use std::sync::atomic::{AtomicU32, Ordering};

    use super::*;
    use crate::Color;

    /// A folder of its own for each test, gone at the end.
    struct Folder(PathBuf);

    impl Folder {
        fn new() -> Folder {
            static COUNT: AtomicU32 = AtomicU32::new(0);
            let path = std::env::temp_dir().join(format!("desktop-cat-{}-{}", std::process::id(), COUNT.fetch_add(1, Ordering::Relaxed)));
            fs::create_dir_all(&path).unwrap();
            Folder(path)
        }

        fn file(&self) -> PathBuf {
            self.0.join("config.json")
        }
    }

    impl Drop for Folder {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    fn white() -> Config {
        Config { color: Color::White, ..Config::default() }
    }

    #[test]
    fn one_file_can_be_written_by_many_at_once() {
        let folder = std::env::temp_dir().join(format!("kitty-many-{}", std::process::id()));
        let path = folder.join("one.lua");
        std::thread::scope(|all| {
            for _ in 0..8 {
                all.spawn(|| (0..5).for_each(|_| write_whole(&path, "whole").unwrap()));
            }
        });
        assert_eq!(fs::read_to_string(&path).unwrap(), "whole");
        let _ = fs::remove_dir_all(folder);
    }

    #[test]
    fn the_first_start_writes_the_defaults() {
        let folder = Folder::new();
        let path = folder.0.join("not/there/yet/config.json");
        let store = ConfigStore::open(path.clone());
        assert_eq!(store.error(), None);
        assert_eq!(Config::parse(&fs::read_to_string(path).unwrap()).unwrap(), Config::default());
    }

    #[test]
    fn what_is_saved_is_there_after_a_restart() {
        let folder = Folder::new();
        let mut store = ConfigStore::open(folder.file());
        store.save(white()).unwrap();
        assert_eq!(store.config(), &white());
        assert_eq!(ConfigStore::open(folder.file()).config(), &white());
        // The app's own writing is no news to it.
        assert!(!store.reload());
    }

    #[test]
    fn an_edit_by_hand_is_seen() {
        let folder = Folder::new();
        let mut store = ConfigStore::open(folder.file());
        fs::write(folder.file(), white().to_text()).unwrap();
        assert!(store.reload());
        assert_eq!(store.config(), &white());
        assert!(!store.reload());
    }

    #[test]
    fn a_half_written_file_changes_nothing_and_is_not_overwritten() {
        let folder = Folder::new();
        let mut store = ConfigStore::open(folder.file());
        store.save(white()).unwrap();
        for half in ["", "{\"color\":"] {
            fs::write(folder.file(), half).unwrap();
            store.reload();
            assert_eq!(store.config(), &white());
            assert!(store.error().is_some());
            assert!(store.save(Config::default()).is_err());
            assert_eq!(fs::read_to_string(folder.file()).unwrap(), half);
        }
        fs::write(folder.file(), Config::default().to_text()).unwrap();
        assert!(store.reload());
        assert_eq!(store.error(), None);
        assert_eq!(store.config(), &Config::default());
    }

    // The file broke a moment ago and the app has not looked yet.
    #[test]
    fn a_broken_file_is_noticed_at_the_save_itself() {
        let folder = Folder::new();
        let mut store = ConfigStore::open(folder.file());
        fs::write(folder.file(), "{ my notes").unwrap();
        assert!(store.save(white()).is_err());
        assert_eq!(fs::read_to_string(folder.file()).unwrap(), "{ my notes");
    }

    #[test]
    fn a_broken_file_at_the_start_leaves_the_defaults() {
        let folder = Folder::new();
        fs::write(folder.file(), "{").unwrap();
        let store = ConfigStore::open(folder.file());
        assert!(store.error().is_some());
        assert_eq!(store.config(), &Config::default());
    }

    // Editors replace a file by deleting it first.
    #[test]
    fn a_file_that_is_gone_for_a_moment_changes_nothing() {
        let folder = Folder::new();
        let mut store = ConfigStore::open(folder.file());
        store.save(white()).unwrap();
        fs::remove_file(folder.file()).unwrap();
        assert!(!store.reload());
        assert_eq!((store.config(), store.error()), (&white(), None));
        store.save(Config::default()).unwrap();
        assert!(folder.file().exists());
    }

    // The way to start over after breaking it.
    #[test]
    fn a_broken_file_can_be_deleted() {
        let folder = Folder::new();
        let mut store = ConfigStore::open(folder.file());
        store.save(white()).unwrap();
        fs::write(folder.file(), "{").unwrap();
        store.reload();
        fs::remove_file(folder.file()).unwrap();
        assert!(store.reload());
        assert_eq!((store.config(), store.error()), (&white(), None));
        store.save(Config::default()).unwrap();
        assert!(folder.file().exists());
    }

    #[test]
    fn a_wrong_list_is_not_saved() {
        let folder = Folder::new();
        let mut store = ConfigStore::open(folder.file());
        assert!(store.save(Config { accessories: Vec::new(), ..Config::default() }).is_err());
        assert_eq!(store.config(), &Config::default());
    }
}
