import { expect, test } from "vitest"

import { frameOf, type CatView } from "./cat-art"
import { DESKS, type DeskKind } from "./desks"
import { COLS, DESK } from "./grid"

const KINDS = Object.keys(DESKS) as DeskKind[]
const still: CatView = { state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light: false, fire: null }

test("another keyboard has the same cells, and nothing else is changed", () => {
  const looks = new Set<string>()
  for (const light of [false, true]) for (const coat of [null, "ginger"] as const) for (const press of [null, 0, 0.5, "space", "ctrl"] as const) {
    const plain = frameOf({ ...still, light, coat, press })
    for (const kind of KINDS) {
      const frame = frameOf({ ...still, light, coat, press, wear: [`desk-${kind}`] })
      expect(frame.map(Boolean)).toEqual(plain.map(Boolean))
      const changed = frame.flatMap((c, i) => (c !== plain[i] ? [i] : []))
      expect(changed.length).toBeGreaterThan(35)
      expect(changed.every((i) => i >= DESK * COLS && i % COLS <= 16)).toBe(true)
      if (!press) looks.add(`${light} ${frame.slice(DESK * COLS)}`)
    }
  }
  expect(looks.size).toBeGreaterThanOrEqual(2 * KINDS.length)
})

test("a key that is down is not like the others", () => {
  for (const light of [false, true]) for (const kind of KINDS) {
    const [up, down] = [null, 0.98].map((press) => frameOf({ ...still, light, press, wear: [`desk-${kind}`] }))
    const row = (frame: typeof up) => frame.slice((DESK + 1) * COLS + 1, (DESK + 1) * COLS + 16)
    const pressed = row(down).filter((c, i) => c !== row(up)[i])
    expect(pressed, kind).toHaveLength(1)
    expect(row(up)).not.toContain(pressed[0])
  }
})

test("it is laid down from the left as it comes, and never leaves a hole", () => {
  const plain = frameOf(still)
  const seen = Array.from({ length: 25 }, (_, up) => frameOf({ ...still, wear: ["desk-retro"], lift: { "desk-retro": up } }))
  for (const frame of seen) expect(frame.map(Boolean)).toEqual(plain.map(Boolean))
  const share = seen.map((frame) => frame.filter((c, i) => c !== plain[i]).length)
  expect(share).toEqual([...share].sort((a, b) => b - a))
  expect(new Set(share).size).toBeGreaterThan(5)
})
