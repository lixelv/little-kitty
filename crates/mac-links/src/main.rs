//! Takes the links for LittleKitty and passes them on. Whoever opens a link, macOS brings the app that takes it to the front: the menu that is
//! open closes, the window of the settings jumps over everything. An app that lives only in the background cannot be brought there.
//! It lies in the app, in Contents/Helpers; `src-tauri/links.mjs` makes it.
#[cfg(target_os = "macos")]
fn main() {
    mac::run();
}

#[cfg(not(target_os = "macos"))]
fn main() {}

#[cfg(target_os = "macos")]
mod mac {
    use std::path::{Path, PathBuf};
    use std::sync::atomic::{AtomicU32, Ordering};
    use std::time::Duration;

    use objc2::rc::Retained;
    use objc2::runtime::ProtocolObject;
    use objc2::{MainThreadMarker, MainThreadOnly, define_class, msg_send};
    use objc2_app_kit::{NSApplication, NSApplicationDelegate, NSWorkspace, NSWorkspaceOpenConfiguration};
    use objc2_foundation::{NSArray, NSObject, NSObjectProtocol, NSString, NSURL};

    /// Links often come several in a row, so it does not leave at once.
    const STAYS: Duration = Duration::from_secs(10);
    static LINKS: AtomicU32 = AtomicU32::new(0);

    define_class!(
        // SAFETY: NSObject asks nothing of those who are made of it.
        #[unsafe(super(NSObject))]
        #[thread_kind = MainThreadOnly]
        struct Links;

        unsafe impl NSObjectProtocol for Links {}

        unsafe impl NSApplicationDelegate for Links {
            #[unsafe(method(application:openURLs:))]
            fn open(&self, _: &NSApplication, links: &NSArray<NSURL>) {
                LINKS.fetch_add(1, Ordering::Relaxed);
                pass_on(links);
            }
        }
    );

    /// LittleKitty.app/Contents/Helpers/Links.app/Contents/MacOS/Links
    fn around(exe: &Path) -> Option<PathBuf> {
        let app = exe.ancestors().nth(6)?;
        app.extension().is_some_and(|kind| kind == "app").then(|| app.to_owned())
    }

    /// It also starts the app if it does not run.
    fn pass_on(links: &NSArray<NSURL>) {
        let Some(app) = std::env::current_exe().ok().and_then(|exe| around(&exe)) else { return };
        let app = NSURL::fileURLWithPath(&NSString::from_str(&app.to_string_lossy()));
        let how = NSWorkspaceOpenConfiguration::configuration();
        how.setActivates(false);
        how.setAddsToRecentItems(false);
        NSWorkspace::sharedWorkspace().openURLs_withApplicationAtURL_configuration_completionHandler(links, &app, &how, None);
    }

    pub fn run() {
        let main = MainThreadMarker::new().expect("main runs on the main thread");
        // SAFETY: `init` of NSObject.
        let links: Retained<Links> = unsafe { msg_send![Links::alloc(main), init] };
        let app = NSApplication::sharedApplication(main);
        app.setDelegate(Some(ProtocolObject::from_ref(&*links)));
        std::thread::spawn(|| {
            let mut seen = 0;
            loop {
                std::thread::sleep(STAYS);
                let now = LINKS.load(Ordering::Relaxed);
                if now == seen {
                    std::process::exit(0);
                }
                seen = now;
            }
        });
        app.run();
    }

    #[test]
    fn it_finds_the_app_it_lies_in() {
        let exe = Path::new("/Applications/LittleKitty.app/Contents/Helpers/Links.app/Contents/MacOS/Links");
        assert_eq!(around(exe), Some("/Applications/LittleKitty.app".into()));
        assert_eq!(around(Path::new("/a/target/release/deps/mac-links")), None);
    }
}
