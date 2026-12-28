//! The user's own files, one for each trigger or thing: the name of the file is the id.
use std::path::PathBuf;
use std::time::SystemTime;
use std::{fs, io};

use crate::OwnId;
use crate::store::write_whole;

/// When a file was written, and how long it is.
pub type Stamp = (Option<SystemTime>, u64);

#[derive(Clone, Debug)]
pub struct OwnFiles {
    pub folder: PathBuf,
    /// Without the dot.
    pub ending: &'static str,
    /// The most there may be, and the longest one may be, in bytes.
    pub most: usize,
    pub longest: usize,
}

impl OwnFiles {
    fn path(&self, id: &OwnId) -> PathBuf {
        self.folder.join(format!("{id}.{}", self.ending))
    }

    /// By their names; whatever else lies there is left alone, and so is what is too much.
    pub fn list(&self) -> Vec<(OwnId, Stamp)> {
        let mut files: Vec<_> = fs::read_dir(&self.folder)
            .into_iter()
            .flatten()
            .flatten()
            .filter_map(|entry| {
                let name = entry.file_name();
                let id = OwnId::try_from(name.to_str()?.strip_suffix(self.ending)?.strip_suffix('.')?.to_owned()).ok()?;
                let about = fs::metadata(entry.path()).ok().filter(fs::Metadata::is_file)?;
                Some((id, (about.modified().ok(), about.len())))
            })
            .collect();
        files.sort();
        files.truncate(self.most);
        files
    }

    pub fn read(&self, id: &OwnId) -> Result<String, String> {
        let path = self.path(id);
        if fs::metadata(&path).map_err(|error| in_words(&error))?.len() > self.longest as u64 {
            return Err(self.too_long());
        }
        fs::read_to_string(path).map_err(|error| in_words(&error))
    }

    fn too_long(&self) -> String {
        format!("Файл больше {} КБ.", self.longest / 1024)
    }

    /// Writes over the one with this id, or a new one named after `name`.
    pub fn write(&self, id: Option<OwnId>, name: &str, text: &str) -> Result<OwnId, String> {
        if text.len() > self.longest {
            return Err(self.too_long());
        }
        let there = self.list();
        let known = |id: &OwnId| there.iter().any(|(other, _)| other == id);
        let id = id.unwrap_or_else(|| OwnId::from_name(name, |id| known(id) || self.path(id).exists()));
        if !known(&id) && there.len() >= self.most {
            return Err(format!("Больше {} нельзя: сначала удали что-нибудь.", self.most));
        }
        write_whole(&self.path(&id), text).map_err(|error| in_words(&error))?;
        Ok(id)
    }

    pub fn delete(&self, id: &OwnId) -> Result<(), String> {
        match fs::remove_file(self.path(id)) {
            Err(error) if error.kind() != io::ErrorKind::NotFound => Err(in_words(&error)),
            _ => Ok(()),
        }
    }
}

fn in_words(error: &io::Error) -> String {
    match error.kind() {
        io::ErrorKind::NotFound => "Такого файла нет.".to_owned(),
        io::ErrorKind::InvalidData => "Это не текст в UTF-8.".to_owned(),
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
        OwnFiles { folder: folder.join("new"), ending: "lua", most: 3, longest: 10 }
    }

    #[test]
    fn a_name_makes_a_file_and_never_takes_another_s_place() {
        let home = Home::new();
        let files = files(&home.0);
        assert!(files.list().is_empty());
        let first = files.write(None, "Лампа", "one").unwrap();
        let second = files.write(None, "лампа", "two").unwrap();
        assert_eq!([first.as_str(), second.as_str()], ["my-lampa", "my-lampa-2"]);
        assert_eq!(files.write(Some(first.clone()), "Другое", "three").unwrap(), first);
        assert_eq!((files.read(&first).unwrap(), files.read(&second).unwrap()), ("three".to_owned(), "two".to_owned()));
        files.write(None, "x", "").unwrap();
        assert!(files.write(None, "y", "").unwrap_err().contains("Больше 3"));
        files.delete(&first).unwrap();
        files.delete(&first).unwrap();
        assert!(files.read(&first).unwrap_err().contains("нет"));
        assert_eq!(files.list().len(), 2);
        assert!(files.write(None, "z", "longer than ten").is_err());
    }
}
