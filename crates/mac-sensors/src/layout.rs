//! The input language, by Text Input Sources of HIToolbox. Everything here is only for the main thread.
use std::ffi::c_void;
use std::ptr::{NonNull, null};
use std::sync::OnceLock;

use cat_core::Signal;
use objc2_core_foundation::{CFArray, CFRetained, CFString, CFType};
use objc2_foundation::{NSLocale, NSString};

use crate::Tell;

#[link(name = "Carbon", kind = "framework")]
unsafe extern "C" {
    static kTISPropertyInputSourceLanguages: *const CFString;
    static kTISNotifySelectedKeyboardInputSourceChanged: *const CFString;
    fn TISCopyCurrentKeyboardInputSource() -> *mut CFType;
    fn TISGetInputSourceProperty(source: *const CFType, key: *const CFString) -> *const c_void;
}

#[link(name = "CoreFoundation", kind = "framework")]
unsafe extern "C" {
    fn CFNotificationCenterGetDistributedCenter() -> *mut c_void;
    fn CFNotificationCenterAddObserver(
        center: *mut c_void,
        observer: *const c_void,
        callback: unsafe extern "C" fn(*mut c_void, *mut c_void, *const CFString, *const c_void, *const c_void),
        name: *const CFString,
        object: *const c_void,
        behaviour: isize,
    );
}
const DELIVER_AT_ONCE: isize = 4;

static TELL: OnceLock<Tell> = OnceLock::new();

/// The code of the language that is typed now.
fn language() -> Option<String> {
    // SAFETY: the source is ours to release, the array belongs to it and is an array of strings, as documented.
    unsafe {
        let source = CFRetained::from_raw(NonNull::new(TISCopyCurrentKeyboardInputSource())?);
        let languages = TISGetInputSourceProperty(&*source, kTISPropertyInputSourceLanguages).cast::<CFArray<CFString>>().as_ref()?;
        languages.get(0).map(|code| code.to_string())
    }
}

/// What a language calls itself.
fn own_name(code: &str) -> String {
    let code = NSString::from_str(code);
    let locale = NSLocale::localeWithLocaleIdentifier(&code);
    locale.localizedStringForLanguageCode(&code).or_else(|| locale.localizedStringForLocaleIdentifier(&code).into()).map(|name| name.to_string()).unwrap_or_default()
}

fn look() {
    if let (Some(tell), Some(language)) = (TELL.get(), language()) {
        let name = own_name(&language);
        tell(Signal::Layout { language, name });
    }
}

unsafe extern "C" fn changed(_: *mut c_void, _: *mut c_void, _: *const CFString, _: *const c_void, _: *const c_void) {
    look();
}

pub fn start(tell: Tell) {
    if TELL.set(tell).is_err() {
        return;
    }
    look();
    // SAFETY: the callback is a plain function that lives for ever, and comes on this very thread.
    unsafe {
        CFNotificationCenterAddObserver(CFNotificationCenterGetDistributedCenter(), null(), changed, kTISNotifySelectedKeyboardInputSourceChanged, null(), DELIVER_AT_ONCE);
    }
}
