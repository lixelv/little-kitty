//! Which apps are open, the battery and the lock.
use std::collections::BTreeSet;

use cat_core::{Apps, Battery, Clock, RunningApp};
use windows::Win32::Foundation::{HWND, LPARAM};
use windows::Win32::System::Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS};
use windows::Win32::System::RemoteDesktop::{WTS_CURRENT_SESSION, WTSFreeMemory, WTSINFOEXW, WTSQuerySessionInformationW, WTSSessionInfoEx};
use windows::Win32::System::SystemInformation::GetLocalTime;
use windows::Win32::UI::WindowsAndMessaging::{
    EnumWindows, GW_OWNER, GWL_EXSTYLE, GetForegroundWindow, GetWindow, GetWindowLongW, GetWindowTextLengthW, GetWindowThreadProcessId, IsWindowVisible, WS_EX_TOOLWINDOW,
};
use windows::core::{BOOL, PWSTR};

use crate::audio::name;

pub fn now() -> Clock {
    // SAFETY: only asks.
    let now = unsafe { GetLocalTime() };
    Clock {
        year: now.wYear.into(),
        month: now.wMonth.into(),
        day: now.wDay.into(),
        hour: now.wHour.into(),
        minute: now.wMinute.into(),
        second: now.wSecond.into(),
        // There Sunday is 0.
        weekday: u32::from((now.wDayOfWeek + 6) % 7 + 1),
        uptime: 0.,
    }
}

fn process(window: HWND) -> u32 {
    let mut process = 0;
    // SAFETY: only asks.
    unsafe { GetWindowThreadProcessId(window, Some(&mut process)) };
    process
}

/// Those that Windows has on the taskbar: whether a window has a title is asked, what it says is not.
unsafe extern "system" fn each(window: HWND, found: LPARAM) -> BOOL {
    // SAFETY: `apps` gives its own set and waits; the rest only asks.
    unsafe {
        let own = GetWindow(window, GW_OWNER).is_err() && GetWindowLongW(window, GWL_EXSTYLE) as u32 & WS_EX_TOOLWINDOW.0 == 0;
        if own && IsWindowVisible(window).as_bool() && GetWindowTextLengthW(window) > 0 {
            (*(found.0 as *mut BTreeSet<u32>)).insert(process(window));
        }
    }
    true.into()
}

pub fn apps() -> Apps {
    let mut processes = BTreeSet::<u32>::new();
    // SAFETY: the set outlives the call.
    let _ = unsafe { EnumWindows(Some(each), LPARAM(&raw mut processes as isize)) };
    processes.remove(&std::process::id());
    let running: BTreeSet<RunningApp> = processes.into_iter().filter_map(name).map(|id| RunningApp { name: id.strip_suffix(".exe").unwrap_or(&id).to_owned(), id }).collect();
    // SAFETY: only asks.
    let front = unsafe { GetForegroundWindow() };
    Apps { running: running.into_iter().collect(), front: name(process(front)) }
}

/// Plugged in counts as charging, or a full one never would.
pub fn battery() -> Option<Battery> {
    /// In the flags: there is none; in the rest: nobody knows.
    const NONE: u8 = 128;
    const UNKNOWN: u8 = 255;
    let mut status = SYSTEM_POWER_STATUS::default();
    // SAFETY: fills what it is given.
    unsafe { GetSystemPowerStatus(&mut status) }.ok()?;
    let there = status.BatteryFlag != UNKNOWN && status.BatteryFlag & NONE == 0 && status.BatteryLifePercent <= 100;
    there.then(|| Battery { level: f64::from(status.BatteryLifePercent) / 100., charging: status.ACLineStatus == 1 })
}

pub fn locked() -> Option<bool> {
    let mut answer = PWSTR::null();
    let mut length = 0;
    // SAFETY: the answer is as long as is said, it is read only if the whole struct is there, and it is let go here.
    unsafe {
        WTSQuerySessionInformationW(None, WTS_CURRENT_SESSION, WTSSessionInfoEx, &mut answer, &mut length).ok()?;
        let info = (length as usize >= size_of::<WTSINFOEXW>()).then(|| answer.0.cast::<WTSINFOEXW>().read_unaligned());
        WTSFreeMemory(answer.0.cast());
        let info = info.filter(|info| info.Level == 1)?;
        // 0 is locked, 1 is not, anything else is "unknown".
        match info.Data.WTSInfoExLevel1.SessionFlags {
            0 => Some(true),
            1 => Some(false),
            _ => None,
        }
    }
}
