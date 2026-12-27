import { expect, test } from "vitest"

import { createBrain } from "./brain"
import { frameOf, type Accessory, type CatView } from "./cat-art"
import { COLS, ROWS } from "./grid"
import { createOffline } from "./offline"

function play(until: number, online: (t: number) => boolean, { wear = [] as Accessory[], rest = 600_000, more = (_: number): Partial<CatView> => ({}) } = {}) {
  const [brain, offline] = [createBrain(0, () => rest), createOffline()]
  const frames = new Map<number, CatView>()
  for (let t = 0; t <= until; t += 20) {
    offline.see({ online: online(t) }, t)
    if (t % 100 === 0) brain.tick(t)
    frames.set(t, offline.view({ ...brain.view(t, wear, false), ...more(t) }, t))
  }
  return { frames, at: (t: number) => frames.get(t)! }
}
const colors = (view: CatView) => new Set(frameOf(view))
/** What the sign adds to the picture. */
const sign = (view: CatView) => {
  const bare = frameOf({ ...view, offline: null })
  return frameOf(view).flatMap((c, at) => (c === bare[at] ? [] : [{ x: at % COLS, y: Math.floor(at / COLS), c, over: bare[at] }]))
}

test("a blink of the network is nothing", () => {
  const { frames } = play(20_000, (t) => t % 4000 < 1000)
  expect([...frames.values()].every((view) => !view.offline && !view.parcel?.moving)).toBe(true)
})

test("the sign comes lit, goes out from the largest arc to the dot, falls askew, and is green when the network is back", () => {
  const { at } = play(20_000, (t) => t < 1000 || t > 12_000)
  expect(at(5980).offline).toBeUndefined()
  expect(at(6700).offline).toMatchObject({ lit: ["on", "on", "on", "on"], tilt: 0 })
  expect(at(6940).offline!.lit).toEqual(["on", "on", "on", "off"])
  expect(at(7540).offline!.lit).toEqual(["on", "off", "off", "off"])
  expect(at(9000).offline!.lit.slice(1)).toEqual(["off", "off", "off"])
  expect(at(9000).offline!.lit[0]).toMatch(/dead|dim/)
  expect(at(9000).offline!.tilt).toBeGreaterThan(0.2)
  expect(at(14_980).offline!.tilt).toBeGreaterThan(0.2)
  expect(at(16_000).offline).toMatchObject({ lit: ["back", "back", "back", "back"], tilt: 0 })
  expect(at(17_000).offline).toBeUndefined()
})

test("it lies behind the cat and covers nothing of it, sitting, asleep and in the air", () => {
  const { frames } = play(20_000, (t) => t > 15_000, { rest: 9000 })
  let most = 0
  for (const view of frames.values()) {
    const cells = sign(view)
    most = Math.max(most, cells.length)
    expect(cells.filter(({ over }) => over !== null)).toEqual([])
  }
  expect(most).toBeGreaterThan(30)
})

test("a hat makes room for it, whatever else is worn stays", () => {
  const wear: Accessory[] = ["santa-hat", "scarf", "airpod-left", "mask", "desk-retro"]
  const { at } = play(20_000, (t) => t < 1000 || t > 12_000, { wear })
  expect(at(5980).wear).toEqual(wear)
  expect(at(9000).wear).toEqual(wear.slice(1))
  expect(at(17_000).wear).toEqual(wear)
})

test("while a key is down it tries to light up", () => {
  const { at } = play(12_000, () => false, { more: (t) => (t >= 9000 && t < 9100 ? { press: 0.5 } : {}) })
  expect(at(9040).offline!.lit[1]).toBe("on")
  expect(at(9140).offline!.lit[1]).toBe("off")
  expect(at(9040).press).toBe(0.5)
})

test("asleep nothing about it moves, and awake it asks for no extra frames", () => {
  const { frames } = play(40_000, () => false, { rest: 9000 })
  const late = [...frames].filter(([t]) => t > 30_000).map(([, view]) => view)
  expect(late.every(({ state }) => state === "rest")).toBe(true)
  expect(new Set(late.map(({ offline }) => JSON.stringify(offline))).size).toBe(1)
  const awake = play(20_000, () => false).frames
  expect([...awake].filter(([t]) => t > 9000).some(([, { parcel }]) => parcel?.moving)).toBe(false)
})

test("a box takes its place", () => {
  const { at } = play(12_000, () => false, { more: (t) => (t > 9000 ? { gift: { id: "bow", rarity: "common", t: 5 } as unknown as CatView["gift"] } : {}) })
  expect(at(8900).offline).toBeTruthy()
  expect(at(9100).offline).toBeUndefined()
})

test("it is inside the picture on every frame, and in flames as well", () => {
  const { frames } = play(20_000, (t) => t > 15_000)
  for (const view of frames.values()) expect(frameOf(view).length).toBe(COLS * ROWS)
  expect(colors({ ...frames.get(9000)!, light: true }).size).toBeGreaterThan(5)
})
