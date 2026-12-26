import { expect, test } from "vitest"

import { createBrain as create, restAfter, type InputEvent } from "./brain"

/** It never stretches unless told to. */
const createBrain = (start: number, rest = () => 60_000, random = () => 1) => create(start, rest, random)

const key = (code: string, more: Partial<Extract<InputEvent, { kind: "key-down" }>> = {}): InputEvent => ({ kind: "key-down", code, repeat: false, meta: false, ctrl: false, alt: false, ...more })
const up = (code: string): InputEvent => ({ kind: "key-up", code })

test("the paw is on the key while it is held", () => {
  const b = createBrain(0)
  b.input(key("Space"), 0)
  expect(b.view(500, [], false)).toMatchObject({ press: "space" })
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

/** Ticks from one time to another, doing something at each. */
const run = (b: ReturnType<typeof createBrain>, from: number, to: number, each: (t: number) => void = () => {}) => {
  for (let t = from; t < to; t += 100) {
    each(t)
    b.tick(t)
  }
}
const act = (b: ReturnType<typeof createBrain>, now: number) => b.view(now, [], false).act?.kind
/** The hand goes over the head and back, in points from the face. */
const rub = (b: ReturnType<typeof createBrain>) => (t: number) => b.pointer(Math.sin(t / 250) * 20, -16, t)

test("by night it falls asleep twice as soon, and the change is even", () => {
  const at = (h: number, m = 0) => restAfter(new Date(2026, 5, 1, h, m)) / 1000
  for (const h of [8, 13, 20, 21]) expect(at(h)).toBe(60)
  for (const h of [22, 23, 0, 3, 7]) expect(at(h)).toBe(30)
  expect(at(21, 30)).toBe(45)
  expect(at(7, 30)).toBe(45)
  expect(at(21, 20)).toBeCloseTo(50)
  expect(at(7, 20)).toBeCloseTo(40)
})

test("the time to fall asleep is the one it is given", () => {
  const b = createBrain(0, () => 30_000)
  b.tick(29_000)
  expect(b.view(29_000, [], false).state).toBe("idle")
  b.tick(31_000)
  expect(b.view(31_000, [], false).state).toBe("rest")
})

test("it yawns before it sleeps, and only jumps when woken", () => {
  const b = createBrain(0)
  run(b, 0, 58_500)
  expect(act(b, 58_400)).toBe("yawn")
  run(b, 58_500, 70_000)
  expect(b.view(70_000, [], false).state).toBe("rest")
  b.pointer(300, 0, 70_000)
  expect(act(b, 70_000)).toBe("startle")
  run(b, 70_000, 75_000, (t) => expect(act(b, t)).not.toBe("stretch"))
  expect(act(b, 75_000)).toBeUndefined()
})

test("now and then it stretches, but not in its sleep nor within 3 seconds of typing", () => {
  // As often as it can.
  const b = createBrain(0, undefined, () => 0)
  const at: number[] = []
  run(b, 0, 150_000, (t) => {
    if (t < 40_000 && t % 1000 === 0) {
      b.input(key("ArrowUp"), t)
      b.input(up("ArrowUp"), t)
    }
    if (act(b, t) === "stretch") at.push(t)
  })
  expect(at[0]).toBeGreaterThan(42_000)
  // Asleep since 99 s.
  expect(at.at(-1)).toBeLessThan(97_000)

  const other = createBrain(0, undefined, () => 0)
  run(other, 0, 30_600)
  expect(act(other, 30_600)).toBe("stretch")
  // Typed at, it hurries back, but does not jump.
  run(other, 30_600, 32_000)
  other.input(key("KeyA"), 32_000)
  expect(act(other, 32_000)).toBe("stretch")
  run(other, 32_000, 32_500)
  expect(act(other, 32_500)).toBeUndefined()
})

test("petted, the burning cat goes out five times sooner", () => {
  const goesOut = (petted: boolean) => {
    const b = createBrain(0)
    run(b, 0, 10_000, (t) => {
      if (t % 200) return
      b.input(key("KeyA"), t)
      b.input(up("KeyA"), t)
    })
    // The paws are still on the keys for a while; once it purrs, time is counted.
    let from = Infinity
    for (let t = 10_000; t < 40_000; t += 20) {
      if (petted) rub(b)(t)
      b.tick(t)
      const { state, act } = b.view(t, [], false)
      if (t < 11_500 && !petted) from = t
      if (petted && act?.kind === "pet") from = Math.min(from, t)
      if (state === "idle") return { from, out: t }
      expect(state === "warm" || state === "flow").toBe(true)
    }
    throw new Error("it still burns")
  }
  const petted = goesOut(true)
  const alone = goesOut(false)
  // Until it was petted both cooled alike.
  expect((alone.out - petted.from) / (petted.out - petted.from)).toBeCloseTo(5, 0)
})

test("a heart flies out after a while of petting, and flies on when the hand is gone", () => {
  const b = createBrain(0)
  const heart = (t: number) => b.view(t, [], false).heart ?? null
  run(b, 0, 10_000)
  run(b, 10_000, 12_000, (t) => {
    rub(b)(t)
    expect(heart(t)).toBeNull()
  })
  run(b, 12_000, 14_600, rub(b))
  expect(heart(14_600)).not.toBeNull()
  b.input(key("KeyA"), 14_600)
  expect(act(b, 14_600)).toBeUndefined()
  expect(heart(14_700)).not.toBeNull()
  expect(heart(16_500)).toBeNull()
})

test("it does not stretch in the hand, under the hand, nor right after", () => {
  const never = (b: ReturnType<typeof createBrain>) => (t: number) => expect(act(b, t)).not.toBe("stretch")
  const held = createBrain(0, undefined, () => 0)
  held.grab(0)
  run(held, 0, 50_000, never(held))
  held.carried(null, 50_000)
  run(held, 50_000, 52_900, never(held))
  run(held, 52_900, 54_000)
  expect(act(held, 54_000)).toBe("stretch")

  // Too little to be petting, but the hand is on its head.
  const touched = createBrain(0, undefined, () => 0)
  touched.pointer(0, -16, 0)
  run(touched, 0, 50_000, never(touched))
  const petted = createBrain(0, undefined, () => 0)
  const move = rub(petted)
  run(petted, 0, 50_000, (t) => {
    move(t)
    never(petted)(t)
  })
})

test("about once a minute", () => {
  let seed = 7
  const b = createBrain(0, undefined, () => (seed = (seed * 48271) % 2147483647) / 2147483647)
  let times = 0
  let was = false
  run(b, 0, 100 * 60_000, (t) => {
    b.pointer(300, t % 7, t)
    const is = act(b, t) === "stretch"
    if (is && !was) times++
    was = is
  })
  expect(times).toBeGreaterThan(70)
  expect(times).toBeLessThan(130)
})

test("rubbing its head pets it, passing by or typing does not", () => {
  const b = createBrain(0)
  run(b, 0, 2000, rub(b))
  expect(act(b, 2000)).toBe("pet")
  b.input(key("KeyA"), 2000)
  expect(act(b, 2000)).toBeUndefined()

  const away = createBrain(0)
  run(away, 0, 2000, rub(away))
  run(away, 2000, 3000, (t) => away.pointer(300, 0, t))
  expect(act(away, 3000)).toBeUndefined()

  const passing = createBrain(0)
  run(passing, 0, 2000, (t) => {
    passing.pointer(-100 + t / 10, -16, t)
    expect(act(passing, t)).toBeUndefined()
  })
})

test("carried it hangs and swings behind the hand, then lands", () => {
  const b = createBrain(0)
  b.input({ kind: "buttons", held: 1 }, 0)
  run(b, 0, 1000, (t) => b.carried(t, t))
  const view = b.view(1000, [], false)
  expect(view.ears).toEqual([false, false])
  expect(view.act?.kind === "carry" && view.act.swing).toBeLessThan(-1)
  // It does not sleep in the hand.
  run(b, 1000, 90_000)
  expect(b.view(90_000, [], false).state).toBe("idle")
  b.carried(null, 90_000)
  b.input({ kind: "buttons", held: 0 }, 90_000)
  expect(act(b, 90_000)).toBe("land")
  run(b, 90_000, 91_000)
  expect(act(b, 91_000)).toBeUndefined()
})

test("it hangs from the very press, and a click puts it down", () => {
  const b = createBrain(0)
  b.grab(0)
  expect(act(b, 0)).toBe("carry")
  // Where the window is comes later and is not a jerk.
  b.carried(900, 50)
  b.tick(100)
  const view = b.view(100, [], false)
  expect(view.act?.kind === "carry" && Math.abs(view.act.swing)).toBe(0)
  b.carried(null, 150)
  expect(act(b, 150)).toBe("land")
})

test("it purrs while the wheel turns over it, but not when it is typed at", () => {
  // Its head, its belly.
  for (const y of [-16, 30]) {
    const b = createBrain(0)
    b.pointer(0, y, 0)
    run(b, 1000, 3000, (t) => {
      b.input({ kind: "scroll" }, t)
      expect(act(b, t)).toBe("pet")
    })
    run(b, 3000, 4000)
    expect(act(b, 4000)).toBeUndefined()
    b.input(key("KeyA"), 4000)
    b.input(up("KeyA"), 4000)
    b.input({ kind: "scroll" }, 4100)
    expect(act(b, 4100)).toBeUndefined()
  }
})

test("the wheel elsewhere is nothing to it, it falls asleep all the same", () => {
  for (const place of [null, [300, 0], [0, 200]] as const) {
    const b = createBrain(0)
    if (place) b.pointer(place[0], place[1], 0)
    run(b, 0, 62_000, (t) => {
      b.input({ kind: "scroll" }, t)
      expect(act(b, t)).not.toBe("pet")
    })
    expect(b.view(62_000, [], false).state).toBe("rest")
  }
})

test("to music it neither yawns nor sleeps, but stretches; it sleeps a minute after", () => {
  const b = create(0, () => 60_000, () => 0)
  const seen = new Set<string>()
  for (let t = 0; t <= 300_000; t += 100) {
    b.tick(t, true)
    const { state, act } = b.view(t, [], false)
    seen.add(state).add(act?.kind ?? "nothing")
  }
  expect([...seen].sort()).toEqual(["idle", "nothing", "stretch"])
  const until = (end: number) => {
    for (let t = 300_100; t <= end; t += 100) b.tick(t)
    return b.view(end, [], false)
  }
  expect(until(359_000).act?.kind).toBe("yawn")
  expect(until(361_000).state).toBe("rest")
})

test("music wakes it", () => {
  const b = createBrain(0)
  b.tick(61_000)
  b.tick(70_000)
  expect(b.view(70_000, [], false).state).toBe("rest")
  b.tick(70_100, true)
  expect(b.view(70_100, [], false)).toMatchObject({ state: "idle", act: { kind: "startle" } })
})
