import { expect, test } from "vitest"

import { resist, settle, type Moving } from "./spring"

test("it comes to its place without going past it, and stays there", () => {
  let row: Moving = { at: 80, speed: 0 }
  let was = 80
  for (let i = 0; i < 60; i++) {
    row = settle(row, 1 / 60)
    expect(row.at).toBeGreaterThanOrEqual(0)
    expect(row.at).toBeLessThanOrEqual(was)
    was = row.at
  }
  expect(row).toEqual({ at: 0, speed: 0 })
})

test("it does not matter how often it is asked", () => {
  const often = Array.from({ length: 10 }).reduce<Moving>((row) => settle(row, 0.01), { at: 50, speed: -300 })
  const once = settle({ at: 50, speed: -300 }, 0.1)
  expect(often.at).toBeCloseTo(once.at)
  expect(often.speed).toBeCloseTo(once.speed)
})

test("thrown, it goes on the way it went before it comes back", () => {
  expect(settle({ at: 10, speed: 800 }, 0.01).at).toBeGreaterThan(10)
})

test("past the edge it goes ever less", () => {
  expect(resist(0)).toBe(0)
  expect(resist(20)).toBeLessThan(20)
  expect(resist(1000)).toBeLessThan(60)
  expect(resist(-20)).toBe(-resist(20))
})
