// The stage of one variant: the app's own cat, and what is before and behind it. Runs in Node and on a page.
import { createMotion, drawCat, keyPlace, pawPlaces } from "./app.ts"
import { fileOf, noteOf, stackOf } from "./sprites.mjs"

export const STEP = 50
export const DESK = 26
export const clamp = (v) => Math.max(0, Math.min(1, v))
export const phase = (t, a, b) => clamp((t - a) / (b - a))
export const during = (t, a, b) => t >= a && t < b
export const last = (t, list) => list.findLast(([from]) => t >= from)?.[1]
export const chance = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x) }
const soft = (p) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2)
export const fall = (p) => p * p
export const rise = (p) => 1 - (1 - p) ** 2
/** Where something is between [[when, [x, y], how]…]: `how` it came there, softly by itself. */
export function way(t, stops) {
  const i = stops.findIndex(([when]) => when > t)
  if (i === 0) return stops[0][1]
  if (i < 0) return stops.at(-1)[1]
  const [[t0, a], [t1, b, how = soft]] = [stops[i - 1], stops[i]]
  return a.map((v, k) => Math.round(v + (b[k] - v) * how((t - t0) / (t1 - t0))))
}
const PAW = [".oo.", "offo", "osso"]
const FUR = [{ o: "#000000", f: "#2e2e2e", s: "#1f1f1f" }, { o: "#a1a1a1", f: "#ffffff", s: "#e5e5e5" }]
const CURSOR = ["x.....", "xx....", "xwx...", "xwwx..", "xwwwx.", "xwwwwx", "xwwxx.", "xx.xx."]
export const REST = [[6, 25], [9, 25]]
/** Where the paws are with these keys down. */
export const onKeys = (...codes) => pawPlaces(keyPlace(codes[0]), codes[1] ? keyPlace(codes[1]) : null).places
/** What is held stands on the keyboard's upper edge, in the middle of the chest. */
export const heldAt = (pic) => [8 - (pic[0].length >> 1), DESK + 1 - pic.length]
export const holding = (pic, dy = 0) => [[Math.max(2, 6 - (pic[0].length >> 1)), 25 + dy], [Math.min(13, 9 + (pic[0].length >> 1) - (pic[0].length % 2 ? 0 : 1)), 25 + dy]]

/** All frames of a variant; a frame is a list of [x, y, colour] from the stage's corner. */
export function render(anim, n, pick, light) {
  const [x0, y0, x1, y1] = anim.stage
  const motion = createMotion()
  const frames = []
  const kind = pick.kind ?? anim.kinds?.[n] ?? "file"
  const item = kind === "file" ? fileOf(pick.file, light) : kind === "stack" ? stackOf(pick.stack, pick.file, light) : noteOf(pick.note, light)
  for (let t = 0; t < anim.length; t += STEP) {
    const cells = new Map()
    const put = (x, y, c) => c && x >= x0 && x <= x1 && y >= y0 && y <= y1 && cells.set(y * 1000 + x, c)
    const s = {
      t, n, light, pick, kind, item, put,
      ink: (dark, bright) => (light ? bright : dark),
      /** `clip` leaves out what is under the edge of the keyboard, `only` some cells. */
      stamp(pic, [x, y], { clip = false, only = () => true } = {}) { pic.forEach((row, r) => row.forEach((c, i) => !(clip && y + r > DESK) && only(x + i, y + r) && put(x + i, y + r, c))) },
      cat(view = {}) {
        const base = { state: "idle", tick: Math.floor(t / 100) + 8, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light, fire: null }
        const drawn = { ...motion({ ...base, ...view }, t).view, paws: [[-9, -9], [-9, -9]] }
        if (view.exact) Object.assign(drawn, { eyes: view.eyes, look: view.look ?? [0, 0] })
        drawCat({ fillStyle: "", clearRect() {}, fillRect(x, y) { put(x, y, this.fillStyle) } }, drawn)
      },
      paw([x, y]) { PAW.forEach((line, r) => [...line].forEach((c, i) => c !== "." && put(x - 1 + i, y - 2 + r, FUR[light ? 1 : 0][c]))) },
      paws(list) { list.forEach((p) => s.paw(p)) },
      cursor([x, y], down = false) {
        CURSOR.forEach((line, r) => [...line].forEach((c, i) => c !== "." && put(x + i, y + r, c === "x" ? "#000000" : "#ffffff")))
        if (down) for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [0, -3], [-3, 0]]) put(x + a, y + b, light ? "#454545" : "#ffffff")
      },
    }
    anim.variants[n].play(s)
    frames.push([...cells].map(([at, c]) => { const y = Math.floor((at + 500) / 1000); return [at - y * 1000 - x0, y - y0, c] }))
  }
  return frames
}
