// The two that the user chose, as the app draws them. Prints JSON for render.py.
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { load } from "../bundle.mjs"

const dir = mkdtempSync(path.join(tmpdir(), "cat-"))
const src = path.resolve(import.meta.dirname, "../../src")
writeFileSync(path.join(dir, "all.ts"), [...["cat/cat-art", "cat/brain", "cat/motion", "cat/burning"].map((name) => path.join(src, name))].map((name) => `export * from ${JSON.stringify(name)}`).join("\n"))
const { createBrain, createMotion, frameOf, COLS, CatFire, ACTIVE,  } = await load(path.join(dir, "all.ts"))
let seed = 11
Math.random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647)

const KINDS = [["1. Фейерверк", "fireworks"], ["2. Диско", "disco"]]

/** The draft stands in for the storm, which has neither embers nor smoke. */
function play(kind, light) {
  const brain = createBrain(0, () => 60_000, () => 1)
  const motion = createMotion()
  const frames = []
  for (let t = 0; t < 20_000; t += 20) {
    const n = Math.floor(t / 160)
    const code = "Key" + "ASKDLJQP"[n % 8]
    if (t < 15_000 && t % 160 === 0) brain.input({ kind: "key-down", code, repeat: false, meta: false, ctrl: false, alt: false }, t)
    if (t < 15_160 && t % 160 === 80) brain.input({ kind: "key-up", code }, t)
    if (t % 1600 === 0) brain.pointer([0, 300, 0, -300][(t / 1600) % 4], [0, 0, 300, 0][(t / 1600) % 4], t)
    if (t % 100 === 0) brain.tick(t, false, null)
    const { view } = motion({ ...brain.view(t, [], light), kind }, t)
    if (t % 100 === 0) frames.push(frameOf(view).flatMap((color, at) => (color ? [[at % COLS, Math.floor(at / COLS), color]] : [])))
  }
  return frames.slice(35)
}
console.log(JSON.stringify(KINDS.map(([title, kind]) => ({ title, dark: play(kind, false), light: play(kind, true) }))))
