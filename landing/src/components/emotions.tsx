import { EMOTION_TICKS, EMOTIONS, type EmotionId } from "@app/cat/emotions"
import { COLS, ROWS, type Cells } from "@app/cat/grid"
import { stickerFrames } from "@app/cat/sticker"
import { useEffect, useMemo, useRef, useState } from "react"

import { useMedia } from "@/lib/use-media"

const ALL = Object.keys(EMOTIONS) as EmotionId[]
/** What is shown while nobody points at it, as in the palette of the app. */
const STILL = 14
const TICK_MS = 100

function paint(ctx: CanvasRenderingContext2D, frame: Cells) {
  ctx.clearRect(0, 0, COLS, ROWS)
  frame.forEach((color, at) => {
    if (!color) return
    ctx.fillStyle = color
    ctx.fillRect(at % COLS, Math.floor(at / COLS), 1, 1)
  })
}

/** One of them: it is alive under the pointer, or after a tap. */
function Emotion({ id, light }: { id: EmotionId; light: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [alive, setAlive] = useState(false)
  const frames = useMemo(() => stickerFrames({ wear: [], light, coat: null, kind: null }, id), [id, light])
  useEffect(() => {
    const ctx = canvas.current!.getContext("2d")!
    paint(ctx, frames[EMOTIONS[id].still ?? STILL])
    if (!alive) return
    let t = 0
    const playing = setInterval(() => paint(ctx, frames[t++ % EMOTION_TICKS]), TICK_MS)
    return () => clearInterval(playing)
  }, [alive, frames, id])
  return (
    <button
      type="button"
      aria-pressed={alive}
      onPointerEnter={(e) => e.pointerType === "mouse" && setAlive(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setAlive(false)}
      onClick={(e) => (e.nativeEvent as PointerEvent).pointerType !== "mouse" && setAlive(!alive)}
      className="flex flex-col items-center gap-3 rounded-xl border p-4 transition-colors hover:border-foreground/40"
    >
      <canvas ref={canvas} width={COLS} height={ROWS} aria-hidden className="h-[124px] w-[88px] [image-rendering:pixelated]" />
      <span className="text-sm">{EMOTIONS[id].title}</span>
    </button>
  )
}

/** The palette of the app, all of it at once. */
export function Emotions() {
  const light = useMedia("(prefers-color-scheme: light)")
  return (
    <div className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-6">
      {ALL.map((id) => (
        <Emotion key={id} id={id} light={light} />
      ))}
    </div>
  )
}
