import { expect, test } from "vitest"

import { createBrain } from "./brain"
import { frameOf, type Accessory, type CatView } from "./cat-art"
import { COLS } from "./grid"
import { atMidnight, FIREWORKS_MS, midnightAt } from "./midnight"

const at = (time: string) => midnightAt(new Date(time))

test("ten seconds are counted, then there are fireworks, once a year", () => {
  expect(at("2026-12-31T23:59:49")).toBeNull()
  expect(at("2026-12-31T23:59:50")).toEqual({ kind: "count", digit: 10 })
  expect(at("2026-12-31T23:59:59.900")).toEqual({ kind: "count", digit: 1 })
  expect(at("2027-01-01T00:00:00")).toEqual({ kind: "fireworks", t: 0 })
  expect(at("2027-01-01T00:00:19")).toEqual({ kind: "fireworks", t: 19_000 })
  expect(at("2027-01-01T00:00:20")).toBeNull()
  expect(at("2026-12-30T23:59:55")).toBeNull()
  expect(at("2027-01-01T01:00:05")).toBeNull()
})

const still: CatView = { state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light: false, fire: null }

test("the digits are above the eyes, the fireworks only in the air, and nothing is left of them", () => {
  for (const light of [false, true]) for (const wear of [[], ["santa-hat"], ["kitten"], ["headphones-mono", "scarf"]] as Accessory[][]) {
    const view = { ...still, light, wear }
    const bare = frameOf(view)
    const changed = (midnight: CatView["midnight"]) => frameOf({ ...view, midnight }).flatMap((c, i) => (c !== bare[i] ? [i] : []))
    for (let digit = 1; digit <= 10; digit++) {
      const cells = changed({ kind: "count", digit })
      expect(cells.length).toBeGreaterThan(6)
      expect(Math.max(...cells)).toBeLessThan(13 * COLS)
    }
    let most = 0
    for (let t = 0; t < FIREWORKS_MS; t += 100) {
      const cells = changed({ kind: "fireworks", t })
      most = Math.max(most, cells.length)
      expect(cells.every((i) => bare[i] === null)).toBe(true)
    }
    expect(most).toBeGreaterThan(25)
    expect(changed({ kind: "fireworks", t: FIREWORKS_MS - 1 })).toEqual([])
  }
})

test("it wakes for that, looks up and leaps at twelve", () => {
  const brain = createBrain(0, () => 5000)
  let t = 0
  for (; t < 30_000; t += 100) brain.tick(t)
  expect(brain.view(t, [], false).state).toBe("rest")
  for (const end = t + 4000; t < end; t += 100) brain.tick(t, true)
  const view = brain.view(t, [], false)
  expect(view.state).toBe("idle")
  expect(atMidnight(view, { kind: "count", digit: 3 })).toMatchObject({ look: [0, -1], act: null })
  expect(atMidnight(view, { kind: "fireworks", t: 100 }).act?.kind).toBe("startle")
  expect(atMidnight(view, { kind: "fireworks", t: 900 }).act).toBeNull()
  // Not under a box, nor from the hand.
  const carried: CatView = { ...still, act: { kind: "carry", t: 3, swing: 0 } }
  expect(atMidnight(carried, { kind: "fireworks", t: 100 }).act).toBe(carried.act)
  expect(atMidnight(view, null)).toBe(view)
})
