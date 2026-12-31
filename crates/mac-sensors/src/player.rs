//! Whether what plays is paused, from the same place as the Control Centre: `player.js`. It is no public way, so whatever
//! goes wrong there only means that nobody knows.
use std::io::{BufRead, BufReader, Write};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::mpsc::{Receiver, channel};
use std::sync::{Mutex, PoisonError};
use std::thread;
use std::time::Duration;

use cat_core::Player;

/// The first answer takes a fifth of a second, the others a few milliseconds.
const PATIENCE: Duration = Duration::from_secs(2);
/// After so many failures in a row it is left alone until the app starts again.
const TRIES: u32 = 3;
/// It never gives memory back while it runs, so now and then it is started anew.
const QUESTIONS: u32 = 1800;

struct Helper {
    child: Child,
    questions: ChildStdin,
    answers: Receiver<String>,
    asked: u32,
}

impl Helper {
    fn start() -> Option<Helper> {
        let mut child = Command::new("/usr/bin/osascript")
            .args(["-l", "JavaScript", "-e", include_str!("player.js")])
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .ok()?;
        let (questions, lines) = (child.stdin.take()?, BufReader::new(child.stdout.take()?).lines());
        let (tell, answers) = channel();
        thread::spawn(move || lines.map_while(Result::ok).take_while(|line| tell.send(line.clone()).is_ok()).for_each(drop));
        Some(Helper { child, questions, answers, asked: 0 })
    }

    fn ask(&mut self) -> Option<String> {
        self.asked += 1;
        self.questions.write_all(b"\n").ok()?;
        self.answers.recv_timeout(PATIENCE).ok()
    }
}

impl Drop for Helper {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

struct Asking {
    helper: Option<Helper>,
    failed: u32,
}
static ASKING: Mutex<Asking> = Mutex::new(Asking { helper: None, failed: 0 });

fn parse(line: &str) -> Option<Player> {
    let mut parts = line.split('\t');
    let (playing, pid, app, owner) = (parts.next()? == "1", parts.next()?.parse().ok()?, parts.next()?, parts.next()?);
    Some(Player { app: app.to_owned(), owner: (!owner.is_empty()).then(|| owner.to_owned()), pid, playing })
}

pub fn ask() -> Option<Player> {
    let mut asking = ASKING.lock().unwrap_or_else(PoisonError::into_inner);
    if asking.failed >= TRIES {
        return None;
    }
    if asking.helper.as_ref().is_none_or(|helper| helper.asked >= QUESTIONS) {
        asking.helper = Helper::start();
    }
    let answer = asking.helper.as_mut().and_then(Helper::ask);
    if answer.is_none() {
        asking.helper = None;
        asking.failed += 1;
    } else {
        asking.failed = 0;
    }
    parse(&answer?)
}

/// Not after it has been given up.
pub fn tells() -> bool {
    ASKING.lock().unwrap_or_else(PoisonError::into_inner).failed < TRIES
}

pub fn forget() {
    ASKING.lock().unwrap_or_else(PoisonError::into_inner).helper = None;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_answer_is_read() {
        let safari = Player { app: "com.apple.WebKit.GPU".to_owned(), owner: Some("com.apple.Safari".to_owned()), pid: 42, playing: true };
        assert_eq!(parse("1\t42\tcom.apple.WebKit.GPU\tcom.apple.Safari"), Some(safari));
        assert_eq!(parse("0\t42\tcom.apple.Music\t"), Some(Player { app: "com.apple.Music".to_owned(), owner: None, pid: 42, playing: false }));
        assert_eq!([parse("-"), parse(""), parse("1\tx\ta\tb")], [None, None, None]);
    }

    // Whatever plays now: there is an answer, and one after a rest too.
    #[test]
    fn the_system_answers() {
        for _ in 0..2 {
            let mut helper = Helper::start().unwrap();
            for _ in 0..3 {
                let line = helper.ask().unwrap();
                assert!(line == "-" || parse(&line).is_some());
            }
        }
    }
}
