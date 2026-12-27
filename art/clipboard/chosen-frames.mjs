import { load } from "../bundle.mjs"
import path from "node:path"
const { stories, render, STEP, PICK } = await load(path.resolve(import.meta.dirname, "chosen.mjs"))
const only = process.argv.slice(2)
console.log(JSON.stringify(stories.filter((a) => !only.length || only.includes(a.id)).map((a) => ({
  id: a.id, title: a.title, step: STEP, w: a.stage[2] - a.stage[0] + 1, h: a.stage[3] - a.stage[1] + 1,
  captions: Array.from({ length: a.length / STEP }, (_, i) => a.events.findLast(([t]) => i * STEP >= t)[1]),
  variants: a.variants.map((v, n) => ({ title: v.title, dark: render(a, n, PICK, false), light: render(a, n, PICK, true) })),
}))))
