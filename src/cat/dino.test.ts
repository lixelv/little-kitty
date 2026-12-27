import { expect, test } from "vitest"

import { createBrain } from "./brain"
import { frameOf, type Accessory } from "./cat-art"
import { createDino } from "./dino"

const key = (repeat = false) => ({ kind: "key-down" as const, code: "KeyA", repeat, meta: false, ctrl: false, alt: false })

function play(until: number, each: (dino: ReturnType<typeof createDino>, t: number, brain: ReturnType<typeof createBrain>) => void, wear: Accessory[] = [], rest = 60_000) {
  const [brain, dino] = [createBrain(0, () => rest), createDino()]
  const frames = new Map<number, ReturnType<typeof dino.view>>()
  for (let t = 0; t <= until; t += 20) {
    each(dino, t, brain)
    if (t % 100 === 0) brain.tick(t)
    frames.set(t, dino.view(brain.view(t, wear, false), t))
  }
  return { frames, at: (t: number) => frames.get(t)! }
}

test("a blink of the network is nothing", () => {
  const { frames } = play(20_000, (dino, t) => dino.see({ online: t % 4000 >= 1000 }, t))
  expect([...frames.values()].every((view) => !view.dino)).toBe(true)
})

test("with no network for five seconds it dresses up, and undresses when that is back", () => {
  const { at } = play(20_000, (dino, t) => dino.see({ online: t < 1000 || t > 10_000 }, t), ["bow", "scarf", "headphones-mono"])
  expect(at(5980).dino).toBeUndefined()
  expect(at(5980).wear).toEqual(["bow", "scarf", "headphones-mono"])
  expect(at(7000)).toMatchObject({ dino: { on: 1, cacti: [] }, wear: ["scarf"] })
  expect(at(12_900).dino!.on).toBe(1)
  expect(at(14_000).dino).toBeUndefined()
  expect(at(14_000).wear).toContain("bow")
})

test("a key is a jump over a cactus, and a second one does not cut it", () => {
  const { frames, at } = play(9000, (dino, t) => {
    dino.see({ online: false }, t)
    if (t === 6000 || t === 6100) dino.input(key(), t)
    if (t === 6140) dino.input(key(true), t)
  })
  const flight = [...frames].filter(([, { dino }]) => dino?.air).map(([t]) => t)
  expect(flight.at(-1)! - flight[0]).toBeGreaterThanOrEqual(300)
  expect(flight.at(-1)!).toBeLessThan(6600)
  // It is over whatever comes under it.
  for (const [t, { dino }] of frames) for (const { x } of dino?.cacti ?? []) if (x > 2 && x < 11) expect(dino!.air, `${t}`).toBeGreaterThanOrEqual(3)
  expect(at(8000).dino).toMatchObject({ air: 0, cacti: [] })
  expect(at(8000).parcel?.moving ?? false).toBe(false)
})

test("pressed as it lands, a key is the next jump", () => {
  const { frames } = play(8000, (dino, t) => {
    dino.see({ online: false }, t)
    if (t === 6000 || t === 6400) dino.input(key(), t)
  })
  expect([...frames].filter(([, { dino }]) => dino?.air).at(-1)![0]).toBeGreaterThan(6850)
})

test("asleep it lies in the costume and nothing runs", () => {
  const { at } = play(20_000, (dino, t) => dino.see({ online: false }, t), [], 7000)
  expect(at(20_000)).toMatchObject({ state: "rest", dino: { on: 1, air: 0 } })
  expect(at(20_000).parcel?.moving ?? false).toBe(false)
})

test("its eyes look out of the hood", () => {
  const { at } = play(7000, (dino, t) => dino.see({ online: false }, t))
  const view = { ...at(7000), eyes: "open" as const }
  const yellow = (cells: readonly (string | null)[]) => cells.flatMap((c, i) => (c === "#f5d90a" ? [i] : []))
  expect(yellow(frameOf(view))).toEqual(yellow(frameOf({ ...view, dino: null })))
})
