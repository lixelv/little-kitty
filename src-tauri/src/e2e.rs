//! Only in a build for the tests, with the feature `e2e`: they show the pages in a WebKit of their own, and whatever those ask is answered by
//! this app. It is told by a socket, one line of JSON at a time. Keys are never passed on.
use std::io::{BufRead, BufReader, Write};
use std::os::unix::net::{UnixListener, UnixStream};
use std::sync::{Mutex, OnceLock};
use std::thread;

use serde::Deserialize;
use serde_json::{Value, json};
use tauri::{AppHandle, Listener, Manager, Url};

use crate::{panel, state::lock, tray};

static TESTS: OnceLock<Mutex<UnixStream>> = OnceLock::new();
/// What the pages listen to, but for the keys.
const EVENTS: [&str; 7] = ["state", "kitty", "look", "palette", "trial", "trial-over", "given"];

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
enum Ask {
    /// A command, as a page would call it.
    Invoke { id: u32, cmd: String, args: Value },
    /// A line of the menu.
    Menu(String),
    /// A file or a link.
    Open(Url),
    /// The window of the settings is closed.
    Closed,
}

fn say(line: &Value) {
    if let Some(tests) = TESTS.get() {
        let _ = writeln!(lock(tests), "{line}");
    }
}

#[tauri::command]
pub fn e2e_answer(id: u32, ok: bool, value: Value) {
    say(&json!({ "id": id, "ok": ok, "value": value }));
}

pub fn listen(app: &AppHandle) {
    let path = std::env::var("KITTY_E2E").expect("KITTY_E2E is the socket of the tests");
    let listener = UnixListener::bind(path).expect("no socket for the tests");
    for name in EVENTS {
        app.listen_any(name, move |event| say(&json!({ "event": name, "payload": serde_json::from_str::<Value>(event.payload()).unwrap_or_default() })));
    }
    let app = app.clone();
    thread::spawn(move || {
        let (stream, _) = listener.accept().expect("the tests did not come");
        let _ = TESTS.set(Mutex::new(stream.try_clone().expect("no way back")));
        for line in BufReader::new(stream).lines().map_while(Result::ok) {
            let ask = serde_json::from_str(&line).expect("the tests say something else");
            let app = app.clone();
            let _ = app.clone().run_on_main_thread(move || answer(&app, ask));
        }
        // The tests are over, whatever became of them.
        app.exit(0);
    });
}

fn answer(app: &AppHandle, ask: Ask) {
    match ask {
        Ask::Invoke { id, cmd, args } => {
            // Bytes come as a list.
            let args = if args.is_array() { format!("new Uint8Array({args})") } else { args.to_string() };
            let js = format!(
                "(() => {{ const {{ invoke }} = window.__TAURI_INTERNALS__; const say = (ok) => (value) => invoke('e2e_answer', {{ id: {id}, ok, value: value ?? null }}); invoke({}, {args}).then(say(true), say(false)) }})()",
                json!(cmd)
            );
            app.get_webview_window(panel::LABEL).expect("no cat").eval(js).expect("the cat does not answer");
        }
        Ask::Menu(id) => tray::pick(app, &id),
        Ask::Open(url) => crate::opened(app, &[url]),
        Ask::Closed => crate::commands::settings_closed(app),
    }
}
