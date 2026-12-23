import { keyPlace } from "@app/cat/cat-art"
import { expect, test } from "vitest"

import { tapCode } from "./page-input"

test("a tap hits the key under the finger", () => {
  for (const x of [0, 0.25, 0.5, 0.75, 0.99]) expect(Math.abs(Number(keyPlace(tapCode(x))) - x)).toBeLessThan(0.1)
})

test("a tap beside the keyboard hits its last key", () => {
  expect(tapCode(-0.3)).toBe("KeyQ")
  expect(tapCode(1)).toBe("KeyP")
  expect(tapCode(1.4)).toBe("KeyP")
})
