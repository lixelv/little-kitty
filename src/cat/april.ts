import { COLS, ROWS, type Cells } from "./grid"

/* On the first of April the cat lives on the ceiling. Everything is drawn as always, and the finished picture is turned over. */

export const isAprilFools = (date: Date) => date.getMonth() === 3 && date.getDate() === 1

/** Where a cell is when the picture is turned over, and the other way round. */
export const flipped = (x: number, y: number): readonly [number, number] => [x, ROWS - 1 - y]

export const turned = (frame: Cells): Cells => frame.map((_, at) => {
  const [x, y] = flipped(at % COLS, Math.floor(at / COLS))
  return frame[y * COLS + x]
})
