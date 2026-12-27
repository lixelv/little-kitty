//! The sessions of the volume mixer: who plays and who listens. The sound itself is not read, only how loud it is.
use cat_core::AudioApp;
use windows::Win32::Foundation::{CloseHandle, S_OK};
use windows::Win32::Media::Audio::Endpoints::IAudioMeterInformation;
use windows::Win32::Media::Audio::{
    AudioSessionStateActive, DEVICE_STATE_ACTIVE, EDataFlow, IAudioSessionControl2, IAudioSessionManager2, IMMDeviceEnumerator, MMDeviceEnumerator, eCapture, eRender,
};
use windows::Win32::System::Com::{CLSCTX_ALL, CoCreateInstance};
use windows::Win32::System::Threading::{OpenProcess, PROCESS_NAME_WIN32, PROCESS_QUERY_LIMITED_INFORMATION, QueryFullProcessImageNameW};
use windows::core::{Interface, PWSTR, Result};

/// The file's name in lower case, "spotify.exe": it is what an app is known by.
pub fn name(process: u32) -> Option<String> {
    let mut path = [0u16; 1024];
    let mut length = path.len() as u32;
    // SAFETY: the handle is closed here, and no more than `length` units are written.
    unsafe {
        let handle = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, process).ok()?;
        let asked = QueryFullProcessImageNameW(handle, PROCESS_NAME_WIN32, PWSTR(path.as_mut_ptr()), &mut length);
        let _ = CloseHandle(handle);
        asked.ok()?;
    }
    let path = String::from_utf16_lossy(&path[..length as usize]);
    path.rsplit('\\').next().map(str::to_lowercase)
}

/// The processes with sound open on the devices of one direction. Many keep it open in silence, so what plays must also be heard.
fn processes(devices: &IMMDeviceEnumerator, flow: EDataFlow) -> Result<Vec<u32>> {
    let mut found = Vec::new();
    // SAFETY: plain COM calls on objects that live here.
    unsafe {
        let devices = devices.EnumAudioEndpoints(flow, DEVICE_STATE_ACTIVE)?;
        for i in 0..devices.GetCount()? {
            // A device may go away while it is being asked.
            let Ok(manager) = devices.Item(i).and_then(|device| device.Activate::<IAudioSessionManager2>(CLSCTX_ALL, None)) else { continue };
            let Ok(sessions) = manager.GetSessionEnumerator() else { continue };
            for j in 0..sessions.GetCount().unwrap_or(0) {
                let Ok(session) = sessions.GetSession(j).and_then(|s| s.cast::<IAudioSessionControl2>()) else { continue };
                if session.GetState() != Ok(AudioSessionStateActive) || session.IsSystemSoundsSession() == S_OK {
                    continue;
                }
                let silent = || session.cast::<IAudioMeterInformation>().and_then(|meter| meter.GetPeakValue()).is_ok_and(|peak| peak <= 0.);
                if flow == eRender && silent() {
                    continue;
                }
                found.extend(session.GetProcessId().ok().filter(|id| *id != 0 && *id != std::process::id()));
            }
        }
    }
    Ok(found)
}

/// One line for each app but this one, whose purring is no music: a browser plays and listens in different processes.
pub fn apps() -> Result<Vec<AudioApp>> {
    crate::com();
    // SAFETY: COM is ready on this thread.
    let devices: IMMDeviceEnumerator = unsafe { CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)? };
    let mut apps: Vec<AudioApp> = Vec::new();
    for (flow, plays) in [(eRender, true), (eCapture, false)] {
        for id in processes(&devices, flow)?.into_iter().filter_map(name) {
            let at = apps.iter().position(|app| app.bundle_id == id).unwrap_or_else(|| {
                apps.push(AudioApp { bundle_id: id, pid: 0, output: false, input: false });
                apps.len() - 1
            });
            if plays {
                apps[at].output = true;
            } else {
                apps[at].input = true;
            }
        }
    }
    Ok(apps)
}
