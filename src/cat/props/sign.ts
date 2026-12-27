import { DESK } from "../grid"
import type { Pair, Prop } from "../props"
import { phase, soft } from "../props"
import { squeezed } from "../parcel-art"
import type { Art, Dye } from "../things"
import { drawnLabel, LABEL_COLS, LABEL_ROWS, labelOf } from "./label"

/* A sign with the language, when that has changed. All languages look alike. */

const RISE_MS = 150
const FLIP_MS = 180
const HOLD_MS = 1200
const SINK_MS = 150

const DYE: Dye = { x: ["#000000", "#8f8f8f"], u: ["#ededed", "#454545"], t: ["#171717", "#ffffff"] }
const WIDTH = LABEL_COLS + 2
const HEIGHT = LABEL_ROWS + 2
/** Its middle column and its upper row, when it is up. */
const MIDDLE = 8
const TOP = DESK + 1 - HEIGHT
const HANDS: Pair = [[1, TOP + 5], [14, TOP + 5]]

/** `turned`: to be read upside down. */
export function board(label: Art, turned = false): Art {
  const [w, h] = [label[0]?.length ?? 0, label.length]
  const [x, y] = [(LABEL_COLS - w) >> 1, (LABEL_ROWS - h) >> 1]
  const edge = "x".repeat(WIDTH)
  const rows = Array.from({ length: LABEL_ROWS }, (_, r) => `x${Array.from({ length: LABEL_COLS }, (_, c) => (label[r - y]?.[c - x] === "#" ? "t" : "u")).join("")}x`)
  const art = [edge, ...rows, edge]
  return turned ? art.reverse().map((line) => [...line].reverse().join("")) : art
}

export function createSign(draw: (label: string) => Art = drawnLabel): Prop {
  let count: number | null = null
  let label = ""
  /** What it said before it was turned over. */
  let was = ""
  let began = -Infinity
  let changed = -Infinity
  return {
    see({ layout }, now) {
      if (!layout || layout.count === count) return
      const first = count === null
      count = layout.count
      const next = labelOf(layout.language, layout.name)
      if (first || next === label) {
        label = next
        return
      }
      const up = now - changed < HOLD_MS + SINK_MS && began > -Infinity
      was = up ? label : ""
      if (!up) began = now
      // On its way down it comes up from where it is.
      else if (now - changed > HOLD_MS) began = now - RISE_MS * (1 - phase(now, changed + HOLD_MS, changed + HOLD_MS + SINK_MS))
      changed = now
      label = next
    },
    view({ flipped }, now) {
      const t = now - changed
      if (t >= HOLD_MS + SINK_MS) return null
      const down = Math.round(HEIGHT * (1 - soft(phase(now, began, began + RISE_MS)) + phase(t, HOLD_MS, HOLD_MS + SINK_MS) ** 2))
      const turn = was ? phase(t, 0, FLIP_MS) : 1
      const wide = Math.max(1, 2 * Math.round((WIDTH * Math.abs(1 - 2 * turn) - 1) / 2) + 1)
      const whole = board(draw(turn < 0.5 ? was : label), flipped)
      const art = wide < WIDTH ? squeezed(whole, wide) : whole
      return {
        pieces: [{ art, x: MIDDLE - (wide >> 1), y: TOP + down, front: true, dye: DYE }],
        hands: down > 5 ? null : [[Math.min(6, MIDDLE - (wide >> 1)), HANDS[0][1] + down], [Math.max(9, MIDDLE - 1 + (wide >> 1)), HANDS[1][1] + down]],
        moving: t < FLIP_MS || now - began < RISE_MS || t > HOLD_MS - 40,
      }
    },
  }
}
