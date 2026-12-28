//! Learns of new versions on GitHub and puts them in place of this one. Nothing else in the app uses the network,
//! and nothing is sent but the request itself. `curl` is a part of both systems.
use std::path::{Path, PathBuf};
use std::process::Command;
use std::{fs, thread};

use cat_core::Retry;
use serde::Serialize;
use tauri::AppHandle;

use crate::state;

const RELEASES: &str = "https://github.com/lixelv/little-kitty/releases";
#[cfg(target_os = "macos")]
const FILE: &str = "LittleKitty.dmg";
#[cfg(windows)]
const FILE: &str = "LittleKitty-setup.exe";

/// A version that can be installed. The same as `Update` in src/rules.ts.
#[derive(Clone, PartialEq, Serialize)]
pub struct Update {
    pub version: String,
    pub installing: bool,
    pub error: Option<String>,
}

/// How the last question about a newer version went. The same as `Check` in src/rules.ts.
#[derive(Clone, Copy, Default, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Check {
    /// Not asked yet, or there is an `Update` that says it all.
    #[default]
    Idle,
    Checking,
    Latest,
    Failed,
}

/// What the command wrote, or what it complained of.
fn run(command: &mut Command) -> Result<String, String> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        command.creation_flags(CREATE_NO_WINDOW);
    }
    let output = command.output().map_err(|e| e.to_string())?;
    let text = |bytes: &[u8]| String::from_utf8_lossy(bytes).trim().to_owned();
    if output.status.success() { Ok(text(&output.stdout)) } else { Err(text(&output.stderr)) }
}

fn curl() -> Command {
    #[cfg(target_os = "macos")]
    let mut command = Command::new("/usr/bin/curl");
    #[cfg(windows)]
    let mut command = Command::new(PathBuf::from(std::env::var_os("SystemRoot").unwrap_or_else(|| r"C:\Windows".into())).join(r"System32\curl.exe"));
    // First, so that the user's own .curlrc changes nothing.
    command.args(["-q", "--silent", "--show-error", "--fail", "--proto", "=https"]);
    command
}

/// The last release has an address that leads to the one with its version. `None` when it is not newer.
pub fn look(current: &str) -> Result<Option<String>, String> {
    let nowhere = if cfg!(windows) { "NUL" } else { "/dev/null" };
    let address = run(curl().args(["--max-time", "30", "--output", nowhere, "--write-out", "%{redirect_url}"]).arg(format!("{RELEASES}/latest")))?;
    if !address.starts_with(RELEASES) {
        return Err(format!("Ответ не от GitHub: {address}"));
    }
    Ok(cat_core::newer(&address, current))
}

pub fn watch(app: AppHandle) {
    // An unfinished app does not replace itself.
    if cfg!(debug_assertions) {
        return;
    }
    thread::spawn(move || {
        let mut retry = Retry::default();
        loop {
            thread::sleep(retry.after(state::check(&app, false)));
        }
    });
}

/// Downloads the version, puts it in place and starts it. On success the app quits.
pub fn install(app: &AppHandle, version: &str) -> Result<(), String> {
    let folder = std::env::temp_dir().join("little-kitty-update");
    let _ = fs::remove_dir_all(&folder);
    fs::create_dir_all(&folder).map_err(|e| e.to_string())?;
    let file = folder.join(FILE);
    let done = run(curl().args(["--location", "--proto-redir", "=https", "--max-time", "900", "--output"]).arg(&file).arg(format!("{RELEASES}/download/v{version}/{FILE}")))
        .map_err(|e| format!("Не скачалось: {e}"))
        .and_then(|_| replace(&file, version));
    // On Windows the installer is still running from there.
    if done.is_err() || cfg!(target_os = "macos") {
        let _ = fs::remove_dir_all(&folder);
    }
    done?;
    app.exit(0);
    Ok(())
}

/// The installer closes the app, puts the new one in its place and starts it.
#[cfg(windows)]
fn replace(file: &Path, _version: &str) -> Result<(), String> {
    Command::new(file).args(["/P", "/R", "/UPDATE"]).spawn().map(drop).map_err(|e| e.to_string())
}

#[cfg(target_os = "macos")]
fn replace(file: &Path, version: &str) -> Result<(), String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let bundle = exe.ancestors().nth(3).filter(|path| path.extension().is_some_and(|e| e == "app")).ok_or("Котик запущен не из приложения")?;
    swap(bundle, file, version)?;
    // Once this one has quit.
    Command::new("/bin/sh").args(["-c", "sleep 1; exec /usr/bin/open \"$0\""]).arg(bundle).spawn().map(drop).map_err(|e| e.to_string())
}

/// Puts the app from the .dmg in place of `bundle`, if both are signed with the same certificate: the permission to see
/// the keys is tied to it, and nobody else can sign so.
#[cfg(target_os = "macos")]
fn swap(bundle: &Path, dmg: &Path, version: &str) -> Result<(), String> {
    let signed = run(Command::new("/usr/bin/codesign").args(["--display", "--requirements", "-"]).arg(bundle))?;
    let requirement = signed.lines().find_map(|line| line.strip_prefix("designated => ")).ok_or("У этой сборки временная подпись, новую версию не с чем сверить")?;

    let beside = |name: &str| -> PathBuf { bundle.with_file_name(name) };
    let (new, old) = (beside(".LittleKitty-new.app"), beside(".LittleKitty-old.app"));
    let mount = dmg.with_extension("mount");
    let _ = fs::remove_dir_all(&new);
    let _ = fs::remove_dir_all(&old);

    run(Command::new("/usr/bin/hdiutil").args(["attach", "-nobrowse", "-readonly", "-noautoopen", "-mountpoint"]).arg(&mount).arg(dmg))?;
    let copied = run(Command::new("/usr/bin/ditto").arg(mount.join("LittleKitty.app")).arg(&new));
    let _ = run(Command::new("/usr/bin/hdiutil").args(["detach", "-force"]).arg(&mount));

    let put = || -> Result<(), String> {
        copied.map_err(|e| format!("Не получилось записать рядом с приложением: {e}"))?;
        // The copy is checked, not the image: this is what will be started.
        run(Command::new("/usr/bin/codesign").args(["--verify", "--deep", "--strict"]).arg(format!("-R={requirement}")).arg(&new))
            .map_err(|e| format!("Подпись новой версии не та: {e}"))?;
        let inside = run(Command::new("/usr/bin/plutil").args(["-extract", "CFBundleShortVersionString", "raw", "-o", "-"]).arg(new.join("Contents/Info.plist")))?;
        if inside != version {
            return Err(format!("В файле версия {inside}, а не {version}"));
        }
        fs::rename(bundle, &old).map_err(|e| e.to_string())?;
        fs::rename(&new, bundle).map_err(|e| {
            let _ = fs::rename(&old, bundle);
            e.to_string()
        })
    };
    let done = put();
    let _ = fs::remove_dir_all(&new);
    if done.is_ok() {
        let _ = fs::remove_dir_all(&old);
    }
    done
}

/// For when it could not be installed.
pub fn open_page() -> Result<(), String> {
    open(format!("{RELEASES}/latest"))
}

/// In the browser or in Finder.
pub fn open(what: impl AsRef<std::ffi::OsStr>) -> Result<(), String> {
    let open = if cfg!(windows) { "explorer" } else { "/usr/bin/open" };
    Command::new(open).arg(what).spawn().map(drop).map_err(|e| e.to_string())
}

/// Its folder, with the file chosen.
pub fn reveal(file: &Path) -> Result<(), String> {
    let mut show = Command::new(if cfg!(windows) { "explorer" } else { "/usr/bin/open" });
    #[cfg(windows)]
    std::os::windows::process::CommandExt::raw_arg(&mut show, format!("/select,\"{}\"", file.display()));
    #[cfg(not(windows))]
    show.arg("-R").arg(file);
    show.spawn().map(drop).map_err(|e| e.to_string())
}

#[cfg(all(test, target_os = "macos"))]
mod tests {
    use super::*;

    /// CAT_APP is a built LittleKitty.app, CAT_DMG its .dmg and CAT_VERSION the version of both: `cargo test -p desktop-cat -- --ignored`.
    #[test]
    #[ignore = "needs a built app"]
    fn only_the_same_signature_and_version_take_its_place() {
        let var = |name| std::env::var(name).unwrap();
        let (app, dmg, version) = (var("CAT_APP"), PathBuf::from(var("CAT_DMG")), var("CAT_VERSION"));
        let folder = std::env::temp_dir().join(format!("cat-swap-{}", std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        let image = folder.join("new.dmg");
        fs::copy(dmg, &image).unwrap();
        let bundle = folder.join("Cat.app");
        run(Command::new("/usr/bin/ditto").arg(&app).arg(&bundle)).unwrap();
        let left = || fs::read_dir(&folder).unwrap().map(|e| e.unwrap().file_name().into_string().unwrap()).filter(|n| n.contains("LittleKitty")).count();
        // Shows whether the bundle is the old one.
        let mark = bundle.join("mark");
        fs::write(&mark, "").unwrap();

        assert!(swap(&bundle, &image, "99.0.0").unwrap_err().contains("версия"));
        assert!(mark.exists() && left() == 0);

        swap(&bundle, &image, &version).unwrap();
        assert!(!mark.exists() && left() == 0);

        // Signed by nobody: there is nothing to compare with.
        run(Command::new("/usr/bin/codesign").args(["--force", "--sign", "-"]).arg(&bundle)).unwrap();
        fs::write(&mark, "").unwrap();
        assert!(swap(&bundle, &image, &version).unwrap_err().contains("подпись"));
        assert!(mark.exists() && left() == 0);

        // Someone else's app in the image.
        let source = folder.join("source");
        run(Command::new("/usr/bin/ditto").arg(&app).arg(source.join("LittleKitty.app"))).unwrap();
        run(Command::new("/usr/bin/codesign").args(["--force", "--sign", "-"]).arg(source.join("LittleKitty.app"))).unwrap();
        let foreign = folder.join("foreign.dmg");
        run(Command::new("/usr/bin/hdiutil").args(["create", "-srcfolder"]).arg(&source).arg(&foreign)).unwrap();
        fs::remove_dir_all(&bundle).unwrap();
        run(Command::new("/usr/bin/ditto").arg(&app).arg(&bundle)).unwrap();
        assert!(swap(&bundle, &foreign, &version).unwrap_err().contains("Подпись"));
        assert!(bundle.exists() && left() == 0);
        fs::remove_dir_all(folder).unwrap();
    }

    #[test]
    #[ignore = "needs the network"]
    fn github_tells_the_last_version() {
        assert!(look("0.0.1").unwrap().is_some());
        assert_eq!(look("999.0.0"), Ok(None));
    }
}
