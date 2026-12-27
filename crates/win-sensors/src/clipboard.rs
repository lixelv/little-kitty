//! The clipboard. By itself it is asked only for its number and for the kind of what it holds; the contents are moved
//! when the user drops files on the cat or takes something out of its paws, and stay on this computer.
use std::os::windows::ffi::OsStrExt;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;

use cat_core::{ClipKind, file_kind};
use windows::Win32::Foundation::{DRAGDROP_S_CANCEL, DRAGDROP_S_DROP, DRAGDROP_S_USEDEFAULTCURSORS, GlobalFree, HANDLE, HGLOBAL, POINT, S_OK};
use windows::Win32::System::Com::IDataObject;
use windows::Win32::System::DataExchange::{
    CloseClipboard, EmptyClipboard, GetClipboardData, GetClipboardSequenceNumber, IsClipboardFormatAvailable, OpenClipboard, RegisterClipboardFormatW, SetClipboardData,
};
use windows::Win32::System::Memory::{GMEM_MOVEABLE, GlobalAlloc, GlobalLock, GlobalSize, GlobalUnlock};
use windows::Win32::System::Ole::{CF_DIB, CF_HDROP, CF_UNICODETEXT, DROPEFFECT, DROPEFFECT_COPY, DROPEFFECT_NONE, DoDragDrop, IDropSource, IDropSource_Impl, OleGetClipboard};
use windows::Win32::System::SystemServices::{MK_LBUTTON, MODIFIERKEYS_FLAGS};
use windows::Win32::UI::Shell::{BHID_DataObject, DROPFILES, DragQueryFileW, HDROP, IShellItem, SHCreateItemFromParsingName};
use windows::Win32::UI::WindowsAndMessaging::{GA_ROOT, GetAncestor, GetCursorPos, GetWindowThreadProcessId, WindowFromPoint};
use windows::core::{BOOL, HRESULT, PCWSTR, implement, w};

use crate::input::left_button;

pub(crate) fn changes() -> u64 {
    // SAFETY: only reads a number.
    unsafe { GetClipboardSequenceNumber() }.into()
}

/// Password managers put one of these beside a password, so that no history keeps it. The last one says it by a zero.
/// None while somebody else holds the clipboard.
fn secret() -> Option<bool> {
    static MARKS: OnceLock<[u32; 3]> = OnceLock::new();
    let &[monitor, viewer, history] = MARKS.get_or_init(|| {
        let names: [PCWSTR; 3] = [w!("ExcludeClipboardContentFromMonitorProcessing"), w!("Clipboard Viewer Ignore"), w!("CanIncludeInClipboardHistory")];
        // SAFETY: the names are constants that end in zero.
        names.map(|name| unsafe { RegisterClipboardFormatW(name) })
    });
    if has(monitor) || has(viewer) {
        return Some(true);
    }
    if !has(history) {
        return Some(false);
    }
    let _open = Open::new()?;
    // SAFETY: the memory belongs to the clipboard, which is open until the end of the function; it is read only if it is long enough.
    unsafe {
        let Ok(memory) = GetClipboardData(history) else { return Some(true) };
        let memory = HGLOBAL(memory.0);
        let at = GlobalLock(memory).cast::<u32>();
        let allowed = !at.is_null() && GlobalSize(memory) >= size_of::<u32>() && at.read_unaligned() != 0;
        let _ = GlobalUnlock(memory);
        Some(!allowed)
    }
}

fn has(format: u32) -> bool {
    // SAFETY: only reads.
    unsafe { IsClipboardFormatAvailable(format) }.is_ok()
}

/// The clipboard while it is ours: nobody else can open it.
struct Open;

impl Open {
    fn new() -> Option<Open> {
        // SAFETY: closed by Drop.
        unsafe { OpenClipboard(None) }.ok().map(|()| Open)
    }
}

impl Drop for Open {
    fn drop(&mut self) {
        // SAFETY: it was opened by this thread.
        let _ = unsafe { CloseClipboard() };
    }
}

/// None while somebody else holds the clipboard.
pub(crate) fn kind() -> Option<ClipKind> {
    if secret()? {
        return Some(ClipKind::None);
    }
    if has(CF_HDROP.0.into()) {
        return files();
    }
    if has(CF_UNICODETEXT.0.into()) {
        return Some(ClipKind::Text);
    }
    Some(if has(CF_DIB.0.into()) { ClipKind::Image } else { ClipKind::None })
}

/// Copied files: of a single one only the name is looked at, to know a picture.
fn files() -> Option<ClipKind> {
    let _open = Open::new()?;
    // SAFETY: the handle belongs to the clipboard, which is open until the end of the function.
    unsafe {
        let Ok(drop) = GetClipboardData(CF_HDROP.0.into()) else { return Some(ClipKind::File) };
        let drop = HDROP(drop.0);
        if DragQueryFileW(drop, u32::MAX, None) > 1 {
            return Some(ClipKind::Files);
        }
        let mut name = vec![0; DragQueryFileW(drop, 0, None) as usize + 1];
        let long = DragQueryFileW(drop, 0, Some(&mut name)) as usize;
        Some(file_kind(Some(&String::from_utf16_lossy(&name[..long]))))
    }
}

/// Copies the files that have just been dropped on the cat, as Explorer does. False if there are none.
pub(crate) fn keep_dropped(paths: &[PathBuf]) -> bool {
    if paths.is_empty() {
        return false;
    }
    // One after the other, each ends in zero, and so does the list.
    let names: Vec<u16> = paths.iter().flat_map(|path| path.as_os_str().encode_wide().chain([0])).chain([0]).collect();
    let head = size_of::<DROPFILES>();
    let Some(_open) = Open::new() else { return false };
    // SAFETY: the memory is as long as what is written to it, and once the clipboard has taken it, it is not ours.
    unsafe {
        let Ok(memory) = GlobalAlloc(GMEM_MOVEABLE, head + size_of_val(names.as_slice())) else { return false };
        let at = GlobalLock(memory).cast::<u8>();
        if at.is_null() {
            let _ = GlobalFree(Some(memory));
            return false;
        }
        at.cast::<DROPFILES>().write_unaligned(DROPFILES { pFiles: head as u32, fWide: BOOL(1), ..Default::default() });
        at.add(head).cast::<u16>().copy_from_nonoverlapping(names.as_ptr(), names.len());
        let _ = GlobalUnlock(memory);
        give_to_clipboard(memory)
    }
}

/// SAFETY: the clipboard is open, and the memory is a list of files.
unsafe fn give_to_clipboard(memory: HGLOBAL) -> bool {
    let given = unsafe { EmptyClipboard().and_then(|()| SetClipboardData(CF_HDROP.0.into(), Some(HANDLE(memory.0)))) }.is_ok();
    if !given {
        let _ = unsafe { GlobalFree(Some(memory)) };
    }
    given
}

/// Is the pointer over a window of ours?
fn over_us() -> bool {
    let (mut at, mut process) = (POINT::default(), 0);
    // SAFETY: both only write to these variables.
    unsafe {
        if GetCursorPos(&mut at).is_err() {
            return false;
        }
        // The page inside our window belongs to the process of the web view.
        GetWindowThreadProcessId(GetAncestor(WindowFromPoint(at), GA_ROOT), Some(&mut process));
    }
    process == std::process::id()
}

#[implement(IDropSource)]
struct Source;

impl IDropSource_Impl for Source_Impl {
    fn QueryContinueDrag(&self, escape: BOOL, keys: MODIFIERKEYS_FLAGS) -> HRESULT {
        if escape.as_bool() {
            DRAGDROP_S_CANCEL
        } else if keys.contains(MK_LBUTTON) {
            S_OK
        } else if over_us() {
            // Back to the paws: the cat would take it for something new.
            DRAGDROP_S_CANCEL
        } else {
            DRAGDROP_S_DROP
        }
    }

    fn GiveFeedback(&self, _: DROPEFFECT) -> HRESULT {
        DRAGDROP_S_USEDEFAULTCURSORS
    }
}

/// The user pulls the clipboard's contents out of the cat's paws: always a copy, no program moves the file away.
/// Comes back when it is over: whether somebody took it. Only on the thread of the windows.
pub fn drag_out() -> bool {
    // The user may have let go by now: it would fall wherever the pointer is.
    if matches!(kind(), None | Some(ClipKind::None)) || !left_button() {
        return false;
    }
    // SAFETY: the thread of the windows has OLE ready, the web view needs it, too.
    unsafe { OleGetClipboard() }.is_ok_and(|data| drag(&data))
}

/// The user pulls this file out of a window of ours; the rest is as in `drag_out`.
pub fn drag_file(file: &Path) -> bool {
    if !left_button() {
        return false;
    }
    let name: Vec<u16> = file.as_os_str().encode_wide().chain([0]).collect();
    // SAFETY: the name ends in zero and outlives the call; the thread of the windows has COM ready.
    let data =
        unsafe { SHCreateItemFromParsingName::<_, _, IShellItem>(PCWSTR(name.as_ptr()), None).and_then(|item| item.BindToHandler::<_, IDataObject>(None, &BHID_DataObject)) };
    data.is_ok_and(|data| drag(&data))
}

fn drag(data: &IDataObject) -> bool {
    let source: IDropSource = Source.into();
    let mut effect = DROPEFFECT_NONE;
    // SAFETY: as above.
    unsafe { DoDragDrop(data, &source, DROPEFFECT_COPY, &mut effect) == DRAGDROP_S_DROP && effect != DROPEFFECT_NONE }
}
