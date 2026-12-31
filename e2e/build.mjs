// The pages as in a release, and an app for the tests: with its own identifier and in a folder of its own, so that the usual builds stay as they are.
import { execFileSync } from "node:child_process"

const run = (command, args, env = {}) => execFileSync(command, args, { stdio: "inherit", env: { ...process.env, ...env } })
run("npm", ["run", "build"])
const identifier = "com.lixelv.desktop-cat-e2e"
run("cargo", ["build", "-p", "desktop-cat", "--features", "e2e,tauri/custom-protocol", "--target-dir", "target/e2e"], { KITTY_ID: identifier, TAURI_CONFIG: JSON.stringify({ identifier }) })
