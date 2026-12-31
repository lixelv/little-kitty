//! Which bud is in an ear. macOS knows it but tells only its own programs, so we listen to what AirPods
//! tell everyone around. For that the user must allow Bluetooth.
use std::sync::{Mutex, MutexGuard, PoisonError};
use std::time::{Duration, Instant};

use cat_core::{Advert, Bluetooth, Buds, advert};
use dispatch2::DispatchQueue;
use objc2::rc::Retained;
use objc2::runtime::{AnyObject, NSObject, NSObjectProtocol, ProtocolObject};
use objc2::{AllocAnyThread, define_class, msg_send};
use objc2_core_bluetooth::{CBAdvertisementDataManufacturerDataKey, CBCentralManager, CBCentralManagerDelegate, CBManager, CBManagerAuthorization, CBManagerState, CBPeripheral};
use objc2_foundation::{NSData, NSDictionary, NSNumber, NSString};

/// Weaker than this it is somebody else's.
const NEAR: i16 = -70;
/// One listens until they are heard, but no longer than this, and then rests: a radio that listens all the time costs power.
const LISTEN: Duration = Duration::from_secs(6);
const REST: Duration = Duration::from_secs(2);
/// What was heard holds for so long. After that nobody knows.
const HOLDS: Duration = Duration::from_secs(30);

/// The loudest since the listening began.
static LOUDEST: Mutex<Option<(i16, Advert)>> = Mutex::new(None);
static RADIO: Mutex<Option<Radio>> = Mutex::new(None);

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(PoisonError::into_inner)
}

define_class!(
    // SAFETY: NSObject has no subclassing requirements, and there is no Drop.
    #[unsafe(super(NSObject))]
    #[name = "LittleKittyBudsListener"]
    struct Listener;

    unsafe impl NSObjectProtocol for Listener {}

    unsafe impl CBCentralManagerDelegate for Listener {
        #[unsafe(method(centralManagerDidUpdateState:))]
        fn did_update_state(&self, _: &CBCentralManager) {}

        #[unsafe(method(centralManager:didDiscoverPeripheral:advertisementData:RSSI:))]
        fn did_discover(&self, _: &CBCentralManager, _: &CBPeripheral, data: &NSDictionary<NSString, AnyObject>, rssi: &NSNumber) {
            // SAFETY: reads a constant of the framework.
            let key = unsafe { CBAdvertisementDataManufacturerDataKey };
            let Some(heard) = data.objectForKey(key).and_then(|data| data.downcast::<NSData>().ok()).and_then(|data| advert(&data.to_vec())) else { return };
            let loud = rssi.as_i16();
            let mut loudest = lock(&LOUDEST);
            // 127 is "unknown".
            if (NEAR..0).contains(&loud) && loudest.is_none_or(|(best, _)| loud > best) {
                *loudest = Some((loud, heard));
            }
        }
    }
);

struct Radio {
    manager: Retained<CBCentralManager>,
    /// The manager does not keep it.
    _listener: Retained<Listener>,
    /// When it began to listen, or to rest; it has done neither yet.
    since: Option<Instant>,
    listens: bool,
    heard: Option<(Instant, Advert)>,
}

// SAFETY: the manager may be used from any thread when its delegate has a queue of its own, and here one thread at a time does.
unsafe impl Send for Radio {}

impl Radio {
    fn new() -> Radio {
        // SAFETY: the class has nothing to initialize.
        let listener: Retained<Listener> = unsafe { msg_send![Listener::alloc(), init] };
        let queue = DispatchQueue::new("little-kitty.buds", None);
        // SAFETY: the queue is serial, and the listener lives as long as the manager.
        let manager = unsafe { CBCentralManager::initWithDelegate_queue(CBCentralManager::alloc(), Some(ProtocolObject::from_ref(&*listener)), Some(&queue)) };
        Radio { manager, _listener: listener, since: None, listens: false, heard: None }
    }

    fn turn(&mut self, on: bool) {
        // SAFETY: plain calls, there are no options to be wrong.
        unsafe {
            if on {
                *lock(&LOUDEST) = None;
                self.manager.scanForPeripheralsWithServices_options(None, None);
            } else {
                self.manager.stopScan();
            }
        }
        (self.listens, self.since) = (on, Some(Instant::now()));
    }

    /// Called about once a second.
    fn ask(&mut self, models: &[u16]) -> Option<Advert> {
        // SAFETY: a plain getter.
        if unsafe { self.manager.state() } == CBManagerState::PoweredOn {
            let over = |time: Duration| self.since.is_none_or(|since| since.elapsed() >= time);
            if self.listens {
                let done = over(LISTEN);
                let found = lock(&LOUDEST).filter(|(_, heard)| models.contains(&heard.model));
                if let Some((_, heard)) = found {
                    self.heard = Some((Instant::now(), heard));
                }
                if found.is_some() || done {
                    self.turn(false);
                }
            } else if over(REST) {
                self.turn(true);
            }
        }
        self.heard.filter(|(at, _)| at.elapsed() < HOLDS).map(|(_, heard)| heard)
    }
}

pub fn bluetooth() -> Bluetooth {
    // SAFETY: a plain getter, it asks the user nothing.
    match unsafe { CBManager::authorization_class() } {
        CBManagerAuthorization::AllowedAlways => Bluetooth::Allowed,
        CBManagerAuthorization::NotDetermined => Bluetooth::Unasked,
        _ => Bluetooth::Denied,
    }
}

/// The first manager makes macOS ask.
pub fn request() {
    lock(&RADIO).get_or_insert_with(Radio::new);
}

/// Which buds of these models are in the ears; None if neither is.
pub fn in_ears(models: &[u16]) -> Option<Buds> {
    if bluetooth() != Bluetooth::Allowed {
        return Some(Buds::Both);
    }
    match lock(&RADIO).get_or_insert_with(Radio::new).ask(models) {
        Some(Advert { left: false, right: false, .. }) => None,
        Some(Advert { right: false, .. }) => Some(Buds::Left),
        Some(Advert { left: false, .. }) => Some(Buds::Right),
        _ => Some(Buds::Both),
    }
}

/// The AirPods are gone: nothing to listen to.
pub fn forget() {
    if let Some(radio) = lock(&RADIO).as_mut() {
        if radio.listens {
            radio.turn(false);
        }
        radio.heard = None;
    }
}
