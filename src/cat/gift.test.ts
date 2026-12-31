import { expect, test } from "vitest"

import ladder from "../../crates/cat-core/src/progress.rs?raw"
import { fireIn, roomFor, type AccessoryRule, type Prize, type PrizeId } from "../rules"
import { createBrain as create, type InputEvent } from "./brain"
import { drawCat, type CatView } from "./cat-art"
import { deskIn, DESKS, isDesk } from "./desks"
import { asWorn, lasting } from "./gift"
import { CAUGHT, LEAP, POP } from "./gift-art"
import { createMotion } from "./motion"
import { HEADPHONES, isThing, MITTENS, split, THINGS, type Thing } from "./things"

const key = (code: string): InputEvent => ({ kind: "key-down", code, repeat: false, meta: false, ctrl: false, alt: false })
const up = (code: string): InputEvent => ({ kind: "key-up", code })
/** All that typing opens, as the app has it. */
const PRIZES = [...ladder.matchAll(/^ {4}after\(.*?"([\w-]+)", Rarity::(\w+)\)/gm)].map(([, id, rarity]) => ({ id, rarity: rarity.toLowerCase(), at: 15 }) as Prize)
const bow = PRIZES.find(({ id }) => id === "bow")!

type Brain = ReturnType<typeof create>
const createBrain = (rest = 60_000) => create(0, () => rest)
/** Ticks on with something due, and tells when the box came and when it was over. */
function play(b: Brain, to: number, due: Prize | null, each: (t: number) => void = () => {}, from = 0) {
  const seen: { came?: number; told?: PrizeId; at?: number } = {}
  for (let t = from; t < to; t += 100) {
    each(t)
    const told = b.tick(t, false, due)
    if (b.news?.boxed) seen.came ??= t
    if (told) Object.assign(seen, { told, at: t })
  }
  return seen
}
function drawn(view: CatView) {
  const cells = new Map<string, string>()
  drawCat({ fillStyle: "", clearRect() {}, fillRect(this: { fillStyle: string }, x: number, y: number) { cells.set(`${x},${y}`, this.fillStyle) } } as unknown as CanvasRenderingContext2D, view)
  return cells
}

test("the page can draw whatever the app gives", () => {
  expect(PRIZES.length).toBe(52)
  for (const { id } of PRIZES) {
    const { id: thing, style } = split(id)
    const known = fireIn(id) ? ["blue", "ice", "storm", "matrix", "fireworks", "disco"].includes(fireIn(id)!) : isDesk(id) ? deskIn(id) in DESKS : id === "airpods" || (thing === "headphones" ? style! in HEADPHONES : thing === "mittens" ? style! in MITTENS.variants : isThing(thing) && (!style || style in (THINGS[thing] as Thing).variants))
    expect(known, id).toBe(true)
  }
})

test("something new comes when nobody types, is told of once, and stays on for a while", () => {
  const b = createBrain()
  const type = (t: number) => t < 5000 && t % 500 === 0 && (b.input(key("KeyA"), t), b.input(up("KeyA"), t + 50))
  const { came, told, at } = play(b, 14_000, bow, type)
  expect(came).toBeGreaterThan(6500)
  expect(came).toBeLessThan(6900)
  expect(told).toBe("bow")
  expect(at! - came!).toBeGreaterThanOrEqual(lasting("bow"))
  // The app has not yet heard of it: it does not come again.
  expect(b.news).toEqual({ id: "bow", boxed: false })
  expect(b.view(14_000, ["mittens"], false).wear).toEqual(["mittens", "bow"])
  expect(play(b, 60_000, bow, () => {}, 14_000)).toEqual({})
  expect(b.news).toBeNull()
  expect(b.view(60_000, ["mittens"], false).wear).toEqual(["mittens"])
})

test("not in its sleep, not when it is about to sleep, and not in the hand", () => {
  const asleep = createBrain()
  expect(play(asleep, 200_000, null)).toEqual({})
  expect(play(asleep, 260_000, bow, () => {}, 200_000)).toEqual({})
  // Whoever comes back finds it.
  asleep.pointer(300, 0, 260_000)
  expect(play(asleep, 275_000, bow, () => {}, 260_000).told).toBe("bow")

  const late = createBrain()
  play(late, 52_500, null)
  expect(play(late, 70_000, bow, () => {}, 52_500)).toEqual({})
  expect(late.view(70_000, [], false).state).toBe("rest")

  const held = createBrain()
  held.grab(0)
  expect(play(held, 20_000, bow, (t) => held.carried(t / 100, t))).toEqual({})
})

test("a pointer that only rests on its head does not keep the box away, petting does", () => {
  const b = createBrain()
  b.pointer(0, -16, 0)
  expect(play(b, 15_000, bow).told).toBe("bow")
  const petted = createBrain()
  const rub = (t: number) => petted.pointer(((t / 100) % 2 ? 1 : -1) * 20, -16, t)
  play(petted, 2000, null, rub)
  expect(petted.view(2000, [], false).act?.kind).toBe("pet")
  expect(play(petted, 20_000, bow, rub, 2000).came).toBeUndefined()
})

test("taken in the hand it drops the box, and the box comes again", () => {
  const b = createBrain()
  const { came } = play(b, 4000, bow)
  expect(b.news?.boxed).toBe(true)
  b.grab(4000)
  expect(b.news).toBeNull()
  expect(b.view(4000, [], false)).toMatchObject({ act: { kind: "carry" }, wear: [] })
  expect(b.view(4000, [], false).gift).toBeUndefined()
  b.carried(null, 5000)
  const again = play(b, 15_000, bow, () => {}, 5000)
  expect(again.came).toBeGreaterThan(came! + 3000)
  expect(again.told).toBe("bow")
})

test("it types on with a box on its head, and may burn", () => {
  const b = createBrain()
  const { came } = play(b, 2500, bow)
  const paws = new Set<string>()
  for (let t = 2500; t < came! + 5900; t += 100) {
    b.input(key(t % 200 ? "KeyQ" : "KeyP"), t)
    b.tick(t, false, bow)
    paws.add(String(b.view(t, [], false).press))
    b.input(up(t % 200 ? "KeyQ" : "KeyP"), t + 50)
    expect(b.news?.boxed, `${t}`).toBe(true)
    drawn(b.view(t, [], false))
  }
  expect(paws.size).toBe(2)
  expect(b.view(came! + 5900, [], false).state).toBe("flow")
})

test("whatever comes hangs over the head, whole and off the face, and is on when the cat has leapt", () => {
  for (const light of [false, true]) for (const prize of PRIZES) {
    const b = createBrain()
    const motion = createMotion()
    let came = 0
    for (let t = 0; t < 12_000; t += 20) {
      if (t % 100 === 0) b.tick(t, false, prize)
      if (b.news && !came) came = t
      const { view } = motion(b.view(t, [], light), t)
      const cells = drawn(view)
      expect([...cells.values()].every((c) => /^#[0-9a-f]{6}$/.test(c)), prize.id).toBe(true)
      if (!came || t < came + POP + 500 || t > came + LEAP) continue
      const eyes = light ? ["#0070f3", "#ff990a"] : ["#f5d90a"]
      // The face is in rows 14 to 17.
      const face = [...cells].filter(([at, c]) => eyes.includes(c) && Number(at.split(",")[1]) > 13 && Number(at.split(",")[1]) < 18 && Number(at.split(",")[0]) > 4 && Number(at.split(",")[0]) < 12)
      expect(face.length, `${prize.id} at ${t - came}`).toBe(4)
    }
    expect(b.view(came + CAUGHT + 1, [], light).wear, prize.id).toEqual(asWorn(prize.id))
  }
})

test("what is in its way comes off, the rest stays on", () => {
  const rules: AccessoryRule[] = [
    { id: "headphones", parts: ["ears", "top"], when: ["audio-playing"] },
    { id: "santa-hat", parts: ["top"], when: ["new-year"] },
    { id: "mittens", parts: ["paws"], when: ["winter"] },
    { id: "scarf", parts: ["neck"], when: ["winter"] },
    { id: "none", parts: ["ears", "top", "paws", "neck"], when: ["always"] },
  ]
  const left = (id: PrizeId, boxed: boolean) => roomFor(rules, { id, boxed }).map((rule) => rule.id)
  // A box stands on the head.
  expect(left("mittens-red", true)).toEqual(["scarf", "none"])
  expect(left("mittens-red", false)).toEqual(["headphones", "santa-hat", "scarf", "none"])
  expect(left("scarf-black-white", false)).toEqual(["headphones", "santa-hat", "mittens", "none"])
  expect(left("fire-blue", true)).toEqual(["mittens", "scarf", "none"])
})

test("what could not be written down comes again", () => {
  const b = createBrain()
  const { at } = play(b, 20_000, bow)
  // Everything is opened, and later earned again.
  play(b, at! + 40_000, null, undefined, at! + 100)
  expect(play(b, at! + 60_000, bow, undefined, at! + 40_000).told).toBe("bow")
})
