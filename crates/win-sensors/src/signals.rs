//! What happens around the cat. Windows tells of none of it in one place, so it is asked, on a thread of its own.
use std::ffi::c_void;
use std::path::PathBuf;
use std::sync::OnceLock;
use std::thread;
use std::time::Duration;

use cat_core::{Signal, Signals, Stick, is_stick};
use windows::Win32::Foundation::{CloseHandle, HANDLE};
use windows::Win32::Globalization::{GetLocaleInfoW, LCIDToLocaleName, LOCALE_SNATIVELANGUAGENAME};
use windows::Win32::Media::Audio::Endpoints::IAudioEndpointVolume;
use windows::Win32::Media::Audio::{IMMDeviceEnumerator, MMDeviceEnumerator, eMultimedia, eRender};
use windows::Win32::Networking::WinSock::{NL_NETWORK_CONNECTIVITY_HINT, NetworkConnectivityLevelHintNone};
use windows::Win32::Storage::FileSystem::{
    BusTypeMmc, BusTypeSd, BusTypeUsb, CreateFileW, FILE_FLAGS_AND_ATTRIBUTES, FILE_SHARE_READ, FILE_SHARE_WRITE, GetDriveTypeW, GetLogicalDrives, OPEN_EXISTING,
};
use windows::Win32::System::Com::{CLSCTX_ALL, CoCreateInstance, CoTaskMemFree};
use windows::Win32::System::IO::DeviceIoControl;
use windows::Win32::System::Ioctl::{IOCTL_STORAGE_QUERY_PROPERTY, PropertyStandardQuery, STORAGE_DEVICE_DESCRIPTOR, STORAGE_PROPERTY_QUERY, StorageDeviceProperty};
use windows::Win32::System::LibraryLoader::{GetProcAddress, LoadLibraryW};
use windows::Win32::UI::Input::KeyboardAndMouse::GetKeyboardLayout;
use windows::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, GetWindowThreadProcessId};
use windows::core::{HSTRING, s, w};

use crate::Tell;

const LOOK: Duration = Duration::from_millis(100);
/// What changes seldom is asked once in so many looks.
const SELDOM: u32 = 10;

/// The layout belongs to the window in front.
fn layout() -> Option<Signal> {
    // SAFETY: only asks; the buffers are as long as is said.
    unsafe {
        let window = GetForegroundWindow();
        if window.is_invalid() {
            return None;
        }
        let language = GetKeyboardLayout(GetWindowThreadProcessId(window, None)).0 as usize as u32 & 0xFFFF;
        let mut code = [0u16; 85];
        let length = LCIDToLocaleName(language, Some(&mut code), 0).max(1) as usize - 1;
        let mut name = [0u16; 128];
        let named = GetLocaleInfoW(language, LOCALE_SNATIVELANGUAGENAME, Some(&mut name)).max(1) as usize - 1;
        (length > 0).then(|| Signal::Layout { language: String::from_utf16_lossy(&code[..length]), name: String::from_utf16_lossy(&name[..named]) })
    }
}

/// The output by its name, and how loud it is.
fn volume() -> windows::core::Result<(String, f32, bool)> {
    crate::com();
    // SAFETY: plain COM calls; the name is copied and let go.
    unsafe {
        let devices: IMMDeviceEnumerator = CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)?;
        let device = devices.GetDefaultAudioEndpoint(eRender, eMultimedia)?;
        let name = device.GetId()?;
        let id = name.to_string().unwrap_or_default();
        CoTaskMemFree(Some(name.0.cast::<c_void>()));
        let volume: IAudioEndpointVolume = device.Activate(CLSCTX_ALL, None)?;
        Ok((id, volume.GetMasterVolumeLevelScalar()?, volume.GetMute()?.as_bool()))
    }
}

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
            if said.hear(signal.clone()) {
                tell(signal);
            }
        };
        let mut output: Option<Option<String>> = None;
        let mut drives = None;
        let mut look = 0;
        loop {
            if let Some(layout) = layout() {
                say(layout);
            }
            let now = volume().ok();
            let id = now.as_ref().map(|(id, ..)| id.clone());
            let same = output.as_ref() == Some(&id);
            output = Some(id);
            let level = now.map(|(_, level, muted)| (level, muted));
            match level {
                Some((level, muted)) if same => say(Signal::Volume { level, muted }),
                _ if same => {}
                other => say(Signal::Output(other)),
            }
            if look == 0 {
                if let Some(online) = online() {
                    say(Signal::Online(online));
                }
                // SAFETY: only asks.
                let now = unsafe { GetLogicalDrives() };
                if drives.replace(now) != Some(now) {
                    say(stick(now));
                }
            }
            look = (look + 1) % SELDOM;
            thread::sleep(LOOK);
        }
    });
}
