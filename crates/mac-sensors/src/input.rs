//! The keyboard, the mouse's buttons and its wheel, in every app. The tap only listens. Keys go to the cat's page and nowhere else.
use std::cell::{Cell, OnceCell, RefCell};
use std::ffi::c_void;
use std::ptr::NonNull;
use std::sync::{Mutex, PoisonError, mpsc};
use std::thread;

use cat_core::{InputEvent, Modifiers, code_of, key_down};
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
    on: Box<dyn Fn(InputEvent) + Send>,
}

impl Tap {
    fn hold(&self, button: u8, down: bool) {
        let held = if down { self.buttons.get() | button } else { self.buttons.get() & !button };
        self.buttons.set(held);
        (self.on)(InputEvent::Buttons { held });
    }

    fn take(&self, kind: CGEventType, event: &CGEvent) {
        let keycode = || CGEvent::integer_value_field(Some(event), CGEventField::KeyboardEventKeycode) as u16;
        let flags = || CGEvent::flags(Some(event)).0;
        match kind {
            CGEventType::KeyDown => {
                if let Some(code) = code_of(keycode()) {
                    let repeat = CGEvent::integer_value_field(Some(event), CGEventField::KeyboardEventAutorepeat) != 0;
                    (self.on)(key_down(code, repeat, flags()));
                }
            }
            CGEventType::KeyUp => {
                if let Some(code) = code_of(keycode()) {
                    (self.on)(InputEvent::KeyUp { code });
                }
            }
            CGEventType::FlagsChanged => {
                let change = self.modifiers.borrow_mut().changed(keycode(), flags());
                if let Some(change) = change {
                    (self.on)(change);
                }
            }
            CGEventType::LeftMouseDown => self.hold(1, true),
            CGEventType::LeftMouseUp => self.hold(1, false),
            CGEventType::RightMouseDown => self.hold(2, true),
            CGEventType::RightMouseUp => self.hold(2, false),
            // Fingers that only rest on the trackpad scroll by nothing.
            CGEventType::ScrollWheel => {
                let moved = |field| CGEvent::integer_value_field(Some(event), field) != 0;
                if moved(CGEventField::ScrollWheelEventPointDeltaAxis1) || moved(CGEventField::ScrollWheelEventPointDeltaAxis2) {
                    (self.on)(InputEvent::Scroll);
                }
            }
            // macOS turned the tap off: what was let go in between is unknown.
            CGEventType::TapDisabledByTimeout | CGEventType::TapDisabledByUserInput => {
                self.modifiers.borrow_mut().reset();
                self.buttons.set(0);
                (self.on)(InputEvent::Reset);
                if let Some(port) = self.port.get() {
                    CGEvent::tap_enable(port, true);
                }
            }
            _ => {}
        }
    }
}

unsafe extern "C-unwind" fn callback(_: CGEventTapProxy, kind: CGEventType, event: NonNull<CGEvent>, tap: *mut c_void) -> *mut CGEvent {
    // SAFETY: `tap` is the `Tap` of `start`, used on this thread alone; the event lives for the call.
    unsafe { (*tap.cast::<Tap>()).take(kind, event.as_ref()) };
    event.as_ptr()
}

/// The run loop of the thread that listens.
struct Listening(CFRetained<CFRunLoop>);
// SAFETY: the only thing done to it from another thread is `CFRunLoop::stop`, which may be called from any.
unsafe impl Send for Listening {}

static LISTENING: Mutex<Option<Listening>> = Mutex::new(None);

/// Ends the thread of `start`: a tap whose permission was taken back does not come to life again.
pub fn stop() {
    if let Some(Listening(run_loop)) = LISTENING.lock().unwrap_or_else(PoisonError::into_inner).take() {
        run_loop.stop();
    }
}

/// Listens on a thread of its own, until `stop`. False without the permission.
pub fn start(on: Box<dyn Fn(InputEvent) + Send>) -> bool {
    if !allowed() {
        return false;
    }
    let (tell, started) = mpsc::channel();
    thread::spawn(move || {
        let tap = Box::new(Tap { port: OnceCell::new(), modifiers: RefCell::default(), buttons: Cell::new(0), on });
        let kinds = [
            CGEventType::KeyDown,
            CGEventType::KeyUp,
            CGEventType::FlagsChanged,
            CGEventType::LeftMouseDown,
            CGEventType::LeftMouseUp,
            CGEventType::RightMouseDown,
            CGEventType::RightMouseUp,
            CGEventType::ScrollWheel,
        ];
        let mask = kinds.iter().fold(0u64, |mask, kind| mask | 1 << kind.0);
        // SAFETY: the callback has the right signature, and `tap` is freed only after the port is invalid.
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
        *LISTENING.lock().unwrap_or_else(PoisonError::into_inner) = Some(Listening(run_loop));
        let _ = tell.send(true);
        CFRunLoop::run();
        // No more calls after this, so what they use may go.
        if let Some(port) = tap.port.get() {
            port.invalidate();
        }
    });
    started.recv().unwrap_or(false)
}
