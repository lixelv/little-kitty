// Twelve animations, four variants of each. Times are in ms; what the user does is at the same moment in all four.
import { leapAct, leapAt } from "./app.ts"
import { chance, clamp, DESK, during, fall, heldAt, holding, last, onKeys, phase, REST, rise, way } from "./engine.mjs"
import { CORN, fileOf, flat, GLASSES, grid, INK, layers, noteOf, picked, plane, SODA, stackOf, turn, twoOf } from "./sprites.mjs"

const WINDOW = [0, 0, 21, 30]
const wag = (t) => (Math.floor(t / 300) % 2 ? "up" : "curl")
/** Paws on their way from one pair of places to another. */
export const paws = (t, stops) => [0, 1].map((i) => way(t, stops.map(([when, pair, how]) => [when, pair[i], how].filter((v) => v !== undefined))))
export const shift = ([x, y], dx, dy) => [x + dx, y + dy]
export const lift = (pair, dy) => pair.map((p) => shift(p, 0, dy))
/** It holds the item before its chest. */
const hold = (s, pic = s.item, dy = 0) => { s.stamp(pic, shift(heldAt(pic), 0, dy)); s.paws(holding(pic, dy)) }
/** How much lower than sitting the head is after something fell on it. */
export const duck = (t, at) => (during(t, at, at + 380) ? { act: { kind: "land", t: 1 + (t - at) / 100 } } : {})
const leap = (t, at) => (during(t, at, at + 580) ? { act: leapAct((t - at) / 100) } : {})
const up = (t, at) => (during(t, at, at + 580) ? Math.min(0, leapAt((t - at) / 100)) : 0)
const mouth = (s, wide, dy = 0) => { const [y, c] = [18 + dy, s.ink("#8f8f8f", "#171717")]; for (const x of [7, 8, 9]) s.put(x, y, wide ? "#da2f35" : c) }
const dust = (s, from, x, y, colours, count = 8, seed = 0) => {
  const n = (s.t - from) / 50
  if (n < 0 || n > 9) return
  for (let i = 0; i < count; i++) { const a = (i / count) * 2 * Math.PI + chance(seed + i); const v = 0.5 + chance(seed + i + 0.5) * 0.7; s.put(Math.round(x + Math.cos(a) * v * n), Math.round(y + Math.sin(a) * v * n * 0.7), colours[i % colours.length]) }
}
const white = (s) => s.ink("#ffffff", "#8f8f8f")
const keysOf = (kind) => (kind === "paste" ? ["AltLeft", "KeyV"] : ["AltLeft", "KeyC"])
const press = (kind = "copy") => ({ press: "alt", second: kind === "paste" ? 3.5 / 10.5 : 2.5 / 10.5 })
const inHands = (pic) => heldAt(pic)

export const animations = []
const add = (id, title, stage, length, events, variants, more = {}) => animations.push({ id, title, stage, length, events, variants: variants.map(([title, note, play]) => ({ title, note, play })), ...more })

/* ---------- The cinema ---------- */
/** How many cells of popcorn fly, where the mouth is and how the glasses sit. */
export function cinema(s, { view = {}, low = 0, hands = [[0, 0], [0, 0]], glasses = 0, before = () => {}, after = () => {}, arrive = true, lay = null, together = false }) {
  const { t, pick } = s
  const corn = CORN[pick.corn], look = GLASSES[pick.glasses ?? pick.corn]
  const from = arrive ? phase(t, 150, 550) : 1
  // Together: the bucket comes out of the keyboard as the glasses come down, and none of it over the face.
  const y = 21 + Math.round(together ? 9 * (1 - rise(from)) : -24 * (1 - fall(from)))
  const seen = (at) => !together || at <= DESK
  s.cat({ wear: ["headphones-mono"], tail: Math.floor(t / 900) % 3 === 0 ? "up" : Math.floor(t / 900) % 3 === 1 ? "curl" : "still", ...view })
  before()
  if (look.art) s.stamp(grid(look.art, s.light, look.ink), [4, 14 + low + glasses + Math.round(-18 * (1 - fall(together ? from : arrive ? phase(t, 0, 400) : 1)))])
  const w = corn.art[0].length
  const seeds = ["#ffffff", "#f5d90a", "#ededed"]
  const box = corn.soda ? 1 : 0
  for (let i = box ? 1 : 0; i < w - (box ? 1 : 0); i++) for (let r = 0; r < 2; r++) if (seen(y - 2 + r) && (r || (i % 3 !== 1 && i > 0 && i < w - 1))) s.put(corn.x + i, y - 2 + r, seeds[(i * 2 + r) % 3])
  s.stamp(grid(corn.art, s.light), [corn.x, y], { clip: together })
  if (corn.soda) s.stamp(grid(SODA, s.light), [11, y - 4 + Math.min(0, hands[1][1])])
  const base = corn.soda ? [[3, 25], [13, 25]] : [[Math.max(2, corn.x - 1), 24], [Math.min(13, corn.x + w - 1), 24]]
  after(base)
  s.paws((lay ?? base).map((p, i) => (from < 1 ? REST[i] : shift(p, ...hands[i]))))
}
const chew = (s, from, long = 600, low = 0) => { if (during(s.t, from, from + long)) mouth(s, Math.floor((s.t - from) / 130) % 2 === 0, low) }
export const piece = (s, x, y) => { s.put(x, y, "#ffffff"); s.put(x + 1, y, "#f5d90a") }
/** One piece from the bucket to the mouth in the paw. */
export const byPaw = (t, at) => way(t, [[at, [0, 0]], [at + 250, [-2, -3]], [at + 350, [-2, -3]], [at + 600, [-3, -5]], [at + 750, [-3, -5]], [at + 1000, [0, 0]]])
const bites = [[2300, 3500, 8700], [1900, 6100, 9000], [2700, 7300], [1700, 2900, 6900, 9500]]
const film = [
  ["With a paw", "takes one at a time and puts it in the mouth", (s) => {
    const at = bites[0].findLast((b) => s.t >= b) ?? -9999
    const hand = byPaw(s.t, at)
    cinema(s, { hands: [[0, 0], hand], after: () => { chew(s, at + 700); if (during(s.t, at + 300, at + 700)) piece(s, 12 + hand[0] - 1, 21 + hand[1]) } })
  }],
  ["Catches with the mouth", "tosses a kernel and catches it", (s) => {
    const at = bites[1].findLast((b) => s.t >= b) ?? -9999
    const p = phase(s.t, at + 100, at + 900)
    cinema(s, { view: during(s.t, at + 200, at + 900) ? { look: [0, -1] } : {}, hands: [[0, during(s.t, at, at + 200) ? -1 : 0], [0, during(s.t, at, at + 200) ? -1 : 0]], after: () => {
      if (during(s.t, at + 650, at + 900)) mouth(s, true)
      chew(s, at + 950)
      if (p > 0 && p < 1) piece(s, Math.round(12 - 4 * p), Math.round(19 - 1 * p - 4 * 13 * p * (1 - p)))
    } })
  }],
  ["Nose in the bowl", "dives, chews, a kernel stays on the nose", (s) => {
    const at = bites[2].findLast((b) => s.t >= b) ?? -9999
    const since = last(s.t - at, [[0, 0], [100, 2], [250, 4], [900, 2], [1050, 0]])
    const low = [0, 0, 1, 1, 2, 2][since] ?? 0
    const deep = low > 0
    const wide = s.t > 1500 && !deep ? { look: [last(s.t, [[0, 0], [4200, 1], [5200, 0], [6000, -1], [6700, 0]]), 0] } : {}
    cinema(s, { low, view: { ...(deep ? { state: "rest", since, eyes: "happy" } : { eyes: during(s.t, at + 1050, at + 1700) ? "happy" : undefined }), ...wide }, after: () => {
      chew(s, at + 1150, 900)
      if (during(s.t, at + 1050, at + 2900)) s.put(8, 17, "#f5d90a")
      if (during(s.t, at + 300, at + 900) && s.t % 200 < 100) { s.put(3, 18, "#ffffff"); s.put(13, 19, "#f5d90a") }
    } })
  }],
  ["Tongue and straw", "licks up a kernel, and sometimes drinks", (s) => {
    const at = bites[3].findLast((b) => s.t >= b) ?? -9999
    const k = s.t - at
    const drink = at === 6900
    const lick = drink ? 0 : last(k, [[0, 0], [50, 1], [120, 2], [320, 1], [400, 0]]) ?? 0
    cinema(s, { view: { look: during(s.t, at, at + 500) && !drink ? [0, 1] : [0, 0], eyes: drink && during(k, 300, 1300) ? "happy" : undefined }, hands: [[0, 0], drink ? way(k, [[0, [0, 0]], [250, [0, -1]], [1300, [0, -1]], [1500, [0, 0]]]) : [0, 0]], after: () => {
      for (let r = 0; r < lick; r++) s.put(8, 18 + r, "#f75f8f")
      if (lick && k > 150) piece(s, 8, 18 + lick - 1)
      if (!drink) chew(s, at + 450)
      if (drink && during(k, 250, 1400)) for (let i = 0; i < 4; i++) s.put(13 - i, 16 + (i > 0 ? 1 : 0) + (i > 2 ? 1 : 0), Math.floor(k / 100) % 4 === i ? "#ffffff" : "#da2f35")
    } })
  }],
]
add("film", "Films: eats popcorn", WINDOW, 11000, [[0, "A full-screen video"], [1500, "Eats now and then, not evenly"]], film, { sprites: "corn" })

const STOP = 1900, GO = 6300
add("film-pause", "A film on a pause", WINDOW, 8000, [[0, "The film plays"], [STOP, "Pause (it can last minutes)"], [GO, "Goes on"]], [
  ["Glasses to the forehead", "and looks at you: well, what is it?", (s) => {
    const g = way(s.t, [[STOP, [0]], [STOP + 250, [-4]], [GO, [-4]], [GO + 200, [0], fall]])[0]
    const paused = during(s.t, STOP, GO)
    cinema(s, { arrive: false, glasses: g, view: { eyes: paused && s.t > STOP + 2600 ? "half" : "open" }, after: () => { chew(s, 600); chew(s, GO + 700) } })
  }],
  ["Hides the bucket", "hugs it and looks askance: mine", (s) => {
    const paused = during(s.t, STOP + 100, GO)
    const hug = way(s.t, [[STOP, [0]], [STOP + 250, [2]], [GO, [2]], [GO + 250, [0]]])[0]
    cinema(s, { arrive: false, glasses: way(s.t, [[STOP, [0]], [STOP + 200, [-4]], [GO, [-4]], [GO + 200, [0], fall]])[0], view: { look: paused ? [last(s.t, [[0, -1], [STOP + 900, 1], [STOP + 1700, 0]]), 0] : [0, 0], eyes: paused ? "half" : "open", ears: paused ? [true, true] : [false, false] }, hands: [[hug, -hug >> 1], [-hug, -hug >> 1]], after: () => { chew(s, 600); chew(s, GO + 700) } })
  }],
  ["Froze", "the film stands still and so does the cat, a kernel hangs in the air", (s) => {
    const t = s.t < STOP ? s.t : s.t < GO ? STOP : s.t - (GO - STOP)
    const real = s.t
    s.t = t
    const p = phase(t, STOP - 450, STOP + 350)
    cinema(s, { arrive: false, view: { tick: 8, tail: t < STOP + 400 ? "up" : wag(t), look: during(t, 1400, STOP + 350) ? [0, -1] : [0, 0], eyes: "open" }, after: () => {
      if (during(t, STOP - 100, STOP + 350)) mouth(s, true)
      chew(s, STOP + 400)
      if (p > 0 && p < 1) piece(s, Math.round(13 - 5 * p), Math.round(19 - p - 4 * 13 * p * (1 - p)))
    } })
    s.t = real
  }],
  ["Waits", "taps the keyboard with a paw now and then", (s) => {
    const k = (s.t - STOP) % 1900
    const paused = during(s.t, STOP + 200, GO)
    const tap = paused && (during(k, 300, 420) || during(k, 550, 670) || during(k, 800, 920))
    const hand = way(s.t, [[STOP, [0, 0]], [STOP + 250, [1, 1]], [GO, [1, 1]], [GO + 250, [0, 0]]])
    cinema(s, { arrive: false, view: { press: tap ? 0.98 : null, look: paused ? [0, 0] : [0, 0], eyes: paused ? "half" : "open", tail: paused ? (k < 950 ? "curl" : "still") : undefined }, hands: [[0, 0], [hand[0], paused ? hand[1] + (tap ? 1 : 0) : 0]], after: () => { chew(s, 600); chew(s, GO + 700) } })
  }],
], { sprites: "corn" })

/* ---------- It takes ---------- */
const WIDE = [0, 0, 23, 30]
const DROP = 1700
/** The pointer brings something over the head and lets it go. */
const pointer = (t) => way(t, [[200, [24, 1]], [1300, [12, 8]], [DROP + 200, [12, 8]], [2700, [26, 3]]])
const bring = (s, pic, at = pointer(s.t)) => s.stamp(pic, [at[0] - pic[0].length + 1, at[1] - pic.length + 1])
const watches = (t) => (t < 300 ? [0, 0] : t < 900 ? [1, -1] : t < DROP + 100 ? [0, -1] : [0, 0])
const hand = (s) => during(s.t, 100, 2700) && s.cursor(pointer(s.t))
/** The same four ways to take a file; `becomes` is what it is in the paws. */
const takes = [
  ["Catches in the paws", "holds them out and crouches a little", (s, pic, becomes = pic) => {
    const { t } = s, end = inHands(becomes), landed = DROP + 300
    s.cat({ look: watches(t), eyes: during(t, landed + 400, landed + 1300) ? "happy" : undefined, ...duck(t, landed) })
    const ready = [[3, 23], [12, 23]], held = holding(becomes)
    if (t < DROP) bring(s, pic)
    else s.stamp(becomes, way(t, [[DROP, [12 - pic[0].length + 1, 8 - pic.length + 1]], [landed, shift(end, 0, 1), fall], [landed + 200, end]]))
    s.paws(paws(t, [[900, REST], [1200, ready], [landed, ready], [landed + 100, lift(held, 1)], [landed + 250, held]]))
  }],
  ["Jumps after it", "grabs it in flight", (s, pic, becomes = pic) => {
    const { t } = s, at = DROP - 50, air = up(t, at), end = inHands(becomes)
    s.cat({ look: watches(t), eyes: t > at + 600 && t < at + 1500 ? "happy" : "open", tail: during(t, 900, at) ? wag(t) : undefined, ...leap(t, at) })
    const caught = at + 230
    if (t < DROP) bring(s, pic)
    else s.stamp(becomes, t < caught ? way(t, [[DROP, [12 - pic[0].length + 1, 8 - pic.length + 1]], [caught, shift(end, 0, -5), fall]]) : way(t, [[caught, shift(end, 0, -5)], [caught + 200, shift(end, 0, air)], [at + 480, end]]))
    const reach = lift(holding(becomes), -4)
    s.paws(t < at ? REST : t < caught ? paws(t, [[at, REST], [caught, reach]]) : paws(t, [[caught, reach], [caught + 250, holding(becomes)]]))
  }],
  ["In the teeth", "then moves it to the paws", (s, pic, becomes = pic) => {
    const { t } = s, end = inHands(becomes), teeth = [end[0], 18], got = DROP + 250
    const open = during(t, 1100, got)
    s.cat({ look: watches(t), eyes: t > got + 900 && t < got + 1700 ? "happy" : "open", exact: open, ...(open ? { act: { kind: "yawn", t: 6 } } : {}) })
    const shake = during(t, got + 100, got + 600) ? (Math.floor(t / 80) % 2 ? 1 : -1) : 0
    if (t < DROP) bring(s, pic)
    else s.stamp(becomes, shift(way(t, [[DROP, [12 - pic[0].length + 1, 8 - pic.length + 1]], [got, teeth, fall], [got + 700, teeth], [got + 900, end]]), shake, 0), { clip: true })
    s.paws(paws(t, [[got + 450, REST], [got + 700, lift(holding(becomes), -1)], [got + 900, holding(becomes)]]))
  }],
  ["On the head", "falls between the ears, slides into the paws", (s, pic, becomes = pic) => {
    const { t } = s, end = inHands(becomes), hit = DROP + 150, slides = hit + 800
    s.cat({ look: t < hit ? watches(t) : t < slides ? [0, -1] : [0, 1], eyes: during(t, slides, slides + 350) ? "squint" : during(t, slides + 500, slides + 1300) ? "happy" : "open", ...duck(t, hit) })
    const dip = during(t, hit, hit + 380) ? last(t - hit, [[0, 1], [80, 3], [160, 3], [220, 2], [300, 1]]) : 0
    const top = 11 - becomes.length
    if (t < DROP) bring(s, pic)
    else s.stamp(becomes, shift(way(t, [[DROP, [12 - pic[0].length + 1, 8 - pic.length + 1]], [hit, [end[0], top], fall], [slides, [end[0], top]], [slides + 350, end, fall]]), 0, dip))
    s.paws(paws(t, [[slides - 100, REST], [slides + 150, lift(holding(becomes), -2)], [slides + 350, holding(becomes)]]))
  }],
]
add("take-file", "A file dropped on it", WIDE, 4600, [[0, "You drag a file onto the cat"], [DROP, "You let go: the file is copied"]], takes.map(([a, b, f]) => [a, b, (s) => { f(s, s.item); hand(s) }]), { sprites: "file" })

const COPY = 600
/** The paws press Cmd+C and are free again. */
export const typed = (t, at, kind = "copy") => (during(t, at, at + 160) ? press(kind) : {})
export const fromKeys = (t, at, stops, kind = "copy") => paws(t, [[at - 100, REST], [at, onKeys(...keysOf(kind))], [at + 160, onKeys(...keysOf(kind))], ...stops])
add("copy-file", "A file copied: Cmd+C", WINDOW, 3800, [[0, "The file is selected"], [COPY, "Cmd+C"], [COPY + 700, "The file is in the paws"]], [
  ["Out of the keyboard", "jumps out like toast", (s) => {
    const { t, item } = s, end = inHands(item)
    s.cat({ ...typed(t, COPY), look: during(t, COPY, COPY + 500) ? [0, 1] : [0, 0], eyes: during(t, COPY + 900, COPY + 1700) ? "happy" : undefined })
    if (t >= COPY + 150) s.stamp(item, way(t, [[COPY + 150, [end[0], DESK]], [COPY + 400, shift(end, 0, -2), rise], [COPY + 600, end, fall]]), { clip: true })
    s.paws(fromKeys(t, COPY, [[COPY + 400, lift(holding(item), -1)], [COPY + 600, holding(item)]]))
  }],
  ["Falls from above", "the cat catches it", (s) => {
    const { t, item } = s, end = inHands(item), hit = COPY + 450
    s.cat({ ...typed(t, COPY), look: during(t, COPY + 120, hit) ? [0, -1] : [0, 0], eyes: during(t, hit + 450, hit + 1300) ? "happy" : undefined, ...duck(t, hit) })
    if (t >= COPY + 150) s.stamp(item, way(t, [[COPY + 150, [end[0], -8]], [hit, shift(end, 0, 1), fall], [hit + 250, end]]))
    s.paws(fromKeys(t, COPY, [[hit - 50, [[3, 23], [12, 23]]], [hit + 100, lift(holding(item), 1)], [hit + 250, holding(item)]]))
  }],
  ["Click", "a flash, and the snapshot of the file comes out", (s) => {
    const { t, item, light } = s, end = inHands(item), flash = COPY + 200
    const shake = during(t, flash + 400, flash + 1100) ? (Math.floor(t / 90) % 2 ? 1 : 0) : 0
    s.cat({ ...typed(t, COPY), eyes: during(t, flash, flash + 250) ? "squint" : during(t, flash + 1300, flash + 2100) ? "happy" : "open", look: during(t, flash + 300, flash + 1200) ? [0, 1] : [0, 0] })
    const shown = Math.round(phase(t, flash + 500, flash + 1200) * (item.length - 1))
    const paper = item[1].find((c) => c && c !== INK.x[light ? 1 : 0])
    const pic = item.map((row, r) => row.map((c) => (c && c !== INK.x[light ? 1 : 0] && r > shown ? paper : c)))
    if (t >= flash + 100) s.stamp(pic, shift(end, 0, -shake))
    s.paws(t < flash + 200 ? fromKeys(t, COPY, [[flash + 200, holding(item)]]) : holding(item, -shake))
    if (during(t, flash, flash + 200)) { const r0 = (t - flash) / 16; for (let y = 0; y < 31; y++) for (let x = 0; x < 22; x++) { const d = Math.hypot(x - 8, y - 21); if (d < r0 + 5 && d > r0 - 1) s.put(x, y, light ? "#f5d90a" : "#ffffff") } }
  }],
  ["Flies in from the side", "tumbling, straight from the screen", (s) => {
    const { t, item } = s, end = inHands(item), hit = COPY + 550, p = phase(t, COPY + 120, hit)
    s.cat({ ...typed(t, COPY), look: during(t, COPY + 50, hit - 100) ? [1, p < 0.6 ? -1 : 0] : [0, 0], eyes: during(t, hit + 400, hit + 1200) ? "happy" : undefined, ...duck(t, hit) })
    if (p > 0) { const pic = p < 1 ? turn(item, Math.floor(p * 4)) : item; const at = p < 1 ? [Math.round(22 + (end[0] - 22) * p), Math.round(12 + (end[1] - 12) * p - 4 * 7 * p * (1 - p))] : way(t, [[hit, shift(end, -1, 1)], [hit + 200, end]]); s.stamp(pic, at) }
    s.paws(fromKeys(t, COPY, [[hit - 50, [[3, 23], [13, 22]]], [hit + 100, lift(holding(item), 1)], [hit + 250, holding(item)]]))
  }],
], { sprites: "file" })

export const one = (s) => fileOf(s.pick.file, s.light)
/** One, two, and then the whole stack. */
export const grown = (s, n) => (n === 1 ? one(s) : n === 2 ? twoOf(s.pick.file, s.light) : s.item)
add("copy-stack", "Several files copied", WINDOW, 4600, [[0, "Several files are selected"], [COPY, "Cmd+C"], [2700, "The stack is in the paws"]], [
  ["One by one", "fall into the paws, it crouches a little with each", (s) => {
    const { t } = s, hits = [1050, 1500, 1950]
    const n = hits.filter((h) => t >= h).length, hit = hits[n - 1] ?? 0
    const low = during(t, hit, hit + 200) && n ? 1 : 0
    s.cat({ ...typed(t, COPY), look: during(t, COPY + 150, 1950) ? [0, -1] : [0, 0], eyes: t > 2400 && t < 3400 ? "happy" : undefined, ...(low ? { state: "rest", since: 3, eyes: "open", tail: "still" } : {}) })
    if (n) s.stamp(grown(s, n), shift(inHands(grown(s, n)), 0, low))
    if (n < 3 && t >= COPY + 150) s.stamp(one(s), way(t, [[Math.max(COPY + 150, hits[n] - 330), [5, -8]], [hits[n], [5, 17], fall]]))
    const held = n ? holding(grown(s, n), low) : [[3, 23], [12, 23]]
    s.paws(n ? held : fromKeys(t, COPY, [[950, held]]))
  }],
  ["All at once", "heavy: it crouches, sways and straightens up", (s) => {
    const { t, item } = s, hit = 1050, end = inHands(item)
    const sway = during(t, 1450, 2350) ? last((t - 1450) % 450, [[0, -1], [110, 0], [225, 1], [340, 0]]) : 0
    const low = during(t, hit, hit + 380) ? last(t - hit, [[0, 1], [60, 2], [280, 1]]) : during(t, 1430, 2350) ? 1 : 0
    s.cat({ ...typed(t, COPY), look: during(t, COPY + 150, hit) ? [0, -1] : [sway, 0], ...(low ? { state: "rest", since: low * 2 + (low > 1 ? 0 : 1), tail: "up" } : {}), eyes: during(t, hit, 2350) ? "squint" : during(t, 2500, 3500) ? "happy" : "open" })
    if (t >= COPY + 200) s.stamp(item, shift(way(t, [[COPY + 200, [end[0], -9]], [hit, end, fall]]), sway, low > 1 ? 1 : 0))
    s.paws(t < hit ? fromKeys(t, COPY, [[hit - 50, [[3, 23], [12, 23]]]]) : holding(item, low > 1 ? 1 : 0).map((p) => shift(p, sway, 0)))
  }],
  ["Out of the keyboard", "jump out one after another", (s) => {
    const { t } = s, pops = [780, 1250, 1720]
    const n = pops.filter((h) => t >= h + 220).length, rising = pops.findLastIndex((h) => during(t, h, h + 220))
    s.cat({ ...typed(t, COPY), look: during(t, COPY, 1950) ? [0, 1] : [0, 0], eyes: t > 2200 && t < 3200 ? "happy" : undefined })
    if (n) { const pic = grown(s, n); s.stamp(pic, shift(inHands(pic), 0, rising > 0 ? -1 : 0), { clip: true }) }
    if (rising >= 0) { const p = one(s); s.stamp(p, way(t, [[pops[rising], [5, DESK]], [pops[rising] + 220, [5, 18], rise]]), { clip: true }) }
    s.paws(n ? holding(grown(s, n), rising > 0 ? -1 : 0) : fromKeys(t, COPY, [[1000, holding(one(s))]]))
  }],
  ["Juggles", "then gathers them into a stack", (s) => {
    const { t, item } = s, from = 850, to = 2650, small = grid(["xxxx.", "xCCxx", "xCgCx", "xCCCx", "xxxxx"], s.light, { ...INK, C: INK[s.pick.file === 1 ? "u" : "w"], g: INK[["g", "v", "p", "r"][s.pick.file]] })
    const round = 1080
    if (during(t, from, to)) for (let i = 0; i < 3; i++) {
      const born = from + i * (round / 3)
      if (t < born) continue
      const u = ((t - born) % round) / round
      const [x, y] = u < 0.8 ? [13 - 15 * (u / 0.8) + 2, 17 - 4 * 16 * (u / 0.8) * (1 - u / 0.8)] : [0 + 15 * ((u - 0.8) / 0.2), 19]
      if (u < 0.8) s.stamp(small, [Math.round(x), Math.round(y)])
    }
    const beat = Math.floor((t - from) / 180) % 2
    s.cat({ ...typed(t, COPY), look: during(t, from, to) ? [last((t - from) % 540, [[0, 1], [180, 0], [360, -1]]), -1] : [0, 0], eyes: t > to + 200 && t < to + 1100 ? "happy" : "open" })
    if (during(t, from, to)) for (let i = 0; i < 3; i++) { const born = from + i * (round / 3); const u = ((t - born) % round) / round; if (t >= born && u >= 0.8) s.stamp(small, [Math.round(-1 + 14 * ((u - 0.8) / 0.2)), 20]) }
    if (t >= to) s.stamp(item, way(t, [[to, shift(inHands(item), 0, -3)], [to + 200, inHands(item), fall]]))
    s.paws(during(t, from, to) ? [[2, 23 - beat], [13, 22 + beat]] : t < from ? fromKeys(t, COPY, [[from, [[2, 23], [13, 22]]]]) : paws(t, [[to, [[2, 23], [13, 22]]], [to + 200, holding(item)]]))
  }],
], { sprites: "stack", kinds: ["stack", "stack", "stack", "stack"] })

const rows = 2 // Lines of text in a note, more or less.
const written = (s, n) => noteOf(s.pick.note, s.light, n)
const linesIn = (s) => (s.pick.note === 3 ? 4 : rows)
add("copy-text", "Text copied: Cmd+C", WINDOW, 4400, [[0, "The text is selected"], [COPY, "Cmd+C"], [2500, "The note is in the paws"]], [
  ["Writes it down", "with a pencil, line by line", (s) => {
    const { t, item } = s, end = inHands(item), [from, to] = [1050, 2300]
    const n = Math.floor(phase(t, from, to) * linesIn(s) * 2) / 2, k = Math.floor(t / 70) % 4
    s.cat({ ...typed(t, COPY), look: during(t, COPY, to) ? [0, 1] : [0, 0], eyes: during(t, to + 200, to + 1100) ? "happy" : undefined })
    if (t >= COPY + 200) s.stamp(written(s, Math.floor(n)), way(t, [[COPY + 200, [end[0], DESK]], [COPY + 420, end, rise]]), { clip: true })
    const line = 21 + Math.min(3, Math.round(phase(t, from, to) * 3))
    if (during(t, from, to)) { const x = 8 + k; s.paws([holding(item)[0], [x + 3, line + 2]]); for (const [a, b, c] of [[0, 0, "#171717"], [1, -1, "#ff990a"], [2, -2, "#f5d90a"], [3, -3, "#f5d90a"], [4, -4, "#f75f8f"]]) s.put(x + a, line + b, c) } else s.paws(t < from ? fromKeys(t, COPY, [[from, holding(item)]]) : paws(t, [[to, [holding(item)[0], [12, 25]]], [to + 200, holding(item)]]))
  }],
  ["Prints", "crawls out of the keyboard line by line", (s) => {
    const { t, item } = s, end = inHands(item), from = COPY + 250
    const shown = Math.min(item.length, Math.floor((t - from) / 190) + 1), torn = from + item.length * 190
    const tear = during(t, torn, torn + 150) ? -2 : 0
    s.cat({ ...typed(t, COPY), look: during(t, COPY, torn) ? [0, 1] : [0, 0], eyes: during(t, torn + 200, torn + 1000) ? "happy" : undefined, press: during(t, from, torn) && t % 190 < 90 ? 0.5 : typed(t, COPY).press ?? null })
    if (t >= from) s.stamp(item, [end[0], DESK + 1 - shown + tear], { clip: true })
    s.paws(t < torn - 200 ? fromKeys(t, COPY, [[from + 200, [[3, 25], [12, 25]]]]) : paws(t, [[torn - 200, [[3, 25], [12, 25]]], [torn, holding(item)], [torn + 60, holding(item, -2)], [torn + 200, holding(item)]]))
  }],
  ["Letters fly together", "from the keys onto an empty sheet", (s) => {
    const { t, item } = s, end = inHands(item), from = 1000, to = 2300
    s.cat({ ...typed(t, COPY), look: during(t, from, to) ? [Math.floor(t / 260) % 3 - 1, 1] : [0, 0], eyes: during(t, to + 200, to + 1100) ? "happy" : undefined })
    if (t >= COPY + 200) s.stamp(written(s, Math.floor(phase(t, from + 250, to) * linesIn(s))), way(t, [[COPY + 200, [end[0], DESK]], [COPY + 420, end, rise]]), { clip: true })
    s.paws(fromKeys(t, COPY, [[from, holding(item)]]))
    for (let i = 0; i < 14; i++) { const at = from + i * 75, p = phase(t, at, at + 420); if (p <= 0 || p >= 1) continue; const x = 1 + Math.floor(chance(i) * 15); s.put(Math.round(x + (8 - x) * p), Math.round(27 + (22 - 27) * p - 4 * 9 * p * (1 - p)), i % 2 ? s.ink("#ededed", "#171717") : s.ink("#3291ff", "#0070f3")) }
  }],
  ["Unrolls", "a scroll unrolls from top to bottom", (s) => {
    const { t, item } = s, end = inHands(item), from = COPY + 350, to = from + 800
    const shown = Math.max(1, Math.round(rise(phase(t, from, to)) * item.length)), open = shown >= item.length
    s.cat({ ...typed(t, COPY), look: during(t, from, to) ? [0, 1] : [0, 0], eyes: during(t, to + 200, to + 1100) ? "happy" : undefined })
    const dy = during(t, to, to + 100) ? 1 : 0
    if (t >= COPY + 160) {
      const y = way(t, [[COPY + 160, [30]], [from - 50, [end[1]], rise]])[0]
      s.stamp(item.slice(0, shown), [end[0], y], { clip: true })
      if (!open) for (const [r, c] of [[0, s.ink("#000000", "#8f8f8f")], [1, "#c9c9c9"], [2, s.ink("#000000", "#8f8f8f")]]) for (let x = 0; x < item[0].length; x++) if (y + shown + r - 1 < DESK) s.put(end[0] + x, y + shown + r - 1, c)
    }
    s.paws(t < from ? fromKeys(t, COPY, [[from - 50, [[4, 21], [11, 21]]]]) : paws(t, [[to, [[4, 21], [11, 21]]], [to + 250, holding(item)]]).map((p) => shift(p, 0, dy)))
  }],
], { sprites: "note", kinds: ["note", "note", "note", "note"] })

add("take-text", "Selected text dropped on it", WIDE, 5000, [[0, "You drag text onto the cat"], [DROP, "You let go: the text is copied"]], [
  ["Catches and folds", "a piece of text shrinks into a note", (s) => {
    const { t, item, light } = s, pic = picked(light), caught = DROP + 300, done = caught + 500
    const p = phase(t, caught + 150, done)
    const now = t < caught + 150 ? pic : t < done ? flat(p < 0.5 ? pic : item, Math.round((11 + (3 - 11) * Math.min(1, p * 2) + (p > 0.5 ? (p - 0.5) * 8 : 0)) / 2) * 2 - 1, p < 0.5 ? 5 : 7) : item
    s.cat({ look: watches(t), eyes: during(t, done + 100, done + 1000) ? "happy" : undefined, ...duck(t, caught) })
    if (t < DROP) bring(s, pic)
    else s.stamp(now, t < caught ? way(t, [[DROP, [2, 4]], [caught, [3, 21], fall]]) : inHands(now))
    s.paws(t < caught ? paws(t, [[900, REST], [1200, [[2, 24], [13, 24]]]]) : holding(now))
    hand(s)
  }],
  ["Chews and prints", "ate a line, a note crawled out of the mouth", (s) => {
    const { t, item, light } = s, pic = picked(light), eaten = DROP + 350, out = eaten + 900, whole = out + 850
    const open = during(t, 1100, eaten)
    const nod = during(t, eaten + 100, out - 100)
    s.cat({ look: watches(t), exact: open, eyes: nod ? "happy" : during(t, whole + 300, whole + 1100) ? "happy" : "open", ...(open ? { act: { kind: "yawn", t: 6 } } : nod ? { state: "rest", since: Math.floor(t / 150) % 2 ? 3 : 0, tail: wag(t) } : {}) })
    if (nod) mouth(s, false, Math.floor(t / 150) % 2 ? 1 : 0)
    if (t < DROP) bring(s, pic)
    else if (t < eaten) { const p = phase(t, DROP, eaten), w = Math.max(1, Math.round(11 * (1 - p))), h = Math.max(1, Math.round(5 * (1 - p * 0.7))); s.stamp(flat(pic, w, h), [8 - (w >> 1), Math.round(4 + 13 * fall(p))]) }
    if (t >= out) { const n = Math.min(item.length, Math.floor(phase(t, out, whole) * item.length) + 1); if (t < whole) { mouth(s, true); s.stamp(item.slice(item.length - n), [inHands(item)[0], 19]) } else s.stamp(item, inHands(item)) }
    s.paws(paws(t, [[whole - 300, REST], [whole, holding(item)]]))
    hand(s)
  }],
  ["Clap!", "catches it between the paws like a mosquito", (s) => {
    const { t, item, light } = s, pic = picked(light), clap = DROP + 280, show = clap + 550
    s.cat({ look: during(t, clap, show) ? [0, 1] : watches(t), eyes: during(t, clap, clap + 200) ? "squint" : during(t, show + 200, show + 1100) ? "happy" : "open", ears: [during(t, clap, clap + 200), during(t, clap, clap + 200)] })
    if (t < DROP) bring(s, pic)
    else if (t < clap) s.stamp(pic, way(t, [[DROP, [2, 4]], [clap, [3, 20], fall]]))
    const peek = phase(t, show, show + 250)
    if (t >= show) { const w = 1 + 2 * Math.round(peek * ((item[0].length - 1) / 2)); const now = w >= item[0].length ? item : flat(item, w, item.length); s.stamp(now, inHands(now)) }
    if (t < show) dust(s, clap, 8, 22, [white(s), "#3291ff", "#f5d90a"], 12)
    s.paws(paws(t, [[900, REST], [1300, [[1, 22], [14, 22]]], [clap - 60, [[1, 22], [14, 22]]], [clap, [[6, 23], [9, 23]]], [show, [[6, 23], [9, 23]]], [show + 250, holding(item)]]))
    hand(s)
  }],
  ["Holds out a sheet", "letters pour onto it and settle in lines", (s) => {
    const { t, item, light } = s, pic = picked(light), full = DROP + 1300
    s.cat({ look: during(t, DROP, full) ? [Math.floor(t / 250) % 3 - 1, -1] : watches(t), eyes: during(t, full + 200, full + 1100) ? "happy" : undefined })
    if (t < DROP) bring(s, pic)
    if (t >= 1000) s.stamp(written(s, Math.floor(phase(t, DROP + 350, full) * linesIn(s))), way(t, [[1000, [inHands(item)[0], DESK]], [1300, inHands(item), rise]]), { clip: true })
    s.paws(paws(t, [[950, REST], [1300, holding(item)]]))
    if (t >= DROP) for (let i = 0; i < 22; i++) { const at = DROP + i * 40, p = phase(t, at, at + 380); if (p < 1) s.put(Math.round(3 + (i % 11) + (p > 0 ? (8 - 3 - (i % 11)) * 0.6 * p : 0)), Math.round(5 + (i > 10 ? 2 : 0) + 16 * fall(p)), i % 3 ? s.ink("#ffffff", "#0070f3") : "#3291ff") }
    hand(s)
  }],
], { sprites: "note", kinds: ["note", "note", "note", "note"] })

/* ---------- Behind its back ---------- */
/** Where it is there: to the left, nowhere to be seen, over the tail, above the head. */
const BACK = [(pic) => [pic[0].length > 9 ? -2 : 0, 15], (pic) => [8 - (pic[0].length >> 1), 18], () => [13, 12], (pic) => [8 - (pic[0].length >> 1), 12 - pic.length]]
export const idleTyping = (t, from, to) => { const k = Math.floor((t - from) / 230); const code = "FJDKSLAEIR"[((k % 10) + 10) % 10]; return during(t, from, to) && (t - from) % 230 < 130 ? "Key" + code : null }
export const place = (code) => ({ press: code ? ((["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].find((r) => r.includes(code[3])).indexOf(code[3])) + 0.5) / 10.5 : null })
/** From the paws to the back, `p` from 0 to 1 and back; `front` while it is before the cat. */
export function carried(n, pic, p) {
  const a = heldAt(pic), b = BACK[n](pic)
  const mix = (from, to, q) => from.map((v, i) => Math.round(v + (to[i] - v) * q))
  if (n === 0) return p < 0.55 ? { at: mix(a, [-pic[0].length + 1, 18], p / 0.55), front: true } : { at: mix([-pic[0].length + 1, 18], b, (p - 0.55) / 0.45), front: false }
  if (n === 1) return p < 0.5 ? { at: mix(a, [a[0], -pic.length + 3], rise(p / 0.5)), front: true } : { at: mix([a[0], -pic.length + 3], b, fall((p - 0.5) / 0.5)), front: false }
  if (n === 2) return p < 0.55 ? { at: mix(a, [16, 15], p / 0.55), front: true } : { at: mix([16, 15], b, (p - 0.55) / 0.45), front: false }
  return p < 0.6 ? { at: mix(a, [a[0], 1], rise(p / 0.6)), front: true } : { at: mix([a[0], 1], b, fall((p - 0.6) / 0.4)), front: false }
}
/** The paws go with it as far as they reach. */
export const follow = (n, pic, p) => {
  const held = holding(pic)
  const q = Math.min(1, p / 0.5)
  const out = [[[1, 23], [6, 25]], [[4, 21], [11, 21]], [[9, 25], [14, 22]], [[4, 21], [11, 21]]][n]
  const mix = (from, to, k) => from.map((v, i) => Math.round(v + (to[i] - v) * k))
  return p < 0.5 ? held.map((h, i) => mix(h, out[i], q)) : out.map((o, i) => mix(o, REST[i], Math.min(1, (p - 0.5) * 3)))
}
const eyesFor = (n, p) => (p <= 0 || p >= 1 ? {} : { look: [[-1, 0], [0, -1], [1, 0], [0, -1]][n], eyes: "open" })
const HIDE = 1100
const innocent = [
  (t) => (during(t, 2000, 2500) ? { look: [1, 0] } : {}),
  (t) => (during(t, 2000, 2900) ? { look: [1, -1], eyes: "half" } : {}),
  (t) => ({ tail: t > 1500 ? "curl" : undefined }),
  (t) => (during(t, 2000, 2500) ? { look: [0, -1] } : {}),
]
const hides = [["At the side", "an edge peeps out at the left"], ["Completely", "over the head behind the back, nothing is seen"], ["On the tail", "lies on the tail at the right, seen best of all"], ["Above the head", "sticks out from behind the head like a bookmark"]]
add("hide", "Hides behind the back", WINDOW, 4800, [[0, "Copied, a few seconds have passed"], [HIDE, "Hides: the paws are free again"], [2900, "You type as usual"]], hides.map(([a, b], n) => [a, b, (s) => {
  const { t, item } = s, p = phase(t, HIDE, HIDE + 650), { at, front } = carried(n, item, p), key = idleTyping(t, 2900, 4500)
  if (!front) s.stamp(item, at, { clip: true })
  s.cat({ ...eyesFor(n, p), ...(p >= 1 ? innocent[n](t) : {}), ...place(key) })
  if (front) s.stamp(item, at, { clip: true })
  s.paws(key ? onKeys(key) : follow(n, item, p))
}]), { sprites: "item", kinds: ["file", "note", "stack", "file"] })

export const spot = (t) => way(t, [[200, [25, 9]], [1000, [11, 21]], [3300, [11, 21]], [3900, [26, 12]]])
const reaches = [["Takes it out at the side", "holds it out to you"], ["Over the head", "tosses it from behind the back and catches it"], ["With the tail", "the tail passes it, the paws take it"], ["Unwillingly", "not at once, and sulks"]]
add("hover", "You point: takes it out", [0, 0, 23, 30], 4700, [[0, "The pointer comes to the paws"], [1000, "Takes it out, you can have it"], [3300, "The pointer is gone: hides it again"]], reaches.map(([a, b], n) => [a, b, (s) => {
  const { t, item } = s
  const out = n === 3 ? (t < 1650 ? 0.22 * phase(t, 950, 1100) : 0.22 + 0.78 * phase(t, 1650, 2000)) : phase(t, 1000, 1550)
  const p = t < 3500 ? 1 - out : phase(t, 3500, 4100)
  const { at, front } = carried(n, item, p)
  const offers = during(t, 2100, 3300) && Math.floor((t - 2100) / 400) % 2 === 0 ? 1 : 0
  if (!front) s.stamp(item, at, { clip: true })
  s.cat({ look: during(t, 300, 1000) ? [1, t < 700 ? 0 : 1] : [0, 0], ...eyesFor(n, p), ...(n === 3 && during(t, 1050, 1650) ? { eyes: "half", look: [0, 0] } : {}), ...(during(t, 2100, 3300) && n !== 3 ? { eyes: "happy" } : {}) })
  if (front) s.stamp(item, shift(at, 0, p === 0 ? -offers : 0), { clip: true })
  s.paws(p === 0 ? holding(item, -offers) : follow(n, item, p))
  if (during(t, 150, 3900)) s.cursor(spot(t))
}]), { sprites: "item", kinds: ["file", "note", "stack", "file"] })

/* ---------- Cmd+V ---------- */
const PASTES = [600, 2500, 2850, 3200]
/** The colour of the paper, for the plane. */
const paperOf = (s) => (s.kind === "note" ? ["q", "w", "w", "u"][s.pick.note] : s.kind === "stack" && s.pick.stack === 3 ? "B" : s.pick.file === 1 ? "u" : "w")
const throwing = [
  ["Throws it up", "tosses it, it flies away tumbling", 0, (s, at) => {
    const { t, item } = s, k = t - at, h = heldAt(item)
    if (k < 90) return
    if (k < 250) return () => s.stamp(item, way(k, [[90, [-item[0].length + 1, 18]], [250, h]]))
    return () => { const p = phase(k, 250, 680), pic = turn(item, Math.floor(p * 5)); if (p < 1) s.stamp(pic, [Math.round(8 - pic[0].length / 2 + 2 * p), Math.round(h[1] - 30 * p)]) }
  }, (k) => way(k, [[160, [[6, 25], [9, 25]]], [230, [[3, 24], [12, 24]]], [330, [[3, 21], [12, 21]]], [480, [[6, 25], [9, 25]]]])],
  ["A paper plane", "folds it and launches it", 1, (s, at) => {
    const { t, item, light } = s, k = t - at, h = heldAt(item)
    if (k < 90) return
    if (k < 230) return () => s.stamp(item, way(k, [[90, [h[0], 10]], [200, h, fall]]))
    if (k < 330) { return () => s.stamp(grid(["...x...", "..xCx..", ".xCgCx.", "xCCgCCx", "xxxxxxx"], light, { ...INK, C: INK[paperOf(s)] }), [5, 20]) }
    return () => { const p = phase(k, 330, 900); if (p < 1) s.stamp(plane(light, paperOf(s)), [Math.round(5 + 18 * p), Math.round(19 - 24 * p ** 1.5 + 3 * Math.sin(p * Math.PI))]) }
  }],
  ["With the tail", "like a catapult, the paws are on the keys", 2, (s, at) => {
    const { t, item } = s, k = t - at
    if (k < 120) return
    return () => { const p = phase(k, 120, 650), pic = turn(item, -Math.floor(p * 5)); if (p < 1) s.stamp(pic, [Math.round(13 - 15 * p), Math.round(12 - 4 * 13 * p * (1 - p) * 0.6 - 14 * p * p)]) }
  }],
  ["Stamps it in", "slaps it right into the keyboard", 3, (s, at) => {
    const { t, item } = s, k = t - at, h = heldAt(item)
    if (k < 90) return
    return () => { if (k < 480) s.stamp(item, way(k, [[90, [h[0], 6]], [230, shift(h, 0, -3), fall], [310, shift(h, 0, -3)], [430, [h[0], DESK + 1], fall]]), { clip: true }) }
  }],
]
add("paste", "Cmd+V: gives it", WINDOW, 4700, [[0, "The file is behind the back"], [600, "Cmd+V"], [1600, "The clipboard is not emptied, there is more behind the back"], [2500, "Cmd+V Cmd+V Cmd+V"]], throwing.map(([a, b, n, fly]) => [a, b, (s) => {
  const { t, item } = s
  const began = PASTES.filter((at) => t >= at), at = began.at(-1), k = at === undefined ? -1 : t - at
  const next = PASTES.find((p) => p > t) ?? 99999
  // Another one is there again soon after.
  const again = clamp((k - 520) / 250)
  const back = BACK[n](item)
  const hidden = [[back[0] - 4, back[1]], back, [back[0] + 6, back[1] + 2], [back[0], back[1] + 6]][n]
  if (k < 0 || k > 520) s.stamp(item, k < 0 ? back : way(k, [[520, hidden], [770, back]]), { clip: true })
  else if (n !== 1 && k < 90) s.stamp(item, back, { clip: true })
  const flights = began.map((p) => fly(s, p)).filter(Boolean)
  const push = k >= 0 && k < 700
  s.cat({ ...(during(k, 0, 150) ? press("paste") : {}), look: push ? [[0, -1], [1, -1], [-1, -1], [0, 1]][n] : [0, 0], eyes: during(t, 1400, 2200) || t > 4000 ? "happy" : "open", tail: n === 2 ? (during(k, 60, 260) ? "left" : during(k, 260, 420) ? "up" : "curl") : undefined, ...(n === 3 && during(k, 300, 480) ? { state: "rest", since: 3, eyes: "squint" } : {}) })
  flights.forEach((draw) => draw())
  const keys = onKeys("AltLeft", "KeyV")
  const spread = holding(item)
  const table = [
    [[0, keys], [130, keys], [230, spread], [330, lift(spread, -3)], [480, REST]],
    [[0, keys], [130, keys], [220, spread], [320, [[6, 24], [10, 24]]], [420, [[6, 25], [13, 22]]], [560, REST]],
    [[0, keys], [170, keys], [280, REST]],
    [[0, keys], [130, keys], [230, lift(spread, -4)], [310, lift(spread, -4)], [430, [[5, 26], [11, 26]]], [560, REST]],
  ][n]
  s.paws(k < 0 ? paws(t, [[500, REST], [600, keys]]) : next - t < 60 ? keys : paws(k, table))
  if (n === 3 && during(k, 420, 560)) for (let x = 1; x < 16; x += 2) s.put(x, DESK + 1, s.ink("#3291ff", "#0070f3"))
  void again
}]), { sprites: "item", kinds: ["file", "note", "stack", "file"] })

/* ---------- Taken from its paws ---------- */
const FAR = [0, 0, 45, 30]
const TAKE = 1000, LET = 2500
const grip = (t, n) => way(t, [[200, [30, 24]], [800, [10, 21]], [TAKE + 150, [10, 21]], ...(n === 1 ? [[TAKE + 700, [15, 20]], [TAKE + 850, [16, 20]]] : []), [LET - 100, [35, 13]], [LET + 250, [35, 13]], [LET + 1000, [43, 25]]])
/** A window: a folder's, or one with text. */
export function pane(s, x, y, w, h) {
  const [edge, bar, page] = [s.ink("#454545", "#a1a1a1"), s.ink("#454545", "#c9c9c9"), s.ink("#171717", "#ffffff")]
  for (let r = 0; r < h; r++) for (let i = 0; i < w; i++) s.put(x + i, y + r, r < 3 ? bar : r === h - 1 || i === 0 || i === w - 1 ? edge : page)
  for (const [i, c] of [[2, "#ff6166"], [4, "#f5d90a"], [6, "#62c073"]]) s.put(x + i, y + 1, c)
}
function folder(s) {
  pane(s, 25, 3, 20, 20)
  const f = grid(["bbb....", "BBBBBBB", "BBBBBBB", "BBBBBBB", "BBBBBBB"], s.light)
  s.stamp(f, [27, 8])
  if (s.t >= LET) { const p = s.item; s.stamp(p, [31, 13 + (during(s.t, LET, LET + 100) ? -1 : 0)]) }
}
const goes = (s, n) => { const c = grip(s.t, n); return [c[0] - 6, c[1] - 3] }
/** The common part: it offers, the pointer takes, it goes with the pointer. */
const gives = [
  ["Gives it", "lets go, follows it with its eyes and waves", (s, scene) => {
    const { t, item } = s
    scene(s)
    const wave = during(t, LET + 200, LET + 1300) ? Math.floor(t / 160) % 2 : 0
    s.cat({ look: during(t, TAKE + 200, LET + 300) ? [1, 0] : [0, 0], eyes: t > LET + 300 ? "happy" : "open" })
    s.stamp(item, t < TAKE + 150 ? heldAt(item) : goes(s, 0))
    s.paws(t < LET + 100 ? paws(t, [[TAKE + 150, holding(item)], [TAKE + 300, [[2, 23], [13, 23]]], [TAKE + 700, REST]]) : paws(t, [[LET + 100, REST], [LET + 250, [[6, 25], [14, 21]]], [LET + 1300, [[6, 25], [14, 21]]], [LET + 1500, REST]]).map((p, i) => shift(p, 0, i ? wave : 0)))
  }],
  ["Does not give it", "pulls it back, then gives in and sulks", (s, scene) => {
    const { t, item } = s
    scene(s)
    const tug = during(t, TAKE + 150, TAKE + 850), snap = TAKE + 850
    const w = item[0].length + 2 * Math.max(0, Math.round((grip(t, 1)[0] - 10) / 2))
    s.cat({ look: tug || during(t, snap, LET) ? [1, 0] : [0, 0], eyes: tug ? "squint" : during(t, snap + 500, snap + 2300) ? "half" : "open", ears: [tug, tug], ...(during(t, snap, snap + 380) ? duck(t, snap) : {}) })
    if (tug) { const shake = Math.floor(t / 70) % 2; const pic = flat(item, w, item.length); s.stamp(pic, [5 - (item[0].length > 7 ? 1 : 0) + shake, DESK + 1 - item.length]); s.paws([holding(item)[0], [Math.min(14, holding(item)[1][0]), 23]].map((p) => shift(p, shake, 0))) } else {
      s.stamp(item, t < TAKE + 150 ? heldAt(item) : goes(s, 1))
      s.paws(paws(t, [[TAKE + 850, holding(item)], [snap + 200, REST]]))
    }
  }],
  ["Tosses it", "throws it right at the pointer", (s, scene) => {
    const { t, item } = s, h = heldAt(item)
    scene(s)
    const p = phase(t, TAKE + 100, TAKE + 550)
    s.cat({ look: during(t, TAKE + 100, LET + 200) ? [1, p < 1 ? -1 : 0] : [0, 0], eyes: during(t, LET + 200, LET + 1200) ? "happy" : "open", ...(during(t, TAKE + 100, TAKE + 680) ? leap(t, TAKE + 100) : {}) })
    const c = goes(s, 0)
    s.stamp(item, p <= 0 ? h : p < 1 ? [Math.round(h[0] + (c[0] - h[0]) * p), Math.round(h[1] + (c[1] - h[1]) * p - 4 * 13 * p * (1 - p))] : c)
    s.paws(paws(t, [[TAKE + 100, holding(item)], [TAKE + 250, lift(holding(item), -5)], [TAKE + 550, REST]]))
  }],
  ["Takes out another", "gave it and at once took out the same: the clipboard is not emptied", (s, scene) => {
    const { t, item } = s
    scene(s)
    const p = 1 - phase(t, TAKE + 700, TAKE + 1250), { at, front } = carried(0, item, p)
    if (t > TAKE + 700 && !front) s.stamp(item, at, { clip: true })
    s.cat({ look: during(t, TAKE + 200, TAKE + 700) ? [1, 0] : p > 0 && t > TAKE + 700 ? [-1, 0] : during(t, TAKE + 1250, LET + 300) ? [1, 0] : [0, 0], eyes: t > LET + 300 && t < LET + 1200 ? "happy" : "open" })
    if (t > TAKE + 700 && front) s.stamp(item, at)
    s.stamp(item, t < TAKE + 150 ? heldAt(item) : goes(s, 0), { only: () => t < LET })
    s.paws(t < TAKE + 700 ? paws(t, [[TAKE + 150, holding(item)], [TAKE + 350, [[2, 23], [13, 23]]], [TAKE + 600, REST]]) : follow(0, item, p))
  }],
]
const icon = (s) => s.t >= LET
const drag = (s) => during(s.t, 100, LET + 1000) && s.cursor(grip(s.t, s.n === 1 ? 1 : 0), during(s.t, TAKE, TAKE + 150))
/** What has been let go lies in the window, not at the pointer. */
const until = (play) => (s, scene) => { const { stamp, item } = s; s.stamp = (pic, at, more) => (icon(s) && pic === item && at[0] > 20 && at[0] !== 31 ? undefined : stamp(pic, at, more)); play(s, scene); s.stamp = stamp }
add("give-files", "You take files from the paws", FAR, 4600, [[0, "You press on the file"], [TAKE, "You drag it, as from Finder"], [LET, "You let go in a folder"]], gives.map(([a, b, play]) => [a, b, (s) => { until(play)(s, folder); drag(s) }]), { sprites: "item", kinds: ["file", "stack", "file", "stack"], wide: true })

const TEXT = [[0, 11], [0, 14], [0, 7]]
/** A page with text; `shown` letters of the new lines are there. */
export function page(s, shown) {
  pane(s, 25, 4, 20, 17)
  const old = s.ink("#8f8f8f", "#a1a1a1"), fresh = s.t < LET + 1500 ? s.ink("#3291ff", "#0070f3") : s.ink("#ededed", "#171717")
  for (const [y, w] of [[8, 13], [10, 9]]) for (let x = 0; x < w; x++) if (x % 5 !== 4) s.put(27 + x, y, old)
  let left = shown, caret = [27, 13]
  TEXT.forEach(([from, w], r) => { for (let x = from; x < w; x++) { if (left <= 0) return; left--; if (x % 6 !== 5) s.put(27 + x, 13 + r * 2, fresh); caret = [28 + x, 13 + r * 2] } })
  if (Math.floor(s.t / 400) % 2 === 0 || during(s.t, LET, LET + 1000)) { s.put(caret[0], caret[1], s.ink("#ffffff", "#000000")); s.put(caret[0], caret[1] - 1, s.ink("#ffffff", "#000000")) }
}
const all = 32
const quick = (s) => page(s, Math.round(all * phase(s.t, LET, LET + 350)))
add("give-text", "You take a note from the paws", FAR, 5000, [[0, "You press on the note"], [TAKE, "You drag it into any field"], [LET, "You let go: the text is in place"]], [
  ["Gives it", "lets go, follows it with its eyes and waves", (s) => {
    const { stamp, item } = s
    s.stamp = (pic, at, more) => (s.t >= LET && pic === item && at[0] > 20 ? undefined : stamp(pic, at, more))
    gives[0][2](s, quick)
    s.stamp = stamp
    dust(s, LET, 34, 15, [white(s), "#3291ff"], 8)
    drag(s)
  }],
  ["Tears off a sheet", "gives the top one, the same one stays in the paws", (s) => {
    const { t, item } = s
    quick(s)
    const jerk = during(t, TAKE + 150, TAKE + 300) ? -1 : 0
    s.cat({ look: during(t, TAKE + 200, LET + 300) ? [1, 0] : [0, 0], eyes: during(t, LET + 300, LET + 1300) ? "happy" : during(t, TAKE + 150, TAKE + 350) ? "squint" : "open" })
    s.stamp(item, shift(heldAt(item), 0, jerk))
    s.paws(holding(item, jerk))
    if (t >= TAKE + 100 && t < LET) s.stamp(item, goes(s, 0))
    dust(s, TAKE + 150, 8, 19, [white(s)], 7)
    s.cursor(grip(t, 0), during(t, TAKE, TAKE + 150))
  }],
  ["Dictates", "reads aloud, and the text is typed", (s) => {
    const { t, item } = s, from = LET + 100, to = LET + 1500
    const talks = during(t, from, to), said = Math.round(all * phase(t, from, to))
    page(s, said)
    s.cat({ look: during(t, TAKE + 200, from) ? [1, 0] : talks ? [0, 1] : [0, 0], eyes: t > to && t < to + 800 ? "happy" : "open" })
    s.stamp(item, heldAt(item))
    if (talks) { mouth(s, Math.floor(t / 110) % 2 === 0); for (const k of [0, 1]) { const x = 16 + ((t / 60 + k * 4) % 8); s.put(Math.round(x), 17 - (Math.round(x) % 2), white(s)) } }
    s.paws(holding(item))
    if (t >= TAKE + 100 && t < LET) s.stamp(flat(picked(s.light), 11, 5), shift(goes(s, 0), -2, 1))
    s.cursor(grip(t, 0), during(t, TAKE, TAKE + 150))
  }],
  ["Blows the letters off", "blows on the sheet, and they fly to their place", (s) => {
    const { t, item, light } = s, from = LET + 100, to = LET + 1400
    page(s, Math.round(all * phase(t, from + 350, to)))
    const blows = during(t, from, to - 200)
    const left = Math.ceil((1 - phase(t, from, to - 300)) * linesIn(s))
    s.cat({ look: during(t, TAKE + 200, to) ? [1, 0] : [0, 0], eyes: blows ? "squint" : during(t, to + 100, to + 900) ? "happy" : "open" })
    s.stamp(t < from ? item : t < to + 700 ? noteOf(s.pick.note, light, left) : item, heldAt(item))
    if (blows) { s.put(9, 18, "#da2f35"); s.put(10, 18, "#da2f35") }
    s.paws(holding(item))
    if (t >= TAKE + 100 && t < LET) s.stamp(flat(picked(light), 11, 5), shift(goes(s, 0), -2, 1))
    for (let i = 0; i < 26; i++) { const at = from + i * 35, p = phase(t, at, at + 420); if (p > 0 && p < 1) s.put(Math.round(9 + (27 + (i % 11) - 9) * p), Math.round(21 + (13 + (i % 3) * 2 - 21) * p - 4 * (5 + chance(i) * 5) * p * (1 - p)), i % 2 ? s.ink("#3291ff", "#0070f3") : white(s)) }
    s.cursor(grip(t, 0), during(t, TAKE, TAKE + 150))
  }],
], { sprites: "note", kinds: ["note", "note", "note", "note"], wide: true })
void layers
