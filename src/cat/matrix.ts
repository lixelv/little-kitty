import type { Effect } from "./burning"
import { COLS, ROWS } from "./grid"

/*
 * Falling code. Behind the cat it rains in two layers, the far one dim and slow. The cat is made of it, too: its outline glows
 * here and there, and now and then a bright line runs down through the picture and shows the code in its fur.
 */

/** From the head of a column to its end; the far ones; the fur as the line passes. */
const TONES = {
  dark: { near: ["#ffffff", "#c2ecca", "#62c073", "#62c073", "#3f8f50", "#297c3b"], far: ["#3f8f50", "#297c3b", "#1d5229"], edge: ["#c2ecca", "#62c073", "#297c3b"], fur: ["#3f8f50", "#1f4a2b", "#26382b"], eyes: ["#c2ecca", "#62c073"] },
  light: { near: ["#0f3d1c", "#1d5c2e", "#297c3b", "#297c3b", "#62c073", "#8ed39b"], far: ["#8ed39b", "#a9deb3", "#c2ecca"], edge: ["#0f3d1c", "#297c3b", "#62c073"], fur: ["#62c073", "#c2ecca", "#e2f5e6"], eyes: ["#1d5c2e", "#297c3b"] },
}
/** Rows of the head. */
const HEAD = 8
/** The line goes down so many rows a tick, and waits so long before the next. */
const SCAN = 2.5
const QUIET = 22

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
  let scan = -1
  let rest = 8

  return {
    get out() {
      return power <= 0.001
    },
    frame({ raw, crown, colors, step, burning, warm, haste }) {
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
        if (scan >= 0) scan += SCAN
        if (scan > ROWS + 6) {
          scan = -1
          rest = QUIET + Math.random() * 20
        }
        if (scan < 0 && burning && power > 0.95 && --rest < 0) scan = 0
      }
      const out = [...colors]
      if (power <= 0.001) return out
      const key = raw.findIndex((c) => c === "k" || c === "K")
      const desk = key >= 0 ? Math.floor(key / COLS) - 1 : ROWS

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
        const [x, y] = [at % COLS, Math.floor(at / COLS)]
        /** So many rows ago the line was here. */
        const past = scan < 0 ? Infinity : scan - y
        if (c === "o" && y < desk) {
          const glows = grain(x + 31, y + 7 * Math.floor((ticks + 3 * x) / 9))
          if (past >= 0 && past < 3) out[at] = tone.edge[0]
          else if (past >= 3 && past < 7) out[at] = tone.edge[1]
          else if (glows < 0.22 * power) out[at] = tone.edge[glows < 0.07 * power ? 1 : 2]
        } else if ((c === "f" || c === "s") && y < desk && (y < crown + HEAD || x > 14)) {
          // Not beside an eye: it would seem to be another one.
          const lonely = [at - 1, at + 1, at - COLS, at + COLS].every((next) => raw[next] !== "2" && raw[next] !== "4")
          if (lonely && past >= 0 && past < 7 && grain(x, y + 90) < 0.75) out[at] = tone.fur[past < 2.5 ? 0 : past < 5 ? 1 : 2]
        } else if ((c === "2" || c === "4") && power > 0.4) out[at] = tone.eyes[raw[at - COLS] === c ? 1 : 0]
      }
      return out
    },
  }
}
