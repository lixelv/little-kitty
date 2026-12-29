import { expect, test } from "vitest"

import type { AllOrders } from "../rules"
import { frameOf, LAND, LIES, type Act, type CatView, type Look } from "./cat-art"
import { EMOTION_TICKS, EMOTIONS, feeling, type EmotionId } from "./emotions"
import { COLS, DESK, ROWS } from "./grid"
import { createMotion } from "./motion"
import { createOwn, moveAt, stillOf, type Hook, type OwnThing } from "./own"
import { appearanceOf, stickerFrames } from "./sticker"

const INK = "#abcdef"
const OTHER = "#fedcba"
const cat = (view: Partial<CatView> = {}): CatView => ({ state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light: false, fire: null, ...view })
const thing = (more: Partial<OwnThing> = {}): OwnThing => ({
  format: 1, name: "Лампа", parts: ["top"], colors: { a: [INK, OTHER] },
  looks: [{ id: "usual", name: "Обычный", pieces: [{ on: "head", x: 4, y: -3, frames: [["aaa"]] }] }], moves: [], ...more,
})
const frames = (...lines: string[]) => lines.map((line) => [line])
/** Covers all there is. */
const SHEET = Array<string>(ROWS).fill("a".repeat(COLS))
const sheet = (on: Hook) => stillOf(thing({ looks: [{ id: "usual", name: "x", pieces: [{ on, x: -10, y: -15, frames: [SHEET] }] }] }))
const inked = (view: CatView, ink = INK) => frameOf(view).flatMap((color, at) => (color === ink ? [at] : []))

const ACTS: (Act | null)[] = [
  null,
  ...[0, 5, 12].flatMap((t): Act[] => [{ kind: "pet", t, touch: t > 0 }, { kind: "yawn", t }]),
  ...[0, 1, 2, 5].flatMap((t): Act[] => [{ kind: "startle", t }, { kind: "carry", t, swing: 2 }, { kind: "carry", t, swing: 0, from: LIES }]),
  ...[0, 0.5, 1, 2, LAND].map((t): Act => ({ kind: "land", t })),
]
const HOOKS: Hook[] = ["head", "ear-left", "ear-right", "neck", "paw-left", "paw-right", "side"]
/** The cat however it may be. */
const POSES: Partial<CatView>[] = [
  ...ACTS.flatMap((act) => ([[0, 0], [-1, -1], [1, 1]] as Look[]).map((look) => ({ act, look }))),
  ...[0, 13, 18, 22, LIES + 5].map((since) => ({ state: "rest" as const, since })),
  { press: 0.2, second: 0.8, ears: [true, false] },
  { press: "ctrl" },
]

test("a sheet over everything leaves the eyes, the keyboard and what is over the paws alone", () => {
  for (const pose of POSES) for (const on of HOOKS) {
    const bare = cat(pose)
    const eyes = frameOf(bare).flatMap((color, at) => (color === "#f5d90a" ? [at] : []))
    const covered = new Set(inked({ ...bare, wear: ["my-a"], own: { "my-a": sheet(on) } }))
    const where = `${on} ${JSON.stringify(pose)}`
    for (const at of eyes) for (const next of [at, at - 1, at + 1, at - COLS, at + COLS]) expect(covered.has(next), where).toBe(false)
    if (on === "head" || on === "neck" || on.startsWith("ear")) expect([...covered].every((at) => at < DESK * COLS), where).toBe(true)
  }
})

test("the paws are over whatever does not hang on them", () => {
  const paws = (view: CatView) => frameOf({ ...view, wear: [...view.wear, "mittens-green"] }).flatMap((color, at) => (color === "#62c073" ? [at] : []))
  const bare = paws(cat())
  expect(bare.length).toBeGreaterThan(3)
  for (const on of ["head", "neck", "side"] as const) expect(paws(cat({ wear: ["my-a"], own: { "my-a": sheet(on) } }))).toEqual(bare)
})

test("each piece goes with what it hangs on", () => {
  const dot = (on: Hook, pose: Partial<CatView>) => {
    const own = { "my-a": stillOf(thing({ looks: [{ id: "usual", name: "x", pieces: [{ on, x: 1, y: 1, frames: [["a"]] }] }] })) }
    return inked(cat({ wear: ["my-a"], own, ...pose })).map((at) => [at % COLS, Math.floor(at / COLS)])
  }
  const [[x, y]] = dot("ear-left", {})
  expect(dot("ear-left", { ears: [true, false] })).toEqual([[x - 1, y + 1]])
  expect(dot("ear-left", { ears: [false, true] })).toEqual([[x, y]])
  expect(dot("paw-left", { press: 0 })).not.toEqual(dot("paw-left", {}))
  expect(dot("paw-right", { press: 0 })).toEqual(dot("paw-right", {}))
  expect(dot("head", { state: "rest", since: LIES + 5 })[0][1]).toBeGreaterThan(dot("head", {})[0][1])
  expect(dot("side", { state: "rest", since: LIES + 5 })).toEqual(dot("side", {}))
})

test("what is behind the cat covers none of it, and a lying cat has another picture", () => {
  const behind = { ...sheet("head"), pieces: sheet("head").pieces.map((piece) => ({ ...piece, behind: true })) }
  const [bare, with_] = [frameOf(cat()), frameOf(cat({ wear: ["my-a"], own: { "my-a": behind } }))]
  bare.forEach((color, at) => color && expect(with_[at]).toBe(color))
  expect(with_.filter((color) => color === INK).length).toBeGreaterThan(100)
  const own = { "my-a": stillOf(thing({ looks: [{ id: "usual", name: "x", pieces: [{ on: "neck", x: 2, y: 0, frames: [["aaa"]], lying: ["a"] }] }] })) }
  expect(inked(cat({ wear: ["my-a"], own }))).toHaveLength(3)
  expect(inked(cat({ state: "rest", since: LIES + 5, wear: ["my-a"], own }))).toHaveLength(1)
})

const LAMP = thing({
  looks: [
    { id: "usual", name: "Обычный", pieces: [{ on: "head", x: 0, y: -5, frames: frames("a", "aa") }] },
    { id: "off", name: "Погасла", pieces: [{ on: "head", x: 0, y: -5, frames: frames("aaa") }] },
    { id: "battery", name: "Заряд", by: "fill", pieces: [{ on: "head", x: 0, y: -5, frames: frames("", "a", "aa", "aaa") }] },
  ],
  moves: [
    { id: "goes-out", from: "usual", to: "off", pieces: [{ on: "head", x: 0, y: -5, frames: frames("aaaa", "aaaaa") }] },
    { id: "jump", pieces: [{ on: "head", x: 0, y: -5, frames: frames("aaaaaa", "aaaaaaa") }] },
  ],
})
/** The cat with the lamp at each of these moments: how wide it is. */
function play() {
  const own = createOwn()
  return (now: number, look: string | undefined, { orders = {}, wear = ["my-lamp"], ...pose }: Partial<CatView> & { orders?: AllOrders } = {}) =>
    own(cat({ wear, ...pose }), { "my-lamp": LAMP }, { "my-lamp": look }, orders, now).own!["my-lamp"]?.pieces[0]?.art[0].length
}
const jumps = (count: number): AllOrders => ({ "my-lamp": { look: null, fill: null, play: ["jump", count] } })
const filled = (fill: number | null): AllOrders => ({ "my-lamp": { look: null, fill, play: null } })

test("a look goes round, and passes to another by the movement between them", () => {
  const at = play()
  expect([0, 100, 200].map((now) => at(now, undefined))).toEqual([1, 2, 1])
  expect([250, 350, 450, 550].map((now) => at(now, "off"))).toEqual([4, 5, 3, 3])
  // There is none back: it simply is so.
  expect(at(600, "usual")).toBe(1)
})

test("another order cuts a movement short, and it ends in the last look asked for", () => {
  const at = play()
  at(0, undefined)
  expect(at(100, "off")).toBe(4)
  expect(at(200, "battery", { orders: filled(1) })).toBe(3)
  expect(at(5000, "battery", { orders: filled(0) })).toBe(0)
})

test("the first picture is empty and the last one full", () => {
  const at = play()
  expect([0, 0.34, 1, 7].map((fill, i) => at(i * 100, "battery", { orders: filled(fill) }))).toEqual([0, 1, 3, 3])
})

test("a movement is played once for each time it is ordered, and only where it is worn", () => {
  const at = play()
  expect(at(0, "off", { orders: jumps(7) })).toBe(3)
  expect([100, 200, 300].map((now) => at(now, "off", { orders: jumps(8) }))).toEqual([6, 7, 3])
  at(400, "off", { orders: jumps(9), wear: [] })
  expect(at(2000, "off", { orders: jumps(9) })).toBe(3)
  // Put on and told in one breath.
  at(4000, "off", { orders: jumps(9), wear: [] })
  expect(at(6000, "off", { orders: jumps(10) })).toBe(6)
})

test("nothing of it moves in sleep, but it still becomes what it must", () => {
  const at = play()
  at(0, undefined)
  const sleeps = { state: "rest" as const }
  expect(new Set([100, 200, 300, 400].map((now) => at(now, undefined, sleeps))).size).toBe(1)
  expect([500, 600].map((now) => at(now, "off", sleeps))).toEqual([3, 3])
  expect(at(700, "off", { ...sleeps, orders: jumps(1) })).toBe(3)
})

test("it comes from above, and is still seen while it goes there", () => {
  const [own, motion] = [createOwn(), createMotion()]
  const rows = (now: number, wear: CatView["wear"]) => {
    const { view } = motion(own(cat({ wear }), { "my-lamp": thing() }, {}, {}, now), now)
    return inked(view).map((at) => Math.floor(at / COLS))[0]
  }
  rows(0, [])
  rows(100, ["my-lamp"])
  const [high, there] = [rows(330, ["my-lamp"]), rows(1000, ["my-lamp"])]
  expect(high).toBeLessThan(there)
  rows(1100, [])
  expect(rows(1200, [])).toBeLessThan(there)
  expect(rows(1500, [])).toBeUndefined()
})

test("a keyboard of one's own is the usual one in other colours", () => {
  const desk = thing({ parts: ["desk"], colors: { o: [INK, INK], k: [OTHER, OTHER], K: ["#111111", "#111111"], P: ["#222222", "#222222"] }, looks: [{ id: "usual", name: "x", pieces: [] }] })
  const [bare, own] = [frameOf(cat({ press: 0 })), frameOf(cat({ press: 0, wear: ["my-a"], own: { "my-a": stillOf(desk) } }))]
  expect(own.map(Boolean)).toEqual(bare.map(Boolean))
  expect(["#222222", INK, OTHER].map((ink) => own.includes(ink))).toEqual([true, true, true])
  expect(own.slice(0, (DESK - 3) * COLS)).toEqual(bare.slice(0, (DESK - 3) * COLS))
})

test("stickers and faces have it", () => {
  const view = cat({ wear: ["my-a"], own: { "my-a": stillOf(thing()) } })
  for (const id of Object.keys(EMOTIONS) as EmotionId[]) {
    // Glasses or confetti may pass before it, but not all the time.
    const [faces, stickers] = [Array.from({ length: EMOTION_TICKS }, (_, t) => inked(feeling(view, id, t)).length), stickerFrames(JSON.parse(JSON.stringify(appearanceOf(view))), id).map((frame) => frame.filter((color) => color === INK).length)]
    expect(Math.max(...faces), id).toBe(3)
    expect(stickers, id).toEqual(faces)
  }
})

test("a movement shows its last picture to the end", () => {
  expect([0, 1, 9].map((frame) => moveAt(LAMP, LAMP.moves[0], frame).pieces[0].art[0].length)).toEqual([4, 5, 5])
})
