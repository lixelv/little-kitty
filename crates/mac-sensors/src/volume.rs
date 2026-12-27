//! How loud the output is. Core Audio tells of every change on a thread of its own.
use std::ffi::c_void;
use std::ptr::{NonNull, null_mut};
use std::sync::{Mutex, OnceLock, PoisonError};

use cat_core::Signal;
use objc2_core_audio::{
    AudioObjectAddPropertyListener, AudioObjectID, AudioObjectPropertyAddress, AudioObjectRemovePropertyListener, kAudioDevicePropertyMute, kAudioHardwarePropertyDefaultOutputDevice,
    kAudioObjectPropertyElementMain, kAudioObjectPropertyScopeOutput,
};

use crate::Tell;
use crate::audio::{SYSTEM, address, number, read};

/// `kAudioHardwareServiceDeviceProperty_VirtualMainVolume`: what the slider of the system moves.
const MAIN_VOLUME: u32 = u32::from_be_bytes(*b"vmvc");

static TELL: OnceLock<Tell> = OnceLock::new();
static DEVICE: Mutex<AudioObjectID> = Mutex::new(0);

fn output(selector: u32) -> AudioObjectPropertyAddress {
    AudioObjectPropertyAddress { mSelector: selector, mScope: kAudioObjectPropertyScopeOutput, mElement: kAudioObjectPropertyElementMain }
}

/// None when it cannot be changed, as with a screen on HDMI.
fn volume(device: AudioObjectID) -> Option<(f32, bool)> {
    let mut level = 0f32;
    read(device, output(MAIN_VOLUME), NonNull::from(&mut level).cast(), size_of::<f32>())?;
    let mut mute = 0u32;
    let muted = read(device, output(kAudioDevicePropertyMute), NonNull::from(&mut mute).cast(), size_of::<u32>()).is_some() && mute != 0;
    Some((level, muted))
}

unsafe extern "C-unwind" fn changed(device: AudioObjectID, _: u32, _: NonNull<AudioObjectPropertyAddress>, _: *mut c_void) -> i32 {
    let current = *DEVICE.lock().unwrap_or_else(PoisonError::into_inner);
    if let (Some(tell), Some((level, muted)), true) = (TELL.get(), volume(device), device == current) {
        tell(Signal::Volume { level, muted });
    }
    0
}

unsafe extern "C-unwind" fn moved(_: AudioObjectID, _: u32, _: NonNull<AudioObjectPropertyAddress>, _: *mut c_void) -> i32 {
    follow();
    0
}

fn follow() {
    let now = number(SYSTEM, kAudioHardwarePropertyDefaultOutputDevice).unwrap_or(0);
    let was = std::mem::replace(&mut *DEVICE.lock().unwrap_or_else(PoisonError::into_inner), now);
    if was == now {
        return;
    }
    for selector in [MAIN_VOLUME, kAudioDevicePropertyMute] {
        let mut address = output(selector);
        // SAFETY: the listener is a plain function without data of its own. One that was not there is not removed.
        unsafe {
            if was != 0 {
                AudioObjectRemovePropertyListener(was, NonNull::from(&mut address), Some(changed), null_mut());
            }
            if now != 0 {
                AudioObjectAddPropertyListener(now, NonNull::from(&mut address), Some(changed), null_mut());
            }
        }
    }
    if let Some(tell) = TELL.get() {
        tell(Signal::Output(volume(now)));
    }
}

pub fn start(tell: Tell) {
    if TELL.set(tell).is_err() {
        return;
    }
    follow();
    // SAFETY: as above.
    unsafe { AudioObjectAddPropertyListener(SYSTEM, NonNull::from(&mut address(kAudioHardwarePropertyDefaultOutputDevice)), Some(moved), null_mut()) };
}
