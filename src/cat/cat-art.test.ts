import { expect, test } from "vitest"

import { CatFire, COLS, createPainter, drawCat, keyPlace, lookAt, ROWS, type CatView } from "./cat-art"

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
  drawCat(ctx as unknown as CanvasRenderingContext2D, { state: "idle", tick: 5, since: 100, look: [0, 0], typing: false, press: null, ears: [false, false], wear: [], light: false, fire: null, ...view })
  return cells
}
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

test("a key goes down where it is on the keyboard", () => {
  const lit = (code: string) => {
    const still = drawn({ typing: true })
    const place = keyPlace(code)
    const pressed = [...drawn({ typing: true, press: place })].filter(([at, c]) => c === "#3291ff" && still.get(at) !== c)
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
  const lit = (code: string) => [...drawn({ typing: true, press: keyPlace(code) })].find(([, c]) => c === "#3291ff")?.[0]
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
  expect(count(drawn({ wear: ["airpods"] }), "#ffffff")).toBe(4)
  const black = (wear: CatView["wear"]) => count(drawn({ light: true, wear }), "#171717")
  expect(black(["airpods"]) - black([])).toBe(4)
})

test("every accessory stays on the canvas in every state", () => {
  for (const worn of ["airpods", "santa-hat", "crown", "headphones-max", "headphones-mono"] as const)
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
  const paint = createPainter({ fillStyle: "", clearRect: () => painted++, fillRect() {} } as unknown as CanvasRenderingContext2D)
  const still: CatView = { state: "idle", tick: 4, since: 100, look: [0, 0], typing: false, press: null, ears: [false, false], wear: [], light: false, fire: null }
  for (const tick of [4, 5, 6, 7]) paint({ ...still, tick })
  expect(painted).toBe(1)
  // The tail has moved.
  paint({ ...still, tick: 8 })
  expect(painted).toBe(2)
  paint({ ...still, tick: 8, look: [1, 0] })
  expect(painted).toBe(3)
})

// Otherwise a white bud grows into the eye when the cat looks aside.
test("nothing it wears touches its eyes", () => {
  const sets: CatView["wear"][] = [["airpods"], ["airpods", "santa-hat"], ["headphones-max"], ["headphones-mono"], ["santa-hat"], ["crown"]]
  for (const wear of sets) for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const left of [false, true]) for (const right of [false, true]) {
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
  for (const tick of [0, 5]) for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) expect(count(drawn({ tick, look: [x, y], wear: ["airpods"] }), "#ffffff")).toBe(4)
})
