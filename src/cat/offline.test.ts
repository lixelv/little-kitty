import { expect, test } from "vitest"

import { createBrain } from "./brain"
import { frameOf, type Accessory, type CatView } from "./cat-art"
import { COLS, ROWS } from "./grid"
import { createOffline } from "./offline"

/** As its trigger does it: when the network is back the sign is worn for a goodbye. */
const GOODBYE = 1200
/** `online` as the app tells it: a blink of the network is none. */
function play(until: number, online: (t: number) => boolean, { always = false, wear = [] as Accessory[], rest = 600_000, more = (_: number): Partial<CatView> => ({}) } = {}) {
  const [brain, offline] = [createBrain(0, () => rest), createOffline()]
  const sign = (t: number): Accessory[] => (online(t) ? (always || (t > 0 && !online(Math.max(0, t - GOODBYE))) ? ["wifi"] : []) : ["wifi-off"])
  const frames = new Map<number, CatView>()
  for (let t = 0; t <= until; t += 20) {
    if (t % 100 === 0) brain.tick(t)
    frames.set(t, offline.view({ ...brain.view(t, [...wear, ...sign(t)], false), ...more(t) }, t))
  }
  return { frames, at: (t: number) => frames.get(t)! }
}
const colors = (view: CatView) => new Set(frameOf(view))
/** What the sign adds to the picture. */
const sign = (view: CatView) => {
  const bare = frameOf({ ...view, offline: null })
  return frameOf(view).flatMap((c, at) => (c === bare[at] ? [] : [{ x: at % COLS, y: Math.floor(at / COLS), c, over: bare[at] }]))
}

test("the sign comes lit, goes out from the largest arc to the dot, falls askew, and is green when the network is back", () => {
  const { at } = play(20_000, (t) => t < 6000 || t > 15_000)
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

test("worn always it is blue, goes out with the network, and is blue again after the green", () => {
  const { frames, at } = play(20_000, (t) => t < 6000 || t > 12_000, { always: true })
  const blue = { lit: ["on", "on", "on", "on"], tilt: 0, up: 0 }
  expect(at(5000).offline).toMatchObject(blue)
  expect(at(9000).offline).toMatchObject({ lit: [expect.anything(), "off", "off", "off"], up: 0 })
  expect(at(13_000).offline!.lit).toEqual(["back", "back", "back", "back"])
  expect(at(15_000).offline).toMatchObject(blue)
  expect(at(15_000).parcel?.moving ?? false).toBe(false)
  expect([...frames.values()].every((view) => !view.wear.some((what) => what.startsWith("wifi")))).toBe(true)
})

test("nobody lights it green when it is only taken off", () => {
  const offline = createOffline()
  const bare = createBrain(0).view(0, [], false)
  const lit = Array.from({ length: 300 }, (_, i) => offline.view({ ...bare, wear: i < 200 ? ["wifi-off"] : [] }, i * 20).offline)
  expect(lit.some((view) => view?.lit.includes("back"))).toBe(false)
  expect(lit.at(-1)).toBeUndefined()
})

test("nothing jumps, whenever the network goes and comes", () => {
  const { frames } = play(20_000, (t) => Math.floor(t / 1300) % 2 === 0)
  let before = 12
  for (const { offline } of frames.values()) {
    const up = offline?.up ?? 12
    expect(Math.abs(up - before)).toBeLessThanOrEqual(1)
    before = up
  }
})

test("as one of its things it is drawn by itself, on stickers and in the settings", () => {
  const view = createBrain(0).view(0, ["wifi"], false)
  expect(colors(view)).toContain("#0070f3")
  expect(colors({ ...view, wear: ["wifi-off"] })).toContain("#da2f35")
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
  const { at } = play(20_000, (t) => t < 6000 || t > 15_000, { wear })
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
