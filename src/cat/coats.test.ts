import { expect, test } from "vitest"

import { frameOf, type Accessory, type CatFire, type CatView, type Eyes } from "./cat-art"
import { COATS, type Coat } from "./coats"
import { EMOTIONS, EMOTION_TICKS, feeling, type EmotionId } from "./emotions"
import type { Cells } from "./grid"

const still: CatView = { state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light: false, fire: null }
const CATS: Record<string, Pick<CatView, "light" | "coat">> = {
  black: { light: false },
  white: { light: true },
  ...Object.fromEntries((Object.keys(COATS) as Coat[]).flatMap((coat) => [[coat, { coat, light: true }], [`${coat}, dark theme`, { coat, light: false }]])),
}

const POSES: Record<string, CatView> = {}
const pose = (name: string, view: Partial<CatView>) => (POSES[name] = { ...still, ...view })
for (const x of [-1, 0, 1] as const) for (const y of [-1, 0, 1] as const) pose(`looks ${x} ${y}`, { look: [x, y] })
for (const eyes of ["open", "half", "blink", "shut", "happy", "squint", "yawn"] as Eyes[]) pose(eyes, { eyes })
for (const low of [1, 2]) pose(`low ${low}`, { low })
for (const ears of [[true, false], [false, true], [true, true]] as [boolean, boolean][]) pose(`ears ${ears}`, { ears })
for (let since = 0; since < 60; since++) pose(`falls asleep ${since}`, { state: "rest", since })
for (const state of ["warm", "flow"] as const) pose(state, { state })
for (const what of ["scarf", "popcorn", "headphones-mono", "santa-hat"] as Accessory[]) pose(what, { wear: [what] })
for (let t = 0; t < 20; t += 0.5) {
  pose(`petted ${t}`, { act: { kind: "pet", t, touch: true } })
  pose(`yawns ${t}`, { act: { kind: "yawn", t } })
  pose(`startled ${t}`, { act: { kind: "startle", t } })
  pose(`carried ${t}`, { act: { kind: "carry", t, swing: 1 } })
  pose(`lands ${t}`, { act: { kind: "land", t } })
}
for (const id of Object.keys(EMOTIONS) as EmotionId[]) for (let t = 0; t < EMOTION_TICKS; t++) POSES[`${id} ${t}`] = feeling(still, id, t)

/** What is drawn in each cell, and its colour in the end. The effect that burns is given both. */
function drawn(view: CatView) {
  let raw: Cells = []
  const colors = frameOf({ ...view, fire: { over: (seen: { raw: Cells; colors: Cells }) => ((raw = seen.raw), seen.colors) } as unknown as CatFire })
  return { raw, colors }
}
const eyesIn = (raw: Cells) => raw.flatMap((c, at) => (c === "2" || c === "4" ? [at] : []))

test("every cat has its eyes, and all the rest, in the same cells", () => {
  for (const [name, view] of Object.entries(POSES)) {
    const black = drawn({ ...view, ...CATS.black })
    for (const [cat, look] of Object.entries(CATS)) {
      const { raw, colors } = drawn({ ...view, ...look })
      expect(eyesIn(raw), `eyes: ${cat}, ${name}`).toEqual(eyesIn(black.raw))
      expect(raw, `${cat}, ${name}`).toEqual(black.raw)
      // Fire has eyes of its own colours.
      if (look.coat && view.state !== "warm" && view.state !== "flow") for (const at of eyesIn(raw)) expect(colors[at], `${cat}, ${name}`).toBe(COATS[look.coat].eye)
    }
  }
  expect(eyesIn(drawn(POSES["looks 0 0"]).raw)).toHaveLength(4)
})
