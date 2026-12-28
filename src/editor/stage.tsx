import { useEffect, useRef } from "react"

import { CatFire, COLS, createPainter, LIES, ROWS, type CatView } from "../cat/cat-art"
import type { Skin } from "../cat/coats"
import { createMotion, FRAME_MS } from "../cat/motion"
import { createOwn, moveAt, OWN_FRAME_MS, type OwnMove, type OwnThing } from "../cat/own"
import { framesOf } from "./model"

export const POSES = { sits: "Сидит", types: "Печатает", lies: "Лежит", burns: "Горит", carried: "На руках" }
export type Pose = keyof typeof POSES

interface Shown {
  thing: OwnThing
  look: string
  /** It is played over and over, instead of the look. */
  move: OwnMove | null
  fill: number
  pose: Pose
}

const KEYS = [0.1, 0.8, 0.4, "space", 0.6, 0.2, 0.9] as const

/** How the cat is in such a pose. */
function posed(pose: Pose, tick: number, fire: CatFire): Partial<CatView> {
  if (pose === "lies") return { state: "rest", since: LIES + tick }
  if (pose === "carried") return { act: { kind: "carry", t: 20 + tick, swing: 2 * Math.sin(tick / 5) } }
  if (pose === "types") return { press: tick % 4 < 2 ? KEYS[Math.floor(tick / 4) % KEYS.length] : null, look: [0, 1] }
  if (pose === "burns") return { state: "flow", fire, press: tick % 2 ? KEYS[Math.floor(tick / 2) % KEYS.length] : null }
  return {}
}

/** The live cat in the thing that is being made, drawn as the app draws it. */
export function Stage(props: Shown & Skin) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const shown = useRef(props)
  shown.current = props

  useEffect(() => {
    const paint = createPainter(canvas.current!.getContext("2d")!)
    const [motion, own, fire] = [createMotion(), createOwn(), new CatFire()]
    let [tick, next] = [0, 0]
    const draw = () => {
      const now = performance.now()
      const { thing, look, move, fill, pose, light, coat } = shown.current
      const still: CatView = { state: "idle", tick, since: 100, look: [0, 0], press: null, ears: [false, false], fire: null, wear: ["my-new"], light, coat, ...posed(pose, tick, fire) }
      const lively = own(still, { "my-new": thing }, { "my-new": look }, { "my-new": { look: null, fill, play: null } }, now)
      // A breath between two rounds.
      const frame = move && Math.floor(now / OWN_FRAME_MS) % (framesOf(move.pieces) + 5)
      const { view, moving } = motion(move ? { ...lively, own: { "my-new": moveAt(thing, move, frame!, look) } } : lively, now)
      paint(view)
      clearTimeout(next)
      if (moving) next = window.setTimeout(draw, FRAME_MS)
    }
    const timer = setInterval(() => {
      tick++
      if (!document.hidden) draw()
    }, 100)
    draw()
    return () => {
      clearInterval(timer)
      clearTimeout(next)
    }
  }, [])

  return <canvas ref={canvas} className="stage" width={COLS} height={ROWS} aria-label="Котик в этой вещи" role="img" />
}
