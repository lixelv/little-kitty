import { useEffect, useRef } from "react"

import { COLS, createPainter, ROWS, type Accessory } from "../cat/cat-art"
import type { Skin } from "../cat/coats"
import { createMotion, FRAME_MS } from "../cat/motion"
import { createOwn, type OwnThings } from "../cat/own"
import type { AllOrders } from "../rules"

/** The cat as it is on the screen now. What is chosen flies onto it, as there. */
export interface Dressed {
  wear: readonly Accessory[]
  /** The user's own things: what there is, how each is to look, and what they were told. */
  things: OwnThings
  looks: Partial<Record<string, string>>
  orders: AllOrders
}

export function Mirror({ wear, things, looks, orders, light, coat }: Dressed & Skin) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const props = useRef({ wear, things, looks, orders, light, coat })
  const redraw = useRef(() => {})

  useEffect(() => {
    const paint = createPainter(canvas.current!.getContext("2d")!)
    const motion = createMotion()
    const own = createOwn()
    let tick = 0
    let next = 0
    const draw = () => {
      const now = performance.now()
      const { wear, things, looks, orders, light, coat } = props.current
      const cat = own({ state: "idle", tick, since: 100, look: [0, 0], press: null, ears: [false, false], fire: null, wear, light, coat }, things, looks, orders, now)
      const { view, moving } = motion(cat, now)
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
    props.current = { wear, things, looks, orders, light, coat }
    redraw.current()
  }, [wear, things, looks, orders, light, coat])

  return <canvas ref={canvas} className="mirror" width={COLS} height={ROWS} aria-hidden />
}
