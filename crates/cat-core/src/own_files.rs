//! The user's own files, one for each trigger or thing: the name of the file is the id.
use std::collections::BTreeMap;
use std::fmt::Display;
use std::marker::PhantomData;
use std::path::PathBuf;
use std::time::SystemTime;
use std::{fs, io};

use crate::store::write_whole;
use crate::{OwnId, say};

/// When a file was written, and how long it is.
pub type Stamp = (Option<SystemTime>, u64);

/// `K` is what the files are called: something of the user's own, or also a thing of the app's that the user has changed.
#[derive(Clone, Debug)]
pub struct OwnFiles<K = OwnId> {
    pub folder: PathBuf,
    /// Without the dot.
    pub ending: &'static str,
    /// The most there may be, and the longest one may be, in bytes.
    pub most: usize,
    pub longest: usize,
    pub of: PhantomData<K>,
}

impl<K: Clone + Ord + Display + From<OwnId> + TryFrom<String>> OwnFiles<K> {
    fn path(&self, id: &K) -> PathBuf {
        self.folder.join(format!("{id}.{}", self.ending))
    }

    /// By their names; whatever else lies there is left alone, and so is what is too much.
    pub fn list(&self) -> Vec<(K, Stamp)> {
        let mut files: Vec<_> = fs::read_dir(&self.folder)
            .into_iter()
            .flatten()
            .flatten()
            .filter_map(|entry| {
                let name = entry.file_name();
                let id = K::try_from(name.to_str()?.strip_suffix(self.ending)?.strip_suffix('.')?.to_owned()).ok()?;
                let about = fs::metadata(entry.path()).ok().filter(fs::Metadata::is_file)?;
                Some((id, (about.modified().ok(), about.len())))
            })
            .collect();
        files.sort();
        files.truncate(self.most);
        files
    }

    pub fn has(&self, id: &K) -> bool {
        self.path(id).is_file()
    }

    /// Whatever was called so can be brought back, and that must not become something else.
    pub fn is_taken(&self, id: &K) -> bool {
        self.path(id).exists() || self.kept().path(id).exists()
    }

    pub fn read(&self, id: &K) -> Result<String, String> {
        let path = self.path(id);
        if fs::metadata(&path).map_err(|error| in_words(&error))?.len() > self.longest as u64 {
            return Err(self.too_long());
        }
        fs::read_to_string(path).map_err(|error| in_words(&error))
    }

    fn too_long(&self) -> String {
        say!(too_long(self.longest as u64 / 1024))
    }

    /// Writes over the one with this id, or a new one named after `name`.
    pub fn write(&self, id: Option<K>, name: &str, text: &str) -> Result<K, String> {
        if text.len() > self.longest {
            return Err(self.too_long());
        }
        let there = self.list();
        let known = |id: &K| there.iter().any(|(other, _)| other == id);
        let id = id.unwrap_or_else(|| OwnId::from_name(name, |id| self.is_taken(&id.clone().into())).into());
        if !known(&id) && there.len() >= self.most {
            return Err(say!(too_many_files(self.most)));
        }
        write_whole(&self.path(&id), text).map_err(|error| in_words(&error))?;
        Ok(id)
    }

    /// It can be brought back.
    pub fn delete(&self, id: &K) -> Result<(), String> {
        self.keep(id)?;
        match fs::remove_file(self.path(id)) {
            Err(error) if error.kind() != io::ErrorKind::NotFound => Err(in_words(&error)),
            _ => Ok(()),
        }
    }

    /// For good: it has only just been written, or there is nothing in it.
    pub fn erase(&self, id: &K) {
        let _ = fs::remove_file(self.path(id));
    }

    /// There is nothing to bring back any more.
    pub fn erase_kept(&self, id: &K) {
        self.kept().erase(id);
    }

    /// Where the last version before a change lies: one for each.
    fn kept(&self) -> OwnFiles<K> {
        OwnFiles { folder: self.folder.join("before"), ..self.clone() }
    }

    /// Those that can be brought back, there or not.
    pub fn can_restore(&self) -> Vec<K> {
        self.kept().list().into_iter().map(|(id, _)| id).collect()
    }

    /// The same with their names, which `name` finds in the text; without one it is the id.
    pub fn names_to_restore(&self, name: impl Fn(&str) -> Option<String>) -> BTreeMap<K, String> {
        let kept = self.kept();
        self.can_restore().into_iter().map(|id| (id.clone(), kept.read(&id).ok().and_then(|text| name(&text)).unwrap_or_else(|| id.to_string()))).collect()
    }

    /// Whatever comes next can be undone.
    pub fn keep(&self, id: &K) -> Result<(), String> {
        match fs::read(self.path(id)) {
            Ok(_) if fs::create_dir_all(self.kept().folder).and_then(|()| fs::copy(self.path(id), self.kept().path(id))).is_ok() => Ok(()),
            Ok(_) => Err(say!(NOT_KEPT).to_owned()),
            Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(()),
            Err(error) => Err(in_words(&error)),
        }
    }

    /// The version before the last change, and this one is kept in its place.
    pub fn restore(&self, id: &K) -> Result<(), String> {
        let before = self.kept().read(id)?;
        let there = self.path(id).exists();
        if !there && self.list().len() >= self.most {
            return Err(say!(too_many_files(self.most)));
        }
        self.keep(id)?;
        write_whole(&self.path(id), &before).map_err(|error| in_words(&error))?;
        if !there {
            let _ = fs::remove_file(self.kept().path(id));
        }
        Ok(())
    }
}

fn in_words(error: &io::Error) -> String {
    match error.kind() {
        io::ErrorKind::NotFound => say!(NO_SUCH_FILE).to_owned(),
        io::ErrorKind::InvalidData => say!(NOT_UTF8).to_owned(),
        _ => error.to_string(),
    }
}

#[cfg(test)]
pub(crate) mod tests {
    use std::path::Path;
    use std::sync::atomic::{AtomicU32, Ordering};

    use super::*;

    /// A folder that is gone after the test.
    pub struct Home(pub PathBuf);
    impl Home {
        pub fn new() -> Home {
            static COUNT: AtomicU32 = AtomicU32::new(0);
            let folder = std::env::temp_dir().join(format!("cat-own-{}-{}", std::process::id(), COUNT.fetch_add(1, Ordering::Relaxed)));
            fs::create_dir_all(&folder).unwrap();
            Home(folder)
        }
        pub fn write(&self, file: &str, text: &str) {
            fs::write(self.0.join(file), text).unwrap();
        }
    }
    impl Drop for Home {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    fn files(folder: &Path) -> OwnFiles {
        OwnFiles { folder: folder.join("new"), ending: "lua", most: 3, longest: 10, of: PhantomData }
    }

    #[test]
    fn a_name_makes_a_file_and_never_takes_another_s_place() {
        let home = Home::new();
        let files = files(&home.0);
        assert!(files.list().is_empty());
        let first = files.write(None, "Lamp", "one").unwrap();
        let second = files.write(None, "lamp", "two").unwrap();
        assert_eq!([first.as_str(), second.as_str()], ["my-lamp", "my-lamp-2"]);
        assert_eq!(files.write(Some(first.clone()), "Another", "three").unwrap(), first);
        assert_eq!((files.read(&first).unwrap(), files.read(&second).unwrap()), ("three".to_owned(), "two".to_owned()));
        files.write(None, "x", "").unwrap();
        assert!(files.write(None, "y", "").unwrap_err().contains("more than 3"));
        files.delete(&first).unwrap();
        files.delete(&first).unwrap();
        assert!(files.read(&first).unwrap_err().contains("no such file"));
        assert_eq!(files.list().len(), 2);
        assert!(files.write(None, "z", "longer than ten").is_err());
    }

    #[test]
    fn what_was_changed_or_deleted_comes_back() {
        let home = Home::new();
        let files = files(&home.0);
        let id = files.write(None, "x", "one").unwrap();
        assert!(files.can_restore().is_empty() && files.restore(&id).is_err());
        files.keep(&id).unwrap();
        files.write(Some(id.clone()), "x", "two").unwrap();
        // There and back again.
        files.restore(&id).unwrap();
        assert_eq!(files.read(&id).unwrap(), "one");
        files.restore(&id).unwrap();
        assert_eq!(files.read(&id).unwrap(), "two");
        files.delete(&id).unwrap();
        assert_eq!((files.list().len(), files.can_restore()), (0, vec![id.clone()]));
        let named = |known: bool| files.names_to_restore(|text| known.then(|| format!("<{text}>")));
        assert_eq!((named(true), named(false)), (BTreeMap::from([(id.clone(), "<two>".to_owned())]), BTreeMap::from([(id.clone(), id.to_string())])));
        // A new one of the same name does not push it out.
        let other = files.write(None, "x", "three").unwrap();
        assert_eq!(other.as_str(), "my-x-2");
        files.delete(&other).unwrap();
        assert_eq!(named(true)[&id], "<two>");
        files.restore(&id).unwrap();
        assert_eq!((files.read(&id).unwrap(), files.can_restore()), ("two".to_owned(), vec![other]));
    }
}
