import { expect, test, vi } from "vitest"

import type { FireKind, Prize } from "../rules"
import { createBrain } from "./brain"
import { ACTIVE, activeOf } from "./burning"
import { CatFire, drawCat, type Accessory, type Act, type CatView } from "./cat-art"
import { DESKS, type DeskKind } from "./desks"
import { COLS, DESK, ROWS } from "./grid"
import { createMotion } from "./motion"
import { HEADPHONES, THINGS, type Styled, type ThingId } from "./things"

const KINDS: FireKind[] = ["red", "blue", "snow", "ice", "storm", "matrix", "fireworks", "disco"]
/** They may change the fur and the eyes, some only the eyes. */
const COVERS: Partial<Record<FireKind, string[]>> = { snow: ["#2e2e2e", "#1f1f1f", "#f5d90a"], ice: ["#2e2e2e", "#1f1f1f", "#f5d90a"], matrix: ["#f5d90a"], storm: ["#f5d90a"], fireworks: ["#f5d90a"], disco: ["#2e2e2e", "#1f1f1f", "#f5d90a"] }
const EVERYTHING: Accessory[][] = [[], ["airpod-left", "airpod-right", "mittens"], ...Object.keys(HEADPHONES).map((style) => [`headphones-${style}` as Styled]), ...(Object.keys(THINGS) as ThingId[]).map((id) => [id])]

const still: CatView = { state: "flow", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light: false, fire: null }
function frame(view: Partial<CatView>) {
  const cells: (string | null)[] = Array(COLS * ROWS).fill(null)
  const ctx = {
    fillStyle: "",
    clearRect() {},
    fillRect(x: number, y: number) {
      if (x < 0 || x >= COLS || y < 0 || y >= ROWS) throw new Error(`off the canvas: ${x},${y}`)
      cells[y * COLS + x] = this.fillStyle
    },
  }
  drawCat(ctx as unknown as CanvasRenderingContext2D, { ...still, ...view })
  return cells
}
/** What it does while it may burn, tick by tick. */
const acts: ((tick: number) => Act | null)[] = [
  () => null,
  (tick) => ({ kind: "pet", t: tick % 40, touch: tick % 14 < 10 }),
  (tick) => ({ kind: "carry", t: tick % 40, swing: 5 * Math.sin(tick / 3) }),
  (tick) => ({ kind: "land", t: (tick % 40) / 4 }),
  (tick) => ({ kind: "startle", t: (tick % 40) / 4 }),
]

test("whatever it wears and does, all of it is behind the cat: only the frost changes the fur, and some the eyes", () => {
  const wrong: string[] = []
  for (const kind of KINDS) for (const wear of EVERYTHING) for (const act of acts) {
    const fire = new CatFire()
    const covers = COVERS[kind] ?? []
    for (let tick = 0; tick < 60; tick++) {
      const view: Partial<CatView> = { kind, wear, tick, act: act(tick), press: act(tick) ? null : (tick % 9) / 8, ears: [tick % 11 === 0, tick % 13 === 0], look: [(tick % 3) - 1, ((tick >> 2) % 3) - 1] }
      const [bare, burning] = [frame(view), frame({ ...view, fire })]
      bare.forEach((c, i) => {
        if (burning[i] === c) return
        const onKeys = !view.act && i % COLS <= 16 && i >= DESK * COLS
        if (onKeys || !/^#[\da-f]{6}$/.test(burning[i] ?? "") || (c !== null && !covers.includes(c))) wrong.push(`${kind} ${wear} ${view.act?.kind} ${tick}: ${i % COLS},${Math.floor(i / COLS)} was ${c}, is ${burning[i]}`)
      })
    }
  }
  expect(wrong).toEqual([])
})

test("in full swing there is much of it, on the left and on the tail too, and in each theme", () => {
  for (const kind of KINDS) for (const light of [false, true]) {
    const fire = new CatFire()
    let [left, tail] = [0, 0]
    for (let tick = 0; tick < 100; tick++) {
      const [bare, burning] = [frame({ kind, light, tick }), frame({ kind, light, tick, fire })]
      if (tick < 60) continue
      burning.forEach((c, i) => {
        if (c === bare[i]) return
        if (i % COLS <= 4) left++
        if (i % COLS >= 14) tail++
      })
    }
    expect(left / 40, `${kind} on the left`).toBeGreaterThan(20)
    expect(tail / 40, `${kind} on the tail`).toBeGreaterThan(20)
  }
})

test("a key that is down has the colour of the fire, and is seen on every keyboard", () => {
  const boards: Accessory[] = Object.keys(DESKS).map((desk) => `desk-${desk as DeskKind}` as const)
  for (const kind of KINDS) {
    expect(frame({ kind, press: 0.3 })).toContain(ACTIVE[kind][0])
    expect(frame({ kind, press: 0.3, state: "idle" }).filter((color, at) => at >= DESK * COLS && color === ACTIVE[kind][0])).toEqual([])
    for (const light of [false, true]) for (const wear of [[], ...boards.map((desk) => [desk])]) for (const hit of [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9]) {
      const [up, down] = [frame({ kind, light, wear }), frame({ kind, light, wear, press: hit })]
      const keys = down.flatMap((color, at) => (Object.values(ACTIVE[kind]).includes(color!) && at >= (DESK + 1) * COLS && at % COLS < 17 && up[at] !== color ? [at] : []))
      expect(keys.length, `${kind} ${light} ${wear} ${hit}`).toBeGreaterThan(0)
    }
  }
  expect([activeOf("snow", "#454545"), activeOf("snow", "#ffffff"), activeOf("red", "#ffffff")]).toEqual(["#ffffff", "#52a8ff", "#ff990a"])
})

test("it goes out in a few seconds, petted sooner, and nothing stays", () => {
  for (const kind of KINDS) {
    const ticks = (haste: number) => {
      const fire = new CatFire()
      for (let tick = 0; tick < 60; tick++) frame({ kind, tick, fire })
      Object.assign(fire, { burning: false, haste })
      let tick = 60
      while (!fire.out && tick < 200) frame({ kind, state: "idle", tick: tick++, fire })
      expect(frame({ kind, state: "idle", tick, fire })).toEqual(frame({ kind, state: "idle", tick }))
      return tick - 60
    }
    expect(ticks(1), kind).toBeLessThan(50)
    expect(ticks(5), kind).toBeLessThan(ticks(1))
  }
})

test("frames between the ticks do not hurry it", () => {
  for (const kind of KINDS) {
    const fire = new CatFire()
    for (let tick = 0; tick < 200; tick++) {
      fire.burning = tick % 100 < 60
      const view = { kind, tick, fire, press: 0.5 }
      const once = frame(view)
      expect(frame(view), `${kind} ${tick}`).toEqual(once)
    }
  }
})

test("it only begins to freeze before the time comes, and does not burn", () => {
  const changed = (kind: FireKind) => {
    const fire = Object.assign(new CatFire(), { burning: false, warm: true })
    for (let tick = 0; tick < 30; tick++) frame({ kind, state: "warm", tick, fire })
    const bare = frame({ kind, state: "warm", tick: 30 })
    return frame({ kind, state: "warm", tick: 30, fire }).filter((c, i) => c !== bare[i]).length
  }
  expect(KINDS.map(changed).map((n) => n > 0)).toEqual([false, false, true, true, true, true, false, true])
})

test("cold is cold: only the red fire is warm, but for those of many colours", () => {
  const warm = (c: string | null) => c !== null && parseInt(c.slice(1, 3), 16) > parseInt(c.slice(5), 16) + 30 && c !== "#f75f8f"
  for (const kind of KINDS.filter((kind) => kind !== "fireworks" && kind !== "disco")) for (const light of [false, true]) {
    const fire = new CatFire()
    let some = false
    for (let tick = 0; tick < 160; tick++) {
      const [bare, cells] = [frame({ kind, light, tick }), frame({ kind, light, tick, fire })]
      if (tick > 20) some ||= cells.some((c, i) => c !== bare[i] && warm(c))
    }
    expect(some, `${kind} ${light}`).toBe(kind === "red")
  }
})

test("lightning strikes one bolt at a time, so often that two or three are seen, and never fills the picture", () => {
  for (const light of [false, true]) {
    const fire = new CatFire()
    const seen: number[] = []
    for (let tick = 0; tick < 1200; tick++) {
      const bare = frame({ kind: "storm", light, tick })
      const cells = frame({ kind: "storm", light, tick, fire })
      expect(cells.filter((c, i) => c !== bare[i]).length).toBeLessThan((COLS * ROWS) / 2)
      // Just under the cloud each is a run of its own, and only a new one is bright.
      const runs = (colors: string[]) => {
        const row = Array.from({ length: COLS }, (_, x) => colors.includes(cells[6 * COLS + x] ?? ""))
        return row.filter((on, x) => on && !row[x - 1]).length
      }
      expect(runs(["#d9a6ff"]), `${light} ${tick}`).toBeLessThanOrEqual(1)
      if (tick > 60) seen.push(runs(["#d9a6ff", "#a64dff", "#8a2be2"]))
    }
    expect(Math.max(...seen)).toBe(3)
    expect(seen.filter((n) => n >= 2).length / seen.length).toBeGreaterThan(0.85)
  }
})

test("between the columns of code there is air", () => {
  for (const light of [false, true]) {
    const fire = new CatFire()
    const shares: number[] = []
    for (let tick = 0; tick < 600; tick++) {
      const bare = frame({ kind: "matrix", light, tick })
      const cells = frame({ kind: "matrix", light, tick, fire })
      const air = bare.flatMap((c, i) => (c === null ? [i] : []))
      shares.push(air.filter((i) => cells[i] !== null).length / air.length)
    }
    expect(Math.max(...shares)).toBeLessThan(0.6)
    expect(shares.slice(60).reduce((a, b) => a + b) / 540).toBeGreaterThan(0.3)
  }
})

test("whoever chooses another kind sees it begin", () => {
  const fire = new CatFire()
  for (let tick = 0; tick < 60; tick++) frame({ kind: "red", tick, fire })
  for (let tick = 60; tick < 120; tick++) frame({ kind: "ice", tick, fire })
  expect(frame({ kind: "ice", tick: 120, fire }).includes("#ff990a")).toBe(false)
})

test("a heart flies in front of the snow and does not get snowed in", () => {
  const fire = new CatFire()
  const act: Act = { kind: "pet", t: 30, touch: true }
  for (let tick = 0; tick < 60; tick++) frame({ kind: "snow", tick, fire, act })
  const [without, withHeart] = [null, 5].map((heart) => frame({ kind: "snow", tick: 60, fire, act, heart }))
  expect(withHeart.filter((c, i) => c !== without[i]).every((c) => c === "#f75f8f")).toBe(true)
})

test("whoever types fast sets it on fire, and it is gone a while later", () => {
  const brain = createBrain(0)
  let burned = false
  for (let t = 0; t < 40_000; t += 100) {
    if (t < 16_000) {
      brain.input({ kind: "key-down", code: "KeyA", repeat: false, meta: false, ctrl: false, alt: false }, t)
      brain.input({ kind: "key-up", code: "KeyA" }, t + 50)
    }
    brain.tick(t)
    const view = brain.view(t, [], false, "snow")
    frame(view)
    burned ||= view.state === "flow" && view.fire !== null
  }
  expect(burned).toBe(true)
  expect(brain.view(40_000, [], false).fire).toBeNull()
})

/** Plays a whole cat every 100 ms that types from time to time and is given a fire; how much of the picture is effect. */
function live(id: Prize["id"], to: number, types: (t: number) => boolean, each: (brain: ReturnType<typeof createBrain>, t: number, came: number) => void = () => {}, chosen: (t: number) => FireKind | null = () => "red") {
  const brain = createBrain(0, () => 600_000)
  const motion = createMotion()
  const seen: { t: number; kind: FireKind; effect: number; cold: boolean; state: string }[] = []
  let came = Infinity
  for (let t = 0; t < to; t += 100) {
    if (types(t - (came < Infinity ? came : 1e9))) {
      brain.input({ kind: "key-down", code: "KeyA", repeat: false, meta: false, ctrl: false, alt: false }, t)
      brain.input({ kind: "key-up", code: "KeyA" }, t + 50)
    }
    brain.tick(t, false, came < Infinity && t > came + 7500 ? null : { id, rarity: "legendary", at: 1 })
    if (brain.news?.boxed) came = Math.min(came, t)
    each(brain, t, came)
    const { view } = motion(brain.view(t, [], false, chosen(t - came)), t)
    const [bare, all] = [frame({ ...view, fire: null, gift: undefined }), frame({ ...view, gift: undefined })]
    const changed = all.filter((c, i) => c !== bare[i])
    seen.push({ t: t - came, kind: view.kind!, effect: changed.length, cold: changed.some((c) => ["#99ceff", "#cce6ff", "#52a8ff"].includes(c!)), state: view.state })
  }
  return seen
}
/** The most that has gone from one tick to the next, of what is much. */
const falls = (seen: { effect: number }[]) => Math.max(0, ...seen.slice(1).map(({ effect }, i) => (seen[i].effect > 60 ? 1 - effect / seen[i].effect : 0)))

test("a new fire is not seen before the cat has caught it", () => {
  for (const id of ["fire-snow", "fire-ice"] as const) {
    const seen = live(id, 9000, (t) => t > 200 && t < 3400)
    expect(seen.some(({ t, state }) => t > 2000 && t < 3400 && state !== "idle")).toBe(true)
    expect(seen.filter(({ t, cold }) => t >= 0 && t < 3400 && cold)).toEqual([])
  }
})

test("no fire ever goes in one blow: not when the cat is taken, not when the trial is over, not when another is chosen", () => {
  for (const id of ["fire-blue", "fire-snow", "fire-ice", "fire-storm", "fire-matrix", "fire-fireworks", "fire-disco"] as const) {
    const taken = live(id, 14_000, () => false, (brain, t, came) => t === came + 6000 && brain.grab(t))
    expect(Math.max(...taken.map(({ effect }) => effect)), id).toBeGreaterThan(60)
    expect(falls(taken), `${id}, taken`).toBeLessThan(0.75)
    // Typing on, it keeps the new one for as long as it burns.
    const on = live(id, 60_000, (t) => t > 8000 && t < 46_000 && t % 200 === 0)
    expect(on.filter(({ t, state }) => t > 37_000 && t < 46_000 && state === "flow").every(({ kind }) => kind === fireOf(id)), id).toBe(true)
    expect(on.at(-1)!.kind, id).toBe("red")
    expect(falls(on), `${id}, over`).toBeLessThan(0.75)
  }
  for (const from of KINDS) for (const to of KINDS) {
    const fire = new CatFire()
    const sizes = Array.from({ length: 140 }, (_, tick) => {
      const view = { kind: tick < 70 ? from : to, tick }
      const bare = frame(view)
      return { effect: frame({ ...view, fire }).filter((c, i) => c !== bare[i]).length }
    })
    expect(falls(sizes), `${from} to ${to}`).toBeLessThan(0.75)
    expect(sizes.at(-1)!.effect).toBeGreaterThan(60)
  }
})
const fireOf = (id: string) => id.slice(5)

test("without a kind it does not burn at all, and what burnt goes out by and by", () => {
  const typing = (t: number) => t > 8000 && t % 200 === 0
  // The box is over by then; the trial of the new one is not.
  const cold = live("bow", 60_000, typing, undefined, () => null).filter(({ t }) => t > 8000)
  expect(cold.length).toBeGreaterThan(300)
  expect(cold.every(({ effect, state }) => effect === 0 && state === "idle")).toBe(true)
  const taken = live("bow", 60_000, typing, undefined, (t) => (t < 30_000 ? "ice" : null))
  expect(taken.find(({ t }) => t === 29_900)!.effect).toBeGreaterThan(60)
  expect(taken.find(({ t }) => t === 30_200)!.kind).toBe("ice")
  expect(falls(taken)).toBeLessThan(0.75)
  expect(taken.at(-1)!.effect).toBe(0)
})

test("embers and smoke do not settle on what it wears", () => {
  for (const wear of EVERYTHING) for (const kind of ["red", "blue"] as const) {
    const [bare, dressed] = [frame({ state: "idle" }), frame({ state: "idle", wear })]
    for (let tick = 0; tick < 48; tick++) {
      const warm = frame({ state: "warm", tick, wear, kind, tail: "up" })
      const base = frame({ state: "idle", tick, wear, tail: "up" })
      const eyes = (i: number) => dressed[i] === "#f5d90a" && bare[i] === "#f5d90a"
      const spoiled = dressed.flatMap((c, i) => (i % COLS < 14 && c && c !== bare[i] && base[i] === c && !eyes(i) && warm[i] !== c ? [`${i % COLS},${Math.floor(i / COLS)}`] : []))
      expect(spoiled, `${wear} ${tick}`).toEqual([])
    }
  }
})

test("ice that was only warm for a while grows whole at once again", () => {
  for (let run = 0; run < 40; run++) {
    const fire = new CatFire()
    for (let tick = 0; tick < 60; tick++) frame({ kind: "ice", tick, fire })
    Object.assign(fire, { burning: false, warm: true })
    for (let tick = 60; tick < 90; tick++) frame({ kind: "ice", state: "warm", tick, fire })
    Object.assign(fire, { burning: true, warm: false })
    let most = 0
    for (let tick = 90; tick < 98; tick++) {
      const bare = frame({ kind: "ice", tick })
      // The big one stands over the middle of the head.
      most = Math.max(most, frame({ kind: "ice", tick, fire }).filter((c, i) => !bare[i] && c && i % COLS >= 8 && i % COLS <= 9 && i < 12 * COLS).length)
    }
    expect(most).toBeGreaterThan(9)
  }
})

test("it is not out while anything of it is left", () => {
  for (const kind of KINDS) for (let run = 0; run < 120; run++) {
    const fire = new CatFire()
    let tick = 0
    for (; tick < 4 + (run % 24); tick++) frame({ kind, tick, fire })
    Object.assign(fire, { burning: false, haste: 4 })
    while (!fire.out && tick < 200) frame({ kind, state: "idle", tick: tick++, fire })
    expect(frame({ kind, state: "idle", tick: tick - 1, fire }), `${kind} ${run}`).toEqual(frame({ kind, state: "idle", tick: tick - 1 }))
    expect(tick).toBeLessThan(200)
  }
})

/** The same chances for both of two fires, that they may be compared. */
function chances(seed: number, run: () => void) {
  const random = vi.spyOn(Math, "random").mockImplementation(() => (seed = (seed * 16807) % 2147483647) / 2147483647)
  run()
  random.mockRestore()
}

// The paws move between ticks, the fire does not: it is drawn anew only when what it lies on has changed.
test("between ticks the fire follows the cat, whatever was drawn before", () => {
  const looks: Partial<CatView>[] = [{}, { press: 0.3 }, { press: 0.3 }, { wear: ["crown"] }, { coat: "ginger" }, { act: { kind: "pet", t: 3, touch: true } }, { state: "warm" }, {}]
  for (const kind of KINDS) for (const light of [false, true]) {
    const [often, once] = [new CatFire(), new CatFire()]
    for (let tick = 0; tick < 70; tick++) {
      // It is told of the end in the middle of a tick, as the brain tells it, and petted a little later.
      const tell = (late: boolean) => {
        for (const fire of [often, once]) Object.assign(fire, { burning: tick < (late ? 40 : 41), warm: tick === 50 && late, haste: tick > 55 && late ? 5 : 1 })
      }
      const view = { kind, light, tick }
      tell(false)
      for (const fire of [often, once]) chances(tick + 1, () => frame({ ...view, fire }))
      tell(true)
      for (const [i, look] of looks.entries()) {
        const seen = frame({ ...view, ...look, fire: often })
        // Hearts and boxes are drawn over it: they do not stay.
        frame({ ...view, ...look, fire: often, heart: 5 })
        expect(frame({ ...view, ...look, fire: often }), `${kind} ${light} ${tick} ${i}`).toEqual(seen)
        if (i === tick % looks.length) expect(frame({ ...view, ...look, fire: once }), `${kind} ${light} ${tick} ${i}`).toEqual(seen)
      }
    }
  }
})

test("over the same cat it is not computed twice in a tick", () => {
  const fire = new CatFire()
  for (let tick = 0; tick < 30; tick++) frame({ tick, fire })
  const hypot = vi.spyOn(Math, "hypot")
  const work = (view: Partial<CatView>) => {
    hypot.mockClear()
    frame({ tick: 30, fire, ...view })
    return hypot.mock.calls.length > 0
  }
  expect([{}, {}, { look: [1, 0] as const }, { look: [1, 0] as const }, {}, { tick: 31 }].map(work)).toEqual([true, false, true, false, true, true])
  hypot.mockRestore()
})
