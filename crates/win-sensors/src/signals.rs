//! What happens around the cat. Windows tells of none of it in one place, so it is asked, on a thread of its own.
use std::path::PathBuf;
use std::sync::OnceLock;
use std::thread;
use std::time::Duration;

use cat_core::{Signal, Signals, Stick, is_stick};
use windows::Win32::Foundation::{CloseHandle, HANDLE};
use windows::Win32::Networking::WinSock::{NL_NETWORK_CONNECTIVITY_HINT, NetworkConnectivityLevelHintNone};
use windows::Win32::Storage::FileSystem::{
    BusTypeMmc, BusTypeSd, BusTypeUsb, CreateFileW, FILE_FLAGS_AND_ATTRIBUTES, FILE_SHARE_READ, FILE_SHARE_WRITE, GetDriveTypeW, GetLogicalDrives, OPEN_EXISTING,
};
use windows::Win32::System::IO::DeviceIoControl;
use windows::Win32::System::Ioctl::{IOCTL_STORAGE_QUERY_PROPERTY, PropertyStandardQuery, STORAGE_DEVICE_DESCRIPTOR, STORAGE_PROPERTY_QUERY, StorageDeviceProperty};
use windows::Win32::System::LibraryLoader::{GetProcAddress, LoadLibraryW};
use windows::core::{HSTRING, s, w};

use crate::Tell;

const LOOK: Duration = Duration::from_secs(1);

type ConnectivityHint = unsafe extern "system" fn(*mut NL_NETWORK_CONNECTIVITY_HINT) -> u32;

/// Looked up by its name: Windows 10 has it only since version 2004, and an older one would not start the app at all.
fn connectivity_hint() -> Option<ConnectivityHint> {
    static FOUND: OnceLock<Option<ConnectivityHint>> = OnceLock::new();
    // SAFETY: a library of the system, and this is what the function takes and returns.
    *FOUND.get_or_init(|| unsafe { GetProcAddress(LoadLibraryW(w!("iphlpapi.dll")).ok()?, s!("GetNetworkConnectivityHint")).map(|found| std::mem::transmute(found)) })
}

/// None where Windows cannot say: then there is a network.
fn online() -> Option<bool> {
    let ask = connectivity_hint()?;
    let mut hint = NL_NETWORK_CONNECTIVITY_HINT::default();
    // SAFETY: fills what it is given.
    if unsafe { ask(&mut hint) } != 0 {
        return None;
    }
    Some(hint.ConnectivityLevel != NetworkConnectivityLevelHintNone)
}

/// By what this drive is connected. Only its driver is asked, the disk itself is not read.
fn protocol(letter: char) -> Option<&'static str> {
    /// Removable and fixed; the others are networks and discs.
    const DISKS: [u32; 2] = [2, 3];
    // SAFETY: the handle is closed here; the answer goes into a buffer as long as is said, the part of it that is read is there.
    unsafe {
        if !DISKS.contains(&GetDriveTypeW(&HSTRING::from(format!("{letter}:\\")))) {
            return None;
        }
        let drive: HANDLE =
            CreateFileW(&HSTRING::from(format!("\\\\.\\{letter}:")), 0, FILE_SHARE_READ | FILE_SHARE_WRITE, None, OPEN_EXISTING, FILE_FLAGS_AND_ATTRIBUTES(0), None).ok()?;
        let query = STORAGE_PROPERTY_QUERY { PropertyId: StorageDeviceProperty, QueryType: PropertyStandardQuery, ..Default::default() };
        let mut about = STORAGE_DEVICE_DESCRIPTOR::default();
        let asked = DeviceIoControl(
            drive,
            IOCTL_STORAGE_QUERY_PROPERTY,
            Some((&raw const query).cast()),
            size_of_val(&query) as u32,
            Some((&raw mut about).cast()),
            size_of_val(&about) as u32,
            None,
            None,
        );
        let _ = CloseHandle(drive);
        asked.ok()?;
        match about.BusType {
            bus if bus == BusTypeUsb => Some("USB"),
            bus if bus == BusTypeSd || bus == BusTypeMmc => Some("Secure Digital"),
            _ => None,
        }
    }
}

/// The letters of the sticks among these drives.
fn sticks(drives: u32) -> impl Iterator<Item = char> {
    (0..26u8).filter(move |i| drives & (1 << i) != 0).map(|i| char::from(b'A' + i)).filter(|letter| protocol(*letter).is_some_and(|protocol| is_stick(protocol, false, false)))
}

/// Which came last nobody knows: the last letter.
pub fn drive() -> Option<PathBuf> {
    // SAFETY: only asks.
    sticks(unsafe { GetLogicalDrives() }).last().map(|letter| PathBuf::from(format!("{letter}:\\")))
}

fn stick(drives: u32) -> Signal {
    Signal::Stick(if sticks(drives).next().is_some() { Stick::In } else { Stick::None })
}

pub fn start(tell: Tell) {
    thread::spawn(move || {
        // What has been said already is not said again.
        let mut said = Signals::default();
        let mut say = |signal: Signal| {
            if said.hear(signal) {
                tell(signal);
            }
        };
        let mut drives = None;
        loop {
            if let Some(online) = online() {
                say(Signal::Online(online));
            }
            // SAFETY: only asks.
            let now = unsafe { GetLogicalDrives() };
            if drives.replace(now) != Some(now) {
                say(stick(now));
            }
            thread::sleep(LOOK);
        }
    });
}
