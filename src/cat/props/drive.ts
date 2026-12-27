import { leapAct } from "../cat-art"
import { DESK, ROWS } from "../grid"
import { isAway, phase, soft, type Pair, type Prop } from "../props"
import type { AppState } from "../../rules"
import type { Art, Dye } from "../things"

/* A USB stick: the cat holds it, then puts it down beside the keyboard. Pulled out without a word, it jumps. */

const HOLD_MS = 4000
const RISE_MS = 160
const SINK_MS = 160
/** It jumps for so long. */
const SCARED_MS = 580
/** While something is written its light blinks. */
const BLINK_MS = 200

const STICK: Art = ["....xxxxxxx", "ggggxbbbbbx", "gdggxbbbbLx", "gdggxbbbbbx", "ggggxbbbbbx", "....xxxxxxx"]
const STANDS: Art = [".ggg.", ".gdg.", "xxxxx", "xbbbx", "xbLbx", "xbbbx", "xxxxx"]
const dye = (lit: boolean): Dye => ({ x: ["#000000", "#8f8f8f"], b: ["#3291ff", "#0070f3"], g: ["#a1a1a1", "#c9c9c9"], d: ["#454545", "#666666"], L: lit ? ["#62c073", "#62c073"] : ["#0070f3", "#99ceff"] })
/** Held over the keyboard, so that the paws under it leave it to be seen. */
const TOP = DESK - 2 - STICK.length
const HANDS: Pair = [[4, TOP + 7], [11, TOP + 7]]
const HEIGHT = DESK + 1 - TOP
const BESIDE = 17

export function createDrive(): Prop {
  let state: AppState["drive"]["state"] = "none"
  let pulled: number | null = null
  let came = -Infinity
  let scared = -Infinity
  /** How far the one that stands is under the window's edge, in rows. */
  let sunk = STANDS.length
  let last = 0
  const lit = (now: number) => state !== "busy" || now % (2 * BLINK_MS) < BLINK_MS
  return {
    see({ drive }, now) {
      const first = pulled === null
      if (!first && drive.pulled !== pulled) scared = now
      // It is told a moment later that nothing is left.
      const gone = !first && drive.pulled !== pulled
      pulled = drive.pulled
      if (!first && !gone && state === "none" && drive.state !== "none") came = now
      if (gone || drive.state === "none") came = -Infinity
      state = gone ? "none" : drive.state
    },
    view(_, now) {
      if (now - scared < SCARED_MS) return { pieces: [], hands: null, moving: true, act: leapAct((now - scared) / 100) }
      const t = now - came
      if (t >= HOLD_MS + SINK_MS) return null
      const down = Math.round(HEIGHT * (1 - soft(phase(t, 0, RISE_MS)) + phase(t, HOLD_MS, HOLD_MS + SINK_MS) ** 2))
      return {
        pieces: [{ art: STICK, x: 3, y: TOP + down, front: true, dye: dye(lit(now)) }],
        hands: down > 2 ? null : [[HANDS[0][0], HANDS[0][1] + down], [HANDS[1][0], HANDS[1][1] + down]],
        moving: t < RISE_MS || t > HOLD_MS - 40,
      }
    },
    beside(view, now) {
      const passed = now - last
      last = now
      // The keyboard is gone while the cat is carried, and so is it.
      const stands = state !== "none" && now - came >= HOLD_MS && (view.state === "rest" || !isAway(view) || view.act?.kind === "startle" || !!view.gift)
      const goal = stands ? 0 : STANDS.length
      const step = passed / (SINK_MS / STANDS.length)
      sunk = goal > sunk ? Math.min(goal, sunk + step) : Math.max(goal, sunk - step)
      if (sunk >= STANDS.length) return stands ? { pieces: [], moving: true } : null
      return { pieces: [{ art: STANDS, x: BESIDE, y: ROWS - STANDS.length + Math.round(sunk), front: true, dye: dye(lit(now)), beside: true }], moving: sunk !== goal }
    },
  }
}
