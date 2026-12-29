//! What Claude Code can do with the cat: the protocol and the tools. Nothing here knows of keys, the clipboard, or how things are
//! on this computer, so no answer can tell of them. The tools and their texts are in English.
use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::kitty::name_of;
use crate::texts::en;
use crate::{Apps, Battery, Can, Clock, DEFAULTS, Facts, Order, OwnFiles, OwnId, OwnThing, RunningApp, Script, app_things, say};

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
    /// It goes with its lines in the lists, and can be brought back.
    fn delete_thing(&self, id: &OwnId) -> Result<(), String>;
    /// A PNG in base64.
    fn shoot(&self, shots: Vec<Shot>) -> Result<String, String>;
    fn try_on(&self, id: &OwnId, look: Option<&str>) -> Result<(), String>;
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
        tool("read", "The file of one of the user's own things, or the script of any trigger.", true, &["id"], json!({ "id": id("An id from `list`.") })),
        tool(
            "save_thing",
            "Checks a thing and keeps it. With the id of one of the user's own it replaces that one; the version before can be brought back in the settings. A new one is not worn until the user picks a trigger for it.",
            false,
            &["thing"],
            json!({ "id": id("Which one to replace. Leave it out for a new one."), "thing": thing }),
        ),
        tool(
            "save_trigger",
            "Checks a Lua trigger against made-up facts and keeps it. With the id of one of the user's own it replaces that one.",
            false,
            &["script"],
            json!({ "id": id("Which one to replace. Leave it out for a new one."), "script": { "type": "string" } }),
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
            "Puts one of the user's own things on the live cat for 30 seconds.",
            false,
            &["id"],
            json!({ "id": id("An id that begins with \"my-\"."), "look": { "type": "string" } }),
        ),
        tool(
            "delete",
            "Deletes one of the user's own things or triggers. The user can bring it back in the settings.",
            false,
            &["id"],
            json!({ "id": id("An id that begins with \"my-\".") }),
        ),
    ]
}

/// Runs a tool.
pub fn call(name: &str, args: &Value, things: &OwnFiles, triggers: &OwnFiles, cat: &dyn Cat) -> Answer {
    let desk = Desk { args, things, triggers, cat };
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
    things: &'a OwnFiles,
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

    /// Never one of the app's, and never a path.
    fn own(&self) -> Result<Option<OwnId>, String> {
        self.text("id")?.map(|id| OwnId::try_from(id.to_owned()).map_err(|_| format!("\"{id}\" is not one of the user's own: their ids begin with \"my-\""))).transpose()
    }

    fn there(files: &OwnFiles, id: &OwnId) -> bool {
        files.list().iter().any(|(other, _)| other == id)
    }

    fn own_things(&self) -> impl Iterator<Item = (OwnId, Result<OwnThing, String>)> {
        self.things.list().into_iter().map(|(id, _)| {
            let thing = self.things.read(&id).and_then(|text| OwnThing::parse(&text));
            (id, thing)
        })
    }

    fn list(&self) -> String {
        let looks = |can: &Can| json!(can.looks);
        let things: Vec<Value> = self
            .own_things()
            .map(|(id, thing)| match thing {
                Ok(thing) => json!({
                    "id": id, "name": thing.name, "parts": thing.parts,
                    "looks": thing.looks.iter().map(|look| &look.id).collect::<Vec<_>>(), "moves": thing.moves.iter().map(|step| &step.id).collect::<Vec<_>>(),
                }),
                Err(error) => json!({ "id": id, "error": error }),
            })
            .collect();
        let triggers: Vec<Value> = self.triggers.list().iter().map(|(id, _)| json!({ "id": id, "name": self.triggers.read(id).ok().and_then(|text| name_of(&text)) })).collect();
        let listed = json!({
            "own": { "things": things, "triggers": triggers },
            "app": {
                "things": app_things().iter().map(|(id, can)| json!({ "id": id, "looks": looks(can) })).collect::<Vec<_>>(),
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
        if app_things().contains_key(id) {
            return Err(format!("\"{id}\" is part of the app and has no file. `preview` shows it."));
        }
        let id = self.own()?.ok_or("`id` is missing")?;
        let found: Vec<String> = [self.things, self.triggers].iter().filter(|files| Self::there(files, &id)).map(|files| files.read(&id)).collect::<Result<_, _>>()?;
        if found.is_empty() { Err(format!("There is no \"{id}\"")) } else { Ok(Answer::Text(found.join("\n"))) }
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
        let id = self.own()?;
        if let Some(id) = &id {
            self.things.keep(id)?;
        }
        let new = id.as_ref().is_none_or(|id| !Self::there(self.things, id));
        let id = self.things.write(id, &thing.name, &thing.to_text())?;
        self.cat.see_things();
        let next = if new { format!(" It is not worn until the user picks a trigger for it in {}.", say!(WHEN_PAGE)) } else { String::new() };
        Ok(Answer::Text(format!("Saved as \"{id}\".{next}")))
    }

    fn save_trigger(&self) -> Result<Answer, String> {
        let script = self.text("script")?.ok_or("`script` is missing")?;
        let mut can = app_things();
        can.extend(self.own_things().filter_map(|(id, thing)| Some((id.to_string(), thing.ok()?.can()))));
        let (name, notes) = rehearse(script, &can)?;
        let id = self.own()?;
        if let Some(id) = &id {
            self.triggers.keep(id)?;
        }
        let id = self.triggers.write(id, &name, script)?;
        self.cat.see_triggers();
        let notes: String = notes.iter().map(|note| format!("\nNote: {note}")).collect();
        Ok(Answer::Text(format!("Saved as \"{id}\". The user can pick it for a thing in {}.{notes}", say!(WHEN_PAGE))))
    }

    fn preview(&self) -> Result<Answer, String> {
        let given = self.given()?;
        let id = self.text("id")?;
        let (thing, wear) = match (given, id) {
            (Some(thing), _) => (Some(thing), None),
            (None, Some(id)) if app_things().contains_key(id) => (None, Some(id.to_owned())),
            (None, Some(_)) => {
                let id = self.own()?.ok_or("`id` is missing")?;
                (Some(OwnThing::parse(&self.things.read(&id)?)?), None)
            }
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
            return Err("`look`, `move` and `frames` are for the user's own things".to_owned());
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
        let id = self.own()?.ok_or("`id` is missing")?;
        let thing = OwnThing::parse(&self.things.read(&id)?)?;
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
        let id = self.own()?.ok_or("`id` is missing")?;
        let kind = self.text("kind")?;
        match (Self::there(self.things, &id) && kind != Some("trigger"), Self::there(self.triggers, &id) && kind != Some("thing")) {
            (false, false) => return Err(format!("There is no \"{id}\"")),
            (true, true) => return Err(format!("There are both a thing and a trigger \"{id}\": say which with `kind`")),
            (true, false) => self.cat.delete_thing(&id)?,
            (false, true) => {
                self.triggers.delete(&id)?;
                self.cat.see_triggers();
            }
        }
        Ok(Answer::Text(format!("Deleted \"{id}\". The user can bring it back in the settings.")))
    }
}

/// Runs a script on a computer that does not exist: its name, and what it orders in vain.
fn rehearse(text: &str, can: &BTreeMap<String, Can>) -> Result<(String, Vec<String>), String> {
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
    let mut script = Script::load(text, &calm, &clock(0))?;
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
            (Some(can), Order::Look { look: Some(look), .. }) if !can.looks.contains(look) => format!("\"{id}\" has no look \"{look}\""),
            (Some(can), Order::Play { play, .. }) if !can.plays.contains(play) => format!("\"{id}\" has no move \"{play}\" that can be played by itself"),
            (Some(can), Order::Fill { .. }) if !can.fills => format!("\"{id}\" has no look that fills up"),
            _ => continue,
        };
        if !notes.contains(&note) {
            notes.push(note);
        }
    }
    Ok((script.name().to_owned(), notes))
}

#[cfg(test)]
mod tests {
    use std::cell::RefCell;

    use super::*;
    use crate::own_files::tests::Home;
    use crate::{own_things, own_triggers};

    #[derive(Default)]
    struct Told(RefCell<Vec<String>>, RefCell<Vec<Shot>>);
    impl Cat for Told {
        fn see_things(&self) {
            self.0.borrow_mut().push("things".to_owned());
        }
        fn see_triggers(&self) {
            self.0.borrow_mut().push("triggers".to_owned());
        }
        fn delete_thing(&self, id: &OwnId) -> Result<(), String> {
            self.0.borrow_mut().push(format!("delete {id}"));
            Ok(())
        }
        fn shoot(&self, shots: Vec<Shot>) -> Result<String, String> {
            *self.1.borrow_mut() = shots;
            Ok("cGljdHVyZQ==".to_owned())
        }
        fn try_on(&self, id: &OwnId, look: Option<&str>) -> Result<(), String> {
            self.0.borrow_mut().push(format!("try {id} {look:?}"));
            Ok(())
        }
    }

    struct Bench {
        _home: Home,
        things: OwnFiles,
        triggers: OwnFiles,
        cat: Told,
    }
    impl Bench {
        fn new() -> Bench {
            let home = Home::new();
            Bench { things: own_things(home.0.join("things")), triggers: own_triggers(home.0.join("triggers")), cat: Told::default(), _home: home }
        }
        fn ask(&self, name: &str, args: &Value) -> Answer {
            call(name, args, &self.things, &self.triggers, &self.cat)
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
        for id in ["crown", "offline", "../config", "my-../../config", "/etc/passwd", "my-", "none"] {
            assert!(bench.failure("save_thing", &json!({ "id": id, "thing": lamp() })).contains("my-"), "{id}");
            assert!(bench.failure("save_trigger", &json!({ "id": id, "script": DEFAULTS[0].1 })).contains("my-"), "{id}");
            assert!(bench.failure("delete", &json!({ "id": id })).contains("my-"), "{id}");
            assert!(bench.failure("try_on", &json!({ "id": id })).contains("my-"), "{id}");
        }
        for id in ["../config", "my-nothing", "crown"] {
            bench.failure("read", &json!({ "id": id }));
        }
        assert!(bench.text("read", &json!({ "id": "offline" })).contains("network.lost"));
        assert!(bench.things.list().is_empty() && bench.triggers.list().is_empty());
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
