import type { Coat } from "./coats"
import { CatFire, COLS, createPainter, LIES, ROWS, type CatView } from "./cat-art"
import { moveAt, stillOf, type OwnThing } from "./own"

/* How the cat stands as a model: for the editor, and for the pictures that are asked for through MCP. */

export const POSES = { sits: "Сидит", types: "Печатает", lies: "Лежит", burns: "Горит", carried: "На руках" }
export type Pose = keyof typeof POSES

const KEYS = [0.1, 0.8, 0.4, "space", 0.6, 0.2, 0.9] as const

/** How the cat is in such a pose. */
export function posed(pose: Pose, tick: number, fire: CatFire): Partial<CatView> {
  if (pose === "lies") return { state: "rest", since: LIES + tick }
  if (pose === "carried") return { act: { kind: "carry", t: 20 + tick, swing: 2 * Math.sin(tick / 5) } }
  if (pose === "types") return { press: tick % 4 < 2 ? KEYS[Math.floor(tick / 4) % KEYS.length] : null, look: [0, 1] }
  if (pose === "burns") return { state: "flow", fire, press: tick % 2 ? KEYS[Math.floor(tick / 2) % KEYS.length] : null }
  return {}
}

/** For so long the live cat wears what it tries on. */
export const TRIAL_MS = 30_000

/** One cat of a picture. The same as `Shot` in mcp.rs. */
export interface Shot {
  /** One of the user's own, kept or not yet, or else `wear`: one of the app's. */
  thing?: OwnThing
  wear?: string
  look?: string
  /** This movement instead of the look. */
  move?: string
  frame: number
  pose: Pose
  light: boolean
  coat: Coat | null
}

export function viewOf({ thing, wear, look, move, frame, pose, light, coat }: Shot, fire = new CatFire(), tick = 8): CatView {
  const step = thing?.moves.find(({ id }) => id === move)
  const own = thing && (step ? moveAt(thing, step, frame, look) : frame ? moveAt(thing, { id: "", pieces: (thing.looks.find(({ id }) => id === look) ?? thing.looks[0]).pieces }, frame, look) : stillOf(thing, look))
  return { state: "idle", tick, since: 100, look: [0, 0], press: null, ears: [false, false], fire: null, light, coat, wear: thing ? ["my-new"] : wear ? [wear as CatView["wear"][number]] : [], ...(own && { own: { "my-new": own } }), ...posed(pose, tick, fire) }
}

/** Points in a cell, and cells between two cats. */
const SCALE = 8
const GAP = 1
const BURNT = 40

/** All of them side by side, as a PNG in base64. */
export function shoot(shots: readonly Shot[]): string {
  const across = Math.min(shots.length, 6)
  const [w, h] = [COLS + GAP, ROWS + GAP]
  const canvas = document.createElement("canvas")
  canvas.width = (across * w + GAP) * SCALE
  canvas.height = (Math.ceil(shots.length / across) * h + GAP) * SCALE
  const ctx = canvas.getContext("2d")!
  ctx.imageSmoothingEnabled = false
  shots.forEach((shot, i) => {
    const one = document.createElement("canvas")
    ;[one.width, one.height] = [COLS, ROWS]
    const [paint, fire] = [createPainter(one.getContext("2d")!), new CatFire()]
    // It takes a while to burn as it should.
    for (let tick = shot.pose === "burns" ? 0 : BURNT; tick <= BURNT; tick++) paint(viewOf(shot, fire, tick))
    const [x, y] = [((i % across) * w + GAP) * SCALE, (Math.floor(i / across) * h + GAP) * SCALE]
    // Neither cat may melt into it.
    ctx.fillStyle = shot.light ? "#ededed" : "#454545"
    ctx.fillRect(x, y, COLS * SCALE, ROWS * SCALE)
    ctx.drawImage(one, x, y, COLS * SCALE, ROWS * SCALE)
  })
  return canvas.toDataURL("image/png").split(",")[1]
}
