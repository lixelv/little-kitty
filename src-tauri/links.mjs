// The small app that takes the links, see crates/mac-links. `tauri build` runs this before it puts LittleKitty.app together, which has the scheme
// from here only. It is signed here: tauri signs what lies in Helpers as files, not as an app.
import { execFileSync } from "node:child_process"
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

if (process.platform === "darwin") {
  const root = fileURLToPath(new URL("..", import.meta.url))
  const run = (command, args) => execFileSync(command, args, { stdio: "inherit", cwd: root })
  const id = process.env.KITTY_ID ?? "com.lixelv.desktop-cat"
  const [name, scheme] = process.env.KITTY_ID ? ["LittleKitty-dev", "littlekitty-dev"] : ["LittleKitty", "littlekitty"]
  const { version } = JSON.parse(readFileSync(`${root}package.json`, "utf8"))

  run("cargo", ["build", "--release", "-p", "mac-links"])
  const app = `${root}target/links/Links.app`
  rmSync(app, { recursive: true, force: true })
  mkdirSync(`${app}/Contents/MacOS`, { recursive: true })
  copyFileSync(`${root}target/release/mac-links`, `${app}/Contents/MacOS/Links`)
  const strings = { CFBundleExecutable: "Links", CFBundleIdentifier: `${id}.links`, CFBundleName: name, CFBundlePackageType: "APPL", CFBundleShortVersionString: version, CFBundleVersion: version, LSMinimumSystemVersion: "14.2" }
  writeFileSync(
    `${app}/Contents/Info.plist`,
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
${Object.entries(strings).map(([key, value]) => `\t<key>${key}</key>\n\t<string>${value}</string>`).join("\n")}
	<key>LSBackgroundOnly</key>
	<true/>
	<key>CFBundleURLTypes</key>
	<array>
		<dict>
			<key>CFBundleURLName</key>
			<string>${id}</string>
			<key>CFBundleURLSchemes</key>
			<array>
				<string>${scheme}</string>
			</array>
		</dict>
	</array>
</dict>
</plist>
`,
  )
  run("codesign", ["--force", "--options", "runtime", "--sign", process.env.APPLE_SIGNING_IDENTITY ?? "-", app])
}
