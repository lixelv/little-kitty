//! The clipboard. By itself it is asked only for its number and for the types of what it holds; the contents are moved
//! when the user drops something on the cat or takes it out of its paws, and stay on this computer.
use std::cell::RefCell;
use std::path::Path;

use cat_core::{ClipKind, FILE, TEXT, clip_kind, is_secret};
use objc2::rc::Retained;
use objc2::runtime::{NSObject, NSObjectProtocol, ProtocolObject};
use objc2::{AnyThread, DefinedClass, MainThreadMarker, MainThreadOnly, define_class, msg_send};
use objc2_app_kit::{
    NSDragOperation, NSDraggingContext, NSDraggingItem, NSDraggingSession, NSDraggingSource, NSEvent, NSEventModifierFlags, NSEventType, NSImage, NSPasteboard, NSPasteboardItem,
    NSPasteboardNameDrag, NSPasteboardWriting, NSView, NSWindow,
};
use objc2_foundation::{NSArray, NSData, NSPoint, NSProcessInfo, NSRect, NSSize, NSString, NSURL};

pub(crate) fn changes() -> u64 {
    NSPasteboard::generalPasteboard().changeCount() as u64
}

fn kind_of(board: &NSPasteboard) -> ClipKind {
    // Names that are no type identifiers an item gives in another form.
    if board.types().is_some_and(|types| is_secret(&types.iter().map(|t| t.to_string()).collect::<Vec<_>>())) {
        return ClipKind::None;
    }
    let items = board.pasteboardItems().map(|items| items.to_vec()).unwrap_or_default();
    clip_kind(&items.iter().map(|item| item.types().iter().map(|t| t.to_string()).collect()).collect::<Vec<_>>())
}

pub(crate) fn kind() -> ClipKind {
    kind_of(&NSPasteboard::generalPasteboard())
}

/// The same items once more, for an item belongs to one pasteboard only. Empty if it is nothing that the cat can hold.
/// Only what makes them files or text: a program may take long to make the rest, the icons and pictures.
fn copies(board: &NSPasteboard) -> Vec<Retained<ProtocolObject<dyn NSPasteboardWriting>>> {
    let wanted: &[&str] = match kind_of(board) {
        ClipKind::None => return Vec::new(),
        ClipKind::File | ClipKind::Files => &[FILE],
        ClipKind::Text => &[TEXT, &["public.html", "public.url"]].concat(),
    };
    let items = board.pasteboardItems().map(|items| items.to_vec()).unwrap_or_default();
    let copy = |item: Retained<NSPasteboardItem>| {
        let new = NSPasteboardItem::new();
        let mut any = false;
        for kind in item.types().iter().filter(|kind| wanted.contains(&kind.to_string().as_str())) {
            if let Some(data) = item.dataForType(&kind) {
                any |= new.setData_forType(&data, &kind);
            }
        }
        any.then(|| ProtocolObject::from_retained(new))
    };
    items.into_iter().filter_map(copy).collect()
}

/// Copies what has just been dropped on the cat. False if it is nothing that the cat can hold.
pub(crate) fn keep_dropped() -> bool {
    // SAFETY: the name is a constant of AppKit.
    let items = copies(&NSPasteboard::pasteboardWithName(unsafe { NSPasteboardNameDrag }));
    if items.is_empty() {
        return false;
    }
    let board = NSPasteboard::generalPasteboard();
    board.clearContents();
    board.writeObjects(&NSArray::from_retained_slice(&items))
}

/// Told how it ended: whether somebody took it.
type Done = Box<dyn Fn(bool)>;

define_class!(
    // SAFETY: NSObject has no requirements for its subclasses, and this one has no Drop.
    #[unsafe(super(NSObject))]
    #[thread_kind = MainThreadOnly]
    #[ivars = Done]
    struct Source;

    unsafe impl NSObjectProtocol for Source {}

    unsafe impl NSDraggingSource for Source {
        /// Only a copy, so no program moves the user's file away; and the cat does not take it from itself.
        #[unsafe(method(draggingSession:sourceOperationMaskForDraggingContext:))]
        fn mask(&self, _: &NSDraggingSession, context: NSDraggingContext) -> NSDragOperation {
            if context == NSDraggingContext::OutsideApplication { NSDragOperation::Copy } else { NSDragOperation::None }
        }

        #[unsafe(method(draggingSession:endedAtPoint:operation:))]
        fn ended(&self, _: &NSDraggingSession, _: NSPoint, operation: NSDragOperation) {
            (self.ivars())(operation != NSDragOperation::None);
        }
    }
);

thread_local! {
    /// The session does not keep its source.
    static SOURCE: RefCell<Option<Retained<Source>>> = const { RefCell::new(None) };
}

/// The user pulls the clipboard's contents out of the cat's paws. `picture` is a PNG, `place` where it is in the view, from its top left corner.
/// False if there is nothing to take.
pub fn drag_out(view: &NSView, picture: &[u8], place: (f64, f64, f64, f64), done: Done) -> bool {
    drag(view, copies(&NSPasteboard::generalPasteboard()), picture, place, done)
}

/// A picture that is a file of ours: some programs take the file, others the picture itself.
fn sticker(file: &Path) -> Option<Retained<ProtocolObject<dyn NSPasteboardWriting>>> {
    let item = NSPasteboardItem::new();
    let url = NSURL::fileURLWithPath(&NSString::from_str(file.to_str()?)).absoluteString()?;
    let kind = if file.extension().is_some_and(|end| end == "gif") { "com.compuserve.gif" } else { "org.webmproject.webp" };
    let bytes = std::fs::read(file).ok()?;
    let set = item.setString_forType(&url, &NSString::from_str(FILE)) && item.setData_forType(&NSData::with_bytes(&bytes), &NSString::from_str(kind));
    set.then(|| ProtocolObject::from_retained(item))
}

/// The user pulls this picture out of a window of ours; the rest is as in `drag_out`.
pub fn drag_file(view: &NSView, file: &Path, picture: &[u8], place: (f64, f64, f64, f64), done: Done) -> bool {
    drag(view, sticker(file).into_iter().collect(), picture, place, done)
}

/// The system keeps the release of a drag to itself. The web view would think that the button is still down,
/// and the page would hear of no `pointerdown` the next time.
fn release(view: &NSView, window: &NSWindow) {
    let at = window.mouseLocationOutsideOfEventStream();
    let up = NSEvent::mouseEventWithType_location_modifierFlags_timestamp_windowNumber_context_eventNumber_clickCount_pressure(
        NSEventType::LeftMouseUp,
        at,
        NSEventModifierFlags::empty(),
        NSProcessInfo::processInfo().systemUptime(),
        window.windowNumber(),
        None,
        0,
        1,
        0.,
    );
    // The pointer may have left the window, but the press was in the web view, and there is only one.
    let middle = NSPoint::new(view.frame().size.width / 2., view.frame().size.height / 2.);
    if let (Some(up), Some(pressed)) = (up, view.hitTest(middle)) {
        pressed.mouseUp(&up);
    }
}

fn drag(view: &NSView, items: Vec<Retained<ProtocolObject<dyn NSPasteboardWriting>>>, picture: &[u8], place: (f64, f64, f64, f64), done: Done) -> bool {
    let Some(mtm) = MainThreadMarker::new() else { return false };
    let Some(window) = view.window() else { return false };
    // The user may have let go by now: nothing would end the drag.
    if items.is_empty() || NSEvent::pressedMouseButtons() & 1 == 0 {
        return false;
    }
    let (x, y, w, h) = place;
    let y = if view.isFlipped() { y } else { view.bounds().size.height - y - h };
    let frame = NSRect::new(NSPoint::new(x, y), NSSize::new(w, h));
    let image = NSImage::initWithData(NSImage::alloc(), &NSData::with_bytes(picture));
    let items: Vec<_> = items
        .into_iter()
        .map(|item| {
            let item = NSDraggingItem::initWithPasteboardWriter(NSDraggingItem::alloc(), &item);
            // SAFETY: the contents may be an image.
            unsafe { item.setDraggingFrame_contents(frame, image.as_deref().map(|image| image.as_ref())) };
            item
        })
        .collect();
    // The page asks a moment after the press: that event is gone, and AppKit wants one.
    let Some(event) = NSEvent::mouseEventWithType_location_modifierFlags_timestamp_windowNumber_context_eventNumber_clickCount_pressure(
        NSEventType::LeftMouseDragged,
        window.mouseLocationOutsideOfEventStream(),
        NSEventModifierFlags::empty(),
        NSProcessInfo::processInfo().systemUptime(),
        window.windowNumber(),
        None,
        0,
        1,
        1.,
    ) else {
        return false;
    };
    let source: Retained<Source> = {
        let this = Source::alloc(mtm).set_ivars(done);
        // SAFETY: NSObject's init.
        unsafe { msg_send![super(this), init] }
    };
    let session = view.beginDraggingSessionWithItems_event_source(&NSArray::from_retained_slice(&items), &event, ProtocolObject::from_ref(&*source));
    // Nobody took it: it flies back to the paws.
    session.setAnimatesToStartingPositionsOnCancelOrFail(true);
    SOURCE.set(Some(source));
    release(view, &window);
    true
}
