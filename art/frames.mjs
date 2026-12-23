// Transpiles a cat-art file and plays scenes through its real drawCat. Prints JSON: {scene: [[ms, [[x,y,color]…]]…], in half cells}
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import path from "node:path"
const [,, src, light, only] = process.argv
const ts = createRequire(import.meta.url)(path.resolve(process.env.TS_LIB))
const js = ts.transpileModule(readFileSync(src, "utf8"), { compilerOptions: { module: "ESNext", target: "ES2022" } }).outputText
const file = path.join(mkdtempSync(path.join(tmpdir(), "cat-")), "cat.mjs")
writeFileSync(file, js)
const { drawCat, CatFire, keyPlace, MOOD_TICKS, COLS, ROWS } = await import(file)
let seed = 7
Math.random = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)

const base = { state: "idle", tick: 5, since: 100, look: [0, 0], typing: false, press: null, mood: null, ears: [false, false], wear: [], lift: 0, light: light === "1", fire: null }
function shot(view) {
  const cells = new Map()
  drawCat({ fillStyle: "", clearRect() { cells.clear() }, fillRect(x, y, w) { for (let j = 0; j < 2 * w; j++) for (let i = 0; i < 2 * w; i++) cells.set(2 * x + i + "," + (2 * y + j), this.fillStyle) } }, { ...base, ...view })
  return [...cells].map(([k, c]) => [...k.split(",").map(Number), c])
}
const codes = [..."polycode"].map((c) => "Key" + c.toUpperCase()).concat("Space", ..."meow".split("").map((c) => "Key" + c.toUpperCase()), "Enter")
/** Typing like in the app: a press is 130 ms, then the paws wait over the keys. */
const typing = (extra = () => ({}), start = 0) => codes.flatMap((code, i) => {
  const t = start + i * 2.5
  return [[130, shot({ typing: true, press: keyPlace(code), tick: Math.floor(t), ...extra(t) })], [120, shot({ typing: true, tick: Math.floor(t + 1.3), ...extra(t + 1.3) })]]
})
const ticks = (n, view) => Array.from({ length: n }, (_, tick) => [100, shot({ tick, ...view(tick) })])
const looks = [[0, 0], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1]]
const styles = ["mono", "max"]
const sets = { none: [], "santa-hat": ["santa-hat"], crown: ["crown"], airpods: ["airpods"], "airpods+santa-hat": ["airpods", "santa-hat"], ...Object.fromEntries(styles.map((s) => ["headphones-" + s, ["headphones-" + s]])) }
const poses = {
  sit: (w) => ticks(48, () => w),
  look: (w) => ticks(72, (t) => ({ ...w, look: looks[Math.floor(t / 8) % 9] })),
  typing: (w) => typing(() => w),
  ears: (w) => ticks(48, (t) => ({ ...w, ears: [(t >= 6 && t < 18) || (t >= 36 && t < 46), t >= 20 && t < 46 && !(t >= 32 && t < 36)] })),
  sleep: (w) => ticks(64, (t) => ({ ...w, state: "rest", since: t })),
  warm: (w) => typing(() => ({ ...w, state: "warm" })),
  fire: (w) => { const fire = new CatFire(); for (let t = 0; t < 30; t++) shot({ ...w, state: "flow", tick: t, fire }); return typing(() => ({ ...w, state: "flow", fire }), 30) },
}
const scenes = Object.fromEntries(Object.entries(sets).flatMap(([s, wear]) => Object.entries(poses).map(([p, play]) => [s + "/" + p, () => play({ wear })])))
const out = { cols: 2 * COLS, rows: 2 * ROWS, scenes: {} }
for (const [name, play] of Object.entries(scenes)) if (!only || only.split(",").includes(name)) out.scenes[name] = play()
console.log(JSON.stringify(out))
