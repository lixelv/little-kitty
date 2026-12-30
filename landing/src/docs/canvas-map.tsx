import { COLS, cornerOf, createPainter, ROWS } from "@app/cat/cat-art"
import type { Hook } from "@app/cat/own"
import { useEffect, useRef, useState, type PointerEvent } from "react"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useLight } from "@/lib/theme"
import { docs } from "@/texts/docs"

const HOOKS: readonly Hook[] = ["head", "face", "ear-left", "ear-right", "neck", "paw-left", "paw-right", "side"]

const LINES = [...Array.from({ length: COLS + 1 }, (_, x) => `M${x} 0V${ROWS}`), ...Array.from({ length: ROWS + 1 }, (_, y) => `M0 ${y}H${COLS}`)].join("")

/** The cat cell by cell: which `x` and `y` a cell has, counted from what a piece holds on to. */
export function CanvasMap() {
  const t = docs().canvas
  const light = useLight()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [hook, setHook] = useState<Hook>("head")
  const [cell, setCell] = useState<readonly [number, number] | null>(null)
  useEffect(() => {
    createPainter(canvas.current!.getContext("2d")!)({ state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light, fire: null })
  }, [light])
  const [left, top] = cornerOf(hook)
  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const at = (share: number, count: number) => Math.max(0, Math.min(count - 1, Math.floor(share * count)))
    setCell([at((e.clientX - box.left) / box.width, COLS), at((e.clientY - box.top) / box.height, ROWS)])
  }
  return (
    <div className="grid gap-4">
      <div>
        <p className="mb-2 text-sm text-muted-foreground">{t.from}</p>
        <ToggleGroup type="single" variant="outline" size="sm" spacing={1} aria-label={t.from} value={hook} onValueChange={(next) => next && setHook(next as Hook)} className="flex-wrap">
          {HOOKS.map((id) => (
            <ToggleGroupItem key={id} value={id} className="font-mono">
              {id}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div onPointerMove={point} onPointerDown={point} className="relative w-full max-w-[352px] cursor-crosshair border bg-neutral-300 dark:bg-neutral-700">
        <canvas ref={canvas} width={COLS} height={ROWS} role="img" aria-label={t.label} className="block w-full [image-rendering:pixelated]" />
        <svg viewBox={`0 0 ${COLS} ${ROWS}`} aria-hidden className="pointer-events-none absolute inset-0 size-full">
          <path d={LINES} fill="none" stroke="currentColor" strokeWidth={0.04} className="text-foreground/25" />
          <rect x={left} y={top} width={1} height={1} className="fill-ring" />
          {cell && <rect x={cell[0]} y={cell[1]} width={1} height={1} fill="none" strokeWidth={0.2} className="stroke-destructive" />}
        </svg>
      </div>
      <p className="font-mono text-sm">{cell ? t.at(cell[0], cell[1], cell[0] - left, cell[1] - top) : <span className="font-sans text-muted-foreground">{t.point}</span>}</p>
    </div>
  )
}
