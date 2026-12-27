//! Is it a video, and does it take a whole screen? Nothing of what is on the screen is read, only whose windows are where
//! and who keeps the screen from going dark: for that no permission is needed.
use std::ptr::NonNull;

use cat_core::{Shows, Source};
use objc2::rc::{Retained, autoreleasepool};
use objc2::runtime::AnyObject;
use objc2_app_kit::NSRunningApplication;
use objc2_core_foundation::{CFArray, CFDictionary, CFRetained, CGPoint, CGRect, CGSize};
use objc2_core_graphics::{CGDisplayBounds, CGGetActiveDisplayList, CGWindowListCopyWindowInfo, CGWindowListOption};
use objc2_foundation::{NSArray, NSDictionary, NSNumber, NSString};

#[link(name = "IOKit", kind = "framework")]
unsafe extern "C" {
    fn IOPMCopyAssertionsByProcess(assertions: *mut *const CFDictionary) -> i32;
}

type Info = NSDictionary<NSString, AnyObject>;

fn number(info: &Info, key: &str) -> Option<f64> {
    info.objectForKey(&NSString::from_str(key))?.downcast_ref::<NSNumber>().map(NSNumber::doubleValue)
}

fn text(info: &Info, key: &str) -> Option<String> {
    info.objectForKey(&NSString::from_str(key))?.downcast_ref::<NSString>().map(NSString::to_string)
}

fn owns(source: &Source, pid: i32) -> bool {
    let app = || NSRunningApplication::runningApplicationWithProcessIdentifier(pid)?.bundleIdentifier().map(|id| id.to_string());
    let process = u32::try_from(pid).unwrap_or(0);
    source.owns(process, None) || source.owns(process, app().as_deref())
}

/// Whoever shows a video keeps the screen on, whoever only plays keeps the Mac awake with the screen off.
fn video(source: &Source) -> bool {
    let mut found = std::ptr::null();
    // SAFETY: on success the dictionary is ours; it is one of numbers and of arrays of dictionaries with names.
    let Some(all) = (unsafe {
        let status = IOPMCopyAssertionsByProcess(&mut found);
        NonNull::new(found.cast_mut()).filter(|_| status == 0).map(|found| CFRetained::from_raw(found))
    }) else {
        return false;
    };
    // SAFETY: CFDictionary is NSDictionary, the types are as above.
    let all = unsafe { &*CFRetained::as_ptr(&all).as_ptr().cast::<NSDictionary<NSNumber, NSArray<Info>>>() };
    all.allKeys().iter().any(|pid| {
        let holds = |what: Retained<Info>| matches!(text(&what, "AssertType").as_deref(), Some("PreventUserIdleDisplaySleep" | "NoDisplaySleepAssertion"));
        all.objectForKey(&pid).is_some_and(|held| held.iter().any(holds)) && owns(source, pid.intValue())
    })
}

/// The desktop's icons, where Finder keeps a window on every screen but one that an app has for itself.
const DESKTOP_ICONS: f64 = -2_147_483_603.;

struct Window {
    pid: i32,
    layer: f64,
    at: CGRect,
}

fn windows() -> Vec<Window> {
    let Some(all) = CGWindowListCopyWindowInfo(CGWindowListOption::OptionOnScreenOnly, 0) else { return Vec::new() };
    // SAFETY: CFArray is NSArray, and this one is of dictionaries with names.
    let all = unsafe { &*CFRetained::as_ptr(&all).as_ptr().cast::<CFArray>().cast::<NSArray<Info>>() };
    let window = |info: Retained<Info>| {
        let bounds = info.objectForKey(&NSString::from_str("kCGWindowBounds"))?;
        // SAFETY: the bounds are a dictionary with names, as the whole.
        let bounds = unsafe { &*Retained::as_ptr(&bounds).cast::<Info>() };
        let side = |key| number(bounds, key);
        let at = CGRect { origin: CGPoint { x: side("X")?, y: side("Y")? }, size: CGSize { width: side("Width")?, height: side("Height")? } };
        Some(Window { pid: number(&info, "kCGWindowOwnerPID")? as i32, layer: number(&info, "kCGWindowLayer")?, at })
    };
    all.iter().filter_map(window).collect()
}

fn displays() -> Vec<CGRect> {
    let mut ids = [0; 16];
    let mut count = 0;
    // SAFETY: there is room for as many as it is told.
    unsafe { CGGetActiveDisplayList(ids.len() as u32, ids.as_mut_ptr(), &mut count) };
    ids.iter().take(count as usize).map(|id| CGDisplayBounds(*id)).collect()
}

/// Beside a notch the window ends under it, and a window that is only as large as can be is no smaller: then it is the desktop that is missing.
fn fills(window: &CGRect, display: &CGRect, desktop: bool) -> bool {
    let near = |a: f64, b: f64| (a - b).abs() < 2.;
    let bottom = |r: &CGRect| r.origin.y + r.size.height;
    let wide = near(window.origin.x, display.origin.x) && near(window.size.width, display.size.width) && near(bottom(window), bottom(display));
    wide && (near(window.size.height, display.size.height) || (!desktop && window.size.height > display.size.height * 0.9))
}

fn fullscreen(source: &Source) -> bool {
    let windows = windows();
    displays().iter().any(|display| {
        let desktop = windows.iter().any(|w| w.layer == DESKTOP_ICONS && w.at == *display);
        windows.iter().any(|w| w.layer >= 0. && fills(&w.at, display, desktop) && owns(source, w.pid))
    })
}

pub fn shows(source: &Source) -> Shows {
    autoreleasepool(|_| Shows { video: video(source), fullscreen: fullscreen(source) })
}

#[cfg(test)]
mod tests {
    use super::*;

    const fn rect(x: f64, y: f64, width: f64, height: f64) -> CGRect {
        CGRect { origin: CGPoint { x, y }, size: CGSize { width, height } }
    }

    // As they are on a MacBook with a notch.
    #[test]
    fn a_large_window_is_not_a_full_screen() {
        let display = rect(0., 0., 1512., 982.);
        let large = rect(0., 33., 1512., 949.);
        assert!(!fills(&large, &display, true) && fills(&large, &display, false));
        assert!(fills(&display, &display, true));
        // Its tab bar, a half of the screen, another screen.
        assert!(!fills(&rect(0., 33., 1512., 32.), &display, false));
        assert!(!fills(&rect(0., 33., 756., 949.), &display, false));
        assert!(!fills(&large, &rect(1512., 0., 1512., 982.), false));
    }

    #[test]
    fn the_system_can_be_asked() {
        assert_eq!(shows(&Source::default()), Shows::default());
    }
}
