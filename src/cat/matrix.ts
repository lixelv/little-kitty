import type { Effect } from "./burning"
import { COLS, ROWS, isEye, isLowEye } from "./grid"

/*
 * Falling code. Behind the cat it rains in two layers, the far one dim and slow. Of the cat only the eyes turn green.
 */

/** From the head of a column to its end; the far ones; the eyes. */
const TONES = {
  dark: { near: ["#ffffff", "#c2ecca", "#62c073", "#62c073", "#3f8f50", "#297c3b"], far: ["#3f8f50", "#297c3b", "#1d5229"], eyes: ["#7be38f", "#3fbf57"] },
  light: { near: ["#0f3d1c", "#1d5c2e", "#297c3b", "#297c3b", "#62c073", "#8ed39b"], far: ["#8ed39b", "#a9deb3", "#c2ecca"], eyes: ["#2fa84a", "#1f8a38"] },
}
/** Always the same for the same place, 0 to 1. */
const grain = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

interface Column {
  y: number
  speed: number
  long: number
  far: boolean
  /** So many ticks until it starts. */
  wait: number
}

export function createMatrix(light: boolean): Effect {
  const tone = TONES[light ? "light" : "dark"]
  const begin = (x: number, first = false): Column => {
    // Bright columns with dim ones between them, or it would all run together.
    const far = x % 2 === 0
    return { y: first ? Math.random() * 6 - 6 : -1, speed: far ? 0.5 + Math.random() * 0.25 : 0.9 + Math.random() * 0.7, long: far ? 4 + Math.random() * 4 : 6 + Math.random() * 6, far, wait: Math.floor(Math.random() * (first ? 14 : 9)) }
  }
  /** Every column of the picture has one or two of them. */
  const columns = Array.from({ length: COLS }, (_, x) => [begin(x, true)])
  let power = 0
  let ticks = 0

  return {
    get out() {
      return power <= 0.001
    },
    frame({ raw, colors, step, burning, warm, haste }) {
      const goal = burning ? 1 : warm ? 0.25 : 0
      if (step) {
        ticks++
        power = goal > power ? Math.min(goal, power + 0.06) : Math.max(goal, power - 0.035 * haste)
        for (const [x, column] of columns.entries()) {
          for (const one of column) if (--one.wait < 0) one.y += one.speed
          // The next one starts when this one is well inside; one that has left the picture is over.
          const last = column.at(-1)!
          if (last.y - last.long > 5 + 8 * grain(ticks, column.length)) column.push(begin(x))
          while (column.length > 1 && column[0].y - column[0].long > ROWS) column.shift()
        }
      }
      const out = [...colors]
      if (power <= 0.001) return out

      columns.forEach((column, x) => {
        // They come and go one by one, from the edges in.
        const here = Math.min(1, Math.max(0, power * 1.7 - 0.7 * grain(x, 3)))
        for (const { y: head, long, far } of column) {
          const top = Math.round(head)
          const length = Math.round(long * here)
          for (let n = 0; n < length; n++) {
            const y = top - n
            const at = y * COLS + x
            if (y < 0 || y >= ROWS || raw[at]) continue
            // The signs change where they stand, and some are blank.
            const sign = grain(x + Math.floor((ticks + 5 * x + 3 * y) / 6), y)
            if (n && sign < 0.16) continue
            const tones = far ? tone.far : tone.near
            const share = Math.min(tones.length - 1, n === 0 ? 0 : 1 + Math.floor(((n - 1) / length) * (tones.length - 1)))
            out[at] = tones[n > 1 && sign > 0.93 ? Math.max(1, share - 2) : share]
          }
        }
      })

      for (let at = 0; at < raw.length; at++) {
        const c = raw[at]
        if (!c) continue
        if (isEye(raw, at) && power > 0.4) out[at] = tone.eyes[isLowEye(raw, at) ? 1 : 0]
      }
      return out
    },
  }
}
