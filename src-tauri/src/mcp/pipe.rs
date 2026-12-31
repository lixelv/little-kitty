//! Between `LittleKitty mcp` and the running app: a socket in the app's folder that only this user can open. On Windows it is a
//! named pipe, see win-sensors.
use std::io;
use std::os::unix::fs::PermissionsExt;
use std::os::unix::net::{UnixListener, UnixStream};
use std::path::PathBuf;

/// The same folder that Tauri gives the app: this side has no app to ask.
fn place() -> PathBuf {
    let home = std::env::var_os("HOME").map(PathBuf::from).unwrap_or_default();
    home.join("Library/Application Support").join(crate::ID).join("mcp.sock")
}

pub type Stream = UnixStream;
pub struct Listener(UnixListener);

impl Listener {
    pub fn open() -> io::Result<Listener> {
        // One that was left behind.
        let _ = std::fs::remove_file(place());
        let listener = UnixListener::bind(place())?;
        std::fs::set_permissions(place(), std::fs::Permissions::from_mode(0o600))?;
        Ok(Listener(listener))
    }

    pub fn accept(&mut self) -> io::Result<Stream> {
        self.0.accept().map(|(stream, _)| stream)
    }

    pub fn close(self) {
        let _ = std::fs::remove_file(place());
    }
}

pub fn connect() -> io::Result<Stream> {
    UnixStream::connect(place())
}
