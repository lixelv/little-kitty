//! Whether a password is being typed. Windows gives its keys to anyone who listens, so the field itself is asked.
use windows::Win32::System::Com::{CLSCTX_ALL, CoCreateInstance};
use windows::Win32::UI::Accessibility::{CUIAutomation8, IUIAutomation2};
use windows::Win32::UI::WindowsAndMessaging::{
    ES_PASSWORD, GUITHREADINFO, GWL_STYLE, GetClassNameW, GetForegroundWindow, GetGUIThreadInfo, GetWindowLongW, GetWindowThreadProcessId,
};
use windows::core::Result;

/// In milliseconds. A window that hangs must not hold up the count.
const PATIENCE: u32 = 500;

/// Windows' own text fields say it in their style. None for any other field.
fn native() -> Option<bool> {
    let mut info = GUITHREADINFO { cbSize: size_of::<GUITHREADINFO>() as u32, ..Default::default() };
    let mut class = [0u16; 64];
    // SAFETY: only what is passed is written, and a window that is gone is an error.
    unsafe {
        GetGUIThreadInfo(GetWindowThreadProcessId(GetForegroundWindow(), None), &mut info).ok()?;
        let length = GetClassNameW(info.hwndFocus, &mut class) as usize;
        let is_edit = String::from_utf16_lossy(&class[..length]).to_lowercase().contains("edit");
        is_edit.then(|| GetWindowLongW(info.hwndFocus, GWL_STYLE) & ES_PASSWORD != 0)
    }
}

/// Browsers and the rest say it to those who help the blind.
fn automation() -> Result<IUIAutomation2> {
    crate::com();
    // SAFETY: COM is ready on this thread.
    unsafe {
        let automation: IUIAutomation2 = CoCreateInstance(&CUIAutomation8, None, CLSCTX_ALL)?;
        automation.SetConnectionTimeout(PATIENCE)?;
        automation.SetTransactionTimeout(PATIENCE)?;
        Ok(automation)
    }
}

pub fn password() -> bool {
    thread_local!(static AUTOMATION: Option<IUIAutomation2> = automation().ok());
    // The style may be missing on a field drawn by the app itself, so only a yes is final.
    if native() == Some(true) {
        return true;
    }
    // SAFETY: plain COM calls.
    AUTOMATION.with(|automation| automation.as_ref().and_then(|a| unsafe { a.GetFocusedElement().and_then(|field| field.CurrentIsPassword()) }.ok())).is_none_or(|is| is.as_bool())
}
