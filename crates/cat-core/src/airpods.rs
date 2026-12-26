/// Apple's Bluetooth vendor id.
const APPLE: &str = "4c";
/// Buds only: AirPods Max (200a, 201f) look like headphones and count as them.
/// 2014 and 2024 (both Pro 2) are confirmed, the others are to be checked with `examples/probe.rs`.
const MODELS: [&str; 9] = ["2002", "200f", "2013", "200e", "2014", "2024", "2019", "201b", "2027"];

/// By Core Audio's `ModelUID` of a Bluetooth device, "<product> <vendor>" in hex: a name can be changed, a model cannot.
pub fn is_airpods(model_uid: &str) -> bool {
    let uid = model_uid.to_ascii_lowercase();
    let Some((model, vendor)) = uid.split_once(' ') else { return false };
    vendor == APPLE && MODELS.contains(&model)
}

/// The same model as a number, as AirPods tell it over the air.
pub fn model_of(model_uid: &str) -> Option<u16> {
    u16::from_str_radix(model_uid.split_once(' ')?.0, 16).ok()
}

/// What AirPods tell everyone around, without a connection: which model they are and which buds are in the ears.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Advert {
    pub model: u16,
    pub left: bool,
    pub right: bool,
}

/// From a Bluetooth LE advertisement's manufacturer data: Apple's id, message 7, its length, "paired", the model, the
/// state, and the batteries, which the cat does not need. Apple does not describe it; LibrePods and CAPod read it so.
pub fn advert(data: &[u8]) -> Option<Advert> {
    let &[0x4c, 0x00, 0x07, 0x19, 0x01, low, high, state, ..] = data else { return None };
    let is = |bit: u8| state & 1 << bit != 0;
    // Bit 1 is about the bud that speaks, bit 3 about the other. Bit 5: the left one is the main one, bit 6: it is the
    // bud in the case that speaks, so the other one is the main.
    let left_speaks = is(5) != is(6);
    let (left, right) = if left_speaks { (is(1), is(3)) } else { (is(3), is(1)) };
    Some(Advert { model: u16::from_le_bytes([low, high]), left, right })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn airpods_are_known_by_their_model() {
        for uid in ["2014 4c", "2024 4c", "2014 4C"] {
            assert!(is_airpods(uid), "{uid}");
        }
    }

    #[test]
    fn a_model_is_a_number_over_the_air() {
        assert_eq!(model_of("2024 4c"), Some(0x2024));
        assert_eq!(model_of("Built-in"), None);
    }

    /// States of real ones: hexway (apple_bleee) wrote down what each of them means.
    #[test]
    fn the_air_tells_which_bud_is_in_an_ear() {
        let ears = |state: u8| {
            let mut data = vec![0x4c, 0x00, 0x07, 0x19, 0x01, 0x24, 0x20, state];
            data.resize(29, 0);
            let heard = advert(&data).unwrap();
            assert_eq!(heard.model, 0x2024);
            (heard.left, heard.right)
        };
        for both in [0x2b, 0x0b] {
            assert_eq!(ears(both), (true, true), "{both:x}");
        }
        // The other bud is in the case, and either of the two may speak.
        assert_eq!(ears(0x13), (false, true));
        assert_eq!(ears(0x73), (false, true));
        assert_eq!(ears(0x33), (true, false));
        assert_eq!(ears(0x53), (true, false));
        // Both are out, or both are in the case.
        for none in [0x01, 0x21, 0x55, 0x75] {
            assert_eq!(ears(none), (false, false), "{none:x}");
        }
    }

    #[test]
    fn what_others_say_is_not_about_airpods() {
        for data in [
            &[][..],
            &[0x4c, 0x00],
            &[0x4c, 0x00, 0x10, 0x05, 0x01, 0x24, 0x20, 0x2b],
            &[0x75, 0x00, 0x07, 0x19, 0x01, 0x24, 0x20, 0x2b],
            &[0x4c, 0x00, 0x07, 0x19, 0x01, 0x24, 0x20],
        ] {
            assert_eq!(advert(data), None);
        }
    }

    #[test]
    fn airpods_max_and_other_devices_are_not_airpods() {
        for uid in ["200a 4c", "201f 4c", "2014 5d", "2014", "", "MacBook Pro Speakers"] {
            assert!(!is_airpods(uid), "{uid}");
        }
    }
}
