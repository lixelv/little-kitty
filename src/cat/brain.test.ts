import { expect, test } from "vitest"

import { createBrain, type InputEvent } from "./brain"

const key = (code: string, more: Partial<Extract<InputEvent, { kind: "key-down" }>> = {}): InputEvent => ({ kind: "key-down", code, repeat: false, meta: false, ctrl: false, alt: false, ...more })
const up = (code: string): InputEvent => ({ kind: "key-up", code })

test("the paw is on the key while it is held", () => {
  const b = createBrain(0)
  b.input(key("Space"), 0)
  expect(b.view(500, [], false)).toMatchObject({ press: "space", typing: true })
  b.input(up("Space"), 600)
  expect(b.view(700, [], false).press).toBeNull()
})

test("a lost release does not leave the paw down", () => {
  const b = createBrain(0)
  b.input(key("KeyA"), 0)
  b.input({ kind: "buttons", held: 1 }, 0)
  expect(b.view(500, [], false).press).not.toBeNull()
  b.input({ kind: "reset" }, 600)
  expect(b.view(800, [], false)).toMatchObject({ press: null, ears: [false, false] })
})

test("fast typing burns, shortcuts and a key held down do not", () => {
  const after = (press: (t: number) => InputEvent[]) => {
    const b = createBrain(0)
    for (let t = 0; t < 10_000; t += 200) {
      for (const e of press(t)) b.input(e, t)
      b.tick(t)
    }
    return b.view(10_000, [], false)
  }
  const flow = after(() => [key("KeyA"), up("KeyA")])
  expect(flow.state).toBe("flow")
  expect(flow.fire).not.toBeNull()
  expect(after(() => [key("KeyC", { ctrl: true }), up("KeyC")]).state).toBe("idle")
  expect(after(() => [key("ArrowLeft"), up("ArrowLeft")]).state).toBe("idle")
  expect(after((t) => [key("KeyW", { repeat: t > 0 })]).state).toBe("idle")
})

test("it sleeps after a minute of nothing, and the pointer wakes it", () => {
  const b = createBrain(0)
  b.tick(59_000)
  expect(b.view(59_000, [], false).state).toBe("idle")
  b.tick(61_000)
  expect(b.view(61_000, [], false).state).toBe("rest")
  b.pointer(300, 0, 61_500)
  expect(b.view(61_500, [], false)).toMatchObject({ state: "idle", look: [1, 0] })
})

test("it does not fall asleep while a key or a button is held", () => {
  const b = createBrain(0)
  b.input({ kind: "buttons", held: 1 }, 0)
  b.tick(61_000)
  expect(b.view(61_000, [], false).state).toBe("idle")
})

test("the mouse's buttons hold the ears", () => {
  const b = createBrain(0)
  b.input({ kind: "buttons", held: 2 }, 0)
  expect(b.view(0, [], false).ears).toEqual([false, true])
  b.input({ kind: "buttons", held: 3 }, 0)
  expect(b.view(0, [], false).ears).toEqual([true, true])
})
