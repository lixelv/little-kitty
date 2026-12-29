// The app's own cat: the looks of its things, the four kinds of burning, how something new comes. Prints JSON for render.py; a frame is [[x,y,color]…]
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { load } from "../bundle.mjs"

const dir = mkdtempSync(path.join(tmpdir(), "cat-"))
const src = path.resolve(import.meta.dirname, "../../src")
writeFileSync(path.join(dir, "all.ts"), ["cat/cat-art", "cat/brain", "cat/motion", "settings/names"].map((name) => `export * from ${JSON.stringify(path.join(src, name))}`).join("\n"))
const { createBrain, createMotion, drawCat, looksOf, nameOf } = await load(path.join(dir, "all.ts"))
let seed = 11
Math.random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647)

function draw(view) {
  const cells = []
  drawCat({ fillStyle: "", clearRect() {}, fillRect(x, y) { cells.push([x, y, this.fillStyle]) } }, view)
  return cells
}
const still = { state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], fire: null }
const both = (make) => ({ dark: make(false), light: make(true) })

const variants = ["scarf", "headphones", "mittens", "octopus", "bow-tie"].map((id) => ({
  name: nameOf(id),
  list: looksOf(id).map(({ style, title }) => ({ title: title.replace(/^[A-Z]/, (c) => c.toLowerCase()), ...both((light) => draw({ ...still, light, wear: [style ? `${id}-${style}` : id] })) })),
}))

/** The brain and the motion, as on the page: `each` may do something every 20 ms. */
function play({ to, frame, light, each = () => {}, due = null, wear = [], kind }) {
  const brain = createBrain(0, () => 60_000, () => 1)
  const motion = createMotion()
  const frames = []
  for (let t = 0; t < to; t += 20) {
    each(brain, t)
    if (t % 100 === 0) brain.tick(t, false, due)
    const { view } = motion({ ...brain.view(t, wear, light), kind }, t)
    if (t % frame === 0) frames.push(draw(view))
  }
  return frames
}
const press = (b, code, t) => b.input({ kind: "key-down", code, repeat: false, meta: false, ctrl: false, alt: false }, t)
const release = (b, code, t) => b.input({ kind: "key-up", code }, t)
/** Types fast until `stop`, looking around. */
const type = (stop) => (b, t) => {
  const n = Math.floor(t / 160)
  if (t < stop && t % 160 === 0) press(b, "Key" + "ASKDLJQP"[n % 8], t)
  if (t < stop + 160 && t % 160 === 80) release(b, "Key" + "ASKDLJQP"[n % 8], t)
  if (t % 1600 === 0) b.pointer([0, 300, 0, -300][(t / 1600) % 4], [0, 0, 300, 0][(t / 1600) % 4], t)
}
const burning = ["red", "blue", "snow", "ice", "storm", "matrix"].map((kind) => ({ title: nameOf(`fire-${kind}`), ...both((light) => play({ to: 21_000, frame: 100, light, kind, each: type(16_000) }).slice(35)) }))

const NEWS = [["sprout", "common", "Common"], ["mouse", "rare", "Rare"], ["parrot", "epic", "Epic"], ["octopus", "legendary", "Legendary"]]
const news = NEWS.map(([id, rarity, title]) => ({ title, ...both((light) => play({ to: 9200, frame: 40, light, due: { id, rarity, at: 0 } }).slice(20)) }))

console.log(JSON.stringify({ variants, burning, news }))
