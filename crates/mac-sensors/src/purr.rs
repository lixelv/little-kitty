//! The purr itself.
use std::cell::RefCell;

use objc2::AnyThread;
use objc2::rc::Retained;
use objc2_app_kit::NSSound;
use objc2_foundation::NSData;

thread_local! {
    /// The main thread's.
    static SOUND: RefCell<Option<Retained<NSSound>>> = const { RefCell::new(None) };
}

/// Without a sound to play it is only silent.
pub fn play(level: f32) {
    SOUND.with_borrow_mut(|sound| {
        if level <= 0. {
            if let Some(sound) = sound.take() {
                sound.stop();
            }
            return;
        }
        if sound.is_none() {
            *sound = NSSound::initWithData(NSSound::alloc(), &NSData::with_bytes(cat_core::PURR));
            if let Some(sound) = sound {
                sound.setLoops(true);
                sound.setVolume(level);
                sound.play();
            }
        }
        if let Some(sound) = sound {
            sound.setVolume(level);
        }
    });
}
