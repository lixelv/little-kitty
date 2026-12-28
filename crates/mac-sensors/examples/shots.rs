//! Screenshots as the cat hears of them, for half a minute: `cargo run -p mac-sensors --example shots [file to write to]`.
//! Started with `open` as an app of its own it has the permissions of an app, not those of the terminal.

#[cfg(target_os = "macos")]
fn main() {
    use cat_core::Sensors;
    use objc2_core_foundation::{CFRunLoop, kCFRunLoopDefaultMode};
    use std::io::Write;

    let mut out: Box<dyn Write> = match std::env::args().nth(1) {
        Some(file) => Box::new(std::fs::File::create(file).expect("a file to write to")),
        None => Box::new(std::io::stdout()),
    };
    let _ = writeln!(out, "looking");
    // macOS may ask the user now.
    let _ = writeln!(out, "in {:?}", mac_sensors::MacSensors.shots_folder());
    let out = std::cell::RefCell::new(out);
    mac_sensors::MacSensors.start_shots(Box::new(move |file| {
        let _ = writeln!(out.borrow_mut(), "{}", file.display());
    }));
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
