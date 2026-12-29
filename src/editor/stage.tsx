import { useEffect, useRef } from "react"

import { CatFire, COLS, createPainter, ROWS, type CatView } from "../cat/cat-art"
import type { Skin } from "../cat/coats"
import { createMotion, FRAME_MS } from "../cat/motion"
import { createOwn, moveAt, OWN_FRAME_MS, type OwnMove, type OwnThing } from "../cat/own"
import { posed, type Pose } from "../cat/poses"
import { t } from "../texts"
import { framesOf } from "./model"

interface Shown {
  thing: OwnThing
  look: string
  /** It is played over and over, instead of the look. */
  move: OwnMove | null
  fill: number
  pose: Pose
}

/** The live cat in the thing that is being made, drawn as the app draws it. */
export function Stage({ small, ...props }: Shown & Skin & { small?: boolean }) {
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

  return <canvas ref={canvas} className={small ? "stage small" : "stage"} width={COLS} height={ROWS} aria-label={t.editor.stage} role="img" />
}
