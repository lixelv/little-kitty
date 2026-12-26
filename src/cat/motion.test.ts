import { expect, test } from "vitest"

import type { Prize } from "../rules"
import { createBrain, type InputEvent } from "./brain"
import { COLS, drawCat, ROWS, type Accessory, type CatView } from "./cat-art"
import { createMotion, FRAME_MS } from "./motion"

const still: CatView = { state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light: false, fire: null }
const key = (code: string): InputEvent => ({ kind: "key-down", code, repeat: false, meta: false, ctrl: false, alt: false })
const up = (code: string): InputEvent => ({ kind: "key-up", code })

test("a paw goes over to its key and is there by the second frame", () => {
  const motion = createMotion()
  const [, rest] = motion(still, 0).view.paws!
  const pressed = { ...still, press: 1 }
  const go = motion(pressed, 1000)
  const [, half] = go.view.paws!
  expect(go.moving).toBe(true)
  expect(half[0]).toBeGreaterThan(rest[0])
  // On its way it is as high as when it stands.
  expect(half[1]).toBe(rest[1])
  const there = motion(pressed, 1000 + FRAME_MS)
  expect(there.moving).toBe(false)
  expect(there.view.paws![1][0]).toBeGreaterThan(half[0])
  expect(there.view.paws![1][1]).toBe(rest[1] + 1)
  // The other one did not stir.
  expect(there.view.paws![0]).toEqual(motion(still, 2000).view.paws![0])
  expect(motion(still, 2200)).toMatchObject({ moving: false, view: { paws: [there.view.paws![0], rest] } })
})

test("the paws never lie on each other, whatever is typed", () => {
  const motion = createMotion()
  let seed = 3
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  let view = still
  for (let t = 0; t < 60_000; t += 20) {
    if (random() < 0.2) view = { ...still, press: random() < 0.7 ? random() : null, second: random() < 0.3 ? random() : null }
    const [a, b] = motion(view, t).view.paws!
    expect(b[0] - a[0]).toBeGreaterThanOrEqual(3)
  }
})

test("the lids meet halfway, the tail and the eyes pass what is between", () => {
  const motion = createMotion()
  motion(still, 0)
  const seen = [1000, 1033, 1066, 1100, 1133, 1166, 1200].map((t) => motion({ ...still, state: "rest", since: 0, look: [0, 0] }, t).view.eyes)
  expect([...new Set(seen)]).toEqual(["half", "shut"])
  const eyes = createMotion()
  eyes({ ...still, look: [-1, -1] }, 0)
  expect(eyes({ ...still, look: [1, -1] }, 1000).view.look).toEqual([0, -1])
  expect(eyes({ ...still, look: [1, -1] }, 1066).view.look).toEqual([1, -1])
})

test("one thing makes room before another comes, and what it wore at first is just there", () => {
  const motion = createMotion()
  const at = (t: number, wear: readonly Accessory[]) => motion({ ...still, wear }, t).view
  expect(at(0, ["santa-hat"])).toMatchObject({ wear: ["santa-hat"], lift: {} })
  expect(at(1000, ["headphones-max"]).wear).toEqual(["santa-hat"])
  expect(at(1150, ["headphones-max"]).lift!["santa-hat"]).toBeGreaterThan(2)
  expect(at(1250, ["headphones-max"]).wear).toEqual(["headphones-max"])
  expect(at(1300, ["headphones-max"]).lift!["headphones-max"]).toBeGreaterThan(5)
  expect(motion({ ...still, wear: ["headphones-max"] }, 1600)).toMatchObject({ moving: false, view: { lift: {} } })
})

test("a bud taken out of an ear goes alone", () => {
  const motion = createMotion()
  const at = (t: number, wear: readonly Accessory[]) => motion({ ...still, wear }, t).view
  at(0, ["airpod-left", "airpod-right"])
  at(1000, ["airpod-right"])
  expect(at(1150, ["airpod-right"]).lift).toMatchObject({ "airpod-left": expect.any(Number) })
  expect(at(1150, ["airpod-right"]).lift!["airpod-right"]).toBeUndefined()
  expect(at(1300, ["airpod-right"]).wear).toEqual(["airpod-right"])
})

/** The brain and the motion together, frame by frame, as on the page. */
function play(until: number, each: (b: ReturnType<typeof createBrain>, t: number) => void, random = () => 1, rest = 6000, due: Prize | null = null) {
  // It falls asleep after six seconds, and yawns before that.
  const brain = createBrain(0, () => rest, random)
  const motion = createMotion()
  const frames: { t: number; moving: boolean; crown: number; what: string }[] = []
  for (let t = 0; t <= until; t += 20) {
    if (t % 100 === 0) {
      each(brain, t)
      brain.tick(t, false, due)
    }
    const { view, moving } = motion(brain.view(t, [], false), t)
    let crown = ROWS
    drawCat({ fillStyle: "", clearRect() {}, fillRect(this: { fillStyle: string }, x: number, y: number) {
      // The left ear's tip: neither the tail, nor hearts, nor letters z are over it.
      if (x < COLS / 2 && this.fillStyle === "#000000") crown = Math.min(crown, y)
      // Nor does a box hide it.
    } } as unknown as CanvasRenderingContext2D, { ...view, gift: null })
    frames.push({ t, moving, crown, what: view.act?.kind ?? view.state })
  }
  return frames
}

test("whatever interrupts whatever, the cat's head never jumps", () => {
  const press = (b: ReturnType<typeof createBrain>, t: number) => {
    b.input(key("KeyA"), t)
    b.input(up("KeyA"), t)
  }
  const jumps = (name: string, frames: ReturnType<typeof play>) => {
    for (let i = 1; i < frames.length; i++) expect(Math.abs(frames[i].crown - frames[i - 1].crown), `${name} at ${frames[i].t}: ${frames[i].what}`).toBeLessThanOrEqual(2)
  }
  // Woken at any moment of falling asleep, by the pointer and by a hand that takes it.
  for (let wake = 3500; wake < 9500; wake += 200) {
    jumps(`woken at ${wake}`, play(wake + 1500, (b, t) => t === wake && b.pointer(300, 0, t)))
    jumps(`typed at ${wake}`, play(wake + 1500, (b, t) => t === wake && press(b, t)))
  }
  // A stretch, interrupted at any moment.
  for (let stop = 30_200; stop < 34_000; stop += 200) jumps(`stretch until ${stop}`, play(stop + 1000, (b, t) => t === stop && press(b, t), () => 0, 60_000))
  jumps("petted out of a stretch", play(34_000, (b, t) => t >= 31_000 && b.pointer(Math.sin(t / 250) * 20, -16, t), () => 0, 60_000))
  // With a box on its head, taken at any moment.
  const buds: Prize = { id: "airpods", rarity: "legendary", at: 0 }
  for (let stop = 2200; stop < 9000; stop += 200) jumps(`a box until ${stop}`, play(stop + 1000, (b, t) => t === stop && b.grab(t), undefined, 60_000, buds))
  jumps("carried", play(4000, (b, t) => (t === 500 ? b.grab(t) : t > 500 && t < 2000 ? b.carried(t, t) : t === 2000 && b.carried(null, t))))
})

test("in peace nothing asks for more frames", () => {
  const moving = play(50_000, () => {}, undefined, 60_000).filter((f) => f.moving).length
  // Only the blinks: a frame or two for each.
  expect(moving).toBeLessThan(50_000 / 20 / 50)
})
