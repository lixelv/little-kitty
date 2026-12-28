//! Whether what played is paused, from the media controls of Windows, and whether it takes a whole screen.
use cat_core::{Player, Shows, Source};
use windows::Media::Control::{
    GlobalSystemMediaTransportControlsSession as Session, GlobalSystemMediaTransportControlsSessionManager as Manager,
    GlobalSystemMediaTransportControlsSessionPlaybackStatus as Status,
};
use windows::Media::MediaPlaybackType;
use windows::Win32::Foundation::RECT;
use windows::Win32::Graphics::Gdi::{GetMonitorInfoW, MONITOR_DEFAULTTONEAREST, MONITORINFO, MonitorFromWindow};
use windows::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, GetWindowRect, GetWindowThreadProcessId};
use windows::core::Result;

use crate::audio::name;

fn session() -> Result<Session> {
    crate::com();
    Manager::RequestAsync()?.join()?.GetCurrentSession()
}

/// Its name here is not that of the file, so nobody knows which of the apps it is.
pub fn ask() -> Option<Player> {
    let session = session().ok()?;
    let status = session.GetPlaybackInfo().and_then(|info| info.PlaybackStatus()).ok()?;
    let app = session.SourceAppUserModelId().ok()?.to_string();
    (status == Status::Playing || status == Status::Paused).then(|| Player { app, owner: None, pid: 0, playing: status == Status::Playing })
}

fn says_video() -> bool {
    session().and_then(|session| session.GetPlaybackInfo()?.PlaybackType()?.Value()).is_ok_and(|kind| kind == MediaPlaybackType::Video)
}

fn fullscreen(source: &Source) -> bool {
    let (mut window, mut process) = (RECT::default(), 0);
    let mut monitor = MONITORINFO { cbSize: size_of::<MONITORINFO>() as u32, ..Default::default() };
    // SAFETY: a window that is gone only fails, and all is written to what lives here.
    unsafe {
        let front = GetForegroundWindow();
        GetWindowThreadProcessId(front, Some(&mut process));
        if GetWindowRect(front, &mut window).is_err() || !GetMonitorInfoW(MonitorFromWindow(front, MONITOR_DEFAULTTONEAREST), &mut monitor).as_bool() {
            return false;
        }
    }
    window == monitor.rcMonitor && name(process).is_some_and(|app| source.owns(process, Some(&app)))
}

/// Browsers call everything music, but what plays over a whole screen is a video.
pub fn shows(source: &Source) -> Shows {
    let fullscreen = fullscreen(source);
    Shows { video: fullscreen || says_video(), fullscreen }
}
