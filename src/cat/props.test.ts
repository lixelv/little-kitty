import { expect, test } from "vitest"

import type { AppState } from "../rules"
import { createBrain, type InputEvent } from "./brain"
import { frameOf, type Accessory, type CatView } from "./cat-art"
import { createMotion } from "./motion"
import { createParcel } from "./parcel"
import { createProps, type Prop } from "./props"
import { createDrive } from "./props/drive"

type News = Partial<Pick<AppState, "drive">>
const key = (code: string): InputEvent => ({ kind: "key-down", code, repeat: false, meta: false, ctrl: false, alt: false })
const quiet: News = { drive: { state: "none", pulled: 0 } }
interface Stage { tell: (news: News) => void; press: (code: string) => void; copy: () => void; brain: ReturnType<typeof createBrain> }

/** The whole cat with its things, every 20 ms. */
function play(until: number, each: (stage: Stage, t: number) => void, { rest = 60_000, first = {} as News, light = false, wear = null as Accessory[] | null } = {}) {
  const [brain, parcel, motion, props] = [createBrain(0, () => rest), createParcel(true), createMotion(), createProps([createDrive()])]
  let state = { ...quiet, ...first } as AppState
  const frames: { t: number; view: CatView; moving: boolean; opens: boolean }[] = []
  parcel.clip({ kind: "none", count: 1, from: "start" }, 0)
  props.see(state, 0)
  for (let t = 0; t <= until; t += 20) {
    each({
      brain,
      tell: (news) => props.see((state = { ...state, ...news }), t),
      copy: () => parcel.clip({ kind: "file", count: 2, from: "copy" }, t),
      press: (code) => (brain.input(key(code), t), parcel.input(key(code), t), props.input(key(code), t)),
    }, t)
    if (t % 100 === 0) brain.tick(t)
    const { view, moving } = motion(props.view(parcel.view(brain.view(t, wear ?? (state.drive.state === "none" ? [] : ["usb"]), light), t), t), t)
    frames.push({ t, view, moving, opens: props.opens(18, 28) })
  }
  const at = (t: number) => frames.find((f) => f.t === t)!
  return { frames, at, pieces: (t: number) => at(t).view.parcel?.pieces ?? [] }
}
const plugged: News = { drive: { state: "in", pulled: 0 } }

test("whoever types gets the paws in the same frame", () => {
  const { at } = play(2000, ({ tell, press }, t) => {
    if (t === 1000) tell(plugged)
    if (t === 1400) press("KeyA")
  })
  expect(at(1380).view.hands).not.toBeNull()
  expect(at(1400).view.hands).toBeNull()
  expect(at(1400).view.press).not.toBeNull()
})

test("one thing at a time: what was copied goes first", () => {
  const { pieces } = play(3000, ({ tell, copy }, t) => {
    if (t === 1000) tell(plugged)
    if (t === 1300) copy()
  })
  expect(pieces(1280)).toHaveLength(1)
  for (const t of [1400, 1700, 2100]) expect(pieces(t), `${t}`).toHaveLength(1)
  expect(pieces(2100)[0].dye).toBeUndefined()
})

test("asleep or in the air it holds nothing", () => {
  const asleep = play(9000, ({ tell }, t) => t === 7000 && tell(plugged), { rest: 1000 })
  expect(asleep.at(7000).view.state).toBe("rest")
  expect(asleep.frames.every(({ view }) => !view.parcel?.pieces.length)).toBe(true)
  const carried = play(2000, ({ tell, brain }, t) => {
    if (t === 900) brain.grab(t)
    if (t === 1000) tell(plugged)
  })
  expect(carried.frames.every(({ view }) => !view.parcel?.pieces.length)).toBe(true)
})

test("a stick is held, then stands beside the keyboard until it is taken out", () => {
  const { pieces, at } = play(9000, ({ tell }, t) => {
    if (t === 1000) tell({ drive: { state: "in", pulled: 0 } })
    if (t === 7000) tell({ drive: { state: "none", pulled: 0 } })
  })
  expect(at(3000).view.hands).not.toBeNull()
  expect(pieces(6000)).toMatchObject([{ beside: true, x: 17 }])
  expect(at(6000).moving).toBe(false)
  expect(at(6000).view.hands ?? null).toBeNull()
  expect(at(7300).view.act).toBeNull()
  expect(pieces(7300)).toEqual([])
})

test("the stick can be opened where it is, in the paws and beside the keyboard, and only while there is one", () => {
  const { at, frames } = play(9000, ({ tell }, t) => {
    if (t === 1000) tell({ drive: { state: "in", pulled: 0 } })
    if (t === 7000) tell({ drive: { state: "none", pulled: 0 } })
  })
  expect([900, 3000, 6000, 8000].map((t) => at(t).opens)).toEqual([false, false, true, false])
  // From here on it is a piece like any other.
  expect(frames.every(({ view }) => !view.wear.includes("usb"))).toBe(true)
  // The one that always stands there is nobody's.
  expect(play(1000, () => {}, { wear: ["usb"] }).at(900)).toMatchObject({ opens: false, view: { parcel: { pieces: [{ beside: true }] } } })
})

test("without the stick among its things it knows nothing of it", () => {
  const { frames } = play(5000, ({ tell }, t) => {
    if (t === 1000) tell({ drive: { state: "in", pulled: 0 } })
    if (t === 3000) tell({ drive: { state: "none", pulled: 1 } })
  }, { wear: [] })
  expect(frames.every(({ view }) => !view.act && !view.parcel?.pieces.length)).toBe(true)
})

test("one that was there before the cat stands there at once, and pulled out it frightens the cat once", () => {
  const { pieces, frames } = play(5000, ({ tell }, t) => {
    if (t === 2000) tell({ drive: { state: "in", pulled: 1 } })
    if (t === 2020) tell({ drive: { state: "none", pulled: 1 } })
  }, { first: { drive: { state: "in", pulled: 0 } } })
  expect(pieces(1000)).toMatchObject([{ beside: true }])
  const scared = frames.filter(({ view }) => view.act?.kind === "startle").map(({ t }) => t)
  expect([scared[0], scared.at(-1)]).toEqual([2000, 2560])
  expect(pieces(3000)).toEqual([])
})

test("the eyes are seen over whatever it holds", () => {
  const all: News[] = [plugged]
  for (const news of all) for (const light of [false, true]) {
    const { frames } = play(6000, ({ tell }, t) => t === 1000 && tell(news), { light })
    for (const { view, t } of frames) if (view.eyes === "open") {
      const with_ = frameOf(view)
      const eyes = frameOf({ ...view, parcel: null, hands: null, paws: undefined }).flatMap((c, i) => (["#f5d90a", "#0070f3", "#ff990a"].includes(c ?? "") && i < 20 * 22 ? [i] : []))
      expect(eyes.length).toBeGreaterThan(2)
      expect(eyes.every((i) => with_[i]), `${t}`).toBe(true)
      const bare = frameOf({ ...view, parcel: null, hands: null, paws: undefined })
      expect(eyes.map((i) => with_[i])).toEqual(eyes.map((i) => bare[i]))
    }
  }
})

test("only the first in order is seen", () => {
  const holds = (x: number, more: Partial<Prop> = {}): Prop => ({ see() {}, view: () => ({ pieces: [{ art: ["x"], x, y: 20, front: true }], hands: null, moving: false }), ...more })
  const view = createBrain(0).view(0, [], false)
  expect(createProps([holds(1), holds(2)]).view(view, 0).parcel!.pieces.map(({ x }) => x)).toEqual([1])
  const copied = { ...view, parcel: { pieces: [{ art: ["x"], x: 9, y: 20, front: true }], flash: false, moving: false } }
  expect(createProps([holds(1)]).view(copied, 0).parcel!.pieces.map(({ x }) => x)).toEqual([9])
})
