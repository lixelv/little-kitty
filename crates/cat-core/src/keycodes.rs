use crate::InputEvent;

/// macOS virtual key codes (HIToolbox/Events.h) as the browser's `KeyboardEvent.code`. By place, so any layout will do.
#[rustfmt::skip]
const CODES: [(u16, &str); 114] = [
    (0, "KeyA"), (1, "KeyS"), (2, "KeyD"), (3, "KeyF"), (4, "KeyH"), (5, "KeyG"), (6, "KeyZ"), (7, "KeyX"),
    (8, "KeyC"), (9, "KeyV"), (10, "IntlBackslash"), (11, "KeyB"), (12, "KeyQ"), (13, "KeyW"), (14, "KeyE"), (15, "KeyR"),
    (16, "KeyY"), (17, "KeyT"), (18, "Digit1"), (19, "Digit2"), (20, "Digit3"), (21, "Digit4"), (22, "Digit6"), (23, "Digit5"),
    (24, "Equal"), (25, "Digit9"), (26, "Digit7"), (27, "Minus"), (28, "Digit8"), (29, "Digit0"), (30, "BracketRight"), (31, "KeyO"),
    (32, "KeyU"), (33, "BracketLeft"), (34, "KeyI"), (35, "KeyP"), (36, "Enter"), (37, "KeyL"), (38, "KeyJ"), (39, "Quote"),
    (40, "KeyK"), (41, "Semicolon"), (42, "Backslash"), (43, "Comma"), (44, "Slash"), (45, "KeyN"), (46, "KeyM"), (47, "Period"),
    (48, "Tab"), (49, "Space"), (50, "Backquote"), (51, "Backspace"), (53, "Escape"),
    (54, "MetaRight"), (55, "MetaLeft"), (56, "ShiftLeft"), (58, "AltLeft"), (59, "ControlLeft"), (60, "ShiftRight"), (61, "AltRight"), (62, "ControlRight"),
    (65, "NumpadDecimal"), (67, "NumpadMultiply"), (69, "NumpadAdd"), (75, "NumpadDivide"), (76, "NumpadEnter"), (78, "NumpadSubtract"), (81, "NumpadEqual"),
    (82, "Numpad0"), (83, "Numpad1"), (84, "Numpad2"), (85, "Numpad3"), (86, "Numpad4"), (87, "Numpad5"), (88, "Numpad6"), (89, "Numpad7"), (91, "Numpad8"), (92, "Numpad9"),
    (115, "Home"), (116, "PageUp"), (117, "Delete"), (119, "End"), (121, "PageDown"), (123, "ArrowLeft"), (124, "ArrowRight"), (125, "ArrowDown"), (126, "ArrowUp"),
    (122, "F1"), (120, "F2"), (99, "F3"), (118, "F4"), (96, "F5"), (97, "F6"), (98, "F7"), (100, "F8"), (101, "F9"), (109, "F10"), (103, "F11"), (111, "F12"),
    (105, "F13"), (107, "F14"), (113, "F15"), (106, "F16"), (64, "F17"), (79, "F18"), (80, "F19"), (90, "F20"),
    (57, "CapsLock"), (63, "Fn"), (71, "NumLock"), (110, "ContextMenu"), (114, "Insert"), (93, "IntlYen"), (94, "IntlRo"),
];

pub fn code_of(keycode: u16) -> Option<&'static str> {
    CODES.iter().find(|(k, _)| *k == keycode).map(|(_, code)| *code)
}

/// Windows scan codes the same way. Those with the prefix E0 are 0xE0xx.
#[rustfmt::skip]
const SCANS: [(u16, &str); 131] = [
    (0x01, "Escape"), (0x02, "Digit1"), (0x03, "Digit2"), (0x04, "Digit3"), (0x05, "Digit4"), (0x06, "Digit5"), (0x07, "Digit6"), (0x08, "Digit7"),
    (0x09, "Digit8"), (0x0A, "Digit9"), (0x0B, "Digit0"), (0x0C, "Minus"), (0x0D, "Equal"), (0x0E, "Backspace"), (0x0F, "Tab"),
    (0x10, "KeyQ"), (0x11, "KeyW"), (0x12, "KeyE"), (0x13, "KeyR"), (0x14, "KeyT"), (0x15, "KeyY"), (0x16, "KeyU"), (0x17, "KeyI"), (0x18, "KeyO"), (0x19, "KeyP"),
    (0x1A, "BracketLeft"), (0x1B, "BracketRight"), (0x1C, "Enter"), (0x1D, "ControlLeft"),
    (0x1E, "KeyA"), (0x1F, "KeyS"), (0x20, "KeyD"), (0x21, "KeyF"), (0x22, "KeyG"), (0x23, "KeyH"), (0x24, "KeyJ"), (0x25, "KeyK"), (0x26, "KeyL"),
    (0x27, "Semicolon"), (0x28, "Quote"), (0x29, "Backquote"), (0x2A, "ShiftLeft"), (0x2B, "Backslash"),
    (0x2C, "KeyZ"), (0x2D, "KeyX"), (0x2E, "KeyC"), (0x2F, "KeyV"), (0x30, "KeyB"), (0x31, "KeyN"), (0x32, "KeyM"),
    (0x33, "Comma"), (0x34, "Period"), (0x35, "Slash"), (0x36, "ShiftRight"), (0x37, "NumpadMultiply"), (0x38, "AltLeft"), (0x39, "Space"), (0x3A, "CapsLock"),
    (0x3B, "F1"), (0x3C, "F2"), (0x3D, "F3"), (0x3E, "F4"), (0x3F, "F5"), (0x40, "F6"), (0x41, "F7"), (0x42, "F8"), (0x43, "F9"), (0x44, "F10"), (0x57, "F11"), (0x58, "F12"),
    (0x64, "F13"), (0x65, "F14"), (0x66, "F15"), (0x67, "F16"), (0x68, "F17"), (0x69, "F18"), (0x6A, "F19"), (0x6B, "F20"), (0x6C, "F21"), (0x6D, "F22"), (0x6E, "F23"), (0x76, "F24"),
    (0x45, "NumLock"), (0x46, "ScrollLock"),
    (0x47, "Numpad7"), (0x48, "Numpad8"), (0x49, "Numpad9"), (0x4A, "NumpadSubtract"), (0x4B, "Numpad4"), (0x4C, "Numpad5"), (0x4D, "Numpad6"), (0x4E, "NumpadAdd"),
    (0x4F, "Numpad1"), (0x50, "Numpad2"), (0x51, "Numpad3"), (0x52, "Numpad0"), (0x53, "NumpadDecimal"), (0x59, "NumpadEqual"), (0x7E, "NumpadComma"),
    (0x56, "IntlBackslash"), (0x70, "KanaMode"), (0x73, "IntlRo"), (0x79, "Convert"), (0x7B, "NonConvert"), (0x7D, "IntlYen"),
    (0xE01C, "NumpadEnter"), (0xE01D, "ControlRight"), (0xE035, "NumpadDivide"), (0xE037, "PrintScreen"), (0xE038, "AltRight"), (0xE046, "Pause"),
    (0xE047, "Home"), (0xE048, "ArrowUp"), (0xE049, "PageUp"), (0xE04B, "ArrowLeft"), (0xE04D, "ArrowRight"), (0xE04F, "End"), (0xE050, "ArrowDown"), (0xE051, "PageDown"),
    (0xE052, "Insert"), (0xE053, "Delete"), (0xE05B, "MetaLeft"), (0xE05C, "MetaRight"), (0xE05D, "ContextMenu"),
    (0xE010, "MediaTrackPrevious"), (0xE019, "MediaTrackNext"), (0xE022, "MediaPlayPause"), (0xE024, "MediaStop"),
    (0xE020, "AudioVolumeMute"), (0xE02E, "AudioVolumeDown"), (0xE030, "AudioVolumeUp"),
];

pub fn code_of_scan(scan: u16) -> Option<&'static str> {
    SCANS.iter().find(|(k, _)| *k == scan).map(|(_, code)| *code)
}

const SHIFT: u64 = 0x2_0000;
const CONTROL: u64 = 0x4_0000;
const ALT: u64 = 0x8_0000;
const COMMAND: u64 = 0x10_0000;
const FN: u64 = 0x80_0000;

/// A key going down, with the modifiers held at that moment (`CGEventFlags`).
pub fn key_down(code: &'static str, repeat: bool, flags: u64) -> InputEvent {
    InputEvent::KeyDown { code, repeat, meta: flags & COMMAND != 0, ctrl: flags & CONTROL != 0, alt: flags & ALT != 0 }
}

/// macOS reports modifiers as "the flags changed", without saying whether the key went down or up.
#[derive(Default)]
pub struct Modifiers {
    held: Vec<u16>,
}

impl Modifiers {
    pub fn changed(&mut self, keycode: u16, flags: u64) -> Option<InputEvent> {
        let flag = match keycode {
            54 | 55 => COMMAND,
            56 | 60 => SHIFT,
            58 | 61 => ALT,
            59 | 62 => CONTROL,
            63 => FN,
            _ => return None,
        };
        let code = code_of(keycode)?;
        let was = self.held.iter().position(|k| *k == keycode);
        if let Some(at) = was {
            self.held.remove(at);
        }
        if flags & flag == 0 || was.is_some() {
            return Some(InputEvent::KeyUp { code });
        }
        self.held.push(keycode);
        Some(key_down(code, false, flags))
    }

    pub fn reset(&mut self) {
        self.held.clear();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn up(code: &'static str) -> Option<InputEvent> {
        Some(InputEvent::KeyUp { code })
    }

    #[test]
    fn keys_have_the_browsers_codes() {
        let known = [
            (0, "KeyA"),
            (12, "KeyQ"),
            (6, "KeyZ"),
            (29, "Digit0"),
            (49, "Space"),
            (36, "Enter"),
            (51, "Backspace"),
            (48, "Tab"),
            (53, "Escape"),
            (123, "ArrowLeft"),
            (55, "MetaLeft"),
        ];
        for (keycode, code) in known {
            assert_eq!(code_of(keycode), Some(code));
        }
        assert_eq!(code_of(999), None);
    }

    #[test]
    fn windows_scan_codes_are_the_same_places() {
        let known = [(0x1E, "KeyA"), (0x10, "KeyQ"), (0x39, "Space"), (0x1C, "Enter"), (0xE01C, "NumpadEnter"), (0x4B, "Numpad4"), (0xE04B, "ArrowLeft"), (0xE05B, "MetaLeft")];
        for (scan, code) in known {
            assert_eq!(code_of_scan(scan), Some(code));
        }
        // The Shift that Windows makes up around the arrows.
        assert_eq!(code_of_scan(0xE02A), None);
    }

    #[test]
    fn no_key_is_there_twice() {
        for codes in [&CODES[..], &SCANS[..]] {
            for (i, (number, code)) in codes.iter().enumerate() {
                assert!(codes[..i].iter().all(|(n, c)| n != number && c != code), "{code}");
            }
        }
    }

    // The flag says only "some Shift is down", so it stays until the second one goes up.
    #[test]
    fn a_modifier_goes_up_while_its_twin_is_held() {
        let mut m = Modifiers::default();
        assert!(matches!(m.changed(56, SHIFT), Some(InputEvent::KeyDown { code: "ShiftLeft", .. })));
        assert!(matches!(m.changed(60, SHIFT), Some(InputEvent::KeyDown { code: "ShiftRight", .. })));
        assert_eq!(m.changed(56, SHIFT), up("ShiftLeft"));
        assert_eq!(m.changed(60, 0), up("ShiftRight"));
    }

    #[test]
    fn a_modifier_carries_the_flags() {
        let down = Modifiers::default().changed(55, COMMAND);
        assert_eq!(down, Some(InputEvent::KeyDown { code: "MetaLeft", repeat: false, meta: true, ctrl: false, alt: false }));
    }

    // Its release was missed (a password was typed): the next press must not read as a release.
    #[test]
    fn after_a_reset_a_modifier_is_pressed_anew() {
        let mut m = Modifiers::default();
        m.changed(55, COMMAND);
        m.reset();
        assert!(matches!(m.changed(55, COMMAND), Some(InputEvent::KeyDown { .. })));
    }

    #[test]
    fn caps_lock_is_not_held() {
        let mut m = Modifiers::default();
        assert_eq!(m.changed(57, 0x1_0000), None);
        assert!(matches!(m.changed(63, FN), Some(InputEvent::KeyDown { code: "Fn", .. })));
        assert_eq!(m.changed(63, 0), up("Fn"));
    }
}
