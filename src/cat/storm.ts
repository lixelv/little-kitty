import type { Effect } from "./burning"
import { COLS, ROWS, isEye, isLowEye } from "./grid"

/*
 * A thunderstorm of its own: a cloud gathers over the cat, it rains, and violet lightning strikes its tail,
 * its ears or the ground beside it, one bolt after another and so often that two or three are seen; then sparks run around the cat. Only that tick is bright, and never two close together.
 */

const TONES = {
  dark: { cloud: ["#666666", "#8f8f8f", "#a1a1a1", "#c9c9c9"], rain: ["#3291ff", "#52a8ff", "#99ceff"], bolt: ["#d9a6ff", "#a64dff", "#8a2be2"], eyes: ["#d9a6ff", "#a64dff"] },
  light: { cloud: ["#454545", "#666666", "#8f8f8f", "#a1a1a1"], rain: ["#99ceff", "#3291ff", "#0070f3"], bolt: ["#d9a6ff", "#a64dff", "#8a2be2"], eyes: ["#a64dff", "#8a2be2"] },
}
/** The cloud: balls by where they are, how large, and when they come, 0 to 1. Its floor is flat. */
const PUFFS = [[8.5, 2.2, 3.6, 0], [4.2, 3, 3, 0.15], [13, 2.6, 3.5, 0.1], [17.4, 3.4, 2.7, 0.3], [0.8, 4, 1.9, 0.4], [20.8, 4.2, 1.8, 0.5]] as const
const FLOOR = 5
/** Between two strikes there are so many ticks, at least, and at most so many more. */
export const PAUSE = 2
const MORE = 1
/** So many ticks a bolt is seen: bright, then violet, then going out. */
const BOLT = 7
const DROPS = 13
const PLUS = [[0, -1], [-1, 0], [1, 0], [0, 1]]

interface Drop {
  x: number
  y: number
  speed: number
  near: boolean
  /** It has fallen on something: it is gone with the next tick. */
  down?: boolean
}
interface Bolt {
  cells: [x: number, y: number][]
  branch: [x: number, y: number][]
  way: Way
  age: number
}
/** They run close around the cat from where the bolt struck. */
interface Spark {
  at: number
  before: number
  left: number
}

export function createStorm(light: boolean): Effect {
  const tone = TONES[light ? "light" : "dark"]
  let power = 0
  let drops: Drop[] = []
  let sparks: Spark[] = []
  let bolts: Bolt[] = []
  let rest = 4
  /** So many ticks of its life: the balls breathe. */
  let age = 0

  return {
    get out() {
      return power <= 0.001 && !drops.length && !sparks.length && !bolts.length
    },
    frame({ raw, colors, step, burning, warm, haste }) {
      const goal = burning ? 1 : warm ? 0.45 : 0
      if (step) {
        age++
        power = goal > power ? Math.min(goal, power + 0.055) : Math.max(goal, power - 0.04 * haste)
      }
      const out = [...colors]
      const inside = (x: number, y: number) => x >= 0 && x < COLS && y >= 0 && y < ROWS
      const cell = (x: number, y: number) => (inside(x, y) ? raw[y * COLS + x] : null)
      const key = raw.findIndex((c) => c === "k" || c === "K")
      const desk = key >= 0 ? Math.floor(key / COLS) - 1 : ROWS
      const air = (x: number, y: number) => inside(x, y) && !raw[y * COLS + x]
      const put = (x: number, y: number, color: string) => {
        if (air(x, y)) out[y * COLS + x] = color
      }
      /** The air right around the cat may shine, not the cat itself: all this is behind it. */
      const edge = (at: number) => at >= 0 && at < desk * COLS && !raw[at] && PLUS.some(([dx, dy]) => cell((at % COLS) + dx, Math.floor(at / COLS) + dy) === "o")

      // Rain, slanted by the wind.
      if (step) {
        drops = drops.filter((drop) => !drop.down)
        for (const drop of drops) {
          drop.y += drop.speed
          drop.x -= drop.speed * 0.22
        }
        // Whatever leaves the picture is over; as the storm ends no new drops come.
        drops = drops.filter(({ x, y }) => x > -1 && y < ROWS)
        if (burning && power > 0.5 && drops.length < DROPS) for (let i = 0; i < 2; i++) {
          const near = Math.random() < 0.5
          drops.push({ x: Math.random() * (COLS + 5), y: FLOOR + Math.random() * 2, speed: near ? 2 + Math.random() * 0.6 : 1.4 + Math.random() * 0.3, near })
        }
        if (!burning) drops = drops.filter(() => Math.random() > 0.08 * haste)
      }
      for (const drop of drops) {
        const [x, y] = [Math.round(drop.x), Math.round(drop.y)]
        if (air(x, y) && y < desk) {
          put(x, y, tone.rain[drop.near ? 2 : 1])
          put(x, y - 1, tone.rain[drop.near ? 1 : 0])
        } else if (cell(x, y)) {
          // It splashes on top of whatever it met.
          let top = y
          while (top > 0 && cell(x, top)) top--
          if (y - top < 4 && top > FLOOR) for (const side of [-1, 1]) put(x + side, top, tone.rain[1])
          if (step) drop.down = true
        }
      }

      if (step) {
        bolts = bolts.filter((bolt) => ++bolt.age < BOLT)
        if (burning && power > 0.95 && --rest < 0) {
          rest = PAUSE - 1 + Math.floor(Math.random() * (MORE + 1))
          // Not where one is still seen: they would be one.
          const free = WAYS.filter((way) => bolts.every((bolt) => bolt.way !== way))
          if (free.length) {
            const bolt = strike(free[Math.floor(Math.random() * free.length)], raw, desk)
            bolts.push(bolt)
            const foot = bolt.cells.at(-1)!
            const from = raw.flatMap((_, at) => (edge(at) && Math.hypot((at % COLS) - foot[0], Math.floor(at / COLS) - foot[1]) < 2.3 ? [at] : []))
            for (const at of from.slice(0, 2)) sparks.push({ at, before: -1, left: 3 + Math.random() * 3 })
          }
        }
      }

      // The cloud gathers from the middle; where lightning strikes it is lit, and only there: the whole of it would flicker.
      const lit = bolts.filter(({ age }) => age === 0).map(({ cells }) => cells[0][0])
      const size = Math.min(1, power / 0.8)
      if (size > 0) for (let y = 0; y <= FLOOR; y++) for (let x = 0; x < COLS; x++) {
        let shade = -1
        for (const [px, py, r, when] of PUFFS) {
          const grown = Math.max(0, Math.min(1, (size - when) / (1 - when)))
          const wide = grown * (r + 0.25 * Math.sin(age / 9 + px))
          const [dx, dy] = [x - px, y - py]
          if (wide < 0.6 || Math.hypot(dx, dy) > wide) continue
          // The light is above on the left, the belly is dark.
          const up = (-dy - dx * 0.4) / wide
          shade = Math.max(shade, y >= FLOOR - 1 ? (y === FLOOR ? 0 : 1) : up > 0.45 ? 3 : up > -0.2 ? 2 : 1)
        }
        if (shade < 0) continue
        const near = Math.min(...lit.map((from) => Math.abs(x - from)))
        put(x, y, near < 2 && y >= (near ? 4 : 3) ? tone.bolt[near ? 1 : 0] : tone.cloud[shade])
      }

      for (const { cells, branch, age: old } of bolts) {
        const color = old === 0 ? 0 : old < 4 ? 1 : 2
        cells.forEach(([x, y], i) => {
          if (old === BOLT - 1 && i % 3 === 1) return
          put(x, y, tone.bolt[color])
          if (old === 0) put(x + 1, y, tone.bolt[1])
        })
        if (old < 4) for (const [x, y] of branch) put(x, y, tone.bolt[color + 1])
        // The side towards it is lit up for one tick.
        if (old === 0) for (let at = 0; at < raw.length; at++) if (edge(at)) {
          const [x, y] = [at % COLS, Math.floor(at / COLS)]
          if (cells.some(([bx, by]) => Math.abs(bx - x) + Math.abs(by - y) < 4)) out[at] = tone.bolt[1]
        }
      }

      // Sparks around it.
      if (step) sparks = sparks.filter((spark) => {
        spark.left -= burning ? 1 : haste
        const ways = [-1, 1, -COLS, COLS, -COLS - 1, -COLS + 1, COLS - 1, COLS + 1].map((way) => spark.at + way).filter((at) => edge(at) && at !== spark.before)
        if (spark.left <= 0 || !ways.length) return false
        spark.before = spark.at
        spark.at = ways[Math.floor(Math.random() * ways.length)]
        return true
      })
      for (const { at, before } of sparks) {
        if (edge(at)) out[at] = tone.bolt[0]
        if (before >= 0 && edge(before)) out[before] = tone.bolt[1]
      }
      // It sees the lightning. All the time, or its eyes would flicker.
      if (bolts.length) raw.forEach((_, at) => {
        if (isEye(raw, at)) out[at] = tone.eyes[isLowEye(raw, at) ? 1 : 0]
      })
      return out
    },
  }
}

/** Where it strikes: the tip of the tail, the right ear, or the left one and the keyboard beside it. They begin far apart. */
const WAYS = ["tail", "right", "left"] as const
type Way = (typeof WAYS)[number]

function strike(way: Way, raw: readonly (string | null)[], desk: number): Bolt {
  const top = (from: number, to: number) => {
    let best: [number, number] = [from, Math.min(desk, ROWS)]
    for (let x = from; x <= to; x++) for (let y = FLOOR + 1; y < best[1]; y++) if (raw[y * COLS + x]) {
      best = [x, y]
      break
    }
    return best
  }
  const [from, to] = {
    tail: () => [17 + Math.floor(Math.random() * 3), top(16, COLS - 2)] as const,
    right: () => [10 + Math.floor(Math.random() * 2), top(12, 15)] as const,
    left: () => [2 + Math.floor(Math.random() * 2), Math.random() < 0.5 ? top(2, 4) : ([0, Math.min(desk, ROWS)] as [number, number])] as const,
  }[way]()
  return { ...boltTo(from, to), way, age: 0 }
}

function boltTo(from: number, [toX, toY]: [number, number]): Pick<Bolt, "cells" | "branch"> {
  const rows = Math.max(1, toY - FLOOR - 1)
  let x = from
  const cells: Bolt["cells"] = []
  const branch: Bolt["branch"] = []
  let run = 1
  let way = Math.random() < 0.5 ? -1 : 1
  for (let i = 0; i < rows; i++) {
    const y = FLOOR + 1 + i
    cells.push([x, y])
    if (--run < 0) {
      // A step aside, a longer one now and then, always so that it can still get there.
      way = -way
      run = 1 + Math.floor(Math.random() * 2)
      for (let n = 0; n < 1 + Math.floor(Math.random() * 2); n++) {
        x = Math.max(0, Math.min(COLS - 1, x + way))
        cells.push([x, y])
      }
    }
    const left = rows - 1 - i
    if (Math.abs(toX - x) > left) x += Math.sign(toX - x)
    if (i === Math.floor(rows / 3) && rows > 6) for (let n = 1; n < 4; n++) branch.push([x - way * n, y + n])
  }
  return { cells, branch }
}
