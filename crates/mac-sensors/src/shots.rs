//! Pictures of the screen, as soon as they are saved: Spotlight knows which files are such, wherever they are kept.
//! They are not read, only their paths are taken.
use std::cell::RefCell;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};
use std::ptr::NonNull;

use block2::RcBlock;
use objc2::rc::Retained;
use objc2::runtime::{AnyObject, NSObjectProtocol, ProtocolObject};
use objc2_core_foundation::{CFBoolean, CFPreferencesAppSynchronize, CFPreferencesCopyAppValue, CFPreferencesSetAppValue, CFString};
use objc2_foundation::{
    NSArray, NSDate, NSMetadataItem, NSMetadataItemPathKey, NSMetadataQuery, NSMetadataQueryDidUpdateNotification, NSMetadataQueryUpdateAddedItemsKey, NSNotification,
    NSNotificationCenter, NSPredicate, NSString,
};

type Observer = Retained<ProtocolObject<dyn NSObjectProtocol>>;

thread_local! {
    /// It asks for as long as it lives, and is told of on this thread.
    static QUERY: RefCell<Option<(Retained<NSMetadataQuery>, Observer)>> = const { RefCell::new(None) };
}

/// The default is to wait a second before telling.
const TELL_WITHIN: f64 = 0.1;

pub(crate) fn start(on: Box<dyn Fn(PathBuf)>) {
    // SAFETY: it was added on this thread, and nobody else knows of it.
    if let Some((query, observer)) = QUERY.take() {
        query.stopQuery();
        unsafe { NSNotificationCenter::defaultCenter().removeObserver(observer.as_ref()) };
    }
    let query = NSMetadataQuery::new();
    // Only those from now on.
    let now = NSDate::now().timeIntervalSinceReferenceDate();
    query.setPredicate(Some(&predicate(&format!("kMDItemIsScreenCapture == 1 && kMDItemFSCreationDate > CAST({now}, \"NSDate\")"))));
    query.setNotificationBatchingInterval(TELL_WITHIN);
    let told = RcBlock::new(move |notification: NonNull<NSNotification>| {
        // SAFETY: the notification lives as long as the call, and its lists are as documented.
        let added = unsafe { notification.as_ref().userInfo().and_then(|info| info.objectForKey(NSMetadataQueryUpdateAddedItemsKey)) };
        let Some(added) = added.and_then(|added| added.downcast::<NSArray>().ok()) else { return };
        // Several screens are several files, the last one is shown.
        let last = added.iter().filter_map(|item| path_of(&item)).last();
        if let Some(path) = last {
            on(path);
        }
    });
    // SAFETY: the block is called on this thread, on which the query runs.
    let observer =
        unsafe { NSNotificationCenter::defaultCenter().addObserverForName_object_queue_usingBlock(Some(NSMetadataQueryDidUpdateNotification), Some(&query), None, &told) };
    if query.startQuery() {
        QUERY.set(Some((query, observer)));
    }
}

fn predicate(format: &str) -> Retained<NSPredicate> {
    // SAFETY: the format has no arguments.
    unsafe { NSPredicate::predicateWithFormat_argumentArray(&NSString::from_str(format), None) }
}

fn path_of(item: &AnyObject) -> Option<PathBuf> {
    let item = item.downcast_ref::<NSMetadataItem>()?;
    // SAFETY: the name is a constant of Foundation.
    let path = item.valueForAttribute(unsafe { NSMetadataItemPathKey })?.downcast::<NSString>().ok()?;
    Some(PathBuf::from(path.to_string()))
}

const APP: &str = "com.apple.screencapture";
const THUMBNAIL: &str = "show-thumbnail";
/// Newer systems have a folder of its own for the recordings; the second name is the older one.
const LOCATION: &[&str] = &["location-screenshot", "location"];

/// Where screenshots go. `location` is what the user has chosen, if anything.
fn folder_of(location: Option<&str>, home: &Path) -> PathBuf {
    match location.map(|to| to.strip_prefix("~/").map_or_else(|| PathBuf::from(to), |rest| home.join(rest))) {
        Some(folder) if folder.is_absolute() && folder.is_dir() => folder,
        _ => home.join("Desktop"),
    }
}

/// Spotlight says nothing of files in folders that the app may not open, and the desktop is one of them. Opening it is what makes
/// macOS ask the user, once, and this waits for the answer. None if the answer was no.
pub(crate) fn folder() -> Option<PathBuf> {
    let app = CFString::from_static_str(APP);
    CFPreferencesAppSynchronize(&app);
    let location = LOCATION.iter().find_map(|name| CFPreferencesCopyAppValue(&CFString::from_static_str(name), &app)?.downcast::<CFString>().ok());
    let location = location.map(|to| to.to_string());
    let folder = folder_of(location.as_deref(), &std::env::home_dir()?);
    match std::fs::read_dir(&folder) {
        Err(error) if error.kind() == ErrorKind::PermissionDenied => None,
        _ => Some(folder),
    }
}

/// The thumbnail in the corner is on unless somebody has switched it off, and until it goes there is no file.
pub(crate) fn wait() -> bool {
    let app = CFString::from_static_str(APP);
    CFPreferencesAppSynchronize(&app);
    CFPreferencesCopyAppValue(&CFString::from_static_str(THUMBNAIL), &app).and_then(|value| value.downcast::<CFBoolean>().ok()).is_none_or(|on| on.as_bool())
}

pub(crate) fn save_at_once() {
    let app = CFString::from_static_str(APP);
    // SAFETY: a boolean is what is kept there.
    unsafe { CFPreferencesSetAppValue(&CFString::from_static_str(THUMBNAIL), Some(CFBoolean::new(false)), &app) };
    CFPreferencesAppSynchronize(&app);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn screenshots_go_to_the_desktop_unless_the_user_has_chosen_a_folder_that_is_there() {
        let home = std::env::temp_dir().join(format!("cat-shots-{}", std::process::id()));
        std::fs::create_dir_all(home.join("Shots")).unwrap();
        let shots = home.join("Shots");
        assert_eq!(folder_of(None, &home), home.join("Desktop"));
        assert_eq!(folder_of(Some("~/Shots"), &home), shots);
        assert_eq!(folder_of(shots.to_str(), &home), shots);
        assert_eq!(folder_of(Some("~/Gone"), &home), home.join("Desktop"));
        assert_eq!(folder_of(Some(""), &home), home.join("Desktop"));
        std::fs::remove_dir_all(&home).unwrap();
    }
}
