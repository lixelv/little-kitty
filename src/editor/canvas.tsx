import { useEffect, useRef, useState, type PointerEvent } from "react"

import { cornerOf, EYE_CELLS, frameOf, LIES, LOWER_LYING } from "../cat/cat-art"
import { COLS, DESK, ROWS } from "../cat/grid"
import { stillOf, type OwnThing } from "../cat/own"
import { t } from "../texts"
import { colorsAt, hasDesk, letterAt, LYING, piecesOf, type Cell, type FrameNo, type Place } from "./model"

interface Props {
  thing: OwnThing
  place: Place
  /** The look whose colours it has. */
  look: number
  piece: number
  frame: FrameNo
  light: boolean
  /** Points in a cell. */
  size: number
  /** A stroke goes through these cells; `began` with its first ones, `wipes` with the other button. */
  onStroke: (cells: Cell[], began: boolean, wipes: boolean) => void
}

const ARROWS: Record<string, Cell> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

/** All cells from one to another. */
function line([x0, y0]: Cell, [x1, y1]: Cell): Cell[] {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
  return Array.from({ length: steps + 1 }, (_, i) => [Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps)] as const)
}

/** The picture in big cells, with a pale cat under it. */
export function Canvas({ thing, place, look, piece, frame, light, size, onStroke }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  /** Where the pointer or the keys are. */
  const [at, setAt] = useState<Cell | null>(null)
  const stroke = useRef<{ last: Cell; wipes: boolean } | null>(null)
  const pieces = piecesOf(thing, place)
  const lower = frame === LYING ? LOWER_LYING : 0
  const colors = colorsAt(thing, look)
  const side = light ? 1 : 0

  useEffect(() => {
    const sharp = Math.max(1, Math.ceil(devicePixelRatio))
    const element = canvas.current!
    element.width = COLS * size * sharp
    element.height = ROWS * size * sharp
    const ctx = element.getContext("2d")!
    ctx.scale(size * sharp, size * sharp)
    const cell = (x: number, y: number, color: string) => {
      ctx.fillStyle = color
      ctx.fillRect(x, y, 1, 1)
    }
    ctx.globalAlpha = 0.3
    const cat = { state: lower ? ("rest" as const) : ("idle" as const), tick: 38, since: LIES, look: [0, 0] as const, press: null, ears: [false, false] as const, wear: [], light, fire: null, ...(hasDesk(thing) && { wear: ["my-new" as const], own: { "my-new": { ...stillOf(thing, thing.looks[look].id), pieces: [] } } }) }
    frameOf(cat).forEach((color, i) => color && cell(i % COLS, Math.floor(i / COLS), color))
    pieces.forEach((other, i) => {
      // The one that is worked on lies over all the others.
      const index = i < pieces.length - 1 ? (i < piece ? i : i + 1) : piece
      const { on } = pieces[index] ?? other
      ctx.globalAlpha = index === piece ? 1 : 0.55
      const [left, top] = cornerOf(on)
      const { x, y, frames, lying } = pieces[index]
      const art = (lower && lying) || frames[Math.max(0, frame) % frames.length]
      art.forEach((row, r) => [...row].forEach((c, i) => c !== "." && cell(left + x + i, top + y + r + lower, colors[c]?.[side] ?? "#ff00ff")))
    })
    ctx.globalAlpha = 1
    // What will not be seen: around the eyes, and on the keyboard, but for the paws and what stands beside it.
    const on = pieces[piece]?.on ?? "head"
    // What is for the face may lie over the eyes.
    const hidden = new Set(on === "face" ? [] : EYE_CELLS.map((i) => i + lower * COLS))
    if (on === "head" || on === "face" || on === "neck" || on.startsWith("ear")) for (let i = (DESK + (lower ? 1 : 0)) * COLS; i < ROWS * COLS; i++) hidden.add(i)
    ctx.lineWidth = 0.1
    ctx.strokeStyle = light ? "#666666" : "#a1a1a1"
    for (const i of hidden) {
      const [x, y] = [i % COLS, Math.floor(i / COLS)]
      ctx.beginPath()
      ctx.moveTo(x + 0.15, y + 0.85)
      ctx.lineTo(x + 0.85, y + 0.15)
      ctx.stroke()
    }
    ctx.lineWidth = 0.04
    ctx.strokeStyle = light ? "rgb(0 0 0 / 0.16)" : "rgb(255 255 255 / 0.14)"
    ctx.beginPath()
    for (let x = 0; x <= COLS; x++) (ctx.moveTo(x, 0), ctx.lineTo(x, ROWS))
    for (let y = 0; y <= ROWS; y++) (ctx.moveTo(0, y), ctx.lineTo(COLS, y))
    ctx.stroke()
    if (at) {
      ctx.lineWidth = 0.16
      ctx.strokeStyle = light ? "#171717" : "#ffffff"
      ctx.strokeRect(at[0] + 0.08, at[1] + 0.08, 0.84, 0.84)
    }
  })

  const cellAt = (e: PointerEvent): Cell => {
    const box = canvas.current!.getBoundingClientRect()
    return [Math.floor(((e.clientX - box.left) / box.width) * COLS), Math.floor(((e.clientY - box.top) / box.height) * ROWS)]
  }
  const real = (cells: Cell[]) => cells.map(([x, y]) => [x, y - lower] as const)
  const letter = at && letterAt(thing, place, piece, frame, [at[0], at[1] - lower])

  return (
    <>
      <canvas
        ref={canvas}
        className={light ? "cells light" : "cells"}
        style={{ width: COLS * size, height: ROWS * size }}
        tabIndex={0}
        role="application"
        aria-label={t.editor.canvas}
        aria-describedby="cell"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.button !== 0 && e.button !== 2) return
          e.currentTarget.setPointerCapture(e.pointerId)
          const cell = cellAt(e)
          stroke.current = { last: cell, wipes: e.button === 2 || e.ctrlKey }
          setAt(cell)
          onStroke(real([cell]), true, stroke.current.wipes)
        }}
        onPointerMove={(e) => {
          const cell = cellAt(e)
          if (at?.[0] !== cell[0] || at?.[1] !== cell[1]) setAt(cell)
          const going = stroke.current
          if (!going || (going.last[0] === cell[0] && going.last[1] === cell[1])) return
          onStroke(real(line(going.last, cell)), false, going.wipes)
          going.last = cell
        }}
        onPointerUp={() => (stroke.current = null)}
        onPointerCancel={() => (stroke.current = null)}
        onPointerLeave={() => !stroke.current && setAt(null)}
        onBlur={() => setAt(null)}
        onKeyDown={(e) => {
          const step = ARROWS[e.key]
          if (step && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
            e.preventDefault()
            const [x, y] = at ?? [COLS / 2 - 1, 7]
            const next: Cell = at ? [Math.max(0, Math.min(COLS - 1, x + step[0])), Math.max(0, Math.min(ROWS - 1, y + step[1]))] : [x, y]
            return setAt(next)
          }
          if (e.key === " " || e.key === "Enter" || e.key === "Backspace" || e.key === "Delete") {
            e.preventDefault()
            if (at) onStroke(real([at]), true, e.key === "Backspace" || e.key === "Delete")
          }
        }}
      />
      <span id="cell" className="hidden" role="status">
        {at && t.editor.at(at[0] + 1, at[1] + 1, letter ? colors[letter]?.[side] : undefined)}
      </span>
    </>
  )
}
