import { leapAct, type CatView } from "./cat-art"
import { COLS, DESK, LEFT, ROWS, type Cells } from "./grid"

/* New Year's Eve: the last ten seconds over the cat's head, then fireworks around it. */

export type Midnight = { kind: "count"; digit: number } | { kind: "fireworks"; t: number }

const COUNT = 10
export const FIREWORKS_MS = 20_000
const LEAP_MS = 580

/** `t` in ms from midnight. */
export function midnightAt(date: Date): Midnight | null {
  const [month, day] = [date.getMonth(), date.getDate()]
  if (month === 11 && day === 31 && date.getHours() === 23 && date.getMinutes() === 59 && date.getSeconds() >= 60 - COUNT) return { kind: "count", digit: 60 - date.getSeconds() }
  if (month === 0 && day === 1 && date.getHours() === 0 && date.getMinutes() === 0 && date.getSeconds() * 1000 < FIREWORKS_MS) return { kind: "fireworks", t: date.getSeconds() * 1000 + date.getMilliseconds() }
  return null
}

/** The cat watches it, and leaps when the year begins. */
export function atMidnight(view: CatView, midnight: Midnight | null): CatView {
  if (!midnight || view.gift) return view
  const free = !view.act && view.state !== "rest"
  const act = free && midnight.kind === "fireworks" && midnight.t < LEAP_MS ? leapAct(midnight.t / 100) : (view.act ?? null)
  return { ...view, midnight, act, look: free ? [0, -1] : view.look }
}

const DIGITS = [
  [".xxx.", "xx.xx", "xx.xx", "xx.xx", "xx.xx", "xx.xx", ".xxx."],
  ["..xx.", ".xxx.", "..xx.", "..xx.", "..xx.", "..xx.", ".xxxx"],
  [".xxx.", "xx.xx", "...xx", "..xx.", ".xx..", "xx...", "xxxxx"],
  [".xxx.", "xx.xx", "...xx", "..xx.", "...xx", "xx.xx", ".xxx."],
  ["...xx", "..xxx", ".x.xx", "x..xx", "xxxxx", "...xx", "...xx"],
  ["xxxxx", "xx...", "xxxx.", "...xx", "...xx", "xx.xx", ".xxx."],
  [".xxx.", "xx...", "xxxx.", "xx.xx", "xx.xx", "xx.xx", ".xxx."],
  ["xxxxx", "...xx", "..xx.", "..xx.", ".xx..", ".xx..", ".xx.."],
  [".xxx.", "xx.xx", "xx.xx", ".xxx.", "xx.xx", "xx.xx", ".xxx."],
  [".xxx.", "xx.xx", "xx.xx", ".xxxx", "...xx", "...xx", ".xxx."],
] as const
/** On the black cat and on the white one. */
const COUNTING = ["#f5d90a", "#da2f35"] as const
/** The middle of the head. */
const MIDDLE = LEFT + 6

/** When each goes off, where, how far it flies, and its two colours. */
const SHELLS: readonly (readonly [at: number, x: number, y: number, far: number, colors: readonly [string, string]])[] = [
  [600, 17, 7, 6, ["#ff6166", "#f5d90a"]], [1400, 3, 5, 5, ["#3291ff", "#99ceff"]], [2300, 11, 4, 6, ["#f5d90a", "#ff990a"]],
  [3300, 19, 12, 5, ["#62c073", "#f5d90a"]], [4100, 2, 9, 5, ["#f75f8f", "#ff6166"]], [5000, 14, 5, 7, ["#3291ff", "#62c073"]],
  [6100, 5, 4, 5, ["#ff990a", "#f5d90a"]], [6900, 18, 9, 6, ["#f75f8f", "#99ceff"]], [8000, 10, 3, 6, ["#62c073", "#99ceff"]],
  [9100, 3, 7, 5, ["#ff6166", "#ff990a"]], [9900, 17, 5, 6, ["#f5d90a", "#ff6166"]], [11_000, 12, 6, 7, ["#3291ff", "#f75f8f"]],
  [12_000, 4, 4, 5, ["#62c073", "#f5d90a"]], [12_900, 19, 8, 5, ["#ff990a", "#ff6166"]], [14_000, 9, 4, 6, ["#f75f8f", "#f5d90a"]],
  // The last are all at once.
  [15_600, 3, 6, 6, ["#ff6166", "#f5d90a"]], [15_900, 18, 6, 6, ["#3291ff", "#99ceff"]], [16_200, 11, 4, 7, ["#f5d90a", "#62c073"]],
  [16_900, 5, 10, 5, ["#f75f8f", "#ff990a"]], [17_200, 17, 11, 6, ["#62c073", "#99ceff"]], [17_600, 11, 5, 8, ["#ff6166", "#f5d90a"]],
]
const RISE_MS = 450
const BURST_MS = 1500

/** Draws over the finished picture; the fireworks are behind the cat and all it has. */
export function drawMidnight(frame: Cells, midnight: Midnight, light: boolean) {
  if (midnight.kind === "count") {
    const digits = [...String(midnight.digit)].map((digit) => DIGITS[Number(digit)])
    const left = MIDDLE - (digits.length > 1 ? 5 : 2)
    digits.forEach((art, n) => art.forEach((line, y) => [...line].forEach((c, x) => {
      if (c === "x") frame[y * COLS + left + n * 6 + x] = COUNTING[light ? 1 : 0]
    })))
    return
  }
  const free = frame.map((color, at) => color === null && at < DESK * COLS)
  const put = (x: number, y: number, color: string) => {
    const [a, b] = [Math.round(x), Math.round(y)]
    if (a >= 0 && a < COLS && b >= 0 && b < ROWS && free[b * COLS + a]) frame[b * COLS + a] = color
  }
  for (const [n, [at, x, y, far, colors]] of SHELLS.entries()) {
    const t = midnight.t - at
    if (t < -RISE_MS || t >= BURST_MS) continue
    if (t < 0) {
      const way = 1 + t / RISE_MS
      const height = DESK - (DESK - y) * (1 - (1 - way) ** 2)
      put(x, height, "#ff990a")
      put(x, height + 1, "#da2f35")
      continue
    }
    const k = t / BURST_MS
    const out = 1 - (1 - k) ** 3
    // Two rings, the outer one with a tail; towards the end they fall and go out one by one.
    for (const [ring, count] of [[1, 12], [0.55, 8]] as const) for (let i = 0; i < count; i++) {
      if (k > 0.55 && (i * 7 + n) % count < ((k - 0.55) / 0.4) * count) continue
      const angle = ((i + (ring === 1 ? 0 : 0.5)) / count) * 2 * Math.PI
      const spark = (share: number, color: string) => put(x + Math.cos(angle) * far * ring * share, y + Math.sin(angle) * far * ring * share + 3 * k * k, color)
      if (ring === 1 && k < 0.5) spark(out * 0.75, colors[1])
      spark(out, colors[ring === 1 ? 0 : 1])
    }
  }
}
