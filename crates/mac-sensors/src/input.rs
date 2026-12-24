//! The keyboard and the mouse's buttons, in every app. The tap only listens.
use std::cell::{Cell, OnceCell, RefCell};
use std::ffi::c_void;
use std::ptr::NonNull;
use std::sync::mpsc;
use std::thread;

use cat_core::{InputEvent, Modifiers, OnInput, code_of, key_down};
use objc2_core_foundation::{CFMachPort, CFRetained, CFRunLoop, kCFRunLoopCommonModes};
use objc2_core_graphics::{
    CGEvent, CGEventField, CGEventTapLocation, CGEventTapOptions, CGEventTapPlacement, CGEventTapProxy, CGEventType, CGPreflightListenEventAccess, CGRequestListenEventAccess,
};

#[link(name = "Carbon", kind = "framework")]
unsafe extern "C" {
    fn IsSecureEventInputEnabled() -> u8;
}

pub fn allowed() -> bool {
    CGPreflightListenEventAccess()
}

pub fn request() {
    CGRequestListenEventAccess();
}

pub fn secure() -> bool {
    // SAFETY: takes nothing and only reads a system flag.
    unsafe { IsSecureEventInputEnabled() != 0 }
}

struct Tap {
    port: OnceCell<CFRetained<CFMachPort>>,
    modifiers: RefCell<Modifiers>,
    buttons: Cell<u8>,
    on: OnInput,
}

/// What the key writes in the current layout. A shortcut writes nothing.
fn text(event: &CGEvent, shortcut: bool) -> String {
    if shortcut {
        return String::new();
    }
    let mut units = [0u16; 8];
    let mut length = 0;
    // SAFETY: there is room for as many units as is said, and no more are written.
    unsafe { CGEvent::keyboard_get_unicode_string(Some(event), units.len() as _, &mut length, units.as_mut_ptr()) };
    String::from_utf16_lossy(&units[..(length as usize).min(units.len())])
}

impl Tap {
    fn hold(&self, button: u8, down: bool) {
        let held = if down { self.buttons.get() | button } else { self.buttons.get() & !button };
        self.buttons.set(held);
        (self.on)(InputEvent::Buttons { held }, "");
    }

    fn take(&self, kind: CGEventType, event: &CGEvent) {
        let keycode = || CGEvent::integer_value_field(Some(event), CGEventField::KeyboardEventKeycode) as u16;
        let flags = || CGEvent::flags(Some(event)).0;
        match kind {
            CGEventType::KeyDown => {
                if let Some(code) = code_of(keycode()) {
                    let repeat = CGEvent::integer_value_field(Some(event), CGEventField::KeyboardEventAutorepeat) != 0;
                    let down = key_down(code, repeat, flags());
                    let shortcut = matches!(down, InputEvent::KeyDown { meta: true, .. } | InputEvent::KeyDown { ctrl: true, .. });
                    (self.on)(down, &text(event, shortcut));
                }
            }
            CGEventType::KeyUp => {
                if let Some(code) = code_of(keycode()) {
                    (self.on)(InputEvent::KeyUp { code }, "");
                }
            }
            // It tells of a press, but of no release.
            CGEventType::FlagsChanged if code_of(keycode()) == Some("CapsLock") => {
                (self.on)(key_down("CapsLock", false, flags()), "");
                (self.on)(InputEvent::KeyUp { code: "CapsLock" }, "");
            }
            CGEventType::FlagsChanged => {
                let change = self.modifiers.borrow_mut().changed(keycode(), flags());
                if let Some(change) = change {
                    (self.on)(change, "");
                }
            }
            CGEventType::LeftMouseDown => self.hold(1, true),
            CGEventType::LeftMouseUp => self.hold(1, false),
            CGEventType::RightMouseDown => self.hold(2, true),
            CGEventType::RightMouseUp => self.hold(2, false),
            CGEventType::OtherMouseDown | CGEventType::OtherMouseUp => {
                let number = CGEvent::integer_value_field(Some(event), CGEventField::MouseEventButtonNumber);
                if let 2..=4 = number {
                    self.hold(1 << number, kind == CGEventType::OtherMouseDown);
                }
            }
            // macOS turned the tap off: what was let go in between is unknown.
            CGEventType::TapDisabledByTimeout | CGEventType::TapDisabledByUserInput => {
                self.modifiers.borrow_mut().reset();
                self.buttons.set(0);
                (self.on)(InputEvent::Reset, "");
                if let Some(port) = self.port.get() {
                    CGEvent::tap_enable(port, true);
                }
            }
            _ => {}
        }
    }
}

unsafe extern "C-unwind" fn callback(_: CGEventTapProxy, kind: CGEventType, event: NonNull<CGEvent>, tap: *mut c_void) -> *mut CGEvent {
    // SAFETY: `tap` is the leaked `Tap` of `start`, used on this thread alone; the event lives for the call.
    unsafe { (*tap.cast::<Tap>()).take(kind, event.as_ref()) };
    event.as_ptr()
}

/// Listens on a thread of its own, for as long as the app lives. False without the permission.
pub fn start(on: OnInput) -> bool {
    if !allowed() {
        return false;
    }
    let (tell, started) = mpsc::channel();
    thread::spawn(move || {
        let tap: &'static Tap = Box::leak(Box::new(Tap { port: OnceCell::new(), modifiers: RefCell::default(), buttons: Cell::new(0), on }));
        let kinds = [
            CGEventType::KeyDown,
            CGEventType::KeyUp,
            CGEventType::FlagsChanged,
            CGEventType::LeftMouseDown,
            CGEventType::LeftMouseUp,
            CGEventType::RightMouseDown,
            CGEventType::RightMouseUp,
            CGEventType::OtherMouseDown,
            CGEventType::OtherMouseUp,
        ];
        let mask = kinds.iter().fold(0u64, |mask, kind| mask | 1 << kind.0);
        // SAFETY: the callback has the right signature, and `tap` is never freed.
        let port = unsafe {
            CGEvent::tap_create(
                CGEventTapLocation::SessionEventTap,
                CGEventTapPlacement::TailAppendEventTap,
                CGEventTapOptions::ListenOnly,
                mask,
                Some(callback),
                (&raw const *tap).cast_mut().cast(),
            )
        };
        let source = port.as_ref().and_then(|port| CFMachPort::new_run_loop_source(None, Some(port), 0));
        let (Some(port), Some(source), Some(run_loop)) = (port, source, CFRunLoop::current()) else {
            let _ = tell.send(false);
            return;
        };
        // SAFETY: reads a constant of the framework.
        run_loop.add_source(Some(&source), unsafe { kCFRunLoopCommonModes });
        CGEvent::tap_enable(&port, true);
        let _ = tap.port.set(port);
        let _ = tell.send(true);
        CFRunLoop::run();
    });
    started.recv().unwrap_or(false)
}
