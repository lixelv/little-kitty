import { expect, test } from "vitest"

import { createTempo } from "./tempo"

const type = (tempo: ReturnType<typeof createTempo>, perSecond: number, seconds: number, from = 0) => {
  let state = "idle"
  for (let i = 0; i < perSecond * seconds; i++) state = tempo.key(from + (i * 1000) / perSecond)
  return state
}

test("steady typing is the flow, a short burst or slow typing is not", () => {
  expect(type(createTempo(), 5, 8)).toBe("flow")
  expect(type(createTempo(), 5, 2)).toBe("idle")
  expect(type(createTempo(), 2, 60)).not.toBe("flow")
})

test("a pause to think keeps it, a break ends it", () => {
  const tempo = createTempo()
  type(tempo, 6, 10)
  expect(tempo.check(12_000)).toBe("flow")
  expect(tempo.check(30_000)).toBe("idle")
})

test("it is warm before the flow and after it", () => {
  const tempo = createTempo()
  expect(type(tempo, 5, 4)).toBe("warm")
  type(tempo, 5, 8, 4000)
  expect([14, 16, 18, 20, 22].map((s) => tempo.check(s * 1000))).toContain("warm")
})
