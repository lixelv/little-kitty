import { expect, test } from "vitest"

import { flipped, isAprilFools, turned } from "./april"
import { frameOf, type CatView } from "./cat-art"
import { COLS, ROWS } from "./grid"

test("one day a year", () => {
  expect(["2027-03-31T23:59", "2027-04-01T00:00", "2027-04-01T23:59", "2027-04-02T00:00"].map((date) => isAprilFools(new Date(date)))).toEqual([false, true, true, false])
})

test("twice turned is as it was, and the pointer finds a cell where it is drawn", () => {
  const view: CatView = { state: "idle", tick: 5, since: 100, look: [0, 0], press: 0.3, ears: [false, false], wear: ["bow"], light: false, fire: null }
  const frame = frameOf(view)
  expect(turned(turned(frame))).toEqual(frame)
  const over = turned(frame)
  expect(over).not.toEqual(frame)
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const [a, b] = flipped(x, y)
    expect(over[b * COLS + a]).toBe(frame[y * COLS + x])
    expect(flipped(a, b)).toEqual([x, y])
  }
})
