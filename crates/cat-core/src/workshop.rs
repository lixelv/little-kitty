//! What can be done to a thing and to the triggers that only it has: the same for the settings and for Claude Code. What of the
//! app's is not open yet can be neither seen nor changed here.
use crate::{DrawnId, Look, OwnFiles, OwnThing, factory, say};

pub struct Workshop<'a> {
    pub things: &'a OwnFiles<DrawnId>,
    pub privates: &'a OwnFiles<DrawnId>,
    /// Is it open? "scarf", or "scarf-black-white" for a look. What is no prize always is.
    pub opened: &'a dyn Fn(&str) -> bool,
}

impl Workshop<'_> {
    fn is_locked(&self, id: &DrawnId, look: &Look) -> bool {
        factory(id).is_some_and(|thing| thing.looks.iter().any(|known| known.id == *look)) && !(self.opened)(&format!("{id}-{look}"))
    }

    fn check_open(&self, id: &DrawnId) -> Result<(), String> {
        if factory(id).is_some() && !(self.opened)(id.as_str()) { Err(say!(thing_locked(id))) } else { Ok(()) }
    }

    /// One of the app's that has no file is as it came.
    fn whole(&self, id: &DrawnId) -> Result<OwnThing, String> {
        match factory(id) {
            Some(first) if !self.things.has(id) => Ok(first.clone()),
            _ => self.things.read(id).and_then(|text| OwnThing::parse(&text)),
        }
    }

    /// Without what is locked.
    pub fn show(&self, id: &DrawnId) -> Result<OwnThing, String> {
        self.check_open(id)?;
        Ok(self.whole(id)?.without_locked(&|look| self.is_locked(id, look)))
    }

    /// Checks it and writes it down; with `keep` the version before can be brought back. One of the app's that is again as it
    /// came needs no file.
    pub fn save(&self, id: Option<DrawnId>, thing: OwnThing, keep: bool) -> Result<DrawnId, String> {
        thing.check()?;
        let mut thing = thing;
        if let Some(id) = &id {
            self.check_open(id)?;
            if let Some(first) = factory(id) {
                // Nothing can be taken over from a broken file.
                let whole = self.whole(id).unwrap_or_else(|_| first.clone());
                thing = thing.named_as(first).with_locked(&whole, &|look| self.is_locked(id, look))?;
            }
            // What was broken by hand is not lost, either.
            if keep || self.things.has(id) && self.whole(id).is_err() {
                self.things.keep(id)?;
            }
            if factory(id) == Some(&thing) {
                self.things.erase(id);
                return Ok(id.clone());
            }
        }
        self.things.write(id, &thing.name, &thing.to_text())
    }

    /// Writes the triggers of the thing. An empty file is none.
    pub fn save_private(&self, id: &DrawnId, text: &str, keep: bool) -> Result<(), String> {
        self.check_open(id)?;
        if factory(id).is_none() && !self.things.has(id) {
            return Err(say!(NO_SUCH_THING).to_owned());
        }
        if text.trim().is_empty() {
            return self.privates.delete(id);
        }
        if keep {
            self.privates.keep(id)?;
        }
        self.privates.write(Some(id.clone()), "", text).map(|_| ())
    }

    /// Both files go, and both can be brought back. One of the app's is then as it came.
    pub fn delete(&self, id: &DrawnId) -> Result<(), String> {
        for files in [self.things, self.privates] {
            if files.has(id) {
                files.delete(id)?;
            } else {
                // Something older would come back with the other one.
                files.erase_kept(id);
            }
        }
        Ok(())
    }

    /// Whatever was deleted, or the picture as it was before the last change.
    pub fn restore(&self, id: &DrawnId) -> Result<(), String> {
        self.check_open(id)?;
        if self.things.has(id) || self.privates.has(id) {
            return self.things.restore(id);
        }
        let kept: Vec<_> = [self.things, self.privates].into_iter().filter(|files| files.can_restore().contains(id)).collect();
        if kept.is_empty() {
            return Err(say!(NO_SUCH_FILE).to_owned());
        }
        kept.into_iter().try_for_each(|files| files.restore(id))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::own_files::tests::Home;
    use crate::{own_things, private_triggers};

    fn id(text: &str) -> DrawnId {
        text.to_owned().try_into().unwrap()
    }

    const RUNS: &str = "trigger('x', function() end)";

    #[test]
    fn a_thing_of_the_app_s_is_changed_and_is_as_it_came_again() {
        let home = Home::new();
        let (things, privates) = (own_things(home.0.clone()), private_triggers(home.0.clone()));
        let shop = Workshop { things: &things, privates: &privates, opened: &|prize| prize != "scarf-black-white" && prize != "crown" };
        let scarf = id("scarf");
        let mut open = shop.show(&scarf).unwrap();
        assert_eq!(open.looks.len(), 1);
        // As it is: there is nothing to write down.
        shop.save(Some(scarf.clone()), open.clone(), false).unwrap();
        assert!(!things.has(&scarf));
        open.name = "Halstuch".to_owned();
        open.looks[0].pieces[0].x += 1;
        shop.save(Some(scarf.clone()), open.clone(), false).unwrap();
        let whole = OwnThing::parse(&things.read(&scarf).unwrap()).unwrap();
        assert_eq!((whole.looks.len(), whole.name.as_str(), &whole.looks[1]), (2, "Scarf", &factory(&scarf).unwrap().looks[1]));
        assert_eq!(shop.show(&scarf).unwrap().looks, whole.looks[..1]);
        shop.save_private(&scarf, RUNS, false).unwrap();
        shop.delete(&scarf).unwrap();
        assert!(!things.has(&scarf) && !privates.has(&scarf));
        shop.restore(&scarf).unwrap();
        assert!(things.has(&scarf) && privates.has(&scarf));
        // A locked one is out of reach altogether.
        let crown = id("crown");
        let first = factory(&crown).unwrap().clone();
        assert!(shop.show(&crown).is_err() && shop.save(Some(crown.clone()), first, false).is_err() && shop.save_private(&crown, RUNS, false).is_err());
    }

    #[test]
    fn triggers_come_and_go_with_their_thing() {
        let home = Home::new();
        let (things, privates) = (own_things(home.0.clone()), private_triggers(home.0.clone()));
        let shop = Workshop { things: &things, privates: &privates, opened: &|_| true };
        assert!(shop.save_private(&id("my-hat"), RUNS, false).is_err());
        let hat = shop.save(None, OwnThing { name: "Hat".to_owned(), ..factory(&id("bow")).unwrap().clone() }, false).unwrap();
        assert_eq!(hat.as_str(), "my-hat");
        shop.save_private(&hat, RUNS, false).unwrap();
        shop.save_private(&hat, "  \n", false).unwrap();
        assert!(!privates.has(&hat) && privates.can_restore() == [hat.clone()]);
        // Somebody has edited it by hand and made a mistake: it can be had back.
        std::fs::write(home.0.join("my-hat.json"), "{ my notes").unwrap();
        shop.save(Some(hat.clone()), factory(&id("bow")).unwrap().clone(), false).unwrap();
        things.restore(&hat).unwrap();
        assert_eq!(things.read(&hat).unwrap(), "{ my notes");
        // It had none when it went, so none comes back.
        shop.delete(&hat).unwrap();
        shop.restore(&hat).unwrap();
        assert!(things.has(&hat) && !privates.has(&hat));
    }
}
