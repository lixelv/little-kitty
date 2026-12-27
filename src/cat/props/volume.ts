import { DESK } from "../grid"
import { phase, soft, type Prop } from "../props"
import type { Art, Dye } from "../things"

/* How loud it is: a slider, and the cat's right paw is its knob. Muted, the paw is at the mouth. */

const HOLD_MS = 1000
const RISE_MS = 120
const SINK_MS = 150

const DYE: Dye = { x: ["#000000", "#8f8f8f"], u: ["#ededed", "#454545"], w: ["#171717", "#ffffff"], g: ["#a1a1a1", "#8f8f8f"] }
const WIDTH = 17
const HEIGHT = 7
const TOP = DESK + 1 - HEIGHT
/** The first cell of the track, and how many there are. */
const TRACK = 7
const LENGTH = 8
const SPEAKER = ["..w", "www", "www", "..w"]
const MOUTH = [7, 19] as const

function panel(level: number, muted: boolean): Art {
  const edge = "x".repeat(WIDTH)
  const full = Math.round(level * LENGTH)
  const track = Array.from({ length: LENGTH }, (_, i) => (i < full && !muted ? "w" : "g")).join("")
  const row = (r: number) => `xuu${(SPEAKER[r - 1] ?? "...").replaceAll(".", "u").replaceAll("w", muted ? "g" : "w")}u${r === 2 || r === 3 ? track : "u".repeat(LENGTH)}ux`
  return [edge, ...[1, 2, 3, 4, 5].map(row), edge]
}

export function createVolume(): Prop {
  let volume: { level: number; muted: boolean; count: number } | null = null
  let count: number | null = null
  let began = -Infinity
  let changed = -Infinity
  return {
    see(state, now) {
      volume = state.volume
      if (!volume || volume.count === count) return
      const first = count === null
      count = volume.count
      if (first) return
      if (now - changed > HOLD_MS) began = now
      changed = now
    },
    view(_, now) {
      const t = now - changed
      if (!volume || t >= HOLD_MS + SINK_MS) return null
      const { level } = volume
      const muted = volume.muted || level === 0
      const down = Math.round(HEIGHT * (1 - soft(phase(now, began, began + RISE_MS)) + phase(t, HOLD_MS, HOLD_MS + SINK_MS) ** 2))
      const knob = Math.min(WIDTH - 4, TRACK - 1 + Math.round(level * LENGTH))
      return {
        pieces: [{ art: panel(level, muted), x: 0, y: TOP + down, front: true, dye: DYE }],
        hands: down > 2 ? null : muted ? [[0, TOP + 5 + down], MOUTH] : [[0, TOP + 5 + down], [knob, TOP + 4 + down]],
        moving: t < RISE_MS || t > HOLD_MS - 40,
      }
    },
  }
}
