import { expect, test, vi } from "vitest"

import gaze from "../../crates/cat-core/src/gaze.rs?raw"
import { CatFire, COLS, createPainter, drawCat, keyPlace, LIES, lookAt, ROWS, type Accessory, type Act, type CatView, type Look } from "./cat-art"
import { COATS, skinOf, type Coat } from "./coats"
import { EMOTIONS, type EmotionId } from "./emotions"
import { DESK } from "./grid"
import type { OwnFrame } from "./own"
import { HEADPHONES, MITTENS, split, THINGS, type Styled, type Thing, type ThingId, type Variants } from "./things"

/** What is drawn, as "x,y" -> colour. */
function drawn(view: Partial<CatView>) {
  const cells = new Map<string, string>()
  const ctx = {
    fillStyle: "",
    clearRect: () => cells.clear(),
    fillRect(x: number, y: number) {
      if (x < 0 || x >= COLS || y < 0 || y >= ROWS) throw new Error(`off the canvas: ${x},${y}`)
      cells.set(`${x},${y}`, this.fillStyle)
    },
  }
  drawCat(ctx as unknown as CanvasRenderingContext2D, { state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light: false, fire: null, ...view })
  return cells
}
/** Everything it can wear, in every shape. */
const EVERYTHING: Accessory[] = ["airpod-left", "airpod-right", ...Object.keys(HEADPHONES).map((style) => `headphones-${style}` as Styled), "mittens", ...(Object.keys(THINGS) as ThingId[])]
/** What does not lie over the eyes on purpose. */
const CLEAR = EVERYTHING.filter((what) => what !== "popcorn" && what !== "mask")
/** The same shapes in other colours, each with the plain one. */
const DYED = [["mittens", MITTENS.variants] as const, ...(Object.entries(THINGS) as [ThingId, Thing][]).map(([id, thing]) => [id, thing.variants] as const)]
  .flatMap(([id, variants]: readonly ["mittens" | ThingId, Variants]) => Object.keys(variants).map((style) => [id, `${id}-${style}` as Styled] as const))
const FIRES = ["red", "blue", "snow", "ice", "storm", "matrix", "fireworks", "disco"] as const
const count = (cells: Map<string, string>, color: string) => [...cells.values()].filter((c) => c === color).length

test("awake its eyes are open, asleep they are shut, and the keyboard is always there", () => {
  expect(count(drawn({}), "#f5d90a")).toBe(4)
  expect(count(drawn({ state: "rest" }), "#f5d90a")).toBe(0)
  for (const state of ["idle", "rest", "warm", "flow"] as const) expect([...drawn({ state }).keys()].some((k) => k.endsWith(`,${ROWS - 1}`))).toBe(true)
})

test("in the flow the eyes are fire and the fire stays on the board", () => {
  const fire = new CatFire()
  let cells = drawn({ state: "flow", fire })
  for (let tick = 0; tick < 60; tick++) cells = drawn({ state: "flow", tick, fire, wear: tick % 2 ? [] : ["santa-hat"], look: [(tick % 3) - 1, (tick % 2) - 1] })
  expect([...cells.values()].filter((c) => c === "#f5d90a").length).toBeGreaterThan(3)
  expect(count(drawn({ light: true }), "#0070f3")).toBe(2)
  expect(count(drawn({ state: "flow", fire, light: true }), "#0070f3")).toBe(0)
})

test("the fire dies down when the flow ends", () => {
  const fire = new CatFire()
  for (let tick = 0; tick < 30; tick++) drawn({ state: "flow", tick, fire })
  fire.burning = false
  for (let tick = 30; tick < 80; tick++) drawn({ tick, fire })
  expect(fire.out).toBe(true)
})

// The app does not tell of a pointer that moves between them.
test("the eyes turn at the borders that the app knows", () => {
  const [turns, holds] = ["TURNS", "HOLDS"].map((name) => Number(new RegExp(`${name}: f64 = ([\\d_.]+);`).exec(gaze)![1].replaceAll("_", "")))
  const at = (share: number) => [Math.sqrt(1 - share ** 2) * 500, share * 500] as const
  for (const [border, was, before, after] of [[turns, undefined, 0, 1], [turns + holds, [1, 0], 0, 1], [turns - holds, [1, 1], 0, 1]] as const) {
    expect([-1e-6, 1e-6].map((way) => lookAt(...at(border + way), was)[1])).toEqual([before, after])
  }
})

test("a key goes down where it is on the keyboard", () => {
  const lit = (code: string) => {
    const still = drawn({})
    const place = keyPlace(code)
    const pressed = [...drawn({ press: place })].filter(([at, c]) => c === "#3291ff" && still.get(at) !== c)
    expect(pressed).toHaveLength(1)
    return Number(pressed[0][0].split(",")[0])
  }
  expect(lit("KeyQ")).toBeLessThan(lit("KeyT"))
  expect(lit("KeyT")).toBeLessThan(lit("KeyP"))
  expect(lit("Enter")).toBeGreaterThan(lit("KeyT"))
  expect(count(drawn({ press: keyPlace("Space") }), "#3291ff")).toBe(7)
  expect(keyPlace("F5")).toBeNull()
  expect(lit("Numpad5")).toBeGreaterThan(lit("KeyT"))
})

test("on the border between two ways the eyes do not jitter", () => {
  const right = lookAt(300, 0)
  const border = Math.tan(Math.PI / 8) * 300
  expect(lookAt(300, border + 3)).toEqual([1, 1])
  expect(lookAt(300, border + 3, right)).toEqual([1, 0])
  expect(lookAt(300, border - 3, [1, 1])).toEqual([1, 1])
  expect(lookAt(300, 300, right)).toEqual([1, 1])
  expect(lookAt(33, 0)).toEqual([0, 0])
  expect(lookAt(33, 0, right)).toEqual(right)
})

test("it looks nine ways, and the light theme's cat is white", () => {
  const ways = new Set<string>()
  for (const x of [-300, 0, 300]) for (const y of [-300, 0, 300]) ways.add(JSON.stringify([lookAt(x, y), [...drawn({ look: lookAt(x, y) }).entries()]]))
  expect(ways.size).toBe(9)
  expect(lookAt(-900, -100)).toEqual([-1, 0])
  expect(count(drawn({ light: true }), "#ffffff")).toBeGreaterThan(60)
})

test("each ear is held down on its own side", () => {
  const still = drawn({})
  const changed = (ears: [boolean, boolean]) => {
    const now = drawn({ ears })
    return [...new Set([...still.keys(), ...now.keys()])].filter((at) => still.get(at) !== now.get(at)).map((at) => Number(at.split(",")[0]))
  }
  const middle = 8
  expect(Math.max(...changed([true, false]))).toBeLessThan(middle)
  expect(Math.min(...changed([false, true]))).toBeGreaterThan(middle)
  expect(changed([true, true])).toHaveLength(changed([true, false]).length + changed([false, true]).length)
})

test("Ctrl, Alt and Cmd are in the bottom row, on their sides", () => {
  const lit = (code: string) => [...drawn({ press: keyPlace(code) })].find(([, c]) => c === "#3291ff")?.[0]
  expect(lit("ControlLeft")).toBe(`1,${ROWS - 2}`)
  expect(lit("AltLeft")).toBe(`3,${ROWS - 2}`)
  expect(lit("MetaLeft")).toBe(lit("AltLeft"))
  expect(lit("AltRight")).toBe(`13,${ROWS - 2}`)
  expect(lit("ControlRight")).toBe(`15,${ROWS - 2}`)
})

const DARK_CUP = "#ededed"

test("an ear moves only when a button holds it", () => {
  const top = (tick: number) => JSON.stringify([...drawn({ tick })].filter(([at]) => Number(at.split(",")[1]) <= 11))
  expect(new Set(Array.from({ length: 140 }, (_, tick) => top(tick))).size).toBe(1)
})

test("petting folds the ears, but moves no headphones", () => {
  for (const style of Object.keys(HEADPHONES)) for (const light of [false, true]) for (const ears of [[true, false], [false, true]] as [boolean, boolean][]) {
    // Beside the head there is nothing but the cups and the whiskers.
    const beside = (ears: [boolean, boolean]) =>
      [...drawn({ light, ears, act: { kind: "pet", t: 4, touch: true }, wear: [`headphones-${style}` as Styled] })].filter(([at]) => (([x, y]) => y > 12 && y < 20 && (x < 3 || x > 13))(at.split(",").map(Number))).sort().join(" ")
    expect(beside(ears), style).toBe(beside([false, false]))
  }
})

test("petting takes a bud down with its ear", () => {
  const rows = (ears: [boolean, boolean], left: boolean) =>
    [...drawn({ ears, act: { kind: "pet", t: 4, touch: true }, wear: ["airpod-left", "airpod-right"] })].filter(([, c]) => c === "#ffffff").map(([at]) => at.split(",").map(Number)).filter(([x]) => x < 8 === left).map(([, y]) => y)
  for (const left of [true, false]) expect(rows([left, !left], left)).toEqual(rows([false, false], left).map((y) => y + 1))
})

test("a cup goes down one cell with its ear, on its side only", () => {
  const cup = (ears: [boolean, boolean], left: boolean) =>
    Math.max(
      ...[...drawn({ wear: ["headphones-mono"], ears })]
        .filter(([at, c]) => c === DARK_CUP && Number(at.split(",")[0]) < 8 === left)
        .map(([at]) => Number(at.split(",")[1])),
    )
  expect(cup([true, false], true) - cup([false, false], true)).toBe(1)
  expect(cup([true, false], false)).toBe(cup([false, false], false))
  expect(cup([false, true], false) - cup([false, false], false)).toBe(1)
})

test("AirPods are white on the black cat and black on the white one", () => {
  expect(count(drawn({ wear: ["airpod-left", "airpod-right"] }), "#ffffff")).toBe(4)
  const black = (wear: CatView["wear"]) => count(drawn({ light: true, wear }), "#171717")
  expect(black(["airpod-left", "airpod-right"]) - black([])).toBe(4)
})

test("every accessory stays on the canvas in every state", () => {
  for (const worn of EVERYTHING)
    for (const state of ["idle", "rest", "warm", "flow"] as const)
      for (const light of [false, true]) {
        const fire = state === "flow" ? new CatFire() : null
        for (let tick = 0; tick < 60; tick++) {
          const cells = drawn({ state, tick, light, fire, wear: [worn], ears: [tick % 2 === 0, tick % 3 === 0] })
          expect([...cells.values()].every(Boolean)).toBe(true)
        }
      }
})

// In peace nothing else makes WebKit work, and the cat must cost almost nothing.
test("a frame like the one before is not painted again", () => {
  let painted = 0
  const paint = createPainter({ createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: () => painted++ } as unknown as CanvasRenderingContext2D)
  const still: CatView = { state: "idle", tick: 4, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light: false, fire: null }
  for (const tick of [4, 5, 6, 7]) paint({ ...still, tick })
  expect(painted).toBe(1)
  // The tail has moved.
  paint({ ...still, tick: 8 })
  expect(painted).toBe(2)
  paint({ ...still, tick: 8, look: [1, 0] })
  expect(painted).toBe(3)
})

test("a painted frame has the very pixels that are drawn cell by cell", () => {
  let made = 0
  let pixels: Uint8ClampedArray | null = null
  const paint = createPainter({
    createImageData: (w: number, h: number) => (made++, { data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: ({ data }: ImageData, x: number, y: number) => {
      expect([x, y, data.length]).toEqual([0, 0, COLS * ROWS * 4])
      pixels = data
    },
  } as unknown as CanvasRenderingContext2D)
  const still: CatView = { state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light: false, fire: null }
  const own = { pieces: [{ on: "head" as const, x: 0, y: -3, art: ["ab"] }], dye: { a: ["#F5D90A", "#0070f3"], b: ["#000000", "#ffffff"] } satisfies OwnFrame["dye"] }
  const views: Partial<CatView>[] = [
    ...EVERYTHING.map((what) => ({ wear: [what] })),
    ...DYED.map(([, what]) => ({ wear: [what] })),
    ...(Object.keys(COATS) as Coat[]).flatMap((coat) => (["idle", "rest"] as const).map((state) => ({ coat, state }))),
    ...FIRES.flatMap((kind) => (["warm", "flow"] as const).map((state) => ({ kind, state }))),
    ...(Object.keys(EMOTIONS) as EmotionId[]).map((id) => ({ emotion: { id, t: 6 } })),
    { wear: ["my-hat"], own: { "my-hat": own } },
    { press: 0.3, heart: 5 },
  ]
  for (const view of views) for (const light of [false, true]) {
    const fires = [0, 1].map(() => (view.state === "flow" || view.state === "warm" ? Object.assign(new CatFire(), { burning: view.state === "flow", warm: view.state === "warm" }) : null))
    for (let tick = 5; tick < (fires[0] ? 25 : 6); tick++) {
      // Both fires are to be the same one.
      const twin = (fire: CatFire | null, show: (view: CatView) => void) => {
        let seed = tick
        const random = vi.spyOn(Math, "random").mockImplementation(() => (seed = (seed * 16807) % 2147483647) / 2147483647)
        show({ ...still, ...view, light, tick, fire })
        random.mockRestore()
      }
      let cells = new Map<string, string>()
      twin(fires[0], (view) => (cells = drawn(view)))
      twin(fires[1], paint)
      for (let at = 0; at < COLS * ROWS; at++) {
        const color = cells.get(`${at % COLS},${Math.floor(at / COLS)}`)
        if (color) expect(color).toMatch(/^#[0-9a-f]{6}$/i)
        const painted = [...pixels!.subarray(at * 4, at * 4 + 4)].map((byte) => byte.toString(16).padStart(2, "0")).join("")
        if (painted !== (color ? `${color.slice(1).toLowerCase()}ff` : "00000000")) expect.fail(`${JSON.stringify(view)} at ${at}: ${color}, painted ${painted}`)
      }
    }
  }
  expect(made).toBe(1)
})

// Otherwise a white bud grows into the eye when the cat looks aside.
test("nothing it wears touches its eyes, but the glasses and the scarf below them when it looks down", () => {
  const sets: CatView["wear"][] = [["airpod-left", "airpod-right", "santa-hat"], ...CLEAR.map((what) => [what])]
  for (const wear of sets) for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const left of [false, true]) for (const right of [false, true]) {
    if (y > 0 && wear.includes("scarf")) continue
    const pose: Partial<CatView> = { look: [x, y], ears: [left, right] }
    const bare = drawn(pose)
    const eyes = [...bare].filter(([, c]) => c === "#f5d90a").map(([at]) => at.split(",").map(Number))
    expect(eyes).toHaveLength(4)
    const dressed = drawn({ ...pose, wear })
    for (const [ex, ey] of eyes) for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const at = `${ex + dx},${ey + dy}`
      expect(dressed.get(at), `${wear} looking ${x},${y} at ${at}`).toBe(bare.get(at))
    }
  }
})

test("the buds are whole wherever it looks, a blink too", () => {
  for (const tick of [0, 5]) for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) expect(count(drawn({ tick, look: [x, y], wear: ["airpod-left", "airpod-right"] }), "#ffffff")).toBe(4)
})

const acts = Array.from({ length: 180 }, (_, i) => i / 3).map((t): Act[] => [
  { kind: "pet", t, touch: t % 14 < 10 },
  { kind: "yawn", t },
  { kind: "startle", t },
  { kind: "land", t },
  { kind: "carry", t, swing: (t % 13) - 6 },
]).flat()

test("whatever it does in passing, what it wears stays off its open eyes", () => {
  for (const wear of [["airpod-left", "airpod-right", "santa-hat"], ...CLEAR.map((what) => [what])] as CatView["wear"][])
    for (const act of acts) {
      // The crown is as yellow as the eyes.
      const eyes = [...drawn({ act })].filter(([, c]) => c === "#f5d90a").map(([at]) => at)
      const dressed = drawn({ act, wear })
      for (const at of eyes) expect(dressed.get(at)).toBe("#f5d90a")
    }
})

test("the keyboard is gone only while the cat is carried", () => {
  const board = (act: Act) => drawn({ act }).has(`0,${ROWS - 1}`)
  // It goes down and comes up in a tick or so.
  for (const act of acts) if (act.kind !== "carry" || act.t > 1.2) expect(board(act)).toBe(act.kind !== "carry")
})

test("it lies down bit by bit, and asleep nothing moves but the letters", () => {
  const rest = (since: number) => drawn({ state: "rest", since, tick: 0 })
  const crown = (since: number) => Math.min(...[...rest(since)].filter(([, c]) => c === "#000000").map(([at]) => Number(at.split(",")[1])))
  for (let since = 12; since <= LIES; since++) expect(crown(since) - crown(since - 1)).toBeLessThanOrEqual(1)
  // Without the letters z.
  const cat = (since: number) => new Map([...rest(since)].filter(([, c]) => c !== "#8f8f8f"))
  for (let since = LIES; since < LIES + 100; since++) expect(cat(since)).toEqual(cat(LIES))
})

test("carried, only its tail swings", () => {
  const [a, b] = [-9, 9].map((swing) => drawn({ act: { kind: "carry", t: 9, swing } }))
  const moved = [...new Set([...a.keys(), ...b.keys()])].filter((at) => a.get(at) !== b.get(at)).map((at) => Number(at.split(",")[0]))
  expect(moved.length).toBeGreaterThan(0)
  // The right leg ends there.
  expect(Math.min(...moved)).toBeGreaterThan(11)
})

const WOOL: [string, string] = ["#ededed", "#a1a1a1"]
/** How many whole paws there are: their lower rows, an outline, the shade and an outline, with fur above. */
const paws = (cells: Map<string, string>, [fur, shade] = ["#2e2e2e", "#1f1f1f"]) => {
  let count = 0
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const is = (dx: number, dy: number, c: string) => cells.get(`${x + dx},${y + dy}`) === c
    if ([0, 1].every((dx) => is(dx, 0, shade) && is(dx, -1, fur) && is(dx, -2, "#000000")) && (x === 0 || is(-1, 0, "#000000")) && is(2, 0, "#000000")) count++
  }
  return count
}
test("a paw is whole wherever it is, in a mitten too", () => {
  const presses = [...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => n / 7), "ctrl", "alt", "space", "altRight", "ctrlRight"].map((press) => ({ press }))
  for (const pose of [{}, ...presses, { act: { kind: "pet", t: 3, touch: true } }, { act: { kind: "startle", t: 1 } }, { act: { kind: "land", t: 3 } }] as Partial<CatView>[]) {
    expect(paws(drawn(pose)), JSON.stringify(pose)).toBe(2)
    expect(paws(drawn({ ...pose, wear: ["mittens"] }), WOOL), `${JSON.stringify(pose)} in mittens`).toBe(2)
  }
})

test("a paw in the air has an outline below, too, whatever has lifted it", () => {
  const lifted: Partial<CatView>[] = [
    ...[null, 300, 650].map((bite) => ({ wear: ["popcorn"], film: { paused: false, bite } }) as Partial<CatView>),
    ...acts.filter((act) => act.kind !== "carry").map((act) => ({ act })),
    { hands: [[4, DESK - 3], [9, DESK - 4]] },
  ]
  let seen = 0
  for (const pose of lifted) for (const wool of [false, true]) {
    const cells = drawn({ ...pose, wear: [...(pose.wear ?? []), ...(wool ? ["mittens" as const] : [])], coat: wool ? null : "siamese" })
    const [outline, shade] = wool ? ["#000000", WOOL[1]] : [COATS.siamese.o, COATS.siamese.paw[1]]
    for (const [at, color] of cells) {
      const [x, y] = at.split(",").map(Number)
      // The lower row of a paw: the outline, two cells of the shade, the outline.
      if (color !== outline || y + 1 >= DESK || ![1, 2].every((dx) => cells.get(`${x + dx},${y}`) === shade) || cells.get(`${x + 3},${y}`) !== outline) continue
      seen++
      // The other paw may lie over it.
      for (const dx of [1, 2]) expect([outline, shade, COATS.siamese.paw[0], WOOL[0]], `${JSON.stringify(pose)} ${wool} at ${at}`).toContain(cells.get(`${x + dx},${y + 1}`))
    }
  }
  expect(seen).toBeGreaterThan(20)
})

test("the keyboard lies over the cat and what it wears, and only the paws over the keyboard", () => {
  const edge = (cells: Map<string, string>) => Array.from({ length: 17 }, (_, x) => cells.get(`${x},${DESK}`))
  const poses: Partial<CatView>[] = [{}, { state: "rest", since: LIES + 5 }, { state: "rest", since: 24 }, { wear: ["popcorn"] }, ...acts.filter(({ kind, t }) => kind !== "carry" && (kind !== "land" || t > 1)).map((act) => ({ act }))]
  for (const wear of [[], ...CLEAR.map((what) => [what])] as CatView["wear"][]) for (const pose of poses) {
    const cells = edge(drawn({ coat: "ginger", ...pose, wear: [...wear, ...(pose.wear ?? [])] }))
    // A paw that kneads stands on the edge.
    const paws = [COATS.ginger.o, ...COATS.ginger.paw, ...(pose.act?.kind === "pet" ? ["#000000", ...WOOL] : [])]
    expect(cells.every((c) => c === "#000000" || (pose.act?.kind === "pet" && paws.includes(c!))), `${wear} ${JSON.stringify(pose)} ${cells}`).toBe(true)
  }
})

test("two keys go down at once, each under a paw of its own", () => {
  const places = [..."QWERTYUIOPASDFGHJKLZXCVBNM"].map((c) => keyPlace("Key" + c)!).concat("ctrl", "alt", "space", "altRight", "ctrlRight", 0, 1)
  for (const a of places) for (const b of places) {
    if (a === b && typeof a === "string") continue
    const both = drawn({ press: a, second: b })
    const lit = [...both].filter(([, c]) => c === "#3291ff").length
    expect(lit, `${a} ${b}`).toBe((a === "space" ? 7 : 1) + (b === "space" ? 7 : 1))
    // It does not matter which was the first.
    expect(both).toEqual(drawn({ press: b, second: a }))
    // Two whole paws: neither hides the other.
    expect(paws(both), `${a} ${b}`).toBe(2)
    expect(paws(drawn({ press: a, second: b, wear: ["mittens"] }), WOOL), `${a} ${b} in mittens`).toBe(2)
  }
})

test("another colour is the same thing cell for cell", () => {
  expect(DYED).toHaveLength(6 + 6 + 1 + 5)
  for (const [plain, dyed] of DYED) for (const light of [false, true]) for (const pose of [{}, { look: [0, 1] }, { state: "rest", since: LIES + 5 }, { act: { kind: "carry", t: 9, swing: 0 } }] as Partial<CatView>[]) {
    const [bare, first, other] = [[], [plain], [dyed]].map((wear) => drawn({ ...pose, light, wear }))
    expect([...other.keys()].sort(), dyed).toEqual([...first.keys()].sort())
    expect([...other.values()].every((c) => /^#[0-9a-f]{6}$/.test(c)), dyed).toBe(true)
    const changed = [...other].filter(([at, c]) => first.get(at) !== c).map(([at]) => at)
    // Unless it is hidden: a lying cat has no paws before it.
    if ([...first].some(([at, c]) => bare.get(at) !== c)) expect(changed.length, `${dyed} ${JSON.stringify(pose)}`).toBeGreaterThan(0)
    // The cat itself keeps its colours.
    for (const at of changed) expect(first.get(at), `${dyed} at ${at}`).not.toBe(bare.get(at))
  }
})

test("a name with a style is the thing and its style", () => {
  expect(split("octopus-blue" as Accessory)).toEqual({ id: "octopus", style: "blue" })
  expect(split("bow-tie-black-white" as Accessory)).toEqual({ id: "bow-tie", style: "black-white" })
  for (const plain of ["bow-tie", "bow", "santa-hat", "airpod-left"] as Accessory[]) expect(split(plain)).toEqual({ id: plain })
})

test("mittens hide neither eye", () => {
  const face = (pose: Partial<CatView>) => [...drawn(pose)].filter(([, c]) => c === "#8f8f8f" || c === "#f5d90a").map(([at]) => at).sort()
  const poses: Partial<CatView>[] = [{}, ...[0, 1, 2, 3, 4, 5].map((t): Partial<CatView> => ({ act: { kind: "land", t } })), { act: { kind: "carry", t: 9, swing: 0 } }]
  for (const pose of poses) expect(face({ ...pose, wear: ["mittens"] }), JSON.stringify(pose)).toEqual(face(pose))
})

test("the paws lie over everything it wears, whatever it does", () => {
  const presses = [...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => n / 7), "ctrl", "space", "altRight"].flatMap((press) => [{ press }, { press, second: 0.4 }])
  const poses = [{}, ...presses, ...acts.filter((act) => act.t < 40).map((act) => ({ act }))] as Partial<CatView>[]
  for (const pose of poses) {
    const bare = drawn(pose)
    // Mittens change the paws and nothing else, so that is where they are.
    const on = [...drawn({ ...pose, wear: ["mittens"] })].filter(([at, c]) => bare.get(at) !== c).map(([at]) => at)
    for (const what of CLEAR) if (what !== "mittens") {
      const dressed = drawn({ ...pose, wear: [what] })
      for (const at of on) expect(dressed.get(at), `${what} ${JSON.stringify(pose)} at ${at}`).toBe(bare.get(at))
    }
  }
})

test("what is on its neck stays off the keyboard and is seen when it lies, too", () => {
  for (const what of ["scarf", "bow-tie", "bell"] as const) {
    for (const act of [null, ...acts]) {
      const pose: Partial<CatView> = { act }
      const [bare, dressed] = [drawn(pose), drawn({ ...pose, wear: [what] })]
      if (act?.kind !== "carry") for (const [at, c] of dressed) if (Number(at.split(",")[1]) > ROWS - 5) expect(c, `${what} ${JSON.stringify(act)}`).toBe(bare.get(at))
    }
    const lying: Partial<CatView> = { state: "rest", since: LIES + 5 }
    expect(count(drawn({ ...lying, wear: [what] }), "#da2f35")).toBeGreaterThan(3)
  }
})

test("the bunny's ears are of its own fur, and whoever has antlers has a red nose", () => {
  const more = (wear: CatView["wear"], light: boolean, color: string) => count(drawn({ wear, light }), color) - count(drawn({ light }), color)
  expect(more(["bunny-ears"], false, "#2e2e2e")).toBeGreaterThan(8)
  expect(more(["bunny-ears"], true, "#ffffff")).toBeGreaterThan(8)
  expect(more(["antlers"], false, "#da2f35")).toBe(1)
  expect(count(drawn({ wear: ["antlers"], lift: { antlers: 5 } }), "#da2f35")).toBe(0)
})

test("the scarf stays where it is wherever the cat looks, and lies over the eyes", () => {
  const scarf = (look: Look) => {
    const [bare, dressed] = [drawn({ look }), drawn({ look, wear: ["scarf"] })]
    return [...dressed].filter(([at]) => Number(at.split(",")[1]) >= 18 && bare.get(at) !== dressed.get(at)).sort().join(" ")
  }
  for (const x of [-1, 0, 1] as const) for (const y of [-1, 0, 1] as const) {
    expect(scarf([x, y]), `${x},${y}`).toBe(scarf([0, 0]))
    // It does not come up: above it the face is as without it.
    const [bare, dressed] = [drawn({ look: [x, y] }), drawn({ look: [x, y], wear: ["scarf"] })]
    for (const [at, c] of dressed) if (Number(at.split(",")[1]) < 18) expect(c, at).toBe(bare.get(at))
  }
})

test("a coat changes the colours of the cat and nothing else, whatever it does", () => {
  const poses: Partial<CatView>[] = [{}, { look: [1, 1] }, { ears: [true, true] }, { press: "alt", second: 0.4 }, ...Array.from({ length: LIES + 2 }, (_, since) => ({ state: "rest", since }) as const), ...acts.filter((act) => act.t < 30).map((act) => ({ act }))]
  for (const coat of Object.keys(COATS) as Coat[]) for (const light of [false, true]) for (const pose of poses) {
    const [plain, dressed] = [drawn({ ...pose, light }), drawn({ ...pose, light, coat })]
    expect([...dressed.keys()], `${coat} ${JSON.stringify(pose)}`).toEqual([...plain.keys()])
    expect([...dressed.values()].every((c) => /^#[0-9a-f]{6}$/.test(c)), coat).toBe(true)
  }
  // The keyboard goes with the theme.
  const board = (cells: Map<string, string>) => [...cells].filter(([at]) => Number(at.split(",")[1]) > ROWS - 5)
  for (const light of [false, true]) expect(board(drawn({ light, coat: "ginger" }))).toEqual(board(drawn({ light })))
})

test("a coat goes with the cat: its marks are there sitting, hanging and lying", () => {
  const { marks } = COATS.calico
  for (const pose of [{}, { state: "rest", since: LIES }, { state: "rest", since: LIES - 3 }, { act: { kind: "carry", t: 9, swing: 0 } }, { act: { kind: "land", t: 0.6 } }] as Partial<CatView>[]) {
    const cells = drawn({ ...pose, coat: "calico" })
    for (const color of Object.values(marks)) expect(count(cells, color), JSON.stringify(pose)).toBeGreaterThan(8)
  }
})

test("black and white are coats of their own, the others leave the theme to the keyboard", () => {
  expect(skinOf("system", true)).toEqual({ light: true, coat: null })
  expect(skinOf("black", true)).toEqual({ light: false, coat: null })
  expect(skinOf("white", false)).toEqual({ light: true, coat: null })
  expect(skinOf("ragdoll", false)).toEqual({ light: false, coat: "ragdoll" })
})

test("the mask is whole wherever the cat looks: no nose above it, and nothing red through it", () => {
  const BLUE = ["#99ceff", "#52a8ff"]
  const eyes = ["#f5d90a"]
  for (const neck of [[], ["scarf"], ["bow-tie"]] as Accessory[][]) {
    const whole = [...drawn({ wear: [...neck, "mask"] })].filter(([, color]) => BLUE.includes(color))
    expect(whole).toHaveLength(22)
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) {
      const cells = drawn({ wear: [...neck, "mask"], look: [x, y] })
      expect(count(cells, "#8f8f8f"), `the nose at ${x},${y}`).toBe(0)
      expect(count(cells, eyes[0])).toBe(4)
      // Only an open eye may lie over it.
      for (const [at, color] of whole) expect([color, ...eyes], `${neck} ${x},${y}: ${at}`).toContain(cells.get(at))
    }
  }
  // Taken off, it lets the nose out again.
  expect(count(drawn({}), "#8f8f8f")).toBeGreaterThan(0)
})

test("the letters of sleep are of one colour from the first to the last", () => {
  for (const light of [false, true]) {
    const above = (since: number) => [...drawn({ state: "rest", since, light })].filter(([at]) => Number(at.split(",")[1]) < DESK - 12).map(([, color]) => color)
    const colors = new Set(Array.from({ length: 120 }, (_, i) => above(LIES + i)).flat())
    expect([...colors]).toEqual(["#8f8f8f"])
  }
})
