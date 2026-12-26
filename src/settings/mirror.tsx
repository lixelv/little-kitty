import { useEffect, useRef } from "react"

import { COLS, createPainter, ROWS, type Accessory } from "../cat/cat-art"
import { createMotion, FRAME_MS } from "../cat/motion"

/** The cat as it is on the screen now. What is chosen flies onto it, as there. */
export function Mirror({ wear, light }: { wear: readonly Accessory[]; light: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const props = useRef({ wear, light })
  const redraw = useRef(() => {})

  useEffect(() => {
    const paint = createPainter(canvas.current!.getContext("2d")!)
    const motion = createMotion()
    let tick = 0
    let next = 0
    const draw = () => {
      const { view, moving } = motion({ state: "idle", tick, since: 100, look: [0, 0], press: null, ears: [false, false], fire: null, ...props.current }, performance.now())
      paint(view)
      clearTimeout(next)
      if (moving) next = window.setTimeout(draw, FRAME_MS)
    }
    redraw.current = draw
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

  useEffect(() => {
    props.current = { wear, light }
    redraw.current()
  }, [wear, light])

  return <canvas ref={canvas} className="mirror" width={COLS} height={ROWS} aria-hidden />
}
