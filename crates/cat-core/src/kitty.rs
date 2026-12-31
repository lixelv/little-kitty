//! One file to give to somebody: a thing, when it is worn, those of its triggers that are the user's own, and those that nothing
//! else has.
use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::{AccessoryRule, DrawnId, Event, Id, Look, MOST_TEXT, OwnFiles, OwnId, OwnThing, Template, TriggerId, say, template_of};

pub const ENDING: &str = "kitty";
/// In bytes: a thing and all its triggers.
const LONGEST: usize = 2 * 1024 * 1024;
const MOST_TRIGGERS: usize = 20;
const FORMAT: u32 = 1;
const SYSTEM: &str = std::env::consts::OS;

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Kitty {
    kitty: u32,
    /// Apps are called differently on another one.
    system: String,
    id: OwnId,
    thing: OwnThing,
    /// When it was worn and how; the app's triggers are only named.
    #[serde(default)]
    when: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    style: Option<Look>,
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    styles: BTreeMap<String, Option<Look>>,
    #[serde(default)]
    triggers: BTreeMap<OwnId, String>,
    /// The file with the triggers that belong only to it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    private: Option<String>,
}

/// What a file has in it, before anything of it is kept.
#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Offer {
    pub thing: OwnThing,
    /// The app's own triggers that it names.
    pub when: Vec<Event>,
    pub triggers: Vec<Offered>,
    /// Those that belong only to it, in one file. It is called as the thing is.
    pub private: Option<Offered>,
}
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct Offered {
    pub name: String,
    pub text: String,
    /// It waits for an app, which is called differently here.
    pub foreign: bool,
}

/// Whatever could be an id, each with what follows it: `my-lamp` is not in `my-lamp-2`.
fn words(text: &str) -> impl Iterator<Item = (&str, &str)> {
    let in_id = |c: char| c.is_ascii_alphanumeric() || c == '-' || c == '_';
    let mut rest = text;
    std::iter::from_fn(move || {
        if rest.is_empty() {
            return None;
        }
        let (word, after) = rest.split_at(rest.find(|c| !in_id(c)).unwrap_or(rest.len()));
        let (between, next) = after.split_at(after.find(in_id).unwrap_or(after.len()));
        rest = next;
        Some((word, between))
    })
}

/// `text` with every mention of the thing replaced. Scripts name only things: a trigger may have the same id.
fn renamed(text: &str, from: &OwnId, to: &OwnId) -> String {
    words(text).flat_map(|(word, between)| [if word == from.as_str() { to.as_str() } else { word }, between]).collect()
}

/// The same for a thing of the app's, whose id is a word like any other: only where it is written as one, in quotes.
fn requoted(text: &str, from: &str, to: &OwnId) -> String {
    ['"', '\''].iter().fold(text.to_owned(), |text, quote| text.replace(&format!("{quote}{from}{quote}"), &format!("{quote}{to}{quote}")))
}

/// The name that a script gives itself, as it is written there: nothing of a file runs before the user has taken it.
pub fn name_of(text: &str) -> Option<String> {
    let said = text.split_once("trigger(")?.1.trim_start();
    let quote = said.chars().next().filter(|c| ['"', '\''].contains(c))?;
    said[1..].split_once(quote).map(|(name, _)| name.to_owned()).filter(|name| !name.trim().is_empty())
}

impl Kitty {
    /// `rule` is the thing's line in the list. One of the app's goes as a thing of one's own: whoever gets it has theirs already.
    pub fn pack(id: &DrawnId, thing: &OwnThing, rule: Option<&AccessoryRule>, triggers: &OwnFiles, privates: &OwnFiles<DrawnId>) -> Result<Kitty, String> {
        let own_id = id.own();
        let packed = own_id.clone().unwrap_or_else(|| OwnId::from_name(id.as_str(), |_| false));
        let said = |text: String| if own_id.is_some() { text } else { requoted(&text, id.as_str(), &packed) };
        let when = rule.map(|rule| rule.when.clone()).unwrap_or_default();
        let mut own = BTreeMap::new();
        for (trigger, _) in triggers.list() {
            let picked = when.contains(&Id::Own(trigger.clone()));
            let text = match triggers.read(&trigger) {
                Ok(text) => text,
                // Whatever is wrong with the triggers of other things is no matter here.
                Err(_) if !picked => continue,
                Err(error) => return Err(error),
            };
            // One that only orders it about belongs to it, too.
            let orders = match &own_id {
                Some(id) => words(&text).any(|(word, _)| word == id.as_str()),
                None => said(text.clone()) != text,
            };
            if orders || picked {
                own.insert(trigger, said(text));
            }
        }
        if own.len() > MOST_TRIGGERS {
            return Err(say!(too_many_own_triggers(MOST_TRIGGERS)));
        }
        let private = privates.list().iter().any(|(other, _)| other == id).then(|| privates.read(id)).transpose()?.map(said);
        let kept = |id: &TriggerId| match id {
            Id::App(_) => true,
            Id::Own(id) => own.contains_key(id),
        };
        Ok(Kitty {
            kitty: FORMAT,
            system: SYSTEM.to_owned(),
            id: packed.clone(),
            thing: thing.clone(),
            when: when.iter().filter(|id| kept(id)).map(ToString::to_string).collect(),
            style: rule.and_then(|rule| rule.style.clone()),
            styles: rule.map(|rule| rule.styles.iter().filter(|(id, _)| kept(id)).map(|(id, look)| (id.to_string(), look.clone())).collect()).unwrap_or_default(),
            triggers: own,
            private,
        })
    }

    pub fn to_text(&self) -> String {
        serde_json::to_string_pretty(self).expect("plain data") + "\n"
    }

    pub fn parse(text: &str) -> Result<Kitty, String> {
        if text.len() > LONGEST {
            return Err(say!(kitty_too_long(LONGEST / 1024 / 1024)));
        }
        let kitty: Kitty = serde_json::from_str(text).map_err(|error| say!(kitty_broken(error)))?;
        if kitty.kitty != FORMAT {
            return Err(say!(KITTY_TOO_NEW).to_owned());
        }
        kitty.thing.check()?;
        if kitty.triggers.len() > MOST_TRIGGERS || kitty.triggers.values().chain(&kitty.private).any(|text| text.len() > MOST_TEXT) {
            return Err(say!(KITTY_TRIGGERS_TOO_LONG).to_owned());
        }
        Ok(kitty)
    }

    /// Of the triggers it names those that there are: an older app may not know them all.
    fn event(&self, name: &str) -> Option<TriggerId> {
        TriggerId::read(name).ok().filter(|id| match id {
            Id::App(_) => true,
            Id::Own(id) => self.triggers.contains_key(id),
        })
    }

    pub fn offer(&self) -> Offer {
        let foreign = |text: &str| self.system != SYSTEM && (text.contains("apps") || matches!(template_of(text), Some((_, Template::AppOpen { .. } | Template::AppFront { .. }))));
        Offer {
            thing: self.thing.clone(),
            when: self.when.iter().filter_map(|name| if let Some(Id::App(event)) = self.event(name) { Some(event) } else { None }).collect(),
            triggers: self
                .triggers
                .iter()
                .map(|(id, text)| Offered { name: name_of(text).unwrap_or_else(|| id.to_string()), text: text.clone(), foreign: foreign(text) })
                .collect(),
            private: self.private.as_ref().map(|text| Offered { name: self.thing.name.clone(), text: text.clone(), foreign: foreign(text) }),
        }
    }

    /// Keeps it all and gives the line for the list. Whatever is there already stays as it is: an id that is taken becomes another one.
    pub fn unpack(&self, things: &OwnFiles<DrawnId>, triggers: &OwnFiles, privates: &OwnFiles<DrawnId>) -> Result<AccessoryRule, String> {
        let taken = |other: &OwnId| things.is_taken(&other.clone().into());
        let id = if taken(&self.id) { OwnId::from_name(&self.thing.name, taken) } else { self.id.clone() };
        let here = |text: &str| renamed(text, &self.id, &id);
        let mut names = BTreeMap::new();
        let mut new = Vec::new();
        for (id, text) in &self.triggers {
            // The very same one may have come before.
            if triggers.read(id) == Ok(here(text)) {
                continue;
            }
            let taken = |other: &OwnId| triggers.is_taken(other) || names.values().any(|id| id == other);
            let id_here = if taken(id) { OwnId::from_name(id.as_str().trim_start_matches(crate::OWN), taken) } else { id.clone() };
            names.insert(id.clone(), id_here.clone());
            new.push((id_here, here(text)));
        }
        let file = DrawnId::from(id.clone());
        things.write(Some(file.clone()), "", &self.thing.to_text())?;
        // One may have been left there without its thing.
        privates.delete(&file)?;
        let kept = |id: &DrawnId| self.private.as_ref().map_or(Ok(()), |text| privates.write(Some(id.clone()), "", &here(text)).map(|_| ()));
        if let Err(error) = kept(&file) {
            things.erase(&file);
            return Err(error);
        }
        for (i, (trigger, text)) in new.iter().enumerate() {
            if let Err(error) = triggers.write(Some(trigger.clone()), "", text) {
                // All or nothing.
                for (trigger, _) in &new[..i] {
                    triggers.erase(trigger);
                }
                things.erase(&file);
                privates.erase(&file);
                return Err(error);
            }
        }
        let event_here = |name: &str| {
            self.event(name).map(|event| match event {
                Id::Own(id) => Id::Own(names.get(&id).cloned().unwrap_or(id)),
                app @ Id::App(_) => app,
            })
        };
        let mut when: Vec<TriggerId> = Vec::new();
        for event in self.when.iter().filter_map(|name| event_here(name)) {
            // Only one thing on a part is worn always, and the user has chosen theirs.
            if !when.contains(&event) && event != Event::Always {
                when.push(event);
            }
        }
        let styles = self.styles.iter().filter_map(|(name, look)| Some((event_here(name)?, look.clone()))).filter(|(event, _)| when.contains(event)).collect();
        Ok(AccessoryRule { id: Id::Own(id), parts: self.thing.parts.clone(), when, style: self.style.clone(), styles })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::own_files::tests::Home;
    use crate::{Chosen, own_things, own_triggers, private_triggers};

    const LAMP: &str = r##"{ "format": 1, "name": "Lamp", "parts": ["top"], "colors": {}, "looks": [{ "id": "usual", "name": "Usual" }, { "id": "off", "name": "Out" }] }"##;
    const EVENING: &str = r#"trigger("Evening", function() cat.thing("my-lamp"):look("off") return true end) -- not my-lamp-2"#;

    const PRIVATE: &str = r#"trigger("Noon", function() return cat.thing("my-lamp"):worn() end)"#;

    fn own(text: &str) -> OwnId {
        text.to_owned().try_into().unwrap()
    }

    /// A lamp with a trigger, as somebody has packed it.
    fn packed() -> Kitty {
        let home = Home::new();
        let triggers = own_triggers(home.0.clone());
        triggers.write(Some(own("my-evening")), "", EVENING).unwrap();
        triggers.write(Some(own("my-other")), "", "trigger('Another', function() return true end)").unwrap();
        let rule: AccessoryRule = serde_json::from_str(
            r#"{ "id": "my-lamp", "parts": ["top"], "when": ["always", "winter", "my-evening", "my-gone"], "styles": { "winter": "off", "my-gone": "off" } }"#,
        )
        .unwrap();
        let privates = private_triggers(home.0.join("things"));
        privates.write(Some(own("my-lamp").into()), "", PRIVATE).unwrap();
        Kitty::pack(&own("my-lamp").into(), &OwnThing::parse(LAMP).unwrap(), Some(&rule), &triggers, &privates).unwrap()
    }

    #[test]
    fn it_has_the_thing_and_only_its_triggers() {
        let kitty = Kitty::parse(&packed().to_text()).unwrap();
        assert_eq!(kitty, packed());
        let offer = kitty.offer();
        assert_eq!((offer.thing.name.as_str(), offer.when), ("Lamp", vec![Event::Always, Event::Winter]));
        assert_eq!(offer.triggers, [Offered { name: "Evening".to_owned(), text: EVENING.to_owned(), foreign: false }]);
        assert_eq!(offer.private, Some(Offered { name: "Lamp".to_owned(), text: PRIVATE.to_owned(), foreign: false }));
    }

    #[test]
    fn a_thing_of_the_app_s_goes_as_one_s_own() {
        let home = Home::new();
        let (things, triggers, privates) = (own_things(home.0.join("things")), own_triggers(home.0.join("triggers")), private_triggers(home.0.join("things")));
        triggers.write(Some(own("my-cold")), "", r#"trigger("a scarf", function() cat.thing("scarf"):look("dots") end)"#).unwrap();
        triggers.write(Some(own("my-other")), "", r#"trigger("a scarf", function() end)"#).unwrap();
        let scarf: DrawnId = "scarf".to_owned().try_into().unwrap();
        privates.write(Some(scarf.clone()), "", "thing:look('dots')").unwrap();
        let kitty = Kitty::pack(&scarf, crate::factory(&scarf).unwrap(), None, &triggers, &privates).unwrap();
        assert_eq!(kitty.triggers, BTreeMap::from([(own("my-cold"), r#"trigger("a scarf", function() cat.thing("my-scarf"):look("dots") end)"#.to_owned())]));
        assert_eq!(kitty.unpack(&things, &triggers, &privates).unwrap().id.to_string(), "my-scarf");
        assert_eq!(privates.read(&own("my-scarf").into()).unwrap(), "thing:look('dots')");
    }

    #[test]
    fn an_app_of_another_system_is_to_be_chosen_again() {
        let mut kitty = packed();
        kitty.system = "another".to_owned();
        assert!(!kitty.offer().triggers[0].foreign);
        *kitty.triggers.get_mut(&own("my-evening")).unwrap() =
            Template::AppOpen { apps: vec![Chosen { id: "com.spotify.client".to_owned(), name: "Spotify".to_owned() }] }.lua("Music").unwrap();
        assert!(kitty.offer().triggers[0].foreign);
    }

    #[test]
    fn what_is_there_already_stays_and_the_new_ones_find_each_other() {
        let home = Home::new();
        let (things, triggers, privates) = (own_things(home.0.join("things")), own_triggers(home.0.join("triggers")), private_triggers(home.0.join("things")));
        let first = packed().unpack(&things, &triggers, &privates).unwrap();
        assert_eq!(
            serde_json::to_value(&first).unwrap(),
            serde_json::json!({ "id": "my-lamp", "parts": ["top"], "when": ["winter", "my-evening"], "styles": { "winter": "off" } })
        );
        assert_eq!(triggers.read(&own("my-evening")).unwrap(), EVENING);

        // Another evening is there, and a lamp.
        triggers.write(Some(own("my-evening")), "", "-- mine").unwrap();
        let second = packed().unpack(&things, &triggers, &privates).unwrap();
        assert_eq!(privates.read(&own("my-lamp-2").into()).unwrap(), PRIVATE.replace("my-lamp", "my-lamp-2"));
        assert_eq!((second.id.to_string(), second.when[1].to_string()), ("my-lamp-2".to_owned(), "my-evening-2".to_owned()));
        assert_eq!(triggers.read(&own("my-evening")).unwrap(), "-- mine");
        assert_eq!(triggers.read(&own("my-evening-2")).unwrap(), EVENING.replacen("my-lamp", "my-lamp-2", 1));
        assert_eq!(things.list().len(), 2);
    }

    #[test]
    fn a_trigger_called_as_its_thing_does_not_mix_them_up() {
        let home = Home::new();
        let (things, triggers, privates) = (own_things(home.0.join("things")), own_triggers(home.0.join("triggers")), private_triggers(home.0.join("things")));
        let mut kitty = packed();
        let lamp = "trigger('Lamp', function() return cat.thing('my-lamp'):worn() end)";
        kitty.triggers = BTreeMap::from([(own("my-lamp"), lamp.to_owned())]);
        kitty.when = vec!["my-lamp".to_owned()];
        triggers.write(Some(own("my-lamp")), "", "-- mine").unwrap();
        let rule = kitty.unpack(&things, &triggers, &privates).unwrap();
        assert_eq!((rule.id.to_string(), rule.when[0].to_string()), ("my-lamp".to_owned(), "my-lamp-2".to_owned()));
        assert_eq!(triggers.read(&own("my-lamp-2")).unwrap(), lamp);
        // What was deleted can still be brought back.
        things.delete(&own("my-lamp").into()).unwrap();
        assert_eq!(kitty.unpack(&things, &triggers, &privates).unwrap().id.to_string(), "my-lamp-2");
        assert_eq!(things.can_restore(), [DrawnId::from(own("my-lamp"))]);
    }

    #[test]
    fn a_broken_trigger_of_another_thing_is_no_matter() {
        let home = Home::new();
        let triggers = own_triggers(home.0.clone());
        std::fs::write(home.0.join("my-bad.lua"), [0xff, 0xfe]).unwrap();
        triggers.write(Some(own("my-dim")), "", "cat.thing('my-new'):look('off')").unwrap();
        let pack = |rule: Option<&AccessoryRule>| Kitty::pack(&own("my-new").into(), &OwnThing::parse(LAMP).unwrap(), rule, &triggers, &private_triggers(home.0.join("things")));
        assert_eq!(pack(None).unwrap().triggers.into_keys().collect::<Vec<_>>(), [own("my-dim")]);
        let rule: AccessoryRule = serde_json::from_str(r#"{ "id": "my-new", "parts": ["top"], "when": ["my-bad"] }"#).unwrap();
        assert!(pack(Some(&rule)).is_err());
    }

    #[test]
    fn a_file_that_does_not_fit_leaves_nothing_behind() {
        let home = Home::new();
        let things = own_things(home.0.join("things"));
        let triggers = OwnFiles { most: 0, ..own_triggers(home.0.join("triggers")) };
        let privates = private_triggers(home.0.join("things"));
        assert!(packed().unpack(&things, &triggers, &privates).is_err());
        assert!(things.list().is_empty() && privates.list().is_empty());
        for bad in ["", "{}", &packed().to_text().replace("\"kitty\": 1", "\"kitty\": 2"), &packed().to_text().replace("my-evening", "../evening")] {
            assert!(Kitty::parse(bad).is_err());
        }
    }
}
