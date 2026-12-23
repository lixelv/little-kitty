import { createBrain, type InputEvent } from "@app/cat/brain"
import { COLS, createPainter, ROWS, type Accessory, type CatView } from "@app/cat/cat-art"
import { useEffect, useRef, type PointerEvent } from "react"

import { listenPage, tapCode } from "@/lib/page-input"
import { useMedia } from "@/lib/use-media"
import { cn } from "cn"

/** What a visitor has already made the cat do. */
export type Trick = "type" | "look" | "ear" | "burn"

/** The cat's keyboard is this wide; the tail is beside it. */
const BOARD_COLS = 17
/** The width of the app's window: distances are counted as there. */
const APP_WIDTH = 88
/** Nothing sways, blinks or burns; the paws, the ears and the eyes still answer. */
const calm = (view: CatView): CatView => ({ ...view, tick: 10, state: view.state === "rest" ? "rest" : "idle", fire: null })

/** The cat of the app. It hears the keyboard and the mouse of the whole page. */
export function Cat({ wear, light, onTrick, className }: { wear: readonly Accessory[]; light: boolean; onTrick?: (trick: Trick) => void; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const still = useMedia("(prefers-reduced-motion: reduce)")
  const input = useRef<(e: InputEvent) => void>(() => {})
  const props = useRef({ wear, light, onTrick, still })
  const redraw = useRef(() => {})

  useEffect(() => {
    const el = canvas.current!
    const paint = createPainter(el.getContext("2d")!)
    const brain = createBrain(performance.now())
    const gone = new AbortController()
    const draw = () => {
      const { wear, light, still, onTrick } = props.current
      const view = brain.view(performance.now(), wear, light)
      if (view.state === "flow") onTrick?.("burn")
      paint(still ? calm(view) : view)
    }
    input.current = (e) => {
      brain.input(e, performance.now())
      const { onTrick } = props.current
      if (e.kind === "key-down" && brain.view(performance.now(), [], false).press !== null) onTrick?.("type")
      if (e.kind === "buttons" && e.held & 3) onTrick?.("ear")
      draw()
    }
    redraw.current = draw
    listenPage((e) => input.current(e), gone.signal)
    addEventListener(
      "pointermove",
      (e) => {
        const box = el.getBoundingClientRect()
        const scale = APP_WIDTH / box.width
        brain.pointer((e.clientX - box.left - box.width * 0.39) * scale, (e.clientY - box.top - box.height * 0.5) * scale, performance.now())
        props.current.onTrick?.("look")
      },
      { signal: gone.signal, passive: true },
    )
    const timer = setInterval(() => {
      brain.tick(performance.now())
      draw()
    }, 100)
    draw()
    return () => {
      gone.abort()
      clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    props.current = { wear, light, onTrick, still }
    redraw.current()
  }, [wear, light, onTrick, still])

  // A finger has no keyboard and no mouse: it types on the cat's own one.
  const tap = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "mouse") return
    const box = e.currentTarget.getBoundingClientRect()
    const code = tapCode(((e.clientX - box.left) / box.width) * (COLS / BOARD_COLS))
    input.current({ kind: "key-down", code, repeat: false, meta: false, ctrl: false, alt: false })
    input.current({ kind: "key-up", code })
  }

  return (
    <canvas
      ref={canvas}
      width={COLS}
      height={ROWS}
      role="img"
      aria-label="Пиксельный котик за клавиатурой"
      onPointerDown={tap}
      onContextMenu={(e) => e.preventDefault()}
      className={cn("block touch-manipulation select-none [image-rendering:pixelated]", className)}
    />
  )
}
