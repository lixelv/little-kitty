//! What happens around the cat, for half a minute: `cargo run -p mac-sensors --example signals`.

#[cfg(target_os = "macos")]
fn main() {
    use cat_core::Sensors;
    use objc2_core_foundation::{CFRunLoop, kCFRunLoopDefaultMode};

    mac_sensors::MacSensors.start_signals(std::sync::Arc::new(|signal| println!("{signal:?}")));
    let until = std::time::Instant::now() + std::time::Duration::from_secs(30);
    while std::time::Instant::now() < until {
        // SAFETY: reads a constant of the framework.
        CFRunLoop::run_in_mode(unsafe { kCFRunLoopDefaultMode }, 0.2, false);
    }
}

#[cfg(not(target_os = "macos"))]
fn main() {
    println!("this one is for macOS");
}
