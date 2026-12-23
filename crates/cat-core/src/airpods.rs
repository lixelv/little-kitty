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
    fn airpods_max_and_other_devices_are_not_airpods() {
        for uid in ["200a 4c", "201f 4c", "2014 5d", "2014", "", "MacBook Pro Speakers"] {
            assert!(!is_airpods(uid), "{uid}");
        }
    }
}
