// Plays the scenes with the app's own brain. Prints JSON: {scene: {w, frames: [{ms, cells: [[x,y,color]…], x, y, mouse}]}}, in cells
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { load } from "../bundle.mjs"

const [, , light, wear = ""] = process.argv
const dir = mkdtempSync(path.join(tmpdir(), "cat-"))
const cat = path.resolve(import.meta.dirname, "../../src/cat")
writeFileSync(path.join(dir, "all.ts"), ["cat-art", "brain", "motion"].map((name) => `export * from ${JSON.stringify(path.join(cat, name))}`).join("\n"))
const { createBrain, createMotion, drawCat } = await load(path.join(dir, "all.ts"))

const worn = wear.split(",").filter(Boolean)
const FRAME = 40
/** Every 20 ms `each` may do something to the brain and tells where the hand and the window are, and what the cat wears. */
function play(from, to, each, { rest = 60_000, random = () => 1 } = {}) {
  const brain = createBrain(0, () => rest, random)
  const motion = createMotion()
  const frames = []
  let drawn = ""
  let was = ""
  for (let t = 0; t < to; t += 20) {
    const { mouse = null, x = 0, y = 0, on = [] } = each(brain, t) ?? {}
    if (t % 100 === 0) {
      const hand = JSON.stringify([mouse, x, y])
      if (mouse && hand !== was) brain.pointer((mouse[0] - x) * 4 - 34.3, (mouse[1] - y) * 4 - 62, t)
      was = hand
      brain.tick(t)
    }
    const { view } = motion(brain.view(t, [...worn, ...on], light === "1"), t)
    if (t < from || t % FRAME) continue
    const cells = []
    drawCat({ fillStyle: "", clearRect() {}, fillRect(x, y) { cells.push([x, y, this.fillStyle]) } }, view)
    const frame = JSON.stringify([cells, x, y, mouse])
    if (frame === drawn) frames.at(-1).ms += FRAME
    else frames.push({ ms: FRAME, cells, x, y, mouse })
    drawn = frame
  }
  return frames
}
const press = (b, code, t) => b.input({ kind: "key-down", code, repeat: false, meta: false, ctrl: false, alt: false }, t)
const release = (b, code, t) => b.input({ kind: "key-up", code }, t)
const ease = (t) => t * t * (3 - 2 * t)
const between = (a, b, t) => a + (b - a) * ease(Math.min(1, Math.max(0, t)))
/** The hand goes over the head and comes back through the air, again and again. */
const stroke = (t) => {
  const p = (t % 1400) / 1400
  return p < 0.7 ? [between(3, 14, p / 0.7), 10.3] : [between(14, 3, (p - 0.7) / 0.3), 10.3 - 3 * Math.sin(((p - 0.7) / 0.3) * Math.PI)]
}
const glide = (from, to, t) => [between(from[0], to[0], t), between(from[1], to[1], t)]

const pet = play(200, 9400, (_, t) => ({ mouse: t < 1200 ? glide([20, 2], [3, 10.3], (t - 400) / 800) : t < 8000 ? stroke(t - 1200) : glide(stroke(6800), [23, 5], (t - 8000) / 600) }))
const burn = play(7600, 14_500, (b, t) => {
  if (t < 8600 && t % 160 === 0) press(b, "Key" + "ASKDLJQP"[(t / 160) % 8], t)
  if (t < 8800 && t % 160 === 80) release(b, "Key" + "ASKDLJQP"[((t - 80) / 160) % 8], t)
  return { mouse: t < 10_000 ? glide([24, 8], [3, 10.3], (t - 9200) / 800) : t < 13_600 ? stroke(t - 10_000) : glide(stroke(3600), [23, 5], (t - 13_600) / 600) }
})
const sleep = play(1000, 17_500, (b, t) => void (t === 15_500 && press(b, "KeyA", t), t === 15_600 && release(b, "KeyA", t)), { rest: 4500 })
const stretch = play(29_300, 35_000, () => {}, { random: () => 0 })
// One key, then two at once: on both sides, on the left, on the right, with the space bar.
const pairs = [["Space"], ["KeyA"], ["KeyG"], ["Space"], ["KeyL"], ["KeyA", "KeyL"], ["KeyQ", "KeyW"], ["KeyA", "KeyD"], ["KeyO", "KeyP"], ["KeyJ", "KeyL"], ["ControlLeft", "KeyC"], ["Space", "KeyA"], ["Space", "KeyP"]]
const keys = play(300, 1000 + pairs.length * 800, (b, t) => {
  const [i, p] = [Math.floor((t - 1000) / 800), (t - 1000) % 800]
  if (t >= 1000 && (p === 0 || p === 500)) for (const code of pairs[i]) (p ? release : press)(b, code, t)
})
const carry = play(0, 7600, (b, t) => {
  const taken = 1000, gone = 5600
  const x = t < 1500 ? 0 : t < 3000 ? between(0, 26, (t - 1500) / 1300) : between(26, 14, (t - 3400) / 1000)
  const y = -between(0, 5, (t - taken) / 600) + between(0, 5, (t - 4800) / 700)
  if (t === taken) b.grab(t)
  if (t > taken && t < gone && t % 40 === 0) b.carried(x * 4, t)
  if (t === gone) b.carried(null, t)
  return { x, y, mouse: t < taken ? glide([17, 2], [8, 10.2], (t - 200) / 700) : t < gone ? [8 + x, 10.2 + y] : glide([8 + x, 10.2 + y], [30, 3], (t - gone - 200) / 700) }
})
const start = play(0, 5200, (b, t) => (t === 0 && b.appear(0), { on: t < 1500 ? [] : t < 2700 ? ["santa-hat", "mittens"] : t < 4000 ? ["headphones-max", "mittens"] : ["airpod-left", "airpod-right", "crown"] }))
console.log(JSON.stringify({ pet: { w: 24, frames: pet }, burn: { w: 24, frames: burn }, sleep: { w: 24, frames: sleep }, stretch: { w: 24, frames: stretch }, keys: { w: 24, frames: keys }, carry: { w: 50, frames: carry }, start: { w: 24, frames: start } }))
