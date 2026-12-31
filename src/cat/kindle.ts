import type { Scene } from "./burning"
import { COLS, ROWS, isEye, isLowEye } from "./grid"

/** What a kind of burning begins with: how strong it is, and a brush that touches only the air. */
export function kindle(rise: number, fall: number) {
  const it = {
    power: 0,
    ticks: 0,
    begin({ raw, colors, step, burning, warm, haste }: Scene) {
      const goal = burning ? 1 : warm ? 0.3 : 0
      if (step) {
        it.ticks++
        it.power = goal > it.power ? Math.min(goal, it.power + rise) : Math.max(goal, it.power - fall * haste)
      }
      const out = [...colors]
      const key = raw.findIndex((c) => c === "k" || c === "K")
      const desk = key >= 0 ? Math.floor(key / COLS) - 1 : ROWS
      const air = (x: number, y: number) => x >= 0 && x < COLS && y >= 0 && y < ROWS && !raw[y * COLS + x]
      const put = (x: number, y: number, color: string) => {
        if (air(x, y)) out[y * COLS + x] = color
      }
      const eyes = (top: string, low: string) => raw.forEach((_, at) => {
        if (isEye(raw, at)) out[at] = isLowEye(raw, at) ? low : top
      })
      return { out, desk, air, put, eyes }
    },
  }
  return it
}
