import { afterEach, expect, test, vi } from "vitest"

import type { Accessory, CatView } from "./cat-art"
import { CatFire, frameOf } from "./cat-art"
import { COATS, type Coat } from "./coats"
import { EMOTIONS, EMOTION_TICKS, feeling, type EmotionId } from "./emotions"
import { COLS, DESK, ROWS, type Cells } from "./grid"
import { t } from "../texts"
import { HEADPHONES, THINGS, type Styled, type ThingId } from "./things"

const IDS = Object.keys(EMOTIONS) as EmotionId[]
const still: CatView = { state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light: false, fire: null }
const felt = (id: EmotionId, t: number, view: Partial<CatView> = {}) => frameOf(feeling({ ...still, ...view }, id, t))
const ticks = Array.from({ length: EMOTION_TICKS }, (_, t) => t)
const differs = (a: Cells, b: Cells) => a.filter((c, i) => c !== b[i]).length
const EVERYTHING: Accessory[] = ["airpod-left", "airpod-right", "mittens", ...Object.keys(HEADPHONES).map((style) => `headphones-${style}` as Styled), ...(Object.keys(THINGS) as ThingId[])]
const LOOKS: Partial<CatView>[] = [{}, { light: true }, ...(Object.keys(COATS) as Coat[]).map((coat) => ({ coat }))]

afterEach(() => vi.restoreAllMocks())

test("they fill the rows of five in the palette, each with a name of its own", () => {
  expect(IDS.length % 5).toBe(0)
  expect(new Set(IDS.map((id) => t.emotions[id])).size).toBe(IDS.length)
})

test("each is seen on every cat, and none looks like another", () => {
  for (const look of LOOKS) {
    // Late in the round, when everything has come.
    const all = IDS.map((id) => felt(id, 14, look))
    all.forEach((one, i) => {
      expect(differs(one, frameOf({ ...still, ...look })), `${IDS[i]} ${look.coat}`).toBeGreaterThan(5)
      for (let j = 0; j < i; j++) expect(differs(one, all[j]), `${IDS[i]} and ${IDS[j]}`).toBeGreaterThan(5)
    })
  }
})

test("nothing that flies around it is cut off by the edge", () => {
  for (const id of IDS) for (const t of ticks) for (const { art, x, y } of EMOTIONS[id].at(t).over ?? []) {
    art.forEach((line, r) => [...line].forEach((c, i) => {
      if (c === ".") return
      expect(x + i >= 0 && x + i < COLS && y + r >= 0 && y + r < ROWS, `${id} at ${t}: ${x + i},${y + r}`).toBe(true)
    }))
  }
})

test("whatever it wears stays on it", () => {
  for (const id of IDS) for (const what of EVERYTHING) for (const light of [false, true]) {
    const seen = ticks.map((t) => differs(felt(id, t, { light, wear: [what] }), felt(id, t, { light })))
    // A bud is three cells, and an ear may lie over one. The dark glasses pass over it on their way, no longer.
    const hidden = seen.filter((cells) => cells < (what.startsWith("airpod") ? 2 : 5))
    // The paw that scratches the right ear lies over the bud in it every other time.
    const scratched = id === "what" && what === "airpod-right"
    expect(hidden.length, `${what}, ${id}`).toBeLessThanOrEqual(id === "cool" ? 5 : scratched ? 12 : 0)
  }
})

test("a paw off the keyboard has an outline below it too", () => {
  // Bare on the black cat, then in a mitten: both outlines are black there.
  for (const wear of [[], ["mittens"]] as Accessory[][]) for (const id of IDS) for (const t of ticks) {
    const { paws, air = 0, over = [] } = EMOTIONS[id].at(t)
    // Confetti may fly before it.
    const flies = (x: number, y: number) => over.some((part) => (part.art[y - part.y]?.[x - part.x] ?? ".") !== ".")
    for (const [x, y] of paws ?? []) {
      const below = y - air + 1
      if (below >= DESK) continue
      const cells = felt(id, t, { wear })
      for (const at of [x, x + 1]) if (!flies(at, below)) expect(cells[below * COLS + at], `${id} at ${t}: ${at}`).toBe("#000000")
    }
  }
})

test("wide open eyes are those of this cat, and of the fire it is in", () => {
  // Around the pupils, and a pair of its usual eyes.
  const rings = [5, 9].map((x) => [0, 1, 2].flatMap((r) => [0, 1, 2].filter((i) => r !== 1 || i !== 1).map((i) => (14 + r) * COLS + x + i)))
  const usual = [[6, 15], [10, 15]].map(([x, y]) => y * COLS + x)
  // No shine runs over the ice by chance.
  vi.spyOn(Math, "random").mockReturnValue(0.5)
  // Neither in the air nor shaken.
  for (const [id, calm] of [["wow", 5], ["mind", 4]] as const) for (const look of LOOKS) {
    const [wide, plain] = [felt(id, calm, look), frameOf({ ...still, ...look })]
    rings.forEach((ring, i) => expect(new Set(ring.map((at) => wide[at])), `${id} ${look.coat}`).toEqual(new Set([plain[usual[i]]])))
    for (const kind of ["red", "blue", "snow", "ice", "storm", "matrix", "fireworks", "disco"] as const) {
      // The colours that some cells have while it burns.
      const burning = (cells: number[], draw: (view: Partial<CatView>) => Cells) => {
        const fire = new CatFire()
        return new Set(ticks.concat(ticks, ticks).flatMap((_, tick) => {
          const frame = draw({ ...look, state: "flow", kind, fire, tick })
          return tick < 30 ? [] : cells.map((at) => frame[at])
        }))
      }
      // Under the pupil it is as beside it.
      if (kind === "matrix") {
        const fire = new CatFire()
        let frame: Cells = []
        for (let tick = 0; tick < 50; tick++) frame = felt(id, calm, { ...look, state: "flow", kind, fire, tick })
        for (const ring of rings) expect(new Set(ring.slice(5).map((at) => frame[at])).size, `${id} ${look.coat}`).toBe(1)
      }
      rings.forEach((ring, i) => {
        const eye = burning([usual[i], usual[i] + COLS], (view) => frameOf({ ...still, ...view }))
        for (const color of burning(ring, (view) => felt(id, calm, view))) expect(eye.has(color), `${kind} ${id} ${look.coat}: ${color}`).toBe(true)
      })
    }
  }
})

test("it goes round and round", () => {
  for (const id of IDS) for (const t of ticks) expect(felt(id, t + EMOTION_TICKS), id).toEqual(felt(id, t))
})

test("the cloud of a blown mind is low, and a hat rides on it", () => {
  const top = (cells: Cells) => Math.floor(cells.findIndex((c) => c !== null) / COLS)
  for (const t of ticks) expect(top(felt("mind", t)), `at ${t}`).toBeGreaterThanOrEqual(5)
  const [before, after] = [0, 16].map((t) => top(felt("mind", t, { wear: ["santa-hat"] })))
  expect(after).toBeLessThan(before)
  expect(after).toBeGreaterThanOrEqual(0)
  // Not even the tallest one is thrown out of the picture.
  for (const what of Object.keys(THINGS) as ThingId[]) {
    const colors = (t: number) => felt("mind", t, { wear: [what] }).filter((c, i) => c !== felt("mind", t)[i]).length
    expect(colors(16), what).toBeGreaterThan(5)
  }
})

test("asleep, carried or petted, it sits awake for it", () => {
  const plain = felt("joy", 3)
  expect(felt("joy", 3, { state: "rest" })).toEqual(plain)
  expect(felt("joy", 3, { act: { kind: "carry", t: 9, swing: 2 } })).toEqual(plain)
  expect(felt("joy", 3, { act: { kind: "pet", t: 9, touch: true }, heart: 4, press: 0.5 })).toEqual(plain)
})

test("it burns on with a face", () => {
  for (const kind of ["red", "blue", "snow", "ice"] as const) for (const id of IDS) {
    const fire = new CatFire()
    let frame: Cells = []
    for (let tick = 0; tick < 50; tick++) frame = felt(id, 14, { state: "flow", kind, fire, tick })
    expect(differs(frame, felt(id, 14)), `${kind} ${id}`).toBeGreaterThan(40)
  }
})

test("with something on the neck the whole face moves up, not only the nose and the mouth", () => {
  const eyesOf = (id: EmotionId, t: number, view: Partial<CatView>) => {
    const { at } = EMOTIONS[id]
    const spy = vi.spyOn(EMOTIONS[id], "at")
    const [bare, seen] = [[], at(t).eyes].map((eyes) => {
      spy.mockImplementation((t) => ({ ...at(t), eyes, over: [] }))
      return felt(id, t, view)
    })
    spy.mockRestore()
    return seen.flatMap((color, cell) => (color === bare[cell] ? [] : [cell]))
  }
  for (const id of IDS) for (const t of ticks) for (const look of LOOKS.slice(0, 2)) {
    const usual = eyesOf(id, t, look)
    expect(usual.length, id).toBeGreaterThan(1)
    expect(eyesOf(id, t, { ...look, wear: ["scarf"] }), `${id} at ${t}`).toEqual(usual.map((cell) => cell - COLS))
  }
})
