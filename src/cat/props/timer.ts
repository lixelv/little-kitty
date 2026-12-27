import type { AppState } from "../../rules"
import { leapAct } from "../cat-art"
import { DESK, ROWS } from "../grid"
import { isAway, phase, soft, type Pair, type Prop } from "../props"
import type { Art, Dye } from "../things"

/* The hourglass stands beside the keyboard, with less sand every minute. When the time is up the cat jumps and holds it, empty,
   or a mug, if there is something to remind of. Only a press on the cat ends that. */

const JUMP_MS = 580
const RISE_MS = 160

const DYE: Dye = {
  x: ["#000000", "#8f8f8f"], n: ["#a8702c", "#a8702c"], o: ["#99ceff", "#52a8ff"], s: ["#f5d90a", "#ff990a"],
  w: ["#ededed", "#454545"], c: ["#a8702c", "#c98b40"], r: ["#e5484d", "#ff6166"],
}
const GLASS: Art = ["nnnnnnn", ".o...o.", ".o...o.", ".o...o.", "..o.o..", "..o.o..", ".o...o.", ".o...o.", ".o...o.", "nnnnnnn"]
/** Where the sand goes from, first the middle of its top, and where to, first the middle of the floor. */
const ABOVE = [[3, 1], [2, 1], [4, 1], [3, 2], [2, 2], [4, 2], [3, 3], [2, 3], [4, 3], [3, 4]] as const
const BELOW = [[3, 8], [2, 8], [4, 8], [3, 7], [2, 7], [4, 7], [3, 6], [2, 6], [4, 6]] as const
const MUG: Art = ["xxxxxxx..", "xcccccxxx", "xwwwwwx.x", "xwrwrwx.x", "xwwrwwxx.", "xwwwwwx..", "xxxxxxx.."]
const BESIDE = 15

/** `share` of the sand is still above. */
export function hourglass(share: number): Art {
  const cells = GLASS.map((line) => [...line])
  // While there is any, some is seen.
  const above = share > 0 ? Math.max(1, Math.round(share * ABOVE.length)) : 0
  const below = Math.round((1 - share) * BELOW.length)
  for (const [x, y] of above ? ABOVE.slice(-above) : []) cells[y][x] = "s"
  for (const [x, y] of BELOW.slice(0, below)) cells[y][x] = "s"
  return cells.map((line) => line.join(""))
}

export function createTimer(): Prop {
  let timer: AppState["timer"] = null
  let rang = -Infinity
  return {
    urgent: true,
    see(state, now) {
      if (state.timer?.rang && !timer?.rang) rang = now
      timer = state.timer
    },
    view(_, now) {
      if (!timer?.rang) return null
      const t = now - rang
      if (t < JUMP_MS) return { pieces: [], hands: null, moving: true, act: leapAct(t / 100) }
      const art = timer.text ? MUG : hourglass(0)
      const down = Math.round(art.length * (1 - soft(phase(t, JUMP_MS, JUMP_MS + RISE_MS))))
      const y = DESK + 1 - art.length + down
      const hands: Pair = timer.text ? [[2, DESK - 1], [11, DESK - 2]] : [[3, DESK - 1], [12, DESK - 1]]
      return { pieces: [{ art, x: 5, y, front: true, dye: DYE }], hands: down > 2 ? null : hands, moving: t < JUMP_MS + RISE_MS }
    },
    beside(view) {
      if (!timer || timer.rang || (isAway(view) && view.state !== "rest" && !view.gift)) return null
      return { pieces: [{ art: hourglass(timer.share), x: BESIDE, y: ROWS - GLASS.length, front: true, dye: DYE, beside: true }], moving: false }
    },
  }
}
