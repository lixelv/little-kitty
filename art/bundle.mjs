// The app's TypeScript as one module: the drawing is in more than one file.
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { rolldown } from "../node_modules/rolldown/dist/index.mjs"

export async function bundle(input) {
  const { output } = await (await rolldown({ input })).generate({ format: "esm" })
  return output[0].code
}

export async function load(input) {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "cat-")), "cat.mjs")
  writeFileSync(file, await bundle(input))
  return import(file)
}
