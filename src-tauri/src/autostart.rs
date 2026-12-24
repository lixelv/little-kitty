//! Starts the app with the system. What the user has turned off in the system's own settings stays off: it is kept there, not here.
use std::io;

#[cfg(windows)]
pub fn set(on: bool) -> io::Result<()> {
    use windows_registry::CURRENT_USER;

    // The uninstaller takes this very name away.
    const NAME: &str = "LittleKitty";
    let run = CURRENT_USER.create(r"Software\Microsoft\Windows\CurrentVersion\Run").map_err(io::Error::other)?;
    if on {
        let path = format!("\"{}\"", std::env::current_exe()?.display());
        run.set_string(NAME, path).map_err(io::Error::other)
    } else if run.get_string(NAME).is_ok() {
        run.remove_value(NAME).map_err(io::Error::other)
    } else {
        Ok(())
    }
}

#[cfg(target_os = "macos")]
pub fn set(on: bool) -> io::Result<()> {
    use std::fs;
    use std::path::PathBuf;

    let home = std::env::var_os("HOME").map(PathBuf::from).ok_or(io::ErrorKind::NotFound)?;
    let folder = home.join("Library/LaunchAgents");
    let file = folder.join("com.lixelv.desktop-cat.plist");
    if !on {
        return fs::remove_file(file).or_else(|e| if e.kind() == io::ErrorKind::NotFound { Ok(()) } else { Err(e) });
    }
    let exe = std::env::current_exe()?;
    // From the .dmg, or from where macOS runs what was not moved to Applications: it will not be there next time.
    if exe.starts_with("/Volumes") || exe.components().any(|part| part.as_os_str() == "AppTranslocation") {
        return Ok(());
    }
    let text = agent(&exe.to_string_lossy());
    if fs::read_to_string(&file).is_ok_and(|was| was == text) {
        return Ok(());
    }
    fs::create_dir_all(folder)?;
    fs::write(file, text)
}

#[cfg(any(target_os = "macos", test))]
fn agent(exe: &str) -> String {
    let exe = exe.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;");
    format!(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>Label</key>
	<string>com.lixelv.desktop-cat</string>
	<key>ProgramArguments</key>
	<array>
		<string>{exe}</string>
	</array>
	<key>RunAtLoad</key>
	<true/>
	<key>ProcessType</key>
	<string>Interactive</string>
	<key>AssociatedBundleIdentifiers</key>
	<string>com.lixelv.desktop-cat</string>
</dict>
</plist>
"#
    )
}

#[cfg(test)]
mod tests {
    #[test]
    fn the_path_does_not_break_the_file() {
        assert!(super::agent("/Applications/Cats & Co.app/x").contains("<string>/Applications/Cats &amp; Co.app/x</string>"));
    }
}
