import type { Effect } from "./burning"
import { COLS, ROWS, type Cells } from "./grid"

/*
 * Fire that hugs the cat. Each place that burns has a tongue: a train of drops, pointed above and round below, that
 * climbs one row a tick and sways with the wind. Its heat fades upwards and to the sides, is cut into five layers,
 * and these are tidied the way one would by hand: open valleys, no holes, a cooler rim around everything.
 */

/** From the rim to the core. */
const INKS = {
  red: { dark: ["#b8232a", "#ee5a1c", "#ff990a", "#f5d90a", "#fff1a8"], light: ["#da2f35", "#ee5a1c", "#ff990a", "#f5d90a", "#ffec7a"] },
  blue: { dark: ["#0058c9", "#0070f3", "#3291ff", "#99ceff", "#ffffff"], light: ["#0058c9", "#0070f3", "#3291ff", "#66b2ff", "#a8d6ff"] },
}
/** The hottest layer of a cell that has 0, 1, 2 or 3 sides in the open air. */
const RIM = [4, 2, 1, 0]
/** What a cell is to the fire: a way, a wick, something to pass behind, something to keep clear of. */
const [AIR, WICK, THING, SOLID] = [0, 1, 2, 3]
const FAR = 99
/** How long the lists of chance are, a power of two. */
const SIZE = 64
const ALL = COLS * ROWS

interface Tongue {
  /** Rows at most, rows from drop to drop, cells. */
  tall: number
  long: number
  wide: number
  /** What a drop starts from and grows to, at least. */
  dip: number
  peak: number
  /** The heat of the smallest drop and of the biggest. */
  cool: number
  hot: number
  /** Out of step with the others. */
  phase: number
  lag?: number
  /** The power it waits for. */
  after?: number
  /** How sharp it is. */
  point?: number
  /** The column of its middle; `f` runs down a drop from 0 to 1. */
  at: (y: number, sway: number, f: number) => number
  /** How many rows above its root a cell is. */
  up: (y: number, i: number) => number
}

const list = (from: number, to: number) => Float32Array.from({ length: SIZE }, () => from + Math.random() * (to - from))
const ease = (f: number) => f * f * (3 - 2 * f)
/** Walks smoothly through a list of chance. */
const smooth = (l: Float32Array, s: number) => {
  const i = Math.floor(s)
  const a = l[i & (SIZE - 1)]
  return a + (l[(i + 1) & (SIZE - 1)] - a) * ease(s - i)
}
const each = (f: (i: number, x: number, y: number) => void) => {
  for (let i = 0; i < ALL; i++) f(i, i % COLS, Math.floor(i / COLS))
}
const above = (row: number, y: number) => Math.max(0, row - y)

export function createFlame(kind: "red" | "blue", light: boolean): Effect {
  const inks = INKS[kind][light ? "light" : "dark"]
  // The heat at which each layer begins. The palest is close to white fur, so the white cat gets less of it.
  const layers = [0.06, 0.25, 0.5, 0.88, light ? 1.9 : 1.7]
  const what = new Uint8Array(ALL)
  const open = new Uint8Array(ALL)
  const layer = new Int8Array(ALL)
  const far = new Float32Array(ALL)
  const heat = new Float32Array(ALL)
  /** The tip of the tail, a little late. */
  const tail = { x: 17.5, y: 19 }
  let power = 0
  let tick = 0
  let crown = 0
  let desk = ROWS
  let sparks: { x: number; y: number; left: number }[] = []
  const wind = list(-1, 1)
  const patch = list(0, 1)
  const pace = list(-1, 1)

  /** The column where the cat begins, looked for from `from` to `to`. The mean of five rows, to smooth its steps. */
  const wall = (y: number, from: number, to: number) =>
    [-2, -1, 0, 1, 2].reduce((sum, d) => {
      const row = Math.max(crown, Math.min(desk - 1, y + d)) * COLS
      let x = from
      while (x !== to && what[row + x] === AIR) x += Math.sign(to - from)
      return sum + x / 5
    }, 0)
  const onHead = (x: number) => (y: number, sway: number) => {
    const h = above(crown + 1, y)
    return x + sway * (0.8 + Math.min(1.3, h * 0.15)) + (8 - x) * h * 0.03
  }
  const HEAD = { tall: 10, long: 10, wide: 0.8, dip: 0, peak: 0.55, cool: 0.2, hot: 2.7, up: (y: number, i: number) => (y > crown + 2 ? FAR : far[i]) }
  const places: Tongue[] = [
    // The left side,
    {
      tall: 16, long: 11.5, wide: 1.05, dip: 0.15, peak: 0.85, cool: 0.4, hot: 3.2, phase: 0.8, lag: 0.8, after: 0.35, point: 1.6,
      at: (y, sway, f) => wall(y, 0, 5) - 0.25 - 1.8 * power * (1 - f) + sway * 0.3,
      up: (y) => above(crown + 11, y) + above(y, desk - 4) * 0.8,
    },
    // the tail,
    {
      tall: 11, long: 9.5, wide: 1.15, dip: 0.25, peak: 0.7, cool: 0.7, hot: 2.7, phase: 0.2, lag: 0.5, point: 1.5,
      at: (y, sway) => tail.x + sway * (0.5 + Math.min(1.1, above(tail.y, y) * 0.18)),
      up: (y) => above(tail.y, y) + above(y, tail.y) * 0.3,
    },
    // the head,
    { ...HEAD, phase: 0.42, at: onHead(4.4) },
    { ...HEAD, tall: 10.5, wide: 1.15, dip: 0.3, peak: 0.8, cool: 0.3, hot: 2.8, phase: 0, lag: 0.12, at: onHead(8) },
    { ...HEAD, phase: 0.68, lag: 0.24, at: onHead(11.6) },
    // the right side.
    {
      tall: 7, long: 9, wide: 1, dip: -0.3, peak: 0.8, cool: 0, hot: 2.6, phase: 0.1, lag: 0.3, after: 0.3,
      at: (y, _, f) => wall(y, 14, 12) + 0.2 + above(0.45, f) * 2 - above(crown + 1, y) * 0.25,
      up: (_, i) => far[i],
    },
  ]
  const tongues = places.map((t) => ({ lag: 0, after: 0, point: 1, ...t, peaks: list(t.peak, 1), dips: list(t.dip, t.dip + 0.25) }))

  /** Reads the cat: what each cell is, which air is open, where the tail is, how far each cell is above a wick. */
  function look(raw: Cells, step: boolean) {
    const text = raw.map((c) => c ?? " ").join("")
    const key = text.search(/[kK]/)
    // While the keyboard slides away, only its upper edge is left on the last row.
    desk = key >= 0 ? Math.floor(key / COLS) - 1 : text.startsWith("o".repeat(17), ALL - COLS) ? ROWS - 1 : ROWS
    each((i, x, y) => {
      const c = raw[i]
      what[i] = !c || c === "y" ? AIR : y >= desk && x <= 16 ? SOLID : c === "o" ? WICK : "fs24n-kKP".includes(c) ? SOLID : THING
    })
    // A paw ends in "osso": its outline does not burn, nor the two rows above.
    for (let i = text.indexOf("osso"); i >= 0; i = text.indexOf("osso", i + 1)) {
      for (const j of [i, i + 3, i - COLS, i - COLS + 3, i - 2 * COLS + 1, i - 2 * COLS + 2]) if (what[j] === WICK) what[j] = SOLID
    }
    // Only air that the sky or the sides can reach is open: nothing burns between hanging legs.
    each((i, x, y) => {
      open[i] = what[i] === AIR && (!y || !x || x === COLS - 1 || open[i - COLS] || open[i - 1]) ? 1 : 0
      if (x === COLS - 1) for (let j = i - 1; j > i - COLS; j--) if (what[j] === AIR && open[j + 1]) open[j] = 1
    })
    for (let y = crown + 5, n = 0, sum = 0; step && y < ROWS && !n; y++) {
      for (let x = 15; x < COLS; x++) {
        if (what[y * COLS + x] !== WICK) continue
        sum += x
        n++
      }
      if (!n) continue
      tail.x += (sum / n - tail.x) * 0.35
      tail.y += (y - tail.y) * 0.35
    }
    const spread = (i: number, from: number) => {
      if (what[i] !== SOLID) far[i] = Math.min(far[i], far[from] + 0.4)
    }
    for (let y = ROWS - 1; y >= 0; y--) {
      const row = y * COLS
      const end = row + COLS
      for (let i = row; i < end; i++) {
        const beside = y < crown + 16 && ((i > row && open[i - 1]) || (i < end - 1 && open[i + 1]))
        // Outline burns only next to open air or under a thing.
        if (what[i] === WICK && !beside && !open[i - COLS] && what[i - COLS] !== THING) what[i] = SOLID
        const below = y < ROWS - 1 ? far[i + COLS] : FAR
        far[i] = what[i] === SOLID ? FAR : what[i] === WICK ? 0 : Math.min(FAR, below + (what[i] === THING ? 0.35 : 1))
      }
      for (let i = row + 1; i < end; i++) spread(i, i - 1)
      for (let i = end - 2; i >= row; i--) spread(i, i + 1)
    }
  }

  function burn(t: (typeof tongues)[number]) {
    const force = (power - t.after) / (1 - t.after)
    for (let y = 0; force > 0 && y < ROWS; y++) {
      const s = (y + tick) / t.long + 40 + t.phase + smooth(pace, (y + tick) / 27 + 4 + t.phase * 0.1) * 0.4
      const n = Math.floor(s)
      const f = s - n
      const [dip, peak, next] = [t.dips[n % SIZE], t.peaks[n % SIZE], t.dips[(n + 1) % SIZE]]
      const size = f < 0.75 ? dip + (peak - dip) * (f / 0.75) ** t.point : peak + (next - peak) * ease((f - 0.75) / 0.25)
      const core = (t.cool + (t.hot - t.cool) * size) * Math.min(1, 0.15 + force)
      const tall = (1.5 + (t.tall - 1.5) * size) * force
      const middle = t.at(y, smooth(wind, (y + tick * 0.55) / 6.5 + t.lag), f)
      for (let x = Math.max(0, Math.ceil(middle - 4)); x <= Math.min(COLS - 1, middle + 4); x++) {
        const i = y * COLS + x
        const h = t.up(y, i) / tall
        const v = far[i] > 50 || h >= 1 ? 0 : core * (1 - h) - ((Math.hypot(x - middle, 0.45) - 0.45) * 1.15) / t.wide
        // Tongues that touch melt into one.
        if (v > 0) heat[i] = Math.hypot(heat[i], v)
      }
    }
  }

  const at = (x: number, y: number) => (x < 0 || x >= COLS || y < 0 || y >= ROWS ? -1 : layer[y * COLS + x])

  return {
    get out() {
      return power === 0
    },
    frame({ raw, crown: top, colors, tick: now, step, burning, haste }) {
      const out = [...colors]
      if (step) power = burning ? Math.min(1, power + 0.06) : Math.max(0, power - 0.05 * haste)
      if (!power) {
        sparks = []
        return out
      }
      tick = now
      crown = top
      look(raw, step)
      heat.fill(0)
      tongues.forEach(burn)
      each((i, x, y) => {
        // The outline glows by itself and lights the air right beside it, first at the tips of the ears and the tail. It goes out the other way round.
        const late = (above(y, x < 15 ? crown : tail.y) + 2 * smooth(patch, x * 0.35 + y * 0.45)) / 12
        const lit = what[i] === WICK || (open[i] && ((x > 0 && what[i - 1] === WICK) || (x < COLS - 1 && what[i + 1] === WICK) || what[i + COLS] === WICK))
        const glow = lit ? Math.min(0.5, power * 2.2 - late) : 0
        const h = Math.max(glow, heat[i] - (!x || x === COLS - 1 || !y ? 0.6 : 0))
        layer[i] = what[i] > WICK ? -1 : layers.filter((least) => h > least).length - 1
      })
      // Holes close, but a gap between two tongues stays open. No cell inside is cooler than both its neighbours.
      each((i, x, y) => {
        const [l, r, u, d] = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)]
        const hole = open[i] && u >= 0 && [l, r, d].filter((n) => n >= 0).length > 1
        if (layer[i] >= 0 || hole) layer[i] = Math.max(layer[i], Math.min(l, r), Math.min(u, d))
      })
      const free = (i: number) => open[i] && !raw[i] && layer[i] < 0
      const cold = (x: number, y: number) => (x < 0 || x >= COLS ? 2 : y < 0 || free(y * COLS + x) ? 1 : 0)
      each((i, x, y) => {
        const beside = cold(x - 1, y) + cold(x + 1, y)
        const ends = cold(x, y - 1) + cold(x, y + 1)
        // It burns behind the cat: the outline only feeds it. And a flame does not stick out sideways.
        if (layer[i] < 0 || raw[i] || (beside && ends === 2)) return
        out[i] = inks[beside + ends ? Math.min(layer[i], RIM[Math.min(3, beside + ends)]) : Math.max(layer[i], 2)]
      })
      if (step) {
        // Now and then a spark breaks loose from a tip.
        if (burning && power > 0.7 && sparks.length < 2 && Math.random() < 0.09) {
          const x = Math.random() < 0.3 ? Math.round(tail.x) : 5 + Math.floor(Math.random() * 7)
          const y = Math.floor(out.findIndex((c, i) => c && i % COLS === x) / COLS)
          sparks.push({ x, y, left: 7 + Math.floor(Math.random() * 5) })
        }
        sparks = sparks.filter((s) => --s.y > 0 && --s.left > 0)
        for (const s of sparks) s.x = Math.max(1, Math.min(COLS - 2, s.x + smooth(wind, (s.y + tick * 0.55) / 6.5) * 0.7))
      }
      for (const s of sparks) {
        const i = s.y * COLS + Math.round(s.x)
        if (!raw[i] && layer[i] < 0) out[i] = inks[Math.min(2, s.left >> 1)]
      }
      return out
    },
  }
}
