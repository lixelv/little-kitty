import { createBrain, type InputEvent } from "@app/cat/brain"
import { COLS, createPainter, ROWS, type Accessory, type CatView } from "@app/cat/cat-art"
import { createCinema } from "@app/cat/cinema"
import type { Skin } from "@app/cat/coats"
import { createMotion, FRAME_MS } from "@app/cat/motion"
import type { FireKind, Prize } from "@app/rules"
import { useEffect, useRef, type PointerEvent } from "react"

import { listenPage, tapCode } from "@/lib/page-input"
import { useMedia } from "@/lib/use-media"
import { cn } from "cn"

/** What a visitor has already made the cat do. */
export type Trick = "type" | "look" | "ear" | "pet" | "burn"

/** The cat's keyboard is this wide; the tail is beside it. */
const BOARD_COLS = 17
/** The width of the app's window: distances are counted as there. */
const APP_WIDTH = 88
/** Nothing sways, blinks or burns; the paws, the ears and the eyes still answer. */
const calm = (view: CatView): CatView => ({ ...view, tick: 10, state: view.state === "rest" ? "rest" : "idle", fire: null, heart: null, act: null, gift: undefined, lift: undefined, since: 1000 })

/** So long it types by itself, a key so often: enough to burn. */
const RUSH_MS = 3000
const RUSH_KEY_MS = 65

interface Props extends Skin {
  wear: readonly Accessory[]
  /** How it burns when one types fast; with null it does not. */
  kind: FireKind | null
  /** Every time this grows, the cat types fast by itself to show how it burns. */
  rush?: number
  /** Comes in a box as soon as the cat is there. For another box take another cat. */
  gift?: Prize | null
  onTrick?: (trick: Trick) => void
  className?: string
}

/** The cat of the app. It hears the keyboard and the mouse of the whole page. */
export function Cat({ wear, kind, light, coat, rush = 0, gift = null, onTrick, className }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const still = useMedia("(prefers-reduced-motion: reduce)")
  const input = useRef<(e: InputEvent) => void>(() => {})
  const props = useRef({ wear, kind, light, coat, onTrick, still })
  const redraw = useRef(() => {})
  const due = useRef(gift)

  useEffect(() => {
    const el = canvas.current!
    const paint = createPainter(el.getContext("2d")!)
    const brain = createBrain(performance.now())
    const motion = createMotion()
    const cinema = createCinema()
    let next = 0
    const gone = new AbortController()
    const draw = () => {
      const { wear, kind, light, coat, still, onTrick } = props.current
      const now = performance.now()
      const view = { ...brain.view(now, wear, light, kind), coat }
      if (view.state === "flow") onTrick?.("burn")
      if (view.act?.kind === "pet") onTrick?.("pet")
      if (still) return paint(calm(view))
      const drawn = motion(cinema(view, false, now), now)
      paint(drawn.view)
      clearTimeout(next)
      if (drawn.moving) next = window.setTimeout(draw, FRAME_MS)
    }
    input.current = (e) => {
      brain.input(e, performance.now())
      const { kind, onTrick } = props.current
      if (e.kind === "key-down" && brain.view(performance.now(), [], false, kind).press !== null) onTrick?.("type")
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
        draw()
      },
      { signal: gone.signal, passive: true },
    )
    const timer = setInterval(() => {
      if (brain.tick(performance.now(), false, due.current)) due.current = null
      draw()
    }, 100)
    draw()
    return () => {
      gone.abort()
      clearInterval(timer)
      clearTimeout(next)
    }
  }, [])

  useEffect(() => {
    props.current = { wear, kind, light, coat, onTrick, still }
    redraw.current()
  }, [wear, kind, light, coat, onTrick, still])

  useEffect(() => {
    if (!rush || still) return
    const keys = Array.from({ length: Math.floor(RUSH_MS / RUSH_KEY_MS) }, (_, i) =>
      window.setTimeout(() => {
        const code = tapCode(Math.random())
        input.current({ kind: "key-down", code, repeat: false, meta: false, ctrl: false, alt: false })
        input.current({ kind: "key-up", code })
      }, i * RUSH_KEY_MS),
    )
    return () => keys.forEach(clearTimeout)
  }, [rush, still])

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
