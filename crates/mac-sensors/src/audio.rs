//! Core Audio's properties. Only who plays is asked, nothing is recorded, so no permission is needed.
use std::ffi::c_void;
use std::ptr::{NonNull, null};

use cat_core::AudioApp;
use objc2_core_audio::{
    AudioObjectGetPropertyData, AudioObjectGetPropertyDataSize, AudioObjectID, AudioObjectPropertyAddress, AudioObjectPropertySelector, kAudioHardwarePropertyProcessObjectList,
    kAudioObjectPropertyElementMain, kAudioObjectPropertyScopeGlobal, kAudioObjectSystemObject, kAudioProcessPropertyBundleID, kAudioProcessPropertyIsRunningInput,
    kAudioProcessPropertyIsRunningOutput, kAudioProcessPropertyPID,
};
use objc2_core_foundation::{CFRetained, CFString};

pub const SYSTEM: AudioObjectID = kAudioObjectSystemObject as AudioObjectID;

pub fn address(selector: AudioObjectPropertySelector) -> AudioObjectPropertyAddress {
    AudioObjectPropertyAddress { mSelector: selector, mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain }
}

/// Fills `out` with the property and returns how many bytes were written.
pub fn read(object: AudioObjectID, mut address: AudioObjectPropertyAddress, out: NonNull<c_void>, size: usize) -> Option<usize> {
    let mut size = u32::try_from(size).ok()?;
    // SAFETY: `out` has room for `size` bytes, and Core Audio writes no more than that.
    let status = unsafe { AudioObjectGetPropertyData(object, NonNull::from(&mut address), 0, null(), NonNull::from(&mut size), out) };
    (status == 0).then_some(size as usize)
}

pub fn number(object: AudioObjectID, selector: AudioObjectPropertySelector) -> Option<u32> {
    let mut value = 0u32;
    read(object, address(selector), NonNull::from(&mut value).cast(), size_of::<u32>())?;
    Some(value)
}

pub fn text(object: AudioObjectID, selector: AudioObjectPropertySelector) -> Option<String> {
    let mut value: *const CFString = null();
    read(object, address(selector), NonNull::from(&mut value).cast(), size_of::<*const CFString>())?;
    // SAFETY: the caller owns the string Core Audio returns.
    let value = unsafe { CFRetained::from_raw(NonNull::new(value.cast_mut())?) };
    Some(value.to_string())
}

pub fn objects(selector: AudioObjectPropertySelector) -> Vec<AudioObjectID> {
    let mut address = address(selector);
    let mut size = 0u32;
    // SAFETY: only the size is written.
    let status = unsafe { AudioObjectGetPropertyDataSize(SYSTEM, NonNull::from(&mut address), 0, null(), NonNull::from(&mut size)) };
    if status != 0 || size == 0 {
        return Vec::new();
    }
    let mut ids: Vec<AudioObjectID> = vec![0; size as usize / size_of::<AudioObjectID>()];
    let bytes = ids.len() * size_of::<AudioObjectID>();
    let read = read(SYSTEM, self::address(selector), NonNull::from(ids.as_mut_slice()).cast(), bytes).unwrap_or(0);
    // The list may have become shorter in between.
    ids.truncate(read / size_of::<AudioObjectID>());
    ids
}

/// The apps with sound open, without this one: its purring is no music. One that quits while it is being asked is left out.
pub fn apps() -> Vec<AudioApp> {
    objects(kAudioHardwarePropertyProcessObjectList)
        .into_iter()
        .filter_map(|process| {
            let output = number(process, kAudioProcessPropertyIsRunningOutput)? != 0;
            let input = number(process, kAudioProcessPropertyIsRunningInput)? != 0;
            (output || input).then(|| AudioApp {
                bundle_id: text(process, kAudioProcessPropertyBundleID).unwrap_or_default(),
                pid: number(process, kAudioProcessPropertyPID).unwrap_or(0),
                output,
                input,
            })
        })
        .filter(|app: &AudioApp| app.pid != std::process::id())
        .collect()
}
