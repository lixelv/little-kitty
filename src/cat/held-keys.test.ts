import { expect, test } from "vitest"

import { keyPlace } from "./cat-art"
import { createHeldKeys } from "./held-keys"

const key = (code: string, more: { meta?: boolean; repeat?: boolean } = {}) => ({ code, meta: false, repeat: false, ...more })

test("a key stays down while it is held, and a tap is long enough to see", () => {
  const keys = createHeldKeys()
  keys.down(key("ControlLeft"), 0)
  expect(keys.at(5000)).toBe("ctrl")
  keys.up("ControlLeft")
  expect(keys.at(5000)).toBeNull()
  keys.down(key("KeyA"), 6000)
  keys.up("KeyA")
  expect(keys.at(6050)).toBe(keyPlace("KeyA"))
  expect(keys.at(6200)).toBeNull()
  expect(keys.down(key("F5"), 7000)).toBe(false)
})

test("of several keys the last one pressed is shown, then the one still held", () => {
  const keys = createHeldKeys()
  keys.down(key("ControlLeft"), 0)
  keys.down(key("AltLeft"), 500)
  expect(keys.at(1000)).toBe("alt")
  keys.down(key("KeyS"), 1000)
  expect(keys.at(2000)).toBe(keyPlace("KeyS"))
  // The first one repeating does not take the paw back.
  keys.down(key("ControlLeft", { repeat: true }), 2000)
  expect(keys.at(2050)).toBe(keyPlace("KeyS"))
  keys.up("KeyS")
  expect(keys.at(3000)).toBe("alt")
  keys.up("AltLeft")
  expect(keys.at(3000)).toBe("ctrl")
})

test("on a Mac a letter pressed with Cmd does not get stuck", () => {
  const keys = createHeldKeys()
  keys.down(key("KeyA"), 0)
  keys.down(key("MetaLeft", { meta: true }), 100)
  keys.down(key("KeyC", { meta: true }), 500)
  expect(keys.at(550)).toBe(keyPlace("KeyC"))
  expect(keys.at(1000)).toBe("alt")
  // Another modifier does send its keyup, so it is held.
  keys.down(key("ControlLeft", { meta: true }), 1100)
  expect(keys.at(1500)).toBe("ctrl")
  keys.up("ControlLeft")
  // No keyup of C, and none of A.
  keys.up("MetaLeft")
  expect(keys.at(2000)).toBeNull()
  keys.down(key("KeyB"), 3000)
  keys.clear()
  expect(keys.at(4000)).toBeNull()
})
