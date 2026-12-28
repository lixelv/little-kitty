//! A named pipe that only this user can open, for `LittleKitty.exe mcp`.
use std::fs::{File, OpenOptions};
use std::io;
use std::os::windows::io::FromRawHandle;
use std::thread;
use std::time::Duration;

use windows::Win32::Foundation::{CloseHandle, ERROR_PIPE_BUSY, ERROR_PIPE_CONNECTED, HANDLE, HLOCAL, LocalFree};
use windows::Win32::Security::Authorization::{ConvertStringSecurityDescriptorToSecurityDescriptorW, SDDL_REVISION_1};
use windows::Win32::Security::{PSECURITY_DESCRIPTOR, SECURITY_ATTRIBUTES};
use windows::Win32::Storage::FileSystem::{FILE_FLAG_FIRST_PIPE_INSTANCE, PIPE_ACCESS_DUPLEX};
use windows::Win32::System::Pipes::{ConnectNamedPipe, CreateNamedPipeW, PIPE_READMODE_BYTE, PIPE_REJECT_REMOTE_CLIENTS, PIPE_TYPE_BYTE, PIPE_UNLIMITED_INSTANCES, PIPE_WAIT};
use windows::core::{HSTRING, w};

pub type Stream = File;

/// Each user has their own.
fn name() -> String {
    format!(r"\\.\pipe\com.lixelv.desktop-cat.{}", std::env::var("USERNAME").unwrap_or_default().to_lowercase())
}

/// The next one that somebody can connect to.
pub struct Listener(Option<HANDLE>);

// SAFETY: a handle of a pipe belongs to no thread.
unsafe impl Send for Listener {}

impl Listener {
    pub fn open() -> io::Result<Listener> {
        // The first one: nobody else may answer by this name.
        make(true).map(|pipe| Listener(Some(pipe)))
    }

    pub fn accept(&mut self) -> io::Result<Stream> {
        let pipe = match self.0.take() {
            Some(pipe) => pipe,
            None => make(false)?,
        };
        // SAFETY: the pipe is ours, and nothing about it overlaps.
        if let Err(error) = unsafe { ConnectNamedPipe(pipe, None) }
            && error.code() != ERROR_PIPE_CONNECTED.to_hresult()
        {
            close(pipe);
            return Err(io::Error::other(error));
        }
        // Before this one goes: with none left the name would be free.
        self.0 = make(false).ok();
        // SAFETY: from here on the file owns it.
        Ok(unsafe { File::from_raw_handle(pipe.0) })
    }

    pub fn close(self) {}
}

impl Drop for Listener {
    fn drop(&mut self) {
        if let Some(pipe) = self.0.take() {
            close(pipe);
        }
    }
}

fn close(pipe: HANDLE) {
    // SAFETY: nobody uses it any more.
    let _ = unsafe { CloseHandle(pipe) };
}

fn make(first: bool) -> io::Result<HANDLE> {
    let mut about = PSECURITY_DESCRIPTOR::default();
    // Its owner, and nobody else.
    // SAFETY: the text is a constant; what comes back is freed below.
    unsafe { ConvertStringSecurityDescriptorToSecurityDescriptorW(w!("D:P(A;;GA;;;OW)"), SDDL_REVISION_1, &raw mut about, None) }?;
    let security = SECURITY_ATTRIBUTES { nLength: size_of::<SECURITY_ATTRIBUTES>() as u32, lpSecurityDescriptor: about.0, bInheritHandle: false.into() };
    let open = if first { PIPE_ACCESS_DUPLEX | FILE_FLAG_FIRST_PIPE_INSTANCE } else { PIPE_ACCESS_DUPLEX };
    let mode = PIPE_TYPE_BYTE | PIPE_READMODE_BYTE | PIPE_WAIT | PIPE_REJECT_REMOTE_CLIENTS;
    // SAFETY: the name and the attributes live until it returns.
    let pipe = unsafe { CreateNamedPipeW(&HSTRING::from(name()), open, mode, PIPE_UNLIMITED_INSTANCES, 64 * 1024, 64 * 1024, 0, Some(&raw const security)) };
    // Asked before anything else can change it.
    let error = io::Error::last_os_error();
    // SAFETY: it was given for us to free.
    unsafe { LocalFree(Some(HLOCAL(about.0))) };
    if pipe.is_invalid() { Err(error) } else { Ok(pipe) }
}

pub fn connect() -> io::Result<Stream> {
    let mut tries = 20;
    loop {
        match OpenOptions::new().read(true).write(true).open(name()) {
            // The next one is on its way.
            Err(error) if error.raw_os_error() == Some(ERROR_PIPE_BUSY.0 as i32) && tries > 0 => {
                tries -= 1;
                thread::sleep(Duration::from_millis(50));
            }
            done => return done,
        }
    }
}
