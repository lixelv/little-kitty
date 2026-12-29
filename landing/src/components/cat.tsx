import { createBrain, type InputEvent } from "@app/cat/brain"
import { COLS, createPainter, LIES, ROWS, type Accessory, type CatView } from "@app/cat/cat-art"
import { createCinema } from "@app/cat/cinema"
import type { Skin } from "@app/cat/coats"
import { createMotion, nextDraw } from "@app/cat/motion"
import { createOffline } from "@app/cat/offline"
import { createOwn, type OwnThings } from "@app/cat/own"
import { createParcel } from "@app/cat/parcel"
import type { AllOrders, Clip, FireKind, Media, Prize } from "@app/rules"
import { useEffect, useRef, useState, type PointerEvent } from "react"

import { listenPage, tapCode } from "@/lib/page-input"
import { useMedia } from "@/lib/use-media"
import { t } from "@/texts"
import { cn } from "cn"

/** What a visitor has already made the cat do. */
export type Trick = "type" | "look" | "ear" | "pet" | "burn"

/** The cat's keyboard is this wide; the tail is beside it. */
const BOARD_COLS = 17
/** The width of the app's window: distances are counted as there. */
const APP_WIDTH = 88
/** Nothing sways, blinks or burns; the paws, the ears and the eyes still answer. */
const calm = (view: CatView): CatView => ({ ...view, tick: 10, state: view.state === "rest" ? "rest" : "idle", fire: null, heart: null, act: null, gift: undefined, lift: undefined, since: LIES + 10 })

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
  /** What plays: as long as it does the cat stays awake, and on a pause it lifts its glasses. */
  playback?: Media["playback"]
  /** What was copied. Without it the cat's paws know nothing of the clipboard. */
  clip?: Clip
  /** Every time this grows, the cat pastes what it has. */
  paste?: number
  /** Something is being dragged over it. */
  over?: boolean
  /** Things that are not the app's own, and what triggers have told them. */
  own?: { things: OwnThings; orders: AllOrders }
  onTrick?: (trick: Trick) => void
  className?: string
}

const MAC = /Mac|iPhone|iPad/.test(navigator.userAgent)

/** The cat of the app. It hears the keyboard and the mouse of the whole page. */
export function Cat({ wear, kind, light, coat, rush = 0, gift = null, playback = "none", clip, paste = 0, over = false, own, onTrick, className }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const still = useMedia("(prefers-reduced-motion: reduce)")
  const input = useRef<(e: InputEvent) => void>(() => {})
  const props = useRef({ wear, kind, light, coat, playback, own, onTrick, still })
  const redraw = useRef(() => {})
  const due = useRef(gift)
  const [parcel] = useState(() => (clip ? createParcel(MAC) : null))

  useEffect(() => {
    const el = canvas.current!
    const paint = createPainter(el.getContext("2d")!)
    const brain = createBrain(performance.now())
    const motion = createMotion()
    const cinema = createCinema()
    const offline = createOffline()
    const live = createOwn()
    let next = 0
    const gone = new AbortController()
    const draw = () => {
      const { wear, kind, light, coat, playback, own, still, onTrick } = props.current
      const now = performance.now()
      const paused = playback === "paused"
      const looks = Object.fromEntries(Object.entries(own?.orders ?? {}).map(([id, { look }]) => [id, look ?? undefined]))
      const plain = { ...brain.view(now, wear, light, kind), coat }
      const bare = own ? live(plain, own.things, looks, own.orders, now) : plain
      const view = parcel ? parcel.view(bare, now) : bare
      if (view.state === "flow") onTrick?.("burn")
      if (view.act?.kind === "pet") onTrick?.("pet")
      const drawn = still ? { view: calm({ ...view, film: { paused, bite: null } }), moving: false } : motion(cinema(offline.view(view, now), paused, now), now)
      paint(drawn.view)
      clearTimeout(next)
      const wait = nextDraw(drawn.moving, brain.due(now), now)
      if (wait !== null) next = window.setTimeout(draw, wait)
    }
    input.current = (e) => {
      brain.input(e, performance.now())
      parcel?.input(e, performance.now())
      const { kind, onTrick } = props.current
      if (e.kind === "key-down" && brain.view(performance.now(), [], false, kind).press !== null) onTrick?.("type")
      if (e.kind === "buttons" && e.held & 3) onTrick?.("ear")
      draw()
    }
    redraw.current = draw
    listenPage((e) => input.current(e), gone.signal)
    const follow = (e: MouseEvent) => {
      const box = el.getBoundingClientRect()
      const scale = APP_WIDTH / box.width
      const now = performance.now()
      brain.pointer((e.clientX - box.left - box.width * 0.39) * scale, (e.clientY - box.top - box.height * 0.5) * scale, now)
      parcel?.pointer(((e.clientX - box.left) / box.width) * COLS, ((e.clientY - box.top) / box.height) * ROWS, now)
      props.current.onTrick?.("look")
      draw()
    }
    // While something is dragged there are no moves of the pointer.
    for (const type of ["pointermove", "dragover"] as const) addEventListener(type, follow, { signal: gone.signal, passive: true })
    const timer = setInterval(() => {
      if (brain.tick(performance.now(), props.current.playback === "playing", due.current)) due.current = null
      draw()
    }, 100)
    draw()
    return () => {
      gone.abort()
      clearInterval(timer)
      clearTimeout(next)
    }
  }, [parcel])

  useEffect(() => {
    props.current = { wear, kind, light, coat, playback, own, onTrick, still }
    redraw.current()
  }, [wear, kind, light, coat, playback, own, onTrick, still])

  useEffect(() => {
    if (clip) parcel?.clip(clip, performance.now())
    redraw.current()
  }, [parcel, clip])

  useEffect(() => {
    parcel?.over(over)
    redraw.current()
  }, [parcel, over])

  useEffect(() => {
    if (!paste) return
    parcel?.input({ kind: "key-down", code: "KeyV", repeat: false, meta: MAC, ctrl: !MAC, alt: false }, performance.now())
    redraw.current()
  }, [parcel, paste])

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
      aria-label={t.cat}
      onPointerDown={tap}
      onContextMenu={(e) => e.preventDefault()}
      className={cn("block touch-manipulation select-none [image-rendering:pixelated]", className)}
    />
  )
}
