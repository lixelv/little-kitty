//! The purr itself. Windows plays a wave from memory as loud as it is, so it is made quieter beforehand and does not fade.
use std::sync::OnceLock;
use std::sync::atomic::{AtomicBool, Ordering};

use windows::Win32::Media::Audio::{PlaySoundW, SND_ASYNC, SND_LOOP, SND_MEMORY, SND_NODEFAULT};
use windows::core::PCWSTR;

/// Before the samples, 16 bits each.
const HEADER: usize = 44;
const LOUD: f32 = 0.4;

static ON: AtomicBool = AtomicBool::new(false);

pub fn play(level: f32) {
    static WAVE: OnceLock<Vec<u8>> = OnceLock::new();
    let on = level > 0.;
    if ON.swap(on, Ordering::Relaxed) == on {
        return;
    }
    if !on {
        // SAFETY: no name stops what is playing.
        let _ = unsafe { PlaySoundW(PCWSTR::null(), None, SND_ASYNC) };
        return;
    }
    let wave = WAVE.get_or_init(|| {
        let (header, samples) = cat_core::PURR.split_at(HEADER);
        let quiet = samples.as_chunks().0.iter().flat_map(|s| ((f32::from(i16::from_le_bytes(*s)) * LOUD) as i16).to_le_bytes());
        header.iter().copied().chain(quiet).collect()
    });
    // SAFETY: the wave is never freed, Windows may read it for as long as it plays.
    let _ = unsafe { PlaySoundW(PCWSTR(wave.as_ptr().cast()), None, SND_MEMORY | SND_ASYNC | SND_LOOP | SND_NODEFAULT) };
}
