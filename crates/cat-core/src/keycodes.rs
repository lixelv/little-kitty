use crate::InputEvent;

/// macOS virtual key codes (HIToolbox/Events.h) as the browser's `KeyboardEvent.code`. By place, so any layout will do.
#[rustfmt::skip]
const CODES: [(u16, &str); 87] = [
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
];

pub fn code_of(keycode: u16) -> Option<&'static str> {
    CODES.iter().find(|(k, _)| *k == keycode).map(|(_, code)| *code)
}

const SHIFT: u64 = 0x2_0000;
const CONTROL: u64 = 0x4_0000;
const ALT: u64 = 0x8_0000;
const COMMAND: u64 = 0x10_0000;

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
    fn caps_lock_and_fn_are_not_keys_of_the_cat() {
        let mut m = Modifiers::default();
        assert_eq!(m.changed(57, 0x1_0000), None);
        assert_eq!(m.changed(63, 0x80_0000), None);
    }
}
