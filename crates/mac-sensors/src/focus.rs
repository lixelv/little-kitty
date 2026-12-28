//! Is a Focus on, "Do Not Disturb" or another? macOS tells only its own programs, but its log says it to an administrator:
//! `log stream` is listened to for as long as somebody asks. Which Focus it is goes no further than this file.
use std::io::{BufRead, BufReader};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::{Mutex, PoisonError};
use std::thread;
use std::time::{Duration, Instant};

const LINES: &str = r#"subsystem == "com.apple.donotdisturb" AND eventMessage CONTAINS "active mode update""#;
/// The log outlives whoever started it, until its next line. So a shell waits beside it for our end of the pipe to close.
const LISTEN: &str = r#"/usr/bin/log stream --style compact --predicate "$1" </dev/null 2>/dev/null & exec >&-; read _; kill $!"#;
/// It has ended by itself: it is started again after a while, but not for ever. Who is no administrator never hears it.
const AGAIN: Duration = Duration::from_secs(5);
const TRIES: u32 = 3;
/// Having lived for so long, it was well.
const WELL: Duration = Duration::from_secs(60);
/// So far back it is looked for how things were before.
const BEFORE: &str = "12h";

/// What a line of the log says, if it is about that.
pub(crate) fn focus_in(line: &str) -> Option<bool> {
    let (_, rest) = line.split_once("activeModeIdentifier=")?;
    let id = rest.split([',', ' ']).next()?;
    (!id.is_empty()).then_some(id != "(null)")
}

struct Listener {
    shell: Child,
    /// Closed, it ends the shell and the log.
    _ours: Option<ChildStdin>,
    since: Instant,
}

impl Listener {
    fn start(run: u64) -> Option<Listener> {
        let mut shell = Command::new("/bin/sh").args(["-c", LISTEN, "sh", LINES]).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null()).spawn().ok()?;
        let (ours, lines) = (shell.stdin.take(), BufReader::new(shell.stdout.take()?).lines());
        thread::spawn(move || {
            for on in lines.map_while(Result::ok).filter_map(|line| focus_in(&line)) {
                let mut asked = lock();
                if asked.run != run {
                    return;
                }
                asked.on = Some(on);
            }
            let mut asked = lock();
            if asked.run == run {
                asked.ended = true;
            }
        });
        Some(Listener { shell, _ours: ours, since: Instant::now() })
    }
}

impl Drop for Listener {
    fn drop(&mut self) {
        drop(self._ours.take());
        let _ = self.shell.wait();
    }
}

struct Asked {
    listener: Option<Listener>,
    /// Which of them it is: a line from an old one does not count.
    run: u64,
    ended: bool,
    failed: u32,
    /// Not before this.
    again: Option<Instant>,
    /// None until the log has said it.
    on: Option<bool>,
    looked: bool,
}
static ASKED: Mutex<Asked> = Mutex::new(Asked { listener: None, run: 0, ended: false, failed: 0, again: None, on: None, looked: false });

fn lock() -> std::sync::MutexGuard<'static, Asked> {
    ASKED.lock().unwrap_or_else(PoisonError::into_inner)
}

/// How things were before we came. It takes seconds of work, so it is done once, and after everybody else.
fn look_back() {
    thread::spawn(|| {
        let shown = Command::new("/usr/bin/nice")
            .args(["-n", "15", "/usr/bin/log", "show", "--last", BEFORE, "--style", "compact", "--predicate", LINES])
            .stdin(Stdio::null())
            .stderr(Stdio::null())
            .output();
        let was = shown.ok().and_then(|out| String::from_utf8_lossy(&out.stdout).lines().rev().find_map(focus_in));
        let mut asked = lock();
        // What has been heard meanwhile is newer.
        asked.on = asked.on.or(was);
    });
}

/// Asked once a second.
pub fn is_on() -> bool {
    let mut asked = lock();
    if asked.ended {
        asked.ended = false;
        let well = asked.listener.take().is_some_and(|listener| listener.since.elapsed() >= WELL);
        asked.failed = if well { 1 } else { asked.failed + 1 };
        asked.again = Some(Instant::now() + AGAIN);
        // Nobody knows what it would have said.
        asked.on = None;
    }
    if asked.listener.is_none() && asked.failed < TRIES && asked.again.is_none_or(|at| Instant::now() >= at) {
        asked.run += 1;
        let run = asked.run;
        asked.listener = Listener::start(run);
        if asked.listener.is_none() {
            asked.failed = TRIES;
        } else if !asked.looked {
            asked.looked = true;
            look_back();
        }
    }
    asked.on.unwrap_or(false)
}

/// Nothing is worn for it any more.
pub fn forget() {
    let mut asked = lock();
    if asked.run > 0 {
        *asked = Asked { listener: None, run: asked.run + 1, ended: false, failed: 0, again: None, on: None, looked: false };
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_line_says_whether_it_is_on() {
        let line = |id: &str| {
            format!(
                "2026-12-27 07:00:21.858 Df donotdisturbd[1:2] [com.apple.donotdisturb:ServiceProvider] Delivering active mode update: pid=1, activeModeIdentifier={id}, connection=<x>"
            )
        };
        assert_eq!(focus_in(&line("(null)")), Some(false));
        assert_eq!(focus_in(&line("com.apple.focus.work")), Some(true));
        assert_eq!(focus_in(&line("com.apple.donotdisturb.mode.default")), Some(true));
        for other in ["", "Filtering the log data using \"subsystem == ...\"", "Timestamp               Ty Process[PID:TID]", "activeModeIdentifier="] {
            assert_eq!(focus_in(other), None);
        }
    }

    // The shell must take the log with it.
    #[test]
    fn nothing_is_left_running() {
        let listener = Listener::start(u64::MAX).unwrap();
        let shell = listener.shell.id().to_string();
        let children = || String::from_utf8(Command::new("/usr/bin/pgrep").args(["-P", &shell]).output().unwrap().stdout).unwrap();
        let mut log = String::new();
        for _ in 0..50 {
            log = children().trim().to_owned();
            if !log.is_empty() {
                break;
            }
            thread::sleep(Duration::from_millis(20));
        }
        assert!(!log.is_empty());
        drop(listener);
        thread::sleep(Duration::from_millis(200));
        assert!(!Command::new("/bin/kill").args(["-0", &log]).stderr(Stdio::null()).status().unwrap().success());
    }
}
