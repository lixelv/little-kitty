// Prints every variant with a sprite of its own as JSON for render.py, or only the animations named.
import { load } from "../bundle.mjs"
import path from "node:path"
const { animations, render, STEP } = await load(path.resolve(import.meta.dirname, "all.mjs"))
const only = process.argv.slice(2)
const pick = (n) => ({ file: n, note: n, stack: n, corn: n })
console.log(JSON.stringify(animations.filter((a) => !only.length || only.includes(a.id)).map((a) => ({
  id: a.id, title: a.title, step: STEP, wide: !!a.wide, w: a.stage[2] - a.stage[0] + 1, h: a.stage[3] - a.stage[1] + 1,
  captions: Array.from({ length: a.length / STEP }, (_, i) => a.events.findLast(([t]) => i * STEP >= t)[1]),
  variants: a.variants.map((v, n) => ({ title: v.title, note: v.note, dark: render(a, n, pick(n), false), light: render(a, n, pick(n), true) })),
}))))
