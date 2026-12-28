// A thing from the app's editor as a line of THINGS in src/cat/things.ts: npm run entry -- file.kitty [id]
// Takes a .kitty file, or things/my-*.json from the app's folder. What else a new thing needs is said at the top of things.ts.
import { readFileSync } from "node:fs"
import path from "node:path"
import { load } from "./bundle.mjs"

const [file, id] = process.argv.slice(2)
if (!file) {
  console.error("npm run entry -- file.kitty [id]")
  process.exit(1)
}
const { entryOf } = await load(path.join(import.meta.dirname, "../src/editor/entry.ts"))
try {
  const read = JSON.parse(readFileSync(file, "utf8"))
  const name = id ?? (read.kitty ? read.id : path.basename(file, ".json")).replace(/^my-/, "")
  const { entry, notes } = entryOf(name, read.kitty ? read.thing : read)
  console.log(entry)
  for (const note of notes) console.error(note)
} catch (e) {
  console.error(e.message)
  process.exit(1)
}
