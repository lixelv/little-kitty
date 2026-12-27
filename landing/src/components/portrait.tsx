import type { Accessory } from "@app/cat/cat-art"
import { paintPortrait, portraitSize, type Portrait as Props } from "@app/cat/portrait"
import { useEffect, useRef } from "react"

import { cn } from "cn"

/** A still picture of the cat in this, or burning so, as in the app's settings. */
export function Portrait({ wear = [], light, coat, kind, whole, low }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const what = wear.join()
  useEffect(() => paintPortrait(canvas.current!.getContext("2d")!, { wear: what.split(",").filter(Boolean) as Accessory[], light, coat, kind, whole, low }), [what, light, coat, kind, whole, low])
  return <canvas ref={canvas} {...portraitSize(whole)} aria-hidden className={cn("block rounded-[5px] [image-rendering:pixelated]", light ? "bg-neutral-300" : "bg-neutral-500 dark:bg-neutral-700", whole ? "h-[93px] w-[66px]" : "size-[51px]")} />
}
