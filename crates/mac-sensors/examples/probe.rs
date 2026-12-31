//! What this Mac tells about itself, for a minute: `cargo run -p mac-sensors --example probe`.
//! Keys are only counted, never shown.

#[cfg(target_os = "macos")]
fn main() {
    use std::process::Command;
    use std::sync::Arc;
    use std::sync::atomic::{AtomicU32, Ordering};
    use std::time::{Duration, Instant};

    use cat_core::{InputEvent, MediaTracker, Sensors, is_airpods};
    use mac_sensors::{MacSensors, bluetooth_models};
    use objc2_core_foundation::{CFRunLoop, CFRunLoopRunResult, kCFRunLoopDefaultMode};

    let version = Command::new("sw_vers").arg("-productVersion").output().map(|o| String::from_utf8_lossy(&o.stdout).trim().to_owned());
    println!("macOS {}", version.unwrap_or_default());
    let presses = Arc::new(AtomicU32::new(0));
    let count = presses.clone();
    let mut listening = false;
    if !MacSensors.input_allowed() {
        println!("Input Monitoring is not allowed for this terminal yet: allow it in System Settings and run again");
        MacSensors.request_input();
    } else {
        listening = MacSensors.start_input(Box::new(move |event| {
            if matches!(event, InputEvent::KeyDown { repeat: false, .. }) {
                count.fetch_add(1, Ordering::Relaxed);
            }
        }));
    }
    let mut tracker = MediaTracker::default();
    let start = Instant::now();
    for second in 0..60 {
        let open = MacSensors.audio_apps();
        let player = MacSensors.player();
        let now = start.elapsed();
        let shows = tracker.update(&open, player.as_ref(), MacSensors.tells_player(), &[], now).map(|source| MacSensors.shows(source)).unwrap_or_default();
        let media = tracker.see(shows, now);
        let asked = Instant::now();
        let (open_apps, battery, locked) = (MacSensors.apps(), MacSensors.battery(), MacSensors.locked());
        println!("     {} apps, one in front: {}, {battery:?}, locked: {locked:?}, asked in {:?}", open_apps.running.len(), open_apps.front.is_some(), asked.elapsed());
        println!("     {media:?} | player: {player:?} | {shows:?}");
        let apps: Vec<String> = open.iter().map(|a| format!("{}{}{}", a.bundle_id, if a.output { " plays" } else { "" }, if a.input { " listens" } else { "" })).collect();
        let devices: Vec<String> = bluetooth_models().iter().map(|uid| format!("{uid:?}{}", if is_airpods(uid) { " = AirPods" } else { "" })).collect();
        println!("{second:2} s | keys {} (tap {listening}, password {}) | sound: {apps:?} | bluetooth: {devices:?}", presses.load(Ordering::Relaxed), MacSensors.secure_input());
        // Not a sleep: Core Audio learns of new devices through the main thread's run loop.
        let until = Instant::now() + Duration::from_secs(1);
        while let Some(left) = until.checked_duration_since(Instant::now()) {
            // SAFETY: reads a constant of the framework.
            let ran = CFRunLoop::run_in_mode(unsafe { kCFRunLoopDefaultMode }, left.as_secs_f64(), false);
            if ran == CFRunLoopRunResult::Finished {
                std::thread::sleep(left);
            }
        }
    }
}

#[cfg(not(target_os = "macos"))]
fn main() {
    println!("the probe is for macOS");
}
