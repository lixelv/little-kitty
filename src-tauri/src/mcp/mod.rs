//! Claude Code draws things and writes triggers through this. `LittleKitty mcp` speaks MCP over stdin and stdout, and passes
//! each call to the app that is running; the app listens only while the user has allowed it.
use std::io::{self, BufRead, BufReader, Read, Write};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Mutex, mpsc};
use std::thread;
use std::time::Duration;

use cat_core::DrawnId;
use cat_core::mcp::{Answer, Cat, Shot, answer, call};
use serde_json::{Value, json};
use tauri::{AppHandle, Emitter, Manager};

use crate::panel;
use crate::state::{self, Core, lock};

#[cfg(unix)]
mod pipe;
#[cfg(windows)]
use win_sensors::pipe;

/// As in tauri.conf.json.
#[cfg(unix)]
const ID: &str = "com.lixelv.desktop-cat";
/// A question is a line: a thing is the longest there is in one.
const LONGEST: u64 = 1024 * 1024;
const UNREACHABLE: &str =
    "LittleKitty does not answer. Ask the user to start it and to let Claude Code in: that is in its settings, on the page “Advanced”, in the language of the app.";
/// The cat's page draws a picture in a moment, if it is there.
const DRAWN: Duration = Duration::from_secs(10);

/// `LittleKitty mcp`.
pub fn run() {
    let mut out = io::stdout().lock();
    for line in io::stdin().lock().lines() {
        let Ok(line) = line else { return };
        if line.trim().is_empty() {
            continue;
        }
        if let Some(answer) = answer(&line, env!("CARGO_PKG_VERSION"), |name, args| pass(name, args).unwrap_or_else(|_| Answer::Failed(UNREACHABLE.to_owned())))
            && writeln!(out, "{answer}").and_then(|()| out.flush()).is_err()
        {
            return;
        }
    }
}

/// One question, one answer.
fn pass(name: &str, args: &Value) -> io::Result<Answer> {
    let mut app = pipe::connect()?;
    writeln!(app, "{}", json!([name, args]))?;
    app.flush()?;
    let mut line = String::new();
    BufReader::new(app).read_line(&mut line)?;
    serde_json::from_str(&line).map_err(io::Error::other)
}

/// Goes up with every switch: a listener of an older time closes.
static TIME: AtomicU64 = AtomicU64::new(0);

/// The user has allowed it, or not any more.
pub fn set(app: &AppHandle, on: bool) {
    let time = TIME.fetch_add(1, Ordering::SeqCst) + 1;
    // Whoever waits for a call looks at the time again.
    let _ = pipe::connect();
    if !on {
        return;
    }
    let app = app.clone();
    thread::spawn(move || {
        static ONE: Mutex<()> = Mutex::new(());
        // The one before has closed.
        let _one = lock(&ONE);
        let Ok(mut listener) = pipe::Listener::open() else { return };
        while TIME.load(Ordering::SeqCst) == time {
            let Ok(stream) = listener.accept() else {
                thread::sleep(Duration::from_secs(1));
                continue;
            };
            if TIME.load(Ordering::SeqCst) != time {
                break;
            }
            let app = app.clone();
            thread::spawn(move || {
                let _ = hear(&app, stream);
            });
        }
        listener.close();
    });
}

fn hear(app: &AppHandle, mut stream: pipe::Stream) -> io::Result<()> {
    let mut line = String::new();
    BufReader::new((&mut stream).take(LONGEST)).read_line(&mut line)?;
    if line.is_empty() {
        return Ok(());
    }
    let (name, args): (String, Value) = serde_json::from_str(&line)?;
    let core = app.state::<Core>();
    let things = lock(&core.things).files.clone();
    let answer = call(&name, &args, &things, &core.privates, &core.triggers, &Live(app));
    writeln!(stream, "{}", serde_json::to_string(&answer)?)?;
    stream.flush()
}

/// Whoever waits for the picture.
static WAITS: Mutex<Option<mpsc::Sender<String>>> = Mutex::new(None);

/// The page has drawn it; an empty one is a failure.
pub fn drawn(png: String) {
    if let Some(waits) = lock(&WAITS).take() {
        let _ = waits.send(png);
    }
}

/// The cat wears it for a while, whatever it had on. The settings do it, too, and need no pipe for that.
pub fn try_on(app: &AppHandle, id: &DrawnId, look: Option<&str>) -> Result<(), String> {
    app.emit_to(panel::LABEL, "trial", json!({ "id": id, "look": look })).map_err(|error| error.to_string())
}

struct Live<'a>(&'a AppHandle);

impl Cat for Live<'_> {
    fn see_things(&self) {
        state::see_things(self.0);
    }

    fn see_triggers(&self) {
        state::ask(&self.0.state::<Core>());
    }

    fn delete_thing(&self, id: &DrawnId) -> Result<(), String> {
        state::delete_thing(self.0, id, None)
    }

    fn is_open(&self, prize: &str) -> bool {
        self.0.state::<Core>().is_open(prize)
    }

    fn shoot(&self, shots: Vec<Shot>) -> Result<String, String> {
        // One at a time: the page does not say whose picture it is.
        static ONE: Mutex<()> = Mutex::new(());
        let _one = lock(&ONE);
        let (tell, hear) = mpsc::channel();
        *lock(&WAITS) = Some(tell);
        let _ = self.0.emit_to(panel::LABEL, "shoot", json!({ "shots": shots }));
        hear.recv_timeout(DRAWN).ok().filter(|png| !png.is_empty()).ok_or_else(|| "The cat could not be drawn.".to_owned())
    }

    fn try_on(&self, id: &DrawnId, look: Option<&str>) -> Result<(), String> {
        try_on(self.0, id, look)
    }
}
