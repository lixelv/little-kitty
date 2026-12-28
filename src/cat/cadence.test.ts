import { expect, test } from "vitest"

import { createBrain, type InputEvent } from "./brain"
import { COLS, frameOf, HIGH, LIES, lowOf, pawPlaces, ROWS, type Accessory, type CatView, type KeyPlace } from "./cat-art"
import { createMotion, FRAME_MS, nextDraw } from "./motion"

/* The cat as the page draws it: at every tick, at every event, and when `nextDraw` says. */

type Brain = ReturnType<typeof createBrain>
type Events = readonly (readonly [at: number, what: (b: Brain, now: number) => void])[]
interface Draw { t: number; view: CatView; crown: number; paws: string; why: "tick" | "event" | "timer" }
interface Setup { events?: Events; phase?: number; rest?: number; wear?: (t: number) => readonly Accessory[]; appear?: boolean; tickJitter?: () => number; late?: () => number }

const PHASES = Array.from({ length: 20 }, (_, i) => i * 5)
const random = (seed: number) => () => (seed = (seed * 48271) % 2147483647) / 2147483647

/** The first row of the left ear. */
function crownOf(view: CatView) {
  const frame = frameOf({ ...view, heart: null })
  return Math.floor(frame.findIndex((c, at) => c === "#000000" && at % COLS < 8) / COLS)
}

function page(until: number, { events = [], phase = 0, rest = 60_000, wear = () => [], appear = false, tickJitter = () => 0, late = () => 0 }: Setup = {}) {
  const [brain, motion] = [createBrain(0, () => rest), createMotion()]
  const draws: Draw[] = []
  let next = Infinity
  const draw = (t: number, why: Draw["why"]) => {
    const { view, moving } = motion(brain.view(t, wear(t), false), t)
    const wait = nextDraw(moving, brain.due(t), t)
    next = wait === null ? Infinity : t + wait + late()
    draws.push({ t, view, crown: crownOf(view), paws: JSON.stringify(view.paws), why })
  }
  if (appear) brain.appear(0)
  draw(0, "event")
  for (let n = 0, e = 0, tick = phase; ; ) {
    const t = Math.min(events[e]?.[0] ?? Infinity, tick, next)
    if (t > until) return draws
    if (t === events[e]?.[0]) {
      events[e++][1](brain, t)
      draw(t, "event")
    } else if (t === tick) {
      brain.tick(t)
      tick = phase + ++n * 100 + tickJitter()
      draw(t, "tick")
    } else draw(t, "timer")
  }
}

const down = (code: string, repeat = false) => (b: Brain, t: number) => b.input({ kind: "key-down", code, repeat, meta: false, ctrl: false, alt: false }, t)
const up = (code: string) => (b: Brain, t: number) => b.input({ kind: "key-up", code } satisfies InputEvent, t)
const tap = (code: string, at: number, long = 60): Events => [[at, down(code)], [at + long, up(code)]]
const buttons = (held: number) => (b: Brain, t: number) => b.input({ kind: "buttons", held }, t)
const grab = (b: Brain, t: number) => b.grab(t)
const point = (b: Brain, t: number) => b.pointer(300, 0, t)
/** What is on the screen at a time. */
const at = (draws: Draw[], t: number) => draws.findLast((d) => d.t <= t)!
const placesOf = (press: KeyPlace | null) => JSON.stringify(pawPlaces(press).places)
/** The most rows the head goes between two draws. */
const biggest = (draws: Draw[], from = 0) => Math.max(0, ...draws.slice(1).map((d, i) => (d.t >= from ? Math.abs(d.crown - draws[i].crown) : 0)))

test("a tap ends when it should, whenever it came between two ticks", () => {
  for (const code of ["KeyP", "KeyL", "KeyA", "KeyF", "KeyY", "Space", "ControlLeft"]) for (const phase of PHASES) {
    const draws = page(1500, { phase, events: tap(code, 1000) })
    const hit = at(draws, 1065).paws
    expect(hit, code).not.toBe(placesOf(null))
    expect(at(draws, 1129).paws, `${code} at ${phase}`).toBe(hit)
    expect(at(draws, 1130 + FRAME_MS).paws, `${code} at ${phase}`).not.toBe(hit)
    expect(at(draws, 1300).paws).toBe(placesOf(null))
  }
})

test("a key goes down in the very draw that tells of it", () => {
  const draws = page(1200, { events: tap("KeyP", 1007) })
  expect(at(draws, 1007).view.press).not.toBeNull()
  expect(at(draws, 1007).paws).not.toBe(placesOf(null))
})

test("nothing is drawn for a tap that is over, nor for a key that is held", () => {
  expect(nextDraw(false, Infinity, 5)).toBeNull()
  expect(nextDraw(true, Infinity, 5)).toBe(FRAME_MS)
  expect(nextDraw(false, 85.5, 5)).toBe(81)
  expect(nextDraw(true, 15, 5)).toBe(10)
  expect(nextDraw(false, 5, 5.2)).toBe(1)
  const timers = (events: Events) => page(4000, { events }).filter((d) => d.why === "timer" && d.t > 1300).length
  const alone = timers([])
  expect(timers(tap("KeyL", 1000))).toBe(alone)
  expect(timers([[1000, down("KeyL")]])).toBe(alone)
})

/** The paws with one pose after the other, each once, and how long each was seen. */
const poses = (draws: Draw[], from: number, to: number) => {
  const seen: { paws: string; ms: number }[] = []
  draws.forEach((d, i) => {
    if (d.t < from || d.t > to) return
    const ms = (draws[i + 1]?.t ?? to) - d.t
    if (seen.at(-1)?.paws === d.paws) seen.at(-1)!.ms += ms
    else seen.push({ paws: d.paws, ms })
  })
  return seen
}

test("the second press of the same place is seen", () => {
  // The last two are other keys, but one on the cat's keyboard.
  for (const [a, b] of [["KeyL", "KeyL"], ["KeyA", "KeyA"], ["KeyP", "KeyP"], ["Space", "Space"], ["KeyE", "KeyR"], ["KeyD", "KeyF"]]) for (let gap = 110; gap <= 200; gap += 10) for (const phase of PHASES) {
    const draws = page(1700, { phase, events: [...tap(a, 1000, 70), ...tap(b, 1000 + gap, 70)] })
    const name = `${a} ${b} after ${gap} at ${phase}`
    const hit = at(draws, 1065).paws
    const seen = poses(draws, 1062, 1000 + gap + 100)
    expect(seen[0].paws, name).toBe(hit)
    expect(seen.at(-1)!.paws, name).toBe(hit)
    const off = seen.slice(1, -1)
    expect(off.length, name).toBeGreaterThan(0)
    // Long enough for a screen to show it.
    expect(off.reduce((sum, { ms }) => sum + ms, 0), name).toBeGreaterThanOrEqual(20)
    expect(off.reduce((sum, { ms }) => sum + ms, 0), name).toBeLessThanOrEqual(gap)
    // It is only once.
    expect(seen.filter(({ paws }) => paws === hit), name).toHaveLength(2)
  }
})

test("a key held down that repeats does not lift the paw", () => {
  const again = Array.from({ length: 30 }, (_, i): Events[number] => [1400 + i * 33, down("KeyL", true)])
  expect(poses(page(2400, { events: [[1000, down("KeyL")], ...again] }), 1040, 2390)).toHaveLength(1)
})

test("a second press moves only the paw that has the key", () => {
  const draws = page(2500, { events: [[1000, down("KeyA")], ...tap("KeyL", 1500), ...tap("KeyL", 1650)] })
  const left = (d: Draw) => JSON.stringify(d.view.paws![0])
  expect(new Set(draws.filter((d) => d.t > 1100).map(left)).size).toBe(1)
  expect(poses(draws, 1545, 1770).length).toBeGreaterThan(2)
})

test("a short click still shows the ear, a carried cat's are free", () => {
  for (const phase of PHASES) {
    const draws = page(1500, { phase, events: [[1000, buttons(1)], [1000, buttons(0)]] })
    expect(at(draws, 1050).view.ears).toEqual([true, false])
    expect(at(draws, 1000 + 100 + FRAME_MS).view.ears).toEqual([false, false])
  }
  const held = page(2000, { events: [[1000, buttons(2)], [1700, buttons(0)]] })
  expect(at(held, 1690).view.ears).toEqual([false, true])
  expect(at(held, 1700).view.ears).toEqual([false, false])
  const taken = page(2000, { events: [[1000, buttons(1)], [1000, grab], [1050, (b, t) => b.carried(null, t)], [1050, buttons(0)]] })
  for (const d of taken.filter((d) => d.t > 1000 && d.t !== 1050)) expect(d.view.ears).toEqual([false, false])
})

test("the head goes a row at a time, whenever it is woken or taken", () => {
  for (let when = 3700; when < 9500; when += 50) for (const [name, what] of Object.entries({ key: down("KeyA"), pointer: point, grab })) for (const slow of [0, 2]) {
    const draws = page(when + 1200, { rest: 6000, events: [[when, what]], late: () => slow })
    expect(biggest(draws, when), `${name} at ${when}, frames of ${FRAME_MS + slow}`).toBeLessThanOrEqual(1)
  }
})

test("a click on the sleeping cat only wakes it, and none makes it jump", () => {
  for (let when = 5900; when < 9500; when += 100) for (const long of [0, 60, 120, 200]) {
    const draws = page(when + long + 1500, { rest: 6000, events: [[when, grab], [when + long, (b, t) => b.carried(null, t)]] })
    // Let go in the air it falls a little.
    expect(biggest(draws, when), `${long} ms at ${when}`).toBeLessThanOrEqual(1)
  }
})

test("taken again as it lands or leaps, it goes on from there", () => {
  for (let after = 0; after < 900; after += 10) {
    const landing = page(3500, { events: [[1000, grab], [1500, (b, t) => b.carried(null, t)], [1500 + after, grab]] })
    expect(biggest(landing, 1000), `${after} after it was let go`).toBeLessThanOrEqual(1)
    const leaping = page(9000 + after + 900, { rest: 6000, events: [[9000, point], [9000 + after, grab]] })
    expect(biggest(leaping, 9000), `${after} after it was woken`).toBeLessThanOrEqual(1)
  }
})

test("woken as it nods it answers the key at once", () => {
  // Its head is two rows down.
  const draws = page(7000, { rest: 6000, events: tap("KeyP", 6550) })
  expect(at(draws, 6549).crown - at(draws, 5000).crown).toBe(2)
  expect(at(draws, 6550).view.press).not.toBeNull()
  expect(at(draws, 6550).paws).not.toBe(placesOf(null))
  expect(at(draws, 6550 + 2 * FRAME_MS).crown).toBe(at(draws, 5000).crown)
})

test("it dozes off as evenly when the ticks are not even", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const next = random(seed * 7919)
    const shake = () => 6 * next() - 3
    expect(biggest(page(9500, { rest: 6000, tickJitter: shake, late: () => 3 * next() }), 5900), `seed ${seed}`).toBeLessThanOrEqual(1)
  }
})

test("it gets up and lands row by row in slower frames, too", () => {
  for (const slow of [0, 1, 2]) for (let phase = 0; phase < 100; phase += 1) {
    const landed = page(3000, { phase, late: () => slow, events: [[1000, grab], [1800, (b, t) => b.carried(null, t)]] })
    expect(biggest(landed, 1000), `landing at ${phase}`).toBeLessThanOrEqual(1)
    const woken = page(10_600, { phase, rest: 6000, late: () => slow, events: [[9500, point]] })
    expect(biggest(woken, 9500), `woken at ${phase}`).toBeLessThanOrEqual(1)
  }
})

test("the first z leaves the head when the cat has lain down", () => {
  const first = (rest: number) => page(rest + 3500, { rest }).find((d) => d.view.state === "rest" && d.view.since >= LIES)!
  const frames = [6000, 6700, 7400, 8300, 9900].map((rest) => frameOf({ ...first(rest).view, tail: "still" }))
  for (const frame of frames) expect(frame).toEqual(frames[0])
  const zs = (since: number) => frameOf({ ...first(6000).view, since }).flatMap((c, i) => (c === "#8f8f8f" || c === "#454545") && Math.floor(i / COLS) < ROWS - 13 && i % COLS > 11 ? [Math.floor(i / COLS)] : [])
  // One letter above the head, then it rises, then the other comes after it.
  expect(new Set(zs(LIES)).size).toBe(3)
  expect(Math.min(...zs(LIES + 8))).toBeLessThan(Math.min(...zs(LIES)))
  expect(new Set(zs(LIES + 22)).size).toBeGreaterThan(3)
})

const HAT = "santa-hat"
const lifts = (draws: Draw[], what: Accessory) => draws.map((d) => (d.view.wear.includes(what) ? (d.view.lift?.[what] ?? 0) : null))

test("what it puts on turns back from where it is", () => {
  for (let stop = 1010; stop < 1280; stop += 10) for (const phase of [0, 15, 30, 70]) {
    const on = page(2000, { phase, wear: (t) => (t >= 1000 && t < stop ? [HAT] : []), events: [[1000, () => {}], [stop, () => {}]] })
    const before = lifts(on.filter((d) => d.t < stop), HAT).at(-1)!
    const after = on.filter((d) => d.t >= stop)
    const way = lifts(after, HAT)
    const there = way.filter((up) => up !== null)
    // From as high as it comes it is simply gone.
    if (before < 12) expect(there[0], `taken off at ${stop}`).toBe(before)
    for (let i = 1; i < there.length; i++) {
      expect(there[i], `taken off at ${stop}`).toBeGreaterThanOrEqual(there[i - 1])
      expect(there[i] - there[i - 1]).toBeLessThanOrEqual(4)
    }
    // Nor does anything wait for what is no longer to be seen.
    expect(after[way.indexOf(null)].t - stop, `taken off at ${stop}`).toBeLessThanOrEqual(200 * (1 - Math.sqrt(before / 12)) + 45)
  }
})

test("what it takes off comes back from where it is", () => {
  for (let back = 1010; back < 1190; back += 10) for (const phase of [0, 15, 30, 70]) {
    const off = page(2000, { phase, wear: (t) => (t < 1000 || t >= back ? [HAT] : []), events: [[1000, () => {}], [back, () => {}]] })
    const before = lifts(off.filter((d) => d.t < back), HAT).at(-1)!
    const way = lifts(off.filter((d) => d.t >= back), HAT)
    expect(way[0], `wanted at ${back}`).toBe(before)
    for (let i = 1; i < way.length; i++) {
      expect(way[i], `wanted at ${back}`).toBeLessThanOrEqual(way[i - 1]!)
      expect(way[i - 1]! - way[i]!).toBeLessThanOrEqual(4)
    }
    expect(way.at(-1)).toBe(0)
  }
})

test("at the start it falls faster and faster, for as long as before", () => {
  const draws = page(1500, { appear: true, phase: 100 }).filter((d) => d.t <= 700)
  const crowns = draws.map((d) => d.crown)
  const ground = page(1500).at(-1)!.crown
  const lands = draws.findIndex((d) => d.view.act?.kind === "land" && d.view.act.t >= 1)
  expect(draws[lands].t).toBeGreaterThanOrEqual(350)
  expect(draws[lands].t).toBeLessThan(350 + 2 * FRAME_MS)
  expect(crowns[lands]).toBeGreaterThan(ground)
  const falls = [0, 1, 2, 3, 4, 5].map((n) => lowOf({ act: { kind: "land", high: true, t: 0.7 * n - HIGH }, state: "idle", since: 0 }))
  expect([falls[0], falls[5]]).toEqual([-26, 1])
  const steps = falls.slice(1).map((low, i) => low - falls[i])
  for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeGreaterThan(steps[i - 1])
  // Then it goes down deeper, a row at a time.
  expect(biggest(draws.slice(lands))).toBeLessThanOrEqual(1)
  expect(Math.max(...crowns.slice(lands))).toBe(ground + 3)
})

test("the bucket of popcorn comes a cell a frame", () => {
  const draws = page(2000, { wear: (t) => (t >= 1000 ? ["popcorn"] : []), events: [[1000, () => {}]] })
  const full = draws.find((d) => d.t > 1000 && d.view.film?.bucket === 8)!
  expect(full.t - 1000).toBeLessThanOrEqual(8 * FRAME_MS + 40)
})
