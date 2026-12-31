//! Which apps are open, the battery and the lock. None of it needs a permission, and no window is looked at.
use std::collections::BTreeSet;
use std::path::{Path, PathBuf};
use std::ptr::NonNull;

use cat_core::{Apps, Battery, Clock, RunningApp};
use objc2::rc::autoreleasepool;
use objc2::runtime::AnyObject;
use objc2_app_kit::{NSApplicationActivationPolicy, NSRunningApplication, NSWorkspace};
use objc2_core_foundation::{CFArray, CFDictionary, CFRetained, CFType};
use objc2_foundation::{NSBundle, NSDictionary, NSNumber, NSString, NSURL};

#[link(name = "IOKit", kind = "framework")]
unsafe extern "C" {
    fn IOPSCopyPowerSourcesInfo() -> *mut CFType;
    fn IOPSCopyPowerSourcesList(info: *const CFType) -> *mut CFArray;
    fn IOPSGetPowerSourceDescription(info: *const CFType, source: *const CFType) -> *const CFDictionary;
}
#[link(name = "CoreGraphics", kind = "framework")]
unsafe extern "C" {
    fn CGSessionCopyCurrentDictionary() -> *mut CFDictionary;
}

#[link(name = "CoreServices", kind = "framework")]
unsafe extern "C" {
    fn LSRegisterURL(app: &NSURL, update: u8) -> i32;
}

/// Now the system knows which links and files this app takes.
pub fn register_app(app: &Path) {
    let app = NSURL::fileURLWithPath(&NSString::from_str(&app.to_string_lossy()));
    // SAFETY: an NSURL is a CFURL, and it is only read.
    let _ = unsafe { LSRegisterURL(&app, 1) };
}

type Info = NSDictionary<NSString, AnyObject>;

fn number(info: &Info, key: &str) -> Option<f64> {
    info.objectForKey(&NSString::from_str(key))?.downcast_ref::<NSNumber>().map(NSNumber::doubleValue)
}

fn text(info: &Info, key: &str) -> Option<String> {
    info.objectForKey(&NSString::from_str(key))?.downcast_ref::<NSString>().map(NSString::to_string)
}

fn id(app: &NSRunningApplication) -> Option<String> {
    Some(app.bundleIdentifier()?.to_string())
}

pub fn now() -> Clock {
    // SAFETY: both only fill what they are given, and a struct of zeros is a time like any other.
    let now = unsafe {
        let mut now: libc::tm = std::mem::zeroed();
        libc::localtime_r(&libc::time(std::ptr::null_mut()), &mut now);
        now
    };
    let whole = |n: i32| u32::try_from(n).unwrap_or(0);
    Clock {
        year: now.tm_year + 1900,
        month: whole(now.tm_mon + 1),
        day: whole(now.tm_mday),
        hour: whole(now.tm_hour),
        minute: whole(now.tm_min),
        second: whole(now.tm_sec),
        // There Sunday is 0.
        weekday: whole((now.tm_wday + 6) % 7 + 1),
        uptime: 0.,
    }
}

/// Those with an icon in the Dock.
pub fn apps() -> Apps {
    autoreleasepool(|_| {
        let workspace = NSWorkspace::sharedWorkspace();
        let running: BTreeSet<RunningApp> = workspace
            .runningApplications()
            .iter()
            .filter(|app| app.activationPolicy() == NSApplicationActivationPolicy::Regular)
            .filter_map(|app| {
                let id = id(&app)?;
                Some(RunningApp { name: app.localizedName().map_or_else(|| id.clone(), |name| name.to_string()), id })
            })
            .collect();
        Apps { running: running.into_iter().collect(), front: workspace.frontmostApplication().and_then(|app| id(&app)) }
    })
}

/// The apps of the system and those in the usual folders, by their names.
pub fn installed() -> Vec<RunningApp> {
    let home = std::env::home_dir().map(|home| home.join("Applications"));
    let folders = ["/Applications", "/Applications/Utilities", "/System/Applications", "/System/Applications/Utilities"].into_iter().map(PathBuf::from).chain(home);
    let inside = |folder: PathBuf| std::fs::read_dir(folder).into_iter().flatten().flatten().map(|entry| entry.path());
    let mut apps: Vec<RunningApp> = folders.flat_map(inside).filter(|path| path.extension().is_some_and(|ending| ending == "app")).filter_map(|path| app_at(&path)).collect();
    // Safari lives elsewhere.
    apps.extend(app_at(Path::new("/System/Cryptexes/App/System/Applications/Safari.app")));
    apps.sort_by_key(|app| app.name.to_lowercase());
    apps.dedup_by(|a, b| a.id == b.id);
    apps
}

fn app_at(path: &Path) -> Option<RunningApp> {
    autoreleasepool(|_| {
        let id = NSBundle::bundleWithPath(&NSString::from_str(path.to_str()?))?.bundleIdentifier()?.to_string();
        Some(RunningApp { id, name: path.file_stem()?.to_str()?.to_owned() })
    })
}

/// Plugged in counts as charging, or a full one never would.
pub fn battery() -> Option<Battery> {
    autoreleasepool(|_| {
        // SAFETY: what is copied is ours to let go; the list is of things that the last call takes, and what that gives lives as long as `info`.
        unsafe {
            let info = CFRetained::from_raw(NonNull::new(IOPSCopyPowerSourcesInfo())?);
            let list = CFRetained::from_raw(NonNull::new(IOPSCopyPowerSourcesList(&*info))?);
            (0..list.count()).find_map(|i| {
                let about = IOPSGetPowerSourceDescription(&*info, list.value_at_index(i).cast());
                let about = about.cast::<Info>().as_ref()?;
                if text(about, "Type")? != "InternalBattery" {
                    return None;
                }
                let level = number(about, "Current Capacity")? / number(about, "Max Capacity").filter(|max| *max > 0.)?;
                Some(Battery { level: level.clamp(0., 1.), charging: text(about, "Power Source State")? == "AC Power" })
            })
        }
    })
}

pub fn locked() -> Option<bool> {
    autoreleasepool(|_| {
        // SAFETY: the dictionary is ours, one with names.
        unsafe {
            let session = CFRetained::from_raw(NonNull::new(CGSessionCopyCurrentDictionary())?);
            let session = CFRetained::as_ptr(&session).cast::<Info>().as_ref();
            Some(number(session, "CGSSessionScreenIsLocked").is_some_and(|locked| locked != 0.))
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_system_can_be_asked() {
        apps();
        let now = now();
        assert!(now.year > 2025 && (1..=12).contains(&now.month) && (1..=7).contains(&now.weekday) && now.hour < 24);
        assert!(installed().iter().any(|app| app.id == "com.apple.finder" || app.id.starts_with("com.apple.")));
        assert!(battery().is_none_or(|battery| (0. ..=1.).contains(&battery.level)));
    }
}
