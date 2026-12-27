import { expect, test } from "vitest"

import { CatFire, type CatView } from "./cat-art"
import { EMOTION_TICKS } from "./emotions"
import { appearanceOf, stickerFrames, type Appearance } from "./sticker"

const view: CatView = { state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: ["crown"], light: true, coat: "ginger", fire: null, kind: "blue" }
const plain: Appearance = { wear: [], light: false, coat: null, kind: null }

test("the sticker takes the coat, the clothes and the fire", () => {
  expect(appearanceOf(view)).toEqual({ wear: ["crown"], light: true, coat: "ginger", kind: null })
  expect(appearanceOf({ ...view, state: "flow", fire: new CatFire() }).kind).toBe("blue")
  // What only smoulders or goes out is not a fire.
  expect(appearanceOf({ ...view, state: "warm", fire: new CatFire() }).kind).toBeNull()
  expect(appearanceOf({ ...view, state: "idle", fire: new CatFire() }).kind).toBeNull()
  // It goes to another window as text.
  expect(JSON.parse(JSON.stringify(appearanceOf(view)))).toEqual(appearanceOf(view))
})

test("a round of it, and all of it burns if the cat does", () => {
  const [cold, hot] = [stickerFrames(plain, "sad"), stickerFrames({ ...plain, kind: "red" }, "sad")]
  expect(cold).toHaveLength(EMOTION_TICKS)
  hot.forEach((frame, i) => expect(frame.filter((c, at) => c !== cold[i][at]).length).toBeGreaterThan(40))
})
