//! Is there a way out? Network.framework knows it by itself: nothing is sent.
use std::ffi::c_void;

use block2::{Block, RcBlock};
use cat_core::Signal;
use dispatch2::{DispatchQueue, DispatchRetained};

use crate::Tell;

#[link(name = "Network", kind = "framework")]
unsafe extern "C" {
    fn nw_path_monitor_create() -> *mut c_void;
    fn nw_path_monitor_set_update_handler(monitor: *mut c_void, handler: &Block<dyn Fn(*mut c_void)>);
    fn nw_path_monitor_set_queue(monitor: *mut c_void, queue: &DispatchQueue);
    fn nw_path_monitor_start(monitor: *mut c_void);
    fn nw_path_get_status(path: *mut c_void) -> i32;
}
const UNSATISFIED: i32 = 2;

pub fn start(tell: Tell) {
    let queue: DispatchRetained<DispatchQueue> = DispatchQueue::new("littlekitty.network", None);
    // SAFETY: the monitor is never let go and lives as long as the app; it keeps the block and the queue.
    let handler = RcBlock::new(move |path: *mut c_void| tell(Signal::Online(unsafe { nw_path_get_status(path) } != UNSATISFIED)));
    unsafe {
        let monitor = nw_path_monitor_create();
        nw_path_monitor_set_update_handler(monitor, &handler);
        nw_path_monitor_set_queue(monitor, &queue);
        nw_path_monitor_start(monitor);
    }
}
