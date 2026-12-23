use objc2_core_audio::{
    kAudioDevicePropertyModelUID, kAudioDevicePropertyTransportType, kAudioDeviceTransportTypeBluetooth, kAudioDeviceTransportTypeBluetoothLE, kAudioHardwarePropertyDevices,
};

use crate::audio::{number, objects, text};

/// `ModelUID` of every Bluetooth sound device connected to this Mac, playing or not.
pub fn bluetooth_models() -> Vec<String> {
    objects(kAudioHardwarePropertyDevices)
        .into_iter()
        .filter(
            |device| matches!(number(*device, kAudioDevicePropertyTransportType), Some(t) if t == kAudioDeviceTransportTypeBluetooth || t == kAudioDeviceTransportTypeBluetoothLE),
        )
        .filter_map(|device| text(device, kAudioDevicePropertyModelUID))
        .collect()
}
