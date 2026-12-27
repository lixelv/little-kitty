import { expect, test } from "vitest"

import { BUCKET_UP, drawCat, GLASSES_UP, ROWS, type CatView, type Place } from "./cat-art"
import { createCinema } from "./cinema"
import { createMotion } from "./motion"

const still: CatView = { state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: ["popcorn"], light: false, fire: null }

/** The colours of a frame, "x,y" -> colour. */
function drawn(view: CatView) {
  const cells = new Map<string, string>()
  drawCat({ fillStyle: "", clearRect() {}, fillRect(this: { fillStyle: string }, x: number, y: number) { cells.set(`${x},${y}`, this.fillStyle) } } as unknown as CanvasRenderingContext2D, view)
  return cells
}
const lens = (view: CatView) => [...drawn(view)].filter(([, c]) => c === "#ff6166").map(([at]) => Number(at.split(",")[1]))

test("it eats seldom, at odd times, and only while the film goes on and nobody types", () => {
  let seed = 7
  const cinema = createCinema(() => (seed = (seed * 48271) % 2147483647) / 2147483647)
  const bites = (from: number, to: number, view: CatView, paused = false) => {
    const at: number[] = []
    let was = true
    for (let t = from; t < to; t += 20) {
      const eats = cinema(view, paused, t).film!.bite !== null
      if (eats && !was) at.push(t)
      was = eats
    }
    return at
  }
  const all = bites(0, 300_000, still)
  const gaps = all.slice(1).map((t, i) => t - all[i])
  expect(Math.min(...gaps)).toBeGreaterThanOrEqual(6000)
  expect(Math.max(...gaps)).toBeLessThanOrEqual(17_100)
  expect(new Set(gaps).size).toBeGreaterThan(gaps.length / 2)
  expect(bites(300_000, 400_000, still, true)).toEqual([])
  expect(bites(400_000, 500_000, { ...still, press: 0.5 })).toEqual([])
  expect(bites(500_000, 600_000, { ...still, act: { kind: "carry", t: 9, swing: 0 } })).toEqual([])
  expect(createCinema()({ ...still, wear: [] }, false, 0).film).toBeUndefined()
})

test("on a pause the glasses go up on the forehead, and the eyes are seen", () => {
  const motion = createMotion()
  const at = (t: number, paused: boolean) => motion({ ...still, film: { paused, bite: null } }, t)
  const down = Math.min(...lens(at(0, false).view))
  expect([...drawn(at(20, false).view).values()].filter((c) => c === "#f5d90a").length).toBeLessThan(8)
  let was = down
  for (let t = 1000; t < 1500; t += 20) {
    const now = Math.min(...lens(at(t, true).view))
    expect(was - now).toBeLessThanOrEqual(1)
    was = now
  }
  expect(down - was).toBe(GLASSES_UP)
  expect(at(1520, true).moving).toBe(false)
  expect(drawn(at(1520, true).view).get("6,15")).toBe("#f5d90a")
})

test("the bucket comes out of the keyboard and goes back, and nothing at the film jumps", () => {
  const cinema = createCinema(() => 0)
  const motion = createMotion()
  const seen = new Set<number>()
  let paws: readonly [Place, Place] | undefined
  let bucket = 0
  for (let t = 0; t < 40_000; t += 20) {
    // A film with a pause, some typing, a hand that takes the cat, and the end.
    const view: CatView = {
      ...still,
      wear: t > 1000 && t < 36_000 ? ["popcorn"] : [],
      press: t > 14_000 && t < 15_000 ? 0.1 : null,
      act: t > 20_000 && t < 23_000 ? { kind: "carry", t: (t - 20_000) / 100, swing: 0 } : null,
    }
    const now = motion(cinema(view, t > 26_000 && t < 30_000, t), t).view
    const cells = drawn(now)
    seen.add(now.film!.bucket!)
    expect(Math.abs(now.film!.bucket! - bucket)).toBeLessThanOrEqual(1)
    bucket = now.film!.bucket!
    // It goes behind the keyboard, not over it.
    if (!view.act && view.press === null) for (let y = ROWS - 4; y < ROWS; y++) expect(cells.get(`5,${y}`), `${t}`).not.toBe("#da2f35")
    if (paws && !view.act) for (const i of [0, 1]) for (const axis of [0, 1]) expect(Math.abs(now.paws![i][axis] - paws[i][axis]), `paw ${i} at ${t}`).toBeLessThanOrEqual(3)
    paws = now.paws
  }
  expect([...seen].sort((a, b) => a - b)).toEqual(Array.from({ length: BUCKET_UP + 1 }, (_, i) => i))
  expect(bucket).toBe(0)
})
