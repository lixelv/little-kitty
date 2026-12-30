//! What Claude Code can do with the cat: the protocol and the tools. Nothing here knows of keys, the clipboard, or how things are
//! on this computer, so no answer can tell of them. The tools and their texts are in English.
use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::kitty::name_of;
use crate::texts::en;
use crate::{Apps, Battery, Can, Clock, DEFAULTS, DrawnId, Facts, Order, OwnFiles, OwnId, OwnThing, RunningApp, Script, Workshop, app_things, factory, say};

const GUIDE: &str = include_str!("mcp_guide.txt");
/// Those that we speak, the newest last.
const VERSIONS: [&str; 4] = ["2024-11-05", "2025-03-26", "2025-06-18", "2025-11-25"];
/// Cats in one picture.
const MOST_SHOTS: usize = 24;
const COATS: [&str; 5] = ["ginger", "calico", "siamese", "ragdoll", "chinchilla"];
const POSES: [&str; 5] = ["sits", "types", "lies", "burns", "carried"];

/// What a tool says.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Answer {
    Text(String),
    /// A PNG in base64.
    Picture(String),
    Failed(String),
}

/// One cat of a picture. The same as `Shot` in src/cat/poses.ts.
#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Shot {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub thing: Option<OwnThing>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub wear: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub look: Option<String>,
    #[serde(rename = "move", skip_serializing_if = "Option::is_none")]
    pub step: Option<String>,
    pub frame: usize,
    pub pose: String,
    pub light: bool,
    pub coat: Option<String>,
}

/// The running app, as far as the tools need it.
pub trait Cat {
    /// The files have changed.
    fn see_things(&self);
    fn see_triggers(&self);
    /// It goes with its lines in the lists, and can be brought back. One of the app's is as it came again.
    fn delete_thing(&self, id: &DrawnId) -> Result<(), String>;
    /// Has the user opened it already? "scarf", or a look, "scarf-black-white".
    fn is_open(&self, prize: &str) -> bool;
    /// A PNG in base64.
    fn shoot(&self, shots: Vec<Shot>) -> Result<String, String>;
    fn try_on(&self, id: &DrawnId, look: Option<&str>) -> Result<(), String>;
}

/// One message of the client; None needs no answer.
pub fn answer(line: &str, version: &str, call: impl FnOnce(&str, &Value) -> Answer) -> Option<String> {
    let failed = |id: Value, code: i32, message: &str| Some(json!({ "jsonrpc": "2.0", "id": id, "error": { "code": code, "message": message } }).to_string());
    let Ok(message) = serde_json::from_str::<Value>(line) else { return failed(Value::Null, -32700, "Parse error") };
    let Some(method) = message["method"].as_str() else {
        // An answer to something that was never asked.
        return if message.is_object() && message.get("id").is_some() { None } else { failed(Value::Null, -32600, "Invalid request") };
    };
    let id = message.get("id").filter(|id| !id.is_null())?.clone();
    let params = &message["params"];
    let result = match method {
        "initialize" => {
            let asked = params["protocolVersion"].as_str().unwrap_or_default();
            json!({
                "protocolVersion": VERSIONS.iter().find(|known| **known == asked).unwrap_or(&VERSIONS[VERSIONS.len() - 1]),
                "capabilities": { "tools": {} },
                "serverInfo": { "name": "littlekitty", "title": "LittleKitty", "version": version },
                "instructions": "Draws things for LittleKitty, the user's desktop cat, and writes the triggers that say when it wears them. Call `guide` first.",
            })
        }
        "ping" => json!({}),
        "tools/list" => json!({ "tools": tools() }),
        "tools/call" => {
            let Some(name) = params["name"].as_str().filter(|name| tools().iter().any(|tool| tool["name"] == **name)) else {
                return failed(id, -32602, "Unknown tool");
            };
            let none = json!({});
            match call(name, params.get("arguments").filter(|args| args.is_object()).unwrap_or(&none)) {
                Answer::Text(text) => json!({ "content": [{ "type": "text", "text": text }] }),
                Answer::Picture(png) => json!({ "content": [{ "type": "image", "data": png, "mimeType": "image/png" }] }),
                Answer::Failed(why) => json!({ "content": [{ "type": "text", "text": why }], "isError": true }),
            }
        }
        _ => return failed(id, -32601, "Method not found"),
    };
    Some(json!({ "jsonrpc": "2.0", "id": id, "result": result }).to_string())
}

fn tools() -> Vec<Value> {
    let id = |what: &str| json!({ "type": "string", "description": what });
    let kind = |what: &str| json!({ "enum": ["thing", "trigger", "private"], "description": what });
    let thing = json!({ "type": "object", "description": "A whole thing in the format of `guide`." });
    let tool = |name: &str, about: &str, reads: bool, needs: &[&str], properties: Value| {
        json!({
            "name": name,
            "description": about,
            "inputSchema": { "type": "object", "properties": properties, "required": needs, "additionalProperties": false },
            "annotations": { "readOnlyHint": reads, "destructiveHint": name == "delete", "openWorldHint": false },
        })
    };
    vec![
        tool("guide", "How things and triggers are made: the format, the canvas, the Lua library, examples. Read it first.", true, &[], json!({})),
        tool("list", "All things and triggers: the user's own (ids begin with \"my-\") and the app's.", true, &[], json!({})),
        tool(
            "read",
            "The file of one of the user's own things or of a `changeable` one of the app's, with the triggers that belong only to it, or the script of any other trigger.",
            true,
            &["id"],
            json!({ "id": id("An id from `list`."), "kind": kind("Only this: the thing, the trigger with this id, or the private triggers of the thing with this id. All there are if left out.") }),
        ),
        tool(
            "save_thing",
            "Checks a thing and keeps it. With the id of one of the user's own, or of a `changeable` one of the app's, it replaces that one; the version before can be brought back in the settings. A new one is above all the others in the list, but is not worn until it has a trigger.",
            false,
            &["thing"],
            json!({ "id": id("Which one to replace. Leave it out for a new one."), "thing": thing }),
        ),
        tool(
            "save_trigger",
            "Checks Lua triggers against made-up facts and keeps them. With `thing` they belong to that thing alone and put it on by themselves: one script with all of them, which replaces the one before. Without it it is one trigger that the user can pick for any thing; with the `id` of one of the user's own it replaces that one.",
            false,
            &["script"],
            json!({
                "id": id("Which trigger to replace. Leave it out for a new one."),
                "thing": id("The thing that the triggers belong to: one of the user's own or a `changeable` one of the app's. An empty script takes them away."),
                "script": { "type": "string" },
            }),
        ),
        tool(
            "preview",
            "A picture of the cat in a thing, kept or not yet: every pose on every cat side by side, 8 points in a cell. With `frames` all the frames of the look one after another, with `move` those of a movement.",
            true,
            &[],
            json!({
                "id": id("A thing from `list`, the app's too."),
                "thing": thing,
                "look": { "type": "string" },
                "move": { "type": "string" },
                "frames": { "type": "boolean" },
                "poses": { "type": "array", "items": { "enum": POSES }, "description": "[\"sits\"] if left out." },
                "cats": { "type": "array", "items": { "enum": ["black", "white", "ginger", "calico", "siamese", "ragdoll", "chinchilla"] }, "description": "[\"black\", \"white\"] if left out." },
            }),
        ),
        tool(
            "try_on",
            "Puts one of the user's own things, or a `changeable` one of the app's, on the live cat for 30 seconds.",
            false,
            &["id"],
            json!({ "id": id("An id from `list`."), "look": { "type": "string" } }),
        ),
        tool(
            "delete",
            "Deletes one of the user's own things with its private triggers, one of the triggers, or only the private triggers of a thing. A thing of the app's that was changed is as it came again. The user can bring it back in the settings.",
            false,
            &["id"],
            json!({ "id": id("An id from `list`."), "kind": kind("What to delete, if a thing and a trigger have the same id, or only the private triggers of a thing.") }),
        ),
    ]
}

/// Runs a tool.
pub fn call(name: &str, args: &Value, things: &OwnFiles<DrawnId>, privates: &OwnFiles<DrawnId>, triggers: &OwnFiles, cat: &dyn Cat) -> Answer {
    let opened = |prize: &str| cat.is_open(prize);
    let desk = Desk { args, shop: Workshop { things, privates, opened: &opened }, triggers, cat };
    let done = match name {
        "guide" => Ok(Answer::Text(GUIDE.replace(en::WHEN_PAGE, say!(WHEN_PAGE)))),
        "list" => Ok(Answer::Text(desk.list())),
        "read" => desk.read(),
        "save_thing" => desk.save_thing(),
        "save_trigger" => desk.save_trigger(),
        "preview" => desk.preview(),
        "try_on" => desk.try_on(),
        "delete" => desk.delete(),
        _ => Err("Unknown tool".to_owned()),
    };
    done.unwrap_or_else(Answer::Failed)
}

struct Desk<'a> {
    args: &'a Value,
    shop: Workshop<'a>,
    triggers: &'a OwnFiles,
    cat: &'a dyn Cat,
}

impl Desk<'_> {
    fn text(&self, name: &str) -> Result<Option<&str>, String> {
        match &self.args[name] {
            Value::Null => Ok(None),
            Value::String(text) => Ok(Some(text)),
            _ => Err(format!("`{name}` must be a string")),
        }
    }

    /// One that has a file, or can have one. Never a path.
    fn drawn(&self, name: &str) -> Result<Option<DrawnId>, String> {
        let wrong = |id: &str| format!("\"{id}\" is neither one of the user's own things, whose ids begin with \"my-\", nor one of the app's that are `changeable` in `list`");
        self.text(name)?.map(|id| DrawnId::try_from(id.to_owned()).map_err(|_| wrong(id))).transpose()
    }

    /// Never one of the app's, and never a path.
    fn own(&self) -> Result<Option<OwnId>, String> {
        self.text("id")?.map(|id| OwnId::try_from(id.to_owned()).map_err(|_| format!("\"{id}\" is not one of the user's own: their ids begin with \"my-\""))).transpose()
    }

    /// All that have a file.
    fn drawn_things(&self) -> impl Iterator<Item = (DrawnId, Result<OwnThing, String>)> {
        self.shop.things.list().into_iter().map(|(id, _)| {
            let thing = self.shop.show(&id);
            (id, thing)
        })
    }

    /// What triggers can tell the things.
    fn can(&self) -> BTreeMap<String, Can> {
        let mut can = app_things();
        can.extend(self.drawn_things().filter_map(|(id, thing)| Some((id.to_string(), thing.ok()?.can()))));
        can
    }

    fn list(&self) -> String {
        let looks = |can: &Can| json!(can.looks);
        let marked = |mut thing: Value, marks: &[(&str, bool)]| {
            for (mark, _) in marks.iter().filter(|(_, is)| *is) {
                thing[*mark] = json!(true);
            }
            thing
        };
        let has_private = |id: &DrawnId| ("private_triggers", self.shop.privates.has(id));
        let things: Vec<Value> = self
            .drawn_things()
            .filter(|(id, _)| id.own().is_some())
            .map(|(id, thing)| {
                (
                    id.clone(),
                    match thing {
                        Ok(thing) => json!({
                            "id": id, "name": thing.name, "parts": thing.parts,
                            "looks": thing.looks.iter().map(|look| &look.id).collect::<Vec<_>>(), "moves": thing.moves.iter().map(|step| &step.id).collect::<Vec<_>>(),
                        }),
                        Err(error) => json!({ "id": id, "error": error }),
                    },
                )
            })
            .map(|(id, thing)| marked(thing, &[has_private(&id)]))
            .collect();
        let triggers: Vec<Value> = self.triggers.list().iter().map(|(id, _)| json!({ "id": id, "name": self.triggers.read(id).ok().and_then(|text| name_of(&text)) })).collect();
        let all = self.can();
        let app = |id: &String| {
            let thing = json!({ "id": id, "looks": looks(&all[id]) });
            let locked = ("locked", !self.cat.is_open(id));
            match DrawnId::try_from(id.clone()) {
                Ok(id) => marked(thing, &[("changeable", !locked.1), ("changed", self.shop.things.has(&id)), locked, has_private(&id)]),
                Err(_) => marked(thing, &[locked]),
            }
        };
        let listed = json!({
            "own": { "things": things, "triggers": triggers },
            "app": {
                "things": app_things().keys().map(app).collect::<Vec<_>>(),
                "triggers": DEFAULTS.iter().map(|(id, text)| json!({ "id": id, "name": name_of(text) })).collect::<Vec<_>>(),
            },
        });
        serde_json::to_string_pretty(&listed).unwrap_or_default()
    }

    fn read(&self) -> Result<Answer, String> {
        let id = self.text("id")?.ok_or("`id` is missing")?;
        if let Some((_, text)) = DEFAULTS.iter().find(|(event, _)| json!(event) == *id) {
            return Ok(Answer::Text((*text).to_owned()));
        }
        if app_things().contains_key(id) && DrawnId::try_from(id.to_owned()).is_err() {
            return Err(format!("\"{id}\" is part of the app and has no file. `preview` shows it."));
        }
        let id = self.drawn("id")?.ok_or("`id` is missing")?;
        let kind = self.kind()?;
        let asked = |what: &str| kind.is_none_or(|kind| kind == what);
        let mut found = Vec::new();
        if asked("thing") && (factory(&id).is_some() || self.shop.things.has(&id)) {
            // One with a mistake is shown as it is written.
            let text = match (self.shop.show(&id), id.own()) {
                (Ok(thing), _) => thing.to_text(),
                (Err(_), Some(_)) => self.shop.things.read(&id)?,
                (Err(error), None) => return Err(error),
            };
            found.push(("thing", text));
        }
        if asked("private") && self.shop.privates.has(&id) {
            found.push(("private", self.shop.privates.read(&id)?));
        }
        if let Some(own) = id.own().filter(|own| asked("trigger") && self.triggers.has(own)) {
            found.push(("trigger", self.triggers.read(&own)?));
        }
        match found.as_slice() {
            [] => Err(format!("There is no \"{id}\"")),
            [(_, text)] => Ok(Answer::Text(text.clone())),
            several => Ok(Answer::Text(several.iter().map(|(kind, text)| format!("=== {kind} ===\n{text}")).collect::<Vec<_>>().join("\n"))),
        }
    }

    fn kind(&self) -> Result<Option<&str>, String> {
        match self.text("kind")? {
            Some(kind) if !["thing", "trigger", "private"].contains(&kind) => Err("`kind` must be \"thing\", \"trigger\" or \"private\"".to_owned()),
            kind => Ok(kind),
        }
    }

    /// The one that came with the question, checked.
    fn given(&self) -> Result<Option<OwnThing>, String> {
        match &self.args["thing"] {
            Value::Null => Ok(None),
            // Some put it into a string.
            Value::String(text) => OwnThing::parse(text).map(Some),
            thing => OwnThing::parse(&thing.to_string()).map(Some),
        }
    }

    fn save_thing(&self) -> Result<Answer, String> {
        let thing = self.given()?.ok_or("`thing` is missing")?;
        let id = self.drawn("id")?;
        let new = id.as_ref().is_none_or(|id| id.own().is_some() && !self.shop.things.has(id));
        let id = self.shop.save(id, thing, true)?;
        self.cat.see_things();
        let next = if new {
            format!(" It is not worn until it has a trigger: give it private ones with `save_trigger`, or the user picks one for it in {}.", say!(WHEN_PAGE))
        } else {
            String::new()
        };
        Ok(Answer::Text(format!("Saved as \"{id}\".{next}")))
    }

    fn save_trigger(&self) -> Result<Answer, String> {
        let script = self.text("script")?.ok_or("`script` is missing")?;
        let id = self.own()?;
        if let Some(thing) = self.drawn("thing")? {
            return if id.is_some() { Err("`id` and `thing` do not go together: private triggers have no ids".to_owned()) } else { self.save_private(&thing, script) };
        }
        let (names, notes) = rehearse(script, None, &self.can())?;
        if let Some(id) = &id {
            self.triggers.keep(id)?;
        }
        let id = self.triggers.write(id, &names[0], script)?;
        self.cat.see_triggers();
        Ok(Answer::Text(format!("Saved as \"{id}\". The user can pick it for a thing in {}.{}", say!(WHEN_PAGE), listed(&notes))))
    }

    fn save_private(&self, id: &DrawnId, script: &str) -> Result<Answer, String> {
        if script.trim().is_empty() {
            self.shop.save_private(id, "", true)?;
            self.cat.see_triggers();
            return Ok(Answer::Text(format!("\"{id}\" has no private triggers any more.")));
        }
        let (names, notes) = rehearse(script, Some(id), &self.can())?;
        self.shop.save_private(id, script, true)?;
        self.cat.see_triggers();
        let does = if names.is_empty() {
            "They only control it: there is no `trigger` in the script, so it puts nothing on.".to_owned()
        } else {
            format!("The cat wears it while one of these is on: {}.", names.join(", "))
        };
        Ok(Answer::Text(format!("Saved as the private triggers of \"{id}\". {does}{}", listed(&notes))))
    }

    fn preview(&self) -> Result<Answer, String> {
        let given = self.given()?;
        let id = self.text("id")?;
        let (thing, wear) = match (given, id) {
            (Some(thing), _) => (Some(thing), None),
            (None, Some(id)) if app_things().contains_key(id) && !DrawnId::try_from(id.to_owned()).is_ok_and(|id| self.shop.things.has(&id)) => (None, Some(id.to_owned())),
            (None, Some(_)) => (Some(self.shop.show(&self.drawn("id")?.ok_or("`id` is missing")?)?), None),
            // A bare cat.
            (None, None) => (None, None),
        };
        let (look, step) = (self.text("look")?, self.text("move")?);
        let mut frames = 1;
        if let Some(thing) = &thing {
            let shown = match look {
                Some(look) => thing.looks.iter().find(|other| other.id.to_string() == look).ok_or(format!("There is no look \"{look}\""))?,
                None => &thing.looks[0],
            };
            let pieces = match step {
                Some(step) => Some(&thing.moves.iter().find(|other| other.id.to_string() == step).ok_or(format!("There is no move \"{step}\""))?.pieces),
                None => (self.args["frames"] == true).then_some(&shown.pieces),
            };
            frames = pieces.map_or(1, |pieces| pieces.iter().map(|piece| piece.frames.len()).max().unwrap_or(1));
        } else if step.is_some() || self.args["frames"] == true || (look.is_some() && wear.is_none()) {
            return Err("`look`, `move` and `frames` are for the user's own things and for those of the app's that were changed".to_owned());
        }
        let wear = match (wear, look) {
            (Some(id), Some(look)) if app_things()[&id].looks.contains(look) => Some(format!("{id}-{look}")),
            (Some(id), Some(look)) => return Err(format!("\"{id}\" has no look \"{look}\"")),
            (wear, _) => wear,
        };
        let some = |name: &str, known: &dyn Fn(&str) -> bool, usual: &[&str]| -> Result<Vec<String>, String> {
            let Some(asked) = self.args[name].as_array().filter(|list| !list.is_empty()) else { return Ok(usual.iter().map(|one| (*one).to_owned()).collect()) };
            asked.iter().map(|one| one.as_str().filter(|one| known(one)).map(str::to_owned).ok_or(format!("`{name}` cannot have {one}"))).collect()
        };
        let poses = some("poses", &|pose| POSES.contains(&pose), &["sits"])?;
        let cats = some("cats", &|cat| cat == "black" || cat == "white" || COATS.contains(&cat), if frames > 1 { &["black"] } else { &["black", "white"] })?;
        let mut shots = Vec::new();
        for cat in &cats {
            for pose in &poses {
                for frame in 0..frames {
                    shots.push(Shot {
                        thing: thing.clone(),
                        wear: wear.clone(),
                        look: look.map(str::to_owned),
                        step: step.map(str::to_owned),
                        frame,
                        pose: pose.clone(),
                        light: cat == "white",
                        coat: COATS.contains(&cat.as_str()).then(|| cat.clone()),
                    });
                }
            }
        }
        if shots.len() > MOST_SHOTS {
            return Err(format!("That is {} cats, and one picture has room for {MOST_SHOTS}", shots.len()));
        }
        self.cat.shoot(shots).map(Answer::Picture)
    }

    fn try_on(&self) -> Result<Answer, String> {
        let id = self.drawn("id")?.ok_or("`id` is missing")?;
        let thing = self.shop.show(&id)?;
        let look = self.text("look")?;
        if let Some(look) = look
            && !thing.can().looks.contains(look)
        {
            return Err(format!("There is no look \"{look}\""));
        }
        self.cat.try_on(&id, look)?;
        Ok(Answer::Text("It is on the cat for 30 seconds.".to_owned()))
    }

    fn delete(&self) -> Result<Answer, String> {
        let id = self.drawn("id")?.ok_or("`id` is missing")?;
        let kind = self.kind()?;
        if kind == Some("private") {
            if !self.shop.privates.has(&id) {
                return Err(format!("\"{id}\" has no private triggers"));
            }
            self.shop.privates.delete(&id)?;
            self.cat.see_triggers();
            return Ok(Answer::Text(format!("Deleted the private triggers of \"{id}\". The user can bring them back in the settings.")));
        }
        // One of the app's may have only triggers of its own.
        let thing = self.shop.things.has(&id) || factory(&id).is_some() && self.shop.privates.has(&id);
        let trigger = id.own().filter(|own| self.triggers.has(own));
        match (thing && kind != Some("trigger"), trigger.filter(|_| kind != Some("thing"))) {
            (false, None) if factory(&id).is_some() => return Err(format!("\"{id}\" is as it came, there is nothing to undo")),
            (false, None) => return Err(format!("There is no \"{id}\"")),
            (true, Some(_)) => return Err(format!("There are both a thing and a trigger \"{id}\": say which with `kind`")),
            (true, None) => self.cat.delete_thing(&id)?,
            (false, Some(own)) => {
                self.triggers.delete(&own)?;
                self.cat.see_triggers();
            }
        }
        let done = if factory(&id).is_some() { format!("\"{id}\" is as it came again.") } else { format!("Deleted \"{id}\".") };
        Ok(Answer::Text(format!("{done} The user can bring it back in the settings.")))
    }
}

fn listed(notes: &[String]) -> String {
    notes.iter().map(|note| format!("\nNote: {note}")).collect()
}

/// Runs a script on a computer that does not exist: the names of its triggers, and what it orders in vain. `whose`: it belongs to this thing.
fn rehearse(text: &str, whose: Option<&DrawnId>, can: &BTreeMap<String, Can>) -> Result<(Vec<String>, Vec<String>), String> {
    let clock = |second: u32| Clock { year: 2026, month: 5, day: 14, hour: 12, minute: 30, second, weekday: 4, uptime: f64::from(second) };
    let spotify = Apps { running: vec![RunningApp { id: "com.example.app".to_owned(), name: "Example".to_owned() }], front: Some("com.example.app".to_owned()) };
    let calm = Facts::default();
    let busy = Facts {
        online: false,
        apps: spotify,
        battery: Some(Battery { level: 0.15, charging: false }),
        locked: Some(true),
        drive: true,
        airpods: Some(true),
        focus: Some(true),
        screenshot: Some(true),
        ..Facts::default()
    };
    let mut script = match whose {
        Some(id) => Script::load_private(text, id.as_str(), &calm, &clock(0))?,
        None => Script::load(text, &calm, &clock(0))?,
    };
    let mut orders = Vec::new();
    for (second, facts) in [&calm, &busy, &calm].into_iter().enumerate() {
        script.see(facts, &clock(second as u32 * 20))?;
        orders.extend(script.orders());
    }
    let mut notes = Vec::new();
    for order in &orders {
        let id = order.thing();
        let note = match (can.get(id), order) {
            (None, _) => format!("there is no thing \"{id}\""),
            _ if whose.is_some_and(|whose| whose.as_str() != id) => format!("private triggers can only control their own thing, not \"{id}\""),
            (Some(can), Order::Look { look: Some(look), .. }) if !can.looks.contains(look) => format!("\"{id}\" has no look \"{look}\""),
            (Some(can), Order::Play { play, .. }) if !can.plays.contains(play) => format!("\"{id}\" has no move \"{play}\" that can be played by itself"),
            (Some(can), Order::Fill { .. }) if !can.fills => format!("\"{id}\" has no look that fills up"),
            _ => continue,
        };
        if !notes.contains(&note) {
            notes.push(note);
        }
    }
    Ok((script.triggers().map(|(name, _)| name.to_owned()).collect(), notes))
}

#[cfg(test)]
mod tests {
    use std::cell::RefCell;

    use super::*;
    use crate::own_files::tests::Home;
    use crate::{own_things, own_triggers, private_triggers};

    #[derive(Default)]
    struct Told(RefCell<Vec<String>>, RefCell<Vec<Shot>>);
    impl Cat for Told {
        fn see_things(&self) {
            self.0.borrow_mut().push("things".to_owned());
        }
        fn see_triggers(&self) {
            self.0.borrow_mut().push("triggers".to_owned());
        }
        fn is_open(&self, prize: &str) -> bool {
            prize != "crown" && prize != "scarf-black-white"
        }
        fn delete_thing(&self, id: &DrawnId) -> Result<(), String> {
            self.0.borrow_mut().push(format!("delete {id}"));
            Ok(())
        }
        fn shoot(&self, shots: Vec<Shot>) -> Result<String, String> {
            *self.1.borrow_mut() = shots;
            Ok("cGljdHVyZQ==".to_owned())
        }
        fn try_on(&self, id: &DrawnId, look: Option<&str>) -> Result<(), String> {
            self.0.borrow_mut().push(format!("try {id} {look:?}"));
            Ok(())
        }
    }

    struct Bench {
        _home: Home,
        things: OwnFiles<DrawnId>,
        privates: OwnFiles<DrawnId>,
        triggers: OwnFiles,
        cat: Told,
    }
    impl Bench {
        fn new() -> Bench {
            let home = Home::new();
            Bench {
                things: own_things(home.0.join("things")),
                privates: private_triggers(home.0.join("things")),
                triggers: own_triggers(home.0.join("triggers")),
                cat: Told::default(),
                _home: home,
            }
        }
        fn ask(&self, name: &str, args: &Value) -> Answer {
            call(name, args, &self.things, &self.privates, &self.triggers, &self.cat)
        }
        fn text(&self, name: &str, args: &Value) -> String {
            match self.ask(name, args) {
                Answer::Text(text) => text,
                other => panic!("{name}: {other:?}"),
            }
        }
        fn failure(&self, name: &str, args: &Value) -> String {
            match self.ask(name, args) {
                Answer::Failed(text) => text,
                other => panic!("{name}: {other:?}"),
            }
        }
    }

    /// The example of the guide: whoever follows it must succeed.
    fn lamp() -> Value {
        let from = GUIDE.find("{\n  \"format\"").unwrap();
        let to = GUIDE[from..].find("\n}\n").unwrap();
        serde_json::from_str(&GUIDE[from..from + to + 2]).unwrap()
    }

    fn result(line: &str) -> Value {
        serde_json::from_str::<Value>(&answer(line, "1.2.3", |name, _| Answer::Text(format!("ran {name}"))).unwrap()).unwrap()
    }

    #[test]
    fn it_speaks_the_protocol() {
        let hello = result(r#"{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{}}}"#);
        assert_eq!((&hello["id"], &hello["result"]["protocolVersion"], &hello["result"]["serverInfo"]["version"]), (&json!(1), &json!("2025-06-18"), &json!("1.2.3")));
        assert_eq!(result(r#"{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2199-01-01"}}"#)["result"]["protocolVersion"], VERSIONS[3]);
        let tools = result(r#"{"jsonrpc":"2.0","id":"a","method":"tools/list"}"#);
        let names: Vec<&str> = tools["result"]["tools"].as_array().unwrap().iter().map(|tool| tool["name"].as_str().unwrap()).collect();
        assert_eq!(names, ["guide", "list", "read", "save_thing", "save_trigger", "preview", "try_on", "delete"]);
        let ran = result(r#"{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"list"}}"#);
        assert_eq!(ran["result"]["content"][0]["text"], "ran list");
        assert_eq!(result(r#"{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"rm"}}"#)["error"]["code"], -32602);
        assert_eq!(result(r#"{"jsonrpc":"2.0","id":3,"method":"resources/list"}"#)["error"]["code"], -32601);
        assert_eq!(result("{")["error"]["code"], -32700);
        assert_eq!(result("[]")["error"]["code"], -32600);
        assert_eq!(answer(r#"{"jsonrpc":"2.0","method":"notifications/initialized"}"#, "", |_, _| panic!()), None);
    }

    #[test]
    fn a_thing_is_kept_read_replaced_and_deleted() {
        let bench = Bench::new();
        assert!(bench.text("save_thing", &json!({ "thing": lamp() })).starts_with("Saved as \"my-lamp\". It is not worn"));
        let mut other = lamp();
        other["name"] = json!("Light");
        assert_eq!(bench.text("save_thing", &json!({ "id": "my-lamp", "thing": other.to_string() })), "Saved as \"my-lamp\".");
        assert_eq!(bench.things.can_restore().len(), 1);
        let kept: Value = serde_json::from_str(&bench.text("read", &json!({ "id": "my-lamp" }))).unwrap();
        assert_eq!(kept["name"], "Light");
        let listed: Value = serde_json::from_str(&bench.text("list", &json!({}))).unwrap();
        assert_eq!(listed["own"]["things"], json!([{ "id": "my-lamp", "name": "Light", "parts": ["top"], "looks": ["usual", "off"], "moves": ["goes-out"] }]));
        bench.text("try_on", &json!({ "id": "my-lamp", "look": "off" }));
        assert!(bench.failure("try_on", &json!({ "id": "my-lamp", "look": "on" })).contains("no look"));
        bench.text("delete", &json!({ "id": "my-lamp" }));
        assert_eq!(*bench.cat.0.borrow(), ["things", "things", "try my-lamp Some(\"off\")", "delete my-lamp"]);
    }

    #[test]
    fn a_mistake_comes_back_in_words_and_nothing_is_kept() {
        let bench = Bench::new();
        let mut broken = lamp();
        broken["looks"][0]["pieces"][0]["frames"][0][1] = json!("aaqaa");
        assert!(bench.failure("save_thing", &json!({ "thing": broken })).contains("usual"));
        assert!(bench.failure("save_trigger", &json!({ "script": "trigger('a', function() return sistem.x end)" })).contains("sistem"));
        assert!(bench.failure("save_trigger", &json!({ "script": "while true do end" })).len() > 5);
        assert!(bench.things.list().is_empty() && bench.triggers.list().is_empty() && bench.cat.0.borrow().is_empty());
    }

    #[test]
    fn nothing_but_the_users_own_is_touched() {
        let bench = Bench::new();
        for id in ["popcorn", "headphones", "fire-red", "offline", "../config", "my-../../config", "/etc/passwd", "my-", "none"] {
            assert!(bench.failure("save_thing", &json!({ "id": id, "thing": lamp() })).contains("my-"), "{id}");
            assert!(bench.failure("save_trigger", &json!({ "id": id, "script": DEFAULTS[0].1 })).contains("my-"), "{id}");
            assert!(bench.failure("delete", &json!({ "id": id })).contains("my-"), "{id}");
            assert!(bench.failure("try_on", &json!({ "id": id })).contains("my-"), "{id}");
        }
        for id in ["../config", "my-nothing", "popcorn", "crown"] {
            bench.failure("read", &json!({ "id": id }));
        }
        assert!(bench.text("read", &json!({ "id": "offline" })).contains("network.lost"));
        assert!(bench.things.list().is_empty() && bench.triggers.list().is_empty());
    }

    #[test]
    fn a_simple_thing_of_the_app_s_can_be_changed_but_not_a_locked_one() {
        let bench = Bench::new();
        let mut scarf: Value = serde_json::from_str(&bench.text("read", &json!({ "id": "scarf" }))).unwrap();
        assert_eq!(scarf["looks"].as_array().unwrap().len(), 1);
        assert!(bench.failure("delete", &json!({ "id": "scarf" })).contains("as it came"));
        scarf["looks"][0]["pieces"][0]["x"] = json!(2);
        assert_eq!(bench.text("save_thing", &json!({ "id": "scarf", "thing": scarf })), "Saved as \"scarf\".");
        let listed: Value = serde_json::from_str(&bench.text("list", &json!({}))).unwrap();
        let of = |id: &str| listed["app"]["things"].as_array().unwrap().iter().find(|thing| thing["id"] == id).unwrap().clone();
        assert_eq!(of("scarf"), json!({ "id": "scarf", "looks": ["usual"], "changeable": true, "changed": true }));
        assert_eq!((of("crown"), of("popcorn")), (json!({ "id": "crown", "looks": ["usual"], "locked": true }), json!({ "id": "popcorn", "looks": [] })));
        assert_eq!(listed["own"]["things"], json!([]));
        assert!(matches!(bench.ask("preview", &json!({ "id": "scarf" })), Answer::Picture(_)));
        assert!(bench.cat.1.borrow()[0].thing.is_some());
        bench.text("try_on", &json!({ "id": "bow" }));
        assert!(bench.failure("try_on", &json!({ "id": "crown" })).contains("locked"));
        assert!(bench.failure("save_thing", &json!({ "id": "crown", "thing": lamp() })).contains("locked"));
        assert!(bench.text("delete", &json!({ "id": "scarf" })).contains("as it came again"));
    }

    #[test]
    fn a_thing_gets_triggers_that_nothing_else_has() {
        let bench = Bench::new();
        let two = "trigger('Night', function() return system.clock.hour > 21 end) trigger('Now', function() thing:look('off') cat.thing('scarf'):look(nil) return true end)";
        assert!(bench.failure("save_trigger", &json!({ "script": two })).contains("only once"));
        assert!(bench.failure("save_trigger", &json!({ "thing": "my-lamp", "script": two })).contains("no such thing"));
        bench.text("save_thing", &json!({ "thing": lamp() }));
        let said = bench.text("save_trigger", &json!({ "thing": "my-lamp", "script": two }));
        assert!(said.contains("Night, Now") && said.matches("Note").count() == 1, "{said}");
        let listed: Value = serde_json::from_str(&bench.text("list", &json!({}))).unwrap();
        assert_eq!((&listed["own"]["things"][0]["private_triggers"], &listed["own"]["triggers"]), (&json!(true), &json!([])));
        assert_eq!(bench.text("read", &json!({ "id": "my-lamp", "kind": "private" })), two);
        assert!(bench.text("read", &json!({ "id": "my-lamp" })).starts_with("=== thing ==="));
        bench.text("save_trigger", &json!({ "thing": "my-lamp", "script": "" }));
        assert!(bench.failure("delete", &json!({ "id": "my-lamp", "kind": "private" })).contains("no private"));
        bench.text("save_trigger", &json!({ "thing": "bow", "script": "thing:look('usual')" }));
        bench.text("delete", &json!({ "id": "bow", "kind": "private" }));
        assert!(bench.privates.list().is_empty());
        assert!(bench.failure("save_trigger", &json!({ "id": "my-a", "thing": "bow", "script": two })).contains("together"));
        assert!(bench.failure("save_trigger", &json!({ "thing": "headphones", "script": two })).contains("changeable"));
    }

    #[test]
    fn a_script_is_run_on_a_computer_that_does_not_exist() {
        let bench = Bench::new();
        bench.text("save_thing", &json!({ "thing": lamp() }));
        // The last one of the guide.
        let script = &GUIDE[GUIDE.find("local lamp").unwrap()..];
        assert!(!bench.text("save_trigger", &json!({ "script": script })).contains("Note"));
        assert!(bench.failure("delete", &json!({ "id": "my-lamp" })).contains("kind"));
        bench.text("delete", &json!({ "id": "my-lamp", "kind": "trigger" }));
        assert_eq!((bench.things.list().len(), bench.triggers.list().len()), (1, 0));
        let vain = "local a, b = cat.thing('my-lamp'), cat.thing('my-no')\ntrigger('In vain', function() a:look('green') a:play('goes-out') a:fill(1) b:look(nil) return true end)";
        let said = bench.text("save_trigger", &json!({ "script": vain }));
        assert_eq!(said.matches("Note").count(), 4, "{said}");
        assert!(said.starts_with("Saved as \"my-in-vain\""), "{said}");
    }

    #[test]
    fn pictures_are_asked_for_side_by_side() {
        let bench = Bench::new();
        let shots = |args: Value| {
            assert!(matches!(bench.ask("preview", &args), Answer::Picture(_)), "{args}: {:?}", bench.ask("preview", &args));
            bench.cat.1.borrow().clone()
        };
        assert_eq!(shots(json!({ "thing": lamp(), "poses": ["sits", "lies"], "cats": ["black", "white", "ginger"] })).len(), 6);
        let went = shots(json!({ "thing": lamp(), "move": "goes-out" }));
        assert_eq!(went.iter().map(|shot| shot.frame).collect::<Vec<_>>(), [0, 1]);
        assert_eq!(shots(json!({ "id": "bow-tie", "look": "blue" }))[0].wear.as_deref(), Some("bow-tie-blue"));
        assert!(shots(json!({}))[1].light);
        for args in [
            json!({ "id": "bow-tie", "look": "no" }),
            json!({ "thing": lamp(), "look": "no" }),
            json!({ "poses": ["dances"] }),
            json!({ "id": "my-no" }),
            json!({ "id": "crown", "frames": true }),
        ] {
            bench.failure("preview", &args);
        }
    }
}
