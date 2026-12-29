import { expect, test } from "vitest"

import { keyPlace } from "./cat-art"
import { createHeldKeys, PRESS_MS } from "./held-keys"

const key = (code: string, more: { meta?: boolean; repeat?: boolean } = {}) => ({ code, meta: false, repeat: false, ...more })

test("a key stays down while it is held, and a tap is long enough to see", () => {
  const keys = createHeldKeys()
  keys.down(key("ControlLeft"), 0)
  expect(keys.at(5000)[0] ?? null).toBe("ctrl")
  keys.up("ControlLeft")
  expect(keys.at(5000)[0] ?? null).toBeNull()
  keys.down(key("KeyA"), 6000)
  keys.up("KeyA")
  expect(keys.at(6050)[0] ?? null).toBe(keyPlace("KeyA"))
  expect(keys.at(6200)[0] ?? null).toBeNull()
  expect(keys.down(key("F5"), 7000)).toBe(false)
})

test("of several keys the last one pressed is shown, then the one still held", () => {
  const keys = createHeldKeys()
  keys.down(key("ControlLeft"), 0)
  keys.down(key("AltLeft"), 500)
  expect(keys.at(1000)[0] ?? null).toBe("alt")
  keys.down(key("KeyS"), 1000)
  expect(keys.at(2000)[0] ?? null).toBe(keyPlace("KeyS"))
  // The first one repeating does not take the paw back.
  keys.down(key("ControlLeft", { repeat: true }), 2000)
  expect(keys.at(2050)[0] ?? null).toBe(keyPlace("KeyS"))
  keys.up("KeyS")
  expect(keys.at(3000)[0] ?? null).toBe("alt")
  keys.up("AltLeft")
  expect(keys.at(3000)[0] ?? null).toBe("ctrl")
})

test("on a Mac a letter pressed with Cmd does not get stuck", () => {
  const keys = createHeldKeys()
  keys.down(key("KeyA"), 0)
  keys.down(key("MetaLeft", { meta: true }), 100)
  keys.down(key("KeyC", { meta: true }), 500)
  expect(keys.at(550)[0] ?? null).toBe(keyPlace("KeyC"))
  expect(keys.at(1000)[0] ?? null).toBe("alt")
  // Another modifier does send its keyup, so it is held.
  keys.down(key("ControlLeft", { meta: true }), 1100)
  expect(keys.at(1500)[0] ?? null).toBe("ctrl")
  keys.up("ControlLeft")
  // No keyup of C, and none of A.
  keys.up("MetaLeft")
  expect(keys.at(2000)[0] ?? null).toBeNull()
  keys.down(key("KeyB"), 3000)
  keys.clear()
  expect(keys.at(4000)[0] ?? null).toBeNull()
})

test("two keys at once are both shown, a chord let go at once too", () => {
  const keys = createHeldKeys()
  keys.down(key("KeyA"), 0)
  keys.down(key("KeyL"), 20)
  expect(keys.at(1000)).toEqual([keyPlace("KeyL"), keyPlace("KeyA")])
  keys.down(key("Space"), 1000)
  expect(keys.at(2000)).toEqual(["space", keyPlace("KeyL")])
  keys.up("KeyL")
  expect(keys.at(2000)).toEqual(["space", keyPlace("KeyA")])
  keys.clear()

  const chord = createHeldKeys()
  for (const code of ["KeyA", "KeyL"]) chord.down(key(code), 0)
  for (const code of ["KeyA", "KeyL"]) chord.up(code)
  expect(chord.at(100)).toHaveLength(2)
  expect(chord.at(200)).toHaveLength(0)
  // They are one key on the cat's keyboard.
  chord.down(key("AltLeft"), 1000)
  chord.down(key("MetaLeft"), 1000)
  expect(chord.at(1050)).toEqual(["alt"])
  chord.clear()
  // These two are not, though both are at the right edge.
  chord.down(key("ArrowUp"), 2000)
  chord.down(key("ArrowRight"), 2000)
  expect(chord.at(3000)).toEqual([1, 1])
})

test("a key let go leaves its paw to the next one, unless the other paw has that", () => {
  const seen = (first: string, then: string, released: boolean) => {
    const keys = createHeldKeys()
    keys.down(key(first), 0)
    if (released) keys.up(first)
    keys.down(key(then), 100)
    return keys.at(110)
  }
  expect(seen("KeyA", "KeyS", true)).toEqual([keyPlace("KeyS")])
  expect(seen("KeyA", "KeyL", true)).toEqual([keyPlace("KeyL"), keyPlace("KeyA")])
  // Held it is down with it.
  expect(seen("KeyA", "KeyS", false)).toEqual([keyPlace("KeyS"), keyPlace("KeyA")])
})

test("it tells when a tap is over, and of a key that repeats nothing new", () => {
  const keys = createHeldKeys()
  expect(keys.due(0)).toBe(Infinity)
  keys.down(key("KeyA"), 1000)
  expect(keys.due(1010)).toBe(Infinity)
  keys.up("KeyA")
  expect(keys.due(1010)).toBe(1000 + PRESS_MS)
  expect(keys.due(1000 + PRESS_MS)).toBe(Infinity)
  keys.down(key("KeyA"), 2000)
  keys.down(key("KeyA", { repeat: true }), 2500)
  expect(keys.struck(2600)).toEqual([2000])
  keys.down(key("KeyL"), 2550)
  expect(keys.struck(2600)).toEqual([2550, 2000])
  keys.up("KeyL")
  keys.up("KeyA")
  expect(keys.due(2700)).toBe(Infinity)
})
