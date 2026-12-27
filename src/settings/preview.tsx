import { useEffect, useRef } from "react"

import type { Accessory } from "../cat/cat-art"
import { paintPortrait, portraitSize, type Portrait } from "../cat/portrait"

/** The cat in this, or burning so. */
export function Preview({ wear = [], light, coat, kind, whole, low, locked }: Portrait) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const what = wear.join()
  useEffect(() => paintPortrait(canvas.current!.getContext("2d")!, { wear: what.split(",").filter(Boolean) as Accessory[], light, coat, kind, whole, low, locked }), [what, light, coat, kind, whole, low, locked])
  return <canvas ref={canvas} className={whole ? "preview whole" : "preview"} {...portraitSize(whole)} aria-hidden />
}
