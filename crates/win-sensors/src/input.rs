//! The keyboard and the mouse's buttons, in every app, by raw input: unlike a hook it cannot hold anyone's input up.
use std::cell::RefCell;
use std::ffi::c_void;
use std::sync::mpsc;
use std::thread;

use cat_core::{InputEvent, OnInput, code_of_scan};
use windows::Win32::Foundation::{HWND, LPARAM, LRESULT, WPARAM};
use windows::Win32::System::LibraryLoader::GetModuleHandleW;
use windows::Win32::UI::Input::KeyboardAndMouse::{
    GetAsyncKeyState, GetKeyboardLayout, MAPVK_VK_TO_VSC_EX, MapVirtualKeyW, ToUnicodeEx, VIRTUAL_KEY, VK_CONTROL, VK_LBUTTON, VK_LCONTROL, VK_LMENU, VK_LSHIFT, VK_MBUTTON,
    VK_MENU, VK_PACKET, VK_RBUTTON, VK_RCONTROL, VK_RMENU, VK_RSHIFT, VK_SHIFT, VK_XBUTTON1, VK_XBUTTON2,
};
use windows::Win32::UI::Input::{
    GetRawInputData, HRAWINPUT, RAWINPUT, RAWINPUTDEVICE, RAWINPUTHEADER, RAWKEYBOARD, RID_INPUT, RIDEV_INPUTSINK, RIM_TYPEKEYBOARD, RIM_TYPEMOUSE, RegisterRawInputDevices,
};
use windows::Win32::UI::WindowsAndMessaging::{
    CreateWindowExW, DefWindowProcW, DispatchMessageW, GetForegroundWindow, GetMessageW, GetSystemMetrics, GetWindowThreadProcessId, HWND_MESSAGE, MSG, RI_KEY_BREAK, RI_KEY_E0,
    RI_KEY_E1, RegisterClassW, SM_SWAPBUTTON, SetTimer, WINDOW_EX_STYLE, WINDOW_STYLE, WM_INPUT, WM_TIMER, WNDCLASSW,
};
use windows::core::{Result, w};

struct Held {
    code: &'static str,
    key: VIRTUAL_KEY,
}

/// The mouse's buttons: the bit when it is held, the raw input's flags of its press and release, its key.
const BUTTONS: [(u8, u16, u16, VIRTUAL_KEY); 3] = [(1, 0x1, 0x2, VK_LBUTTON), (2, 0x4, 0x8, VK_RBUTTON), (4, 0x10, 0x20, VK_MBUTTON)];
/// The two at the side share their flags and are told apart by the data.
const SIDE_DOWN: u16 = 0x40;
const SIDE_UP: u16 = 0x80;

struct Listener {
    on: OnInput,
    held: Vec<Held>,
    /// The buttons as they are on the mouse, not swapped for the left hand.
    buttons: u8,
}

fn is_down(key: VIRTUAL_KEY) -> bool {
    // SAFETY: only reads a state.
    unsafe { GetAsyncKeyState(i32::from(key.0)) < 0 }
}

/// The two Shifts have one virtual key in the raw input.
fn own_key(code: &str, key: u16) -> VIRTUAL_KEY {
    match code {
        "ShiftLeft" => VK_LSHIFT,
        "ShiftRight" => VK_RSHIFT,
        "ControlLeft" => VK_LCONTROL,
        "ControlRight" => VK_RCONTROL,
        "AltLeft" => VK_LMENU,
        "AltRight" => VK_RMENU,
        _ => VIRTUAL_KEY(key),
    }
}

impl Listener {
    fn holds(&self, codes: [&str; 2]) -> bool {
        self.held.iter().any(|k| codes.contains(&k.code))
    }

    /// What the key writes in the layout of the window in front. Capitals do not matter to those who ask.
    fn text(&self, key: u16, scan: u16) -> String {
        let alt_gr = self.holds(["AltRight"; 2]);
        if self.holds(["MetaLeft", "MetaRight"]) || (!alt_gr && (self.holds(["ControlLeft", "ControlRight"]) || self.holds(["AltLeft"; 2]))) {
            return String::new();
        }
        let mut state = [0u8; 256];
        let mut press = |key: VIRTUAL_KEY| state[usize::from(key.0)] = 0x80;
        if self.holds(["ShiftLeft", "ShiftRight"]) {
            press(VK_SHIFT);
        }
        if alt_gr {
            press(VK_CONTROL);
            press(VK_MENU);
        }
        // 4: the keyboard's own state is left alone, or accents typed by the user would break.
        const LEAVE_STATE: u32 = 4;
        let mut units = [0u16; 8];
        // SAFETY: the buffers are as long as they say.
        let length = unsafe {
            let layout = GetKeyboardLayout(GetWindowThreadProcessId(GetForegroundWindow(), None));
            ToUnicodeEx(u32::from(key), u32::from(scan), &state, &mut units, LEAVE_STATE, Some(layout))
        };
        String::from_utf16_lossy(&units[..usize::try_from(length).unwrap_or(0).min(units.len())])
    }

    fn key(&mut self, raw: &RAWKEYBOARD) {
        // 0xFF is a part of a longer sequence, a packet is a letter without a key.
        if raw.VKey == 0xFF || raw.VKey == VK_PACKET.0 {
            return;
        }
        let flags = u32::from(raw.Flags);
        let scan = match raw.MakeCode {
            // Made up by a program that named only the virtual key.
            // SAFETY: a plain table lookup.
            0 => unsafe { MapVirtualKeyW(u32::from(raw.VKey), MAPVK_VK_TO_VSC_EX) as u16 },
            make if flags & RI_KEY_E0 != 0 => make | 0xE000,
            make => make,
        };
        let code = if flags & RI_KEY_E1 != 0 { Some("Pause") } else { code_of_scan(scan) };
        let Some(code) = code else { return };
        let before = self.held.iter().position(|k| k.code == code);
        if flags & RI_KEY_BREAK != 0 {
            if let Some(at) = before {
                self.held.remove(at);
            }
            return (self.on)(InputEvent::KeyUp { code }, "");
        }
        if before.is_none() {
            self.held.push(Held { code, key: own_key(code, raw.VKey) });
        }
        let down = InputEvent::KeyDown {
            code,
            repeat: before.is_some(),
            meta: self.holds(["MetaLeft", "MetaRight"]),
            ctrl: self.holds(["ControlLeft", "ControlRight"]),
            alt: self.holds(["AltLeft", "AltRight"]),
        };
        (self.on)(down, &self.text(raw.VKey, scan));
    }

    fn hold(&mut self, buttons: u8) {
        if buttons == self.buttons {
            return;
        }
        self.buttons = buttons;
        // SAFETY: only reads a setting.
        let swapped = unsafe { GetSystemMetrics(SM_SWAPBUTTON) != 0 };
        let held = if swapped { buttons & !3 | (buttons & 1) << 1 | (buttons & 2) >> 1 } else { buttons };
        (self.on)(InputEvent::Buttons { held }, "");
    }

    fn mouse(&mut self, flags: u16, data: u16) {
        let mut held = self.buttons;
        for (bit, down, up, _) in BUTTONS {
            if flags & down != 0 {
                held |= bit;
            }
            if flags & up != 0 {
                held &= !bit;
            }
        }
        let side = ((data & 3) << 3) as u8;
        if flags & SIDE_DOWN != 0 {
            held |= side;
        }
        if flags & SIDE_UP != 0 {
            held &= !side;
        }
        self.hold(held);
    }

    /// The lock screen and windows of the administrator take the releases to themselves: what is no longer down is let go.
    fn check(&mut self) {
        let (held, gone): (Vec<_>, Vec<_>) = std::mem::take(&mut self.held).into_iter().partition(|k| is_down(k.key));
        self.held = held;
        for key in gone {
            (self.on)(InputEvent::KeyUp { code: key.code }, "");
        }
        if self.buttons != 0 {
            let keys = BUTTONS.iter().map(|(bit, _, _, key)| (*bit, *key)).chain([(8, VK_XBUTTON1), (16, VK_XBUTTON2)]);
            let down = keys.filter(|(_, key)| is_down(*key)).fold(0, |all, (bit, _)| all | bit);
            self.hold(self.buttons & down);
        }
    }

    fn take(&mut self, input: HRAWINPUT) {
        let mut raw = RAWINPUT::default();
        let mut size = size_of::<RAWINPUT>() as u32;
        // SAFETY: there is room for `size` bytes, and the header says which part of the union is there.
        unsafe {
            let read = GetRawInputData(input, RID_INPUT, Some((&raw mut raw).cast::<c_void>()), &mut size, size_of::<RAWINPUTHEADER>() as u32);
            if read == u32::MAX || read == 0 {
                return;
            }
            if raw.header.dwType == RIM_TYPEKEYBOARD.0 {
                self.key(&raw.data.keyboard);
            } else if raw.header.dwType == RIM_TYPEMOUSE.0 {
                let buttons = raw.data.mouse.Anonymous.Anonymous;
                if buttons.usButtonFlags != 0 {
                    self.mouse(buttons.usButtonFlags, buttons.usButtonData);
                }
            }
        }
    }
}

thread_local!(static LISTENER: RefCell<Option<Listener>> = const { RefCell::new(None) });

unsafe extern "system" fn procedure(window: HWND, message: u32, w: WPARAM, l: LPARAM) -> LRESULT {
    if message == WM_INPUT || message == WM_TIMER {
        LISTENER.with_borrow_mut(|listener| {
            if let Some(listener) = listener {
                if message == WM_INPUT { listener.take(HRAWINPUT(l.0 as *mut c_void)) } else { listener.check() }
            }
        });
    }
    // SAFETY: passes on what it was given. After WM_INPUT this is what frees it.
    unsafe { DefWindowProcW(window, message, w, l) }
}

/// A window nobody sees: raw input comes only to a window.
fn open() -> Result<()> {
    // SAFETY: the class and its procedure live as long as the program.
    unsafe {
        let instance = GetModuleHandleW(None)?.into();
        let class = WNDCLASSW { lpfnWndProc: Some(procedure), hInstance: instance, lpszClassName: w!("LittleKittyInput"), ..Default::default() };
        RegisterClassW(&class);
        let window = CreateWindowExW(WINDOW_EX_STYLE(0), class.lpszClassName, w!(""), WINDOW_STYLE(0), 0, 0, 0, 0, Some(HWND_MESSAGE), None, Some(instance), None)?;
        // Of the generic desktop: 2 is a mouse, 6 a keyboard.
        let devices = [2, 6].map(|usage| RAWINPUTDEVICE { usUsagePage: 1, usUsage: usage, dwFlags: RIDEV_INPUTSINK, hwndTarget: window });
        RegisterRawInputDevices(&devices, size_of::<RAWINPUTDEVICE>() as u32)?;
        SetTimer(Some(window), 1, 1000, None);
    }
    Ok(())
}

/// Listens on a thread of its own, for as long as the app lives.
pub fn start(on: OnInput) -> bool {
    let (tell, started) = mpsc::channel();
    thread::spawn(move || {
        LISTENER.set(Some(Listener { on, held: Vec::new(), buttons: 0 }));
        let opened = open().is_ok();
        let _ = tell.send(opened);
        let mut message = MSG::default();
        // SAFETY: an ordinary loop over this thread's messages.
        while opened && unsafe { GetMessageW(&mut message, None, 0, 0) }.0 > 0 {
            unsafe { DispatchMessageW(&message) };
        }
    });
    started.recv().unwrap_or(false)
}
