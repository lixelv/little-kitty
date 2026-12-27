//! Sticks and cards, by Disk Arbitration. What is on them is not looked at.
use std::collections::HashMap;
use std::ffi::{CStr, c_char, c_void};
use std::path::PathBuf;
use std::ptr::{NonNull, null, null_mut};
use std::sync::{Mutex, OnceLock, PoisonError};
use std::thread;
use std::time::Duration;

use cat_core::{Signal, Stick, is_stick};
use dispatch2::DispatchQueue;
use objc2_core_foundation::{CFBoolean, CFDictionary, CFNumber, CFRetained, CFString, CFType};

use crate::Tell;

type OnDisk = unsafe extern "C" fn(*const c_void, *mut c_void);
type MayUnmount = unsafe extern "C" fn(*const c_void, *mut c_void) -> *const c_void;

#[link(name = "DiskArbitration", kind = "framework")]
unsafe extern "C" {
    fn DASessionCreate(allocator: *const c_void) -> *mut c_void;
    fn DASessionSetDispatchQueue(session: *mut c_void, queue: &DispatchQueue);
    fn DARegisterDiskAppearedCallback(session: *mut c_void, only: *const c_void, on: OnDisk, context: *mut c_void);
    fn DARegisterDiskDisappearedCallback(session: *mut c_void, only: *const c_void, on: OnDisk, context: *mut c_void);
    fn DARegisterDiskUnmountApprovalCallback(session: *mut c_void, only: *const c_void, on: MayUnmount, context: *mut c_void);
    fn DARegisterDiskEjectApprovalCallback(session: *mut c_void, only: *const c_void, on: MayUnmount, context: *mut c_void);
    fn DADiskCopyDescription(disk: *const c_void) -> *mut CFDictionary<CFString, CFType>;
    fn DADiskGetBSDName(disk: *const c_void) -> *const c_char;
}
#[link(name = "IOKit", kind = "framework")]
unsafe extern "C" {
    fn IOBSDNameMatching(port: u32, options: u32, name: *const c_char) -> *mut c_void;
    fn IOServiceGetMatchingService(port: u32, matching: *mut c_void) -> u32;
    fn IORegistryEntrySearchCFProperty(entry: u32, plane: *const c_char, key: *const CFString, allocator: *const c_void, options: u32) -> *mut CFDictionary<CFString, CFNumber>;
    fn IOObjectRelease(object: u32) -> i32;
}
/// Among its parents, up to the driver.
const UPWARDS: u32 = 1 | 2;

struct Disk {
    /// The last one has the greatest.
    nr: usize,
    /// The system was asked to let it go.
    asked: bool,
    written: Option<i64>,
}

/// The whole sticks that are in, by their names, "disk4".
struct Drives {
    tell: Tell,
    disks: Mutex<HashMap<String, Disk>>,
}
static DRIVES: OnceLock<&'static Drives> = OnceLock::new();

/// "disk4" of "disk4s1".
fn whole(name: &str) -> &str {
    let digits = name.strip_prefix("disk").map_or(0, |rest| rest.bytes().take_while(u8::is_ascii_digit).count());
    &name[..name.len().min(4 + digits)]
}

/// SAFETY: `disk` is what Disk Arbitration has given.
unsafe fn name_of(disk: *const c_void) -> Option<String> {
    let name = NonNull::new(unsafe { DADiskGetBSDName(disk) }.cast_mut())?;
    Some(whole(&unsafe { CStr::from_ptr(name.as_ptr()) }.to_string_lossy()).to_owned())
}

/// SAFETY: as above.
unsafe fn counts(disk: *const c_void) -> bool {
    // SAFETY: the description is ours to release.
    let Some(about) = NonNull::new(unsafe { DADiskCopyDescription(disk) }).map(|about| unsafe { CFRetained::from_raw(about) }) else { return false };
    let get = |key: &str| about.get(&CFString::from_str(key));
    let yes = |key: &str| get(key).and_then(|value| value.downcast::<CFBoolean>().ok()).is_some_and(|value| value.as_bool());
    let protocol = get("DADeviceProtocol").and_then(|value| value.downcast::<CFString>().ok()).map(|value| value.to_string());
    protocol.is_some_and(|protocol| is_stick(&protocol, yes("DADeviceInternal"), yes("DAVolumeNetwork")))
}

impl Drives {
    fn with<T>(&self, work: impl FnOnce(&mut HashMap<String, Disk>) -> T) -> T {
        work(&mut self.disks.lock().unwrap_or_else(PoisonError::into_inner))
    }
}

unsafe extern "C" fn appeared(disk: *const c_void, context: *mut c_void) {
    // SAFETY: the context is what `start` has leaked.
    let (drives, name) = unsafe { (&*context.cast::<Drives>(), name_of(disk)) };
    let Some(name) = name.filter(|_| unsafe { counts(disk) }) else { return };
    // Each of its parts comes, too.
    let first = drives.with(|disks| {
        let first = disks.is_empty();
        let nr = disks.values().map(|disk| disk.nr + 1).max().unwrap_or(0);
        disks.entry(name).or_insert(Disk { nr, asked: false, written: None });
        first
    });
    if first {
        (drives.tell)(Signal::Stick(Stick::In));
        watch(unsafe { &*context.cast::<Drives>() });
    }
}

unsafe extern "C" fn vanished(disk: *const c_void, context: *mut c_void) {
    // SAFETY: as above.
    let (drives, name) = unsafe { (&*context.cast::<Drives>(), name_of(disk)) };
    let Some((gone, empty)) = name.and_then(|name| drives.with(|disks| disks.remove(&name).map(|gone| (gone, disks.is_empty())))) else { return };
    if !gone.asked {
        (drives.tell)(Signal::Pulled);
    }
    if empty {
        (drives.tell)(Signal::Stick(Stick::None));
    }
}

/// Whoever ejects it asks first. Nobody is held up: the answer is always yes.
unsafe extern "C" fn asked(disk: *const c_void, context: *mut c_void) -> *const c_void {
    // SAFETY: as above.
    let (drives, name) = unsafe { (&*context.cast::<Drives>(), name_of(disk)) };
    drives.with(|disks| {
        if let Some(disk) = name.and_then(|name| disks.get_mut(&name)) {
            disk.asked = true;
        }
    });
    null()
}

/// How many bytes have been written on it since it was put in.
fn written(name: &str) -> Option<i64> {
    let name = std::ffi::CString::new(name).ok()?;
    // SAFETY: the matching is taken by the call, the entry and what is found are released here.
    unsafe {
        let entry = IOServiceGetMatchingService(0, IOBSDNameMatching(0, 0, name.as_ptr()));
        if entry == 0 {
            return None;
        }
        let found = IORegistryEntrySearchCFProperty(entry, c"IOService".as_ptr(), &*CFString::from_static_str("Statistics"), null(), UPWARDS);
        IOObjectRelease(entry);
        let found = CFRetained::from_raw(NonNull::new(found)?);
        found.get(&CFString::from_static_str("Bytes (Write)"))?.as_i64()
    }
}

/// Once a second, while there is a stick, and no longer.
fn watch(drives: &'static Drives) {
    thread::spawn(move || {
        let mut busy = false;
        loop {
            thread::sleep(Duration::from_secs(1));
            let now = drives.with(|disks| {
                let mut writes = false;
                for (name, disk) in disks.iter_mut() {
                    let now = written(name);
                    writes |= now.zip(disk.written).is_some_and(|(now, before)| now > before);
                    disk.written = now;
                }
                (!disks.is_empty()).then_some(writes)
            });
            let Some(writes) = now else { return };
            if std::mem::replace(&mut busy, writes) != writes {
                (drives.tell)(Signal::Stick(if writes { Stick::Busy } else { Stick::In }));
            }
        }
    });
}

/// What Finder shows: the device, "disk4s1", and the folder.
fn mounted() -> Vec<(String, PathBuf)> {
    // SAFETY: the first call only counts, the second fills no more than there is room for.
    let all = unsafe {
        let room = libc::getfsstat(null_mut(), 0, libc::MNT_NOWAIT).max(0) as usize;
        let mut all: Vec<libc::statfs> = Vec::with_capacity(room);
        let filled = libc::getfsstat(all.as_mut_ptr(), (room * size_of::<libc::statfs>()) as i32, libc::MNT_NOWAIT).max(0) as usize;
        all.set_len(filled.min(room));
        all
    };
    // SAFETY: both names end with a zero.
    let text = |name: &[c_char]| unsafe { CStr::from_ptr(name.as_ptr()) }.to_string_lossy().into_owned();
    all.iter()
        .filter(|one| one.f_flags & libc::MNT_DONTBROWSE as u32 == 0)
        .filter_map(|one| Some((text(&one.f_mntfromname).strip_prefix("/dev/")?.to_owned(), text(&one.f_mntonname).into())))
        .collect()
}

/// The folder of the first of these disks that has one.
fn first_place(disks: &[String], mounted: Vec<(String, PathBuf)>) -> Option<PathBuf> {
    let at = |device: &str| disks.iter().position(|disk| disk == whole(device));
    mounted.into_iter().filter_map(|(device, place)| Some((at(&device)?, place))).min_by_key(|(at, _)| *at).map(|(_, place)| place)
}

/// Where the stick that came last is.
pub fn place() -> Option<PathBuf> {
    let mut disks = DRIVES.get()?.with(|disks| disks.iter().map(|(name, disk)| (disk.nr, name.clone())).collect::<Vec<_>>());
    disks.sort_by(|a, b| b.cmp(a));
    first_place(&disks.into_iter().map(|(_, name)| name).collect::<Vec<_>>(), mounted())
}

pub fn start(tell: Tell) {
    let drives: &'static Drives = Box::leak(Box::new(Drives { tell, disks: Mutex::default() }));
    let _ = DRIVES.set(drives);
    let context: *mut c_void = std::ptr::from_ref(drives).cast_mut().cast();
    let queue = DispatchQueue::new("littlekitty.drives", None);
    // SAFETY: the session is never let go, the context is leaked, the callbacks are plain functions.
    unsafe {
        let session = DASessionCreate(null());
        if session.is_null() {
            return;
        }
        DARegisterDiskAppearedCallback(session, null(), appeared, context);
        DARegisterDiskDisappearedCallback(session, null(), vanished, context);
        DARegisterDiskUnmountApprovalCallback(session, null(), asked, context);
        DARegisterDiskEjectApprovalCallback(session, null(), asked, context);
        DASessionSetDispatchQueue(session, &queue);
    }
}

#[cfg(test)]
mod tests {
    use super::{first_place, mounted, whole};

    #[test]
    fn the_last_stick_that_can_be_opened_is_opened() {
        let disk = |name: &str, place: &str| (name.to_owned(), place.into());
        let mounted = || vec![disk("disk3s1", "/"), disk("disk4s2", "/Volumes/OLD"), disk("disk5s1", "/Volumes/NEW"), disk("disk5s2", "/Volumes/MORE")];
        let names = |names: &[&str]| names.iter().map(|&name| name.to_owned()).collect::<Vec<_>>();
        assert_eq!(first_place(&names(&["disk5", "disk4"]), mounted()), Some("/Volumes/NEW".into()));
        assert_eq!(first_place(&names(&["disk6", "disk4"]), mounted()), Some("/Volumes/OLD".into()));
        assert_eq!(first_place(&names(&["disk6"]), mounted()), None);
    }

    #[test]
    fn what_is_mounted_is_seen() {
        assert!(mounted().iter().any(|(device, place)| device.starts_with("disk") && place.as_os_str() == "/"));
    }

    #[test]
    fn a_part_belongs_to_its_disk() {
        assert_eq!(whole("disk4s1"), "disk4");
        assert_eq!(whole("disk12"), "disk12");
        assert_eq!(whole("disk12s2s1"), "disk12");
    }
}
