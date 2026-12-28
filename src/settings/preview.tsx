import { useEffect, useRef } from "react"

import type { Accessory } from "../cat/cat-art"
import { paintPortrait, portraitSize, type Portrait } from "../cat/portrait"
import { ownFrames } from "./own-things"

/** The cat in this, or burning so. */
export function Preview({ wear = [], looks, own = ownFrames(wear, looks), light, coat, kind, whole, at, locked }: Portrait & { looks?: Partial<Record<string, string>> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const what = wear.join()
  const theirs = JSON.stringify(own)
  useEffect(() => paintPortrait(canvas.current!.getContext("2d")!, { wear: what.split(",").filter(Boolean) as Accessory[], own: JSON.parse(theirs), light, coat, kind, whole, at, locked }), [what, theirs, light, coat, kind, whole, at, locked])
  return <canvas ref={canvas} className={whole ? "preview whole" : "preview"} {...portraitSize(whole)} aria-hidden />
}
