import { expect, test } from "vitest"

import type { Clip } from "../rules"
import { createBrain, type InputEvent } from "./brain"
import { drawCat, type CatView } from "./cat-art"
import { createCinema } from "./cinema"
import { DESK } from "./grid"
import { createMotion } from "./motion"
import { createParcel } from "./parcel"
import { FOLDER, NOTE, PHOTO } from "./parcel-art"

const key = (code: string, more = {}): InputEvent => ({ kind: "key-down", code, repeat: false, meta: false, ctrl: false, alt: false, ...more })
const up = (code: string): InputEvent => ({ kind: "key-up", code })
/** The colour of each cell. */
function drawn(view: CatView) {
  const cells = new Map<string, string>()
  drawCat({ fillStyle: "", clearRect() {}, fillRect(this: { fillStyle: string }, x: number, y: number) { cells.set(`${x},${y}`, this.fillStyle) } } as unknown as CanvasRenderingContext2D, view)
  return cells
}
type Stage = { parcel: ReturnType<typeof createParcel>; brain: ReturnType<typeof createBrain>; clip: (kind: Clip["kind"], from?: Clip["from"]) => void; press: (e: InputEvent) => void }

/** The whole cat, frame by frame, as on the page; `each` is what the user does. */
function play(until: number, each: (stage: Stage, t: number) => void, { wear = [] as CatView["wear"], rest = 60_000, first = "none" as Clip["kind"] } = {}) {
  const [parcel, brain, motion, cinema] = [createParcel(true), createBrain(0, () => rest), createMotion(), createCinema(() => 0)]
  const frames: { t: number; view: CatView; moving: boolean }[] = []
  let count = 1
  parcel.clip({ kind: first, count, from: "start" }, 0)
  for (let t = 0; t <= until; t += 20) {
    const stage: Stage = {
      parcel,
      brain,
      clip: (kind, from = "copy") => parcel.clip({ kind, count: ++count, from }, t),
      press: (e) => (brain.input(e, t), parcel.input(e, t)),
    }
    each(stage, t)
    if (t % 100 === 0) brain.tick(t)
    const { view, moving } = motion(cinema(parcel.view(brain.view(t, wear, false), t), false, t), t)
    frames.push({ t, view, moving })
  }
  const at = (t: number) => frames.find((f) => f.t === t)!
  return { frames, at, pieces: (t: number) => at(t).view.parcel!.pieces }
}
const held = (pieces: readonly { front: boolean; art: readonly string[]; y: number }[]) => pieces.length === 1 && pieces[0].front && pieces[0].y + pieces[0].art.length === DESK + 1
const hidden = (pieces: readonly unknown[]) => pieces.length === 0

test("what is copied is held, goes behind the back, and nothing of it is seen there", () => {
  for (const kind of ["file", "files", "text", "image"] as const) {
    const { pieces, at } = play(8000, ({ clip }, t) => t === 1000 && clip(kind))
    expect(pieces(900)).toEqual([])
    expect(held(pieces(3000)), kind).toBe(true)
    expect(hidden(pieces(6000)), kind).toBe(true)
    expect(at(6000).moving).toBe(false)
    // Nothing of it is seen: the cat is drawn as without it.
    expect(drawn(at(6000).view)).toEqual(drawn({ ...at(6000).view, parcel: null }))
  }
})

test("what was there at the start is out of sight, and an empty clipboard or a password is nothing", () => {
  const { frames, pieces } = play(6000, ({ clip }, t) => t === 4000 && clip("none"), { first: "text" })
  expect(hidden(pieces(1500))).toBe(true)
  expect(frames.filter((f) => f.t < 4000).some((f) => f.view.parcel!.pieces.some((p) => p.front))).toBe(false)
  expect(pieces(5000)).toEqual([])
})

test("the pointer on the paws brings it out to be taken, and passing by does not", () => {
  const stay = play(4600, ({ parcel }, t) => {
    if (t === 1500) parcel.pointer(8, 23, t)
    if (t === 3000) parcel.pointer(40, 0, t)
  }, { first: "file" })
  expect(held(stay.pieces(2600))).toBe(true)
  expect(hidden(stay.pieces(4600))).toBe(true)
  const pass = play(3000, ({ parcel }, t) => {
    if (t === 1500) parcel.pointer(8, 23, t)
    if (t === 1540) parcel.pointer(8, 3, t)
  }, { first: "file" })
  expect(pass.frames.some((f) => f.view.parcel!.pieces.some((p) => p.front))).toBe(false)
  // Neither the head nor what is beside the cat brings it.
  for (const [x, y] of [[8, 13], [0, 18], [18, 22]]) expect(play(3000, ({ parcel }, t) => t === 1500 && parcel.pointer(x, y, t), { first: "file" }).frames.every((f) => hidden(f.view.parcel!.pieces))).toBe(true)
})

test("it is taken out of the paws and not from beside them, and comes back behind the back, or to the paws if nobody wanted it", () => {
  for (const away of [true, false]) {
    const { pieces } = play(8000, ({ parcel, clip }, t) => {
      if (t === 100) clip("file")
      if (t === 2000) {
        expect(parcel.at(8, 22)).toMatchObject({ x: 5, y: 19 })
        expect(parcel.at(20, 22)).toBeNull()
        parcel.take(t)
        expect(parcel.at(8, 22)).toBeNull()
      }
      if (t === 3000) parcel.given(away, t)
          })
    expect(pieces(2500)).toEqual([])
    expect(held(pieces(3200))).toBe(!away)
    expect(hidden(pieces(7000))).toBe(true)
  }
})

test("nobody has to wait for it: whatever it is doing, it is taken from where it is going to be", () => {
  const before: Record<string, (s: Stage, t: number) => void> = {
    hidden: () => {},
    hover: ({ parcel }, t) => t === 2000 && parcel.pointer(8, 23, t),
    paste: (s, t) => t === 2000 && paste(s),
    copy: ({ clip }, t) => t === 2000 && clip("files"),
    drop: ({ clip }, t) => t === 2000 && clip("text", "drop"),
    taken: ({ parcel }, t) => (t === 1500 && parcel.take(t), t === 2000 && parcel.given(true, t)),
    typed: ({ press }, t) => t === 2000 && press(key("KeyF")),
  }
  for (const [name, act] of Object.entries(before)) for (let wait = 0; wait <= 900; wait += 60) {
    const { frames } = play(5000, (stage, t) => {
      act(stage, t)
      if (t === 2000 + wait) {
        // The whole place that brings it out gives it, not only its picture.
        for (const [x, y] of [[8, 23], [2, 20], [13, 26]]) expect(stage.parcel.at(x, y), `${name} ${wait}`).not.toBeNull()
        stage.parcel.take(t)
        expect(stage.parcel.at(8, 23)).toBeNull()
      }
      if (t === 4000) stage.parcel.given(false, t)
    }, { first: "file" })
    expect(frames.filter((f) => f.t >= 2100 + wait && f.t < 4000).every((f) => hidden(f.view.parcel!.pieces)), `${name} ${wait}`).toBe(true)
    expect(held(frames.find((f) => f.t === 4100)!.view.parcel!.pieces), `${name} ${wait}`).toBe(true)
  }
})

test("it is given asleep, too, but not while the cat is carried, and never without anything", () => {
  play(9000, ({ parcel }, t) => t === 9000 && expect(parcel.at(8, 23)).not.toBeNull(), { first: "file", rest: 3000 })
  play(3000, ({ brain, parcel }, t) => {
    if (t >= 1000) brain.carried(0, t)
    if (t === 2000) expect(parcel.at(8, 23)).toBeNull()
  }, { first: "file" })
  play(1000, ({ parcel }) => expect(parcel.at(8, 23)).toBeNull())
  // The head carries the cat.
  play(1000, ({ parcel }) => expect(parcel.at(8, 14)).toBeNull(), { first: "file" })
})

test("what was copied during a paste is what is taken", () => {
  play(3000, (stage, t) => {
    if (t === 2000) paste(stage)
    if (t === 2040) stage.clip("files")
    if (t === 2060) {
      expect(stage.parcel.at(8, 23)!.art).toBe(FOLDER)
      stage.parcel.take(t)
    }
    if (t === 2500) stage.parcel.given(false, t)
    if (t === 3000) expect(stage.parcel.at(8, 23)!.art).toBe(FOLDER)
  }, { first: "text" })
})

test("it is quick: out in a fifth of a second, and pasted in a quarter", () => {
  const out = play(3000, ({ parcel }, t) => t === 1500 && parcel.pointer(8, 23, t), { first: "file" })
  expect(held(out.pieces(1700))).toBe(true)
  const pasted = play(3000, (stage, t) => t === 1500 && paste(stage), { first: "file" })
  expect(flashes(pasted.frames)[0]).toBeLessThanOrEqual(1740)
  expect(hidden(pasted.pieces(1960))).toBe(true)
})

test("pasting drives it into the keyboard every time, and it is there again", () => {
  const { frames, pieces } = play(8000, ({ press }, t) => {
    for (const at of [2000, 2600, 3200]) {
      if (t === at) press(key("KeyV", { meta: true }))
      if (t === at + 60) press(up("KeyV"))
    }
    // Neither of these is pasting.
    if (t === 6000) press(key("KeyV"))
    if (t === 6500) press(key("KeyV", { ctrl: true }))
  }, { first: "text" })
  const flashes = frames.filter((f, i) => f.view.parcel!.flash && !frames[i - 1].view.parcel!.flash).map((f) => f.t)
  expect(flashes).toHaveLength(3)
  expect(hidden(pieces(5000))).toBe(true)
  // Without anything to paste nothing happens.
  expect(play(3000, ({ press }, t) => t === 1000 && press(key("KeyV", { meta: true }))).frames.some((f) => f.view.parcel!.flash)).toBe(false)
})

test("a stick keeps the pointer from what was copied, until something is copied or taken, or it is gone", () => {
  // The pointer comes, goes and comes again.
  const out = (frees: (stage: Stage, t: number) => void) => {
    const { frames } = play(6000, (stage, t) => {
      if (t === 1000) stage.parcel.stick(true, t)
      if (t === 1500 || t === 4500) stage.parcel.pointer(8, 23, t)
      if (t === 2500) stage.parcel.pointer(40, 0, t)
      frees(stage, t)
    }, { first: "file" })
    return [2400, 5900].map((at) => !hidden(frames.find(({ t }) => t === at)!.view.parcel!.pieces))
  }
  expect(out(() => {})).toEqual([false, false])
  expect(out(({ parcel }, t) => t === 3000 && parcel.stick(false, t))).toEqual([false, true])
  expect(out(({ clip }, t) => t === 2600 && clip("files"))).toEqual([false, true])
  expect(out(({ parcel }, t) => t === 2600 && (parcel.take(t), parcel.given(true, t + 100)))).toEqual([false, true])
  // Pulled out of the paws it is all the same.
  play(2000, ({ parcel }, t) => {
    if (t === 1000) parcel.stick(true, t)
    if (t === 1500) expect(parcel.at(8, 23)).not.toBeNull()
  }, { first: "file" })
})

const flashes = (frames: ReturnType<typeof play>["frames"]) => frames.filter((f, i) => i && f.view.parcel!.flash && !frames[i - 1].view.parcel!.flash).map((f) => f.t)
const paste = ({ press }: Stage) => (press(key("KeyV", { meta: true })), press(up("KeyV")))

test("a paste is not lost while the cat wakes up, nor when something else is copied at once", () => {
  const asleep = play(11_000, (stage, t) => t === 9000 && paste(stage), { first: "file", rest: 3000 })
  expect(asleep.at(8900).view.state).toBe("rest")
  expect(flashes(asleep.frames)).toHaveLength(1)
  // A clipboard manager copies and pastes; the app hears of the copy a moment later.
  for (const gap of [40, 200, 400]) {
    const { frames, pieces } = play(5000, (stage, t) => {
      if (t === 2000) paste(stage)
      if (t === 2000 + gap) stage.clip("file")
    }, { first: "text" })
    expect(flashes(frames), `${gap}`).toHaveLength(1)
    expect(held(pieces(4000)), `${gap}`).toBe(true)
    expect(pieces(4000)[0].art[0]).toBe("xxxxx..")
  }
})

test("whoever types on after a paste gets the paws", () => {
  const { at, frames } = play(3500, (stage, t) => {
    if (t === 2000) paste(stage)
    if (t === 2180) stage.press(key("Enter"))
    if (t === 2260) stage.press(up("Enter"))
  }, { first: "text" })
  expect(at(2240).view.press).not.toBeNull()
  expect(flashes(frames)).toHaveLength(1)
})

test("copied right after the last was given away, it stays in the paws", () => {
  const { frames } = play(4000, ({ parcel, clip }, t) => {
    if (t === 100) clip("file")
    if (t === 2000) parcel.take(t)
    if (t === 2400) parcel.given(true, t)
    if (t === 2600) clip("file")
  })
  expect(frames.filter((f) => f.t > 3100).every((f) => held(f.view.parcel!.pieces))).toBe(true)
})

test("paws that are to catch something do not take out what they had", () => {
  const { frames, at } = play(5000, ({ parcel }, t) => {
    if (t === 2000) parcel.over(true)
    if (t >= 2000) parcel.pointer(8, 23, t)
  }, { first: "text" })
  expect(frames.every((f) => hidden(f.view.parcel!.pieces))).toBe(true)
  expect(at(4000).view.hands).toEqual([[3, 23], [12, 23]])
})

test("whoever types gets the paws at once", () => {
  for (const kind of ["file", "files", "text", "image"] as const) for (const typed of [1100, 1300, 1700, 2100, 3500]) {
    const { at, pieces } = play(typed + 2000, ({ clip, press }, t) => {
      if (t === 1000) clip(kind)
      if (t === typed) press(key("KeyF"))
      if (t === typed + 100) press(up("KeyF"))
    })
    expect(at(typed + 60).view.press, `${kind} ${typed}`).not.toBeNull()
    expect(hidden(pieces(typed + 2000)), `${kind} ${typed}`).toBe(true)
  }
})

test("carried, asleep or with a box it holds nothing", () => {
  const carried = play(6000, ({ brain, clip }, t) => {
    if (t === 1000) clip("file")
    if (t >= 2000 && t < 4000) brain.carried(0, t)
    if (t === 4000) brain.carried(null, t)
  })
  expect(carried.pieces(3000)).toEqual([])
  expect(hidden(carried.pieces(6000))).toBe(true)
  expect(play(20_000, () => {}, { first: "file", rest: 6000 }).pieces(20_000)).toEqual([])
})

test("whatever happens to it, nothing jumps", () => {
  const acts: Record<string, (s: Stage, t: number) => void> = {
    paste: ({ press }, t) => (press(key("KeyV", { meta: true })), void t),
    type: ({ press }) => press(key("KeyJ")),
    file: ({ clip }) => clip("file"),
    files: ({ clip }) => clip("files"),
    text: ({ clip }) => clip("text"),
    none: ({ clip }) => clip("none"),
    drop: ({ clip, parcel }, t) => (parcel.pointer(9, 9, t), clip("files", "drop")),
    dropped: ({ clip, parcel }, t) => (parcel.pointer(12, 9, t), clip("text", "drop")),
    grab: ({ brain }, t) => brain.grab(t),
    hover: ({ parcel }, t) => parcel.pointer(8, 23, t),
  }
  // Behind the back at first, or in the paws.
  for (const out of [false, true]) for (const [first, a] of Object.entries(acts)) for (const [second, b] of Object.entries(acts)) for (const gap of [60, 180, 300, 460, 900, 1700, 4200]) {
    const { frames } = play(2000 + gap + 1500, (stage, t) => {
      if (out && t === 500) stage.parcel.pointer(8, 23, t)
      if (t === 2000) a(stage, t)
      if (t === 2000 + gap) b(stage, t)
      if (t % 400 === 0) for (const code of ["KeyV", "KeyJ"]) stage.brain.input(up(code), t)
    }, { first: "file", wear: ["popcorn"] })
    for (let i = 1; i < frames.length; i++) {
      const [was, now] = [frames[i - 1], frames[i]].map((f) => f.view)
      const name = `${out ? "out, " : ""}${first}, ${second} after ${gap} at ${frames[i].t}`
      for (const paw of [0, 1]) if (!now.act || now.act.kind === "land") for (const axis of [0, 1]) expect(Math.abs(now.paws![paw][axis] - was.paws![paw][axis]), `${name}: paw`).toBeLessThanOrEqual(5)
      expect(now.paws![1][0] - now.paws![0][0], `${name}: paws`).toBeGreaterThanOrEqual(3)
      // It comes from the keyboard, from behind the cat or from the pointer, and leaves the same way: never out of nothing in the middle of the chest.
      for (const piece of now.parcel!.pieces) {
        const same = was.parcel!.pieces.filter((p) => p.front === piece.front)
        const near = same.some((p) => Math.abs(p.x - piece.x) <= 4 && Math.abs(p.y - piece.y) <= 4)
        const low = piece.y >= DESK - 3 || !piece.front || piece.x < 3
        if (!near && !low && first !== "drop" && first !== "dropped" && second !== "drop" && second !== "dropped") expect.fail(`${name}: ${JSON.stringify(piece)} after ${JSON.stringify(was.parcel!.pieces)}`)
      }
    }
  }
}, 60_000)

test("a picture is in the paws at once, and is taken from its first frame", () => {
  for (const from of ["copy", "shot"] as const) {
    let first: unknown
    const { pieces, at } = play(8000, ({ clip, parcel }, t) => {
      if (t === 1020) first = parcel.at(8, 23)
      if (t === 1000) clip("image", from)
    })
    expect(first, from).toMatchObject({ art: PHOTO })
    expect(held(pieces(1240)), from).toBe(true)
    expect(at(1240).view.hands, from).not.toBeNull()
    expect(hidden(pieces(6000)), from).toBe(true)
  }
})

test("what is in the clipboard is pasted past a screenshot, and that is in the paws again", () => {
  for (const [when, what] of [[2000, "held"], [7000, "behind the back"], [1060, "on its way"]] as const) {
    const { frames, pieces } = play(when + 5000, ({ clip, press }, t) => {
      if (t === 1000) clip("image", "shot")
      if (t === when) press(key("KeyV", { meta: true }))
    }, { first: "text" })
    const slams = frames.filter(({ t, view }) => t > when && t < when + 300 && view.parcel!.pieces.at(-1)?.art === NOTE)
    expect(slams.length, what).toBeGreaterThan(3)
    expect(frames.some(({ t, view }) => t > when && view.parcel!.flash), what).toBe(true)
    expect(held(pieces(when + 1200)), what).toBe(true)
    expect(pieces(when + 1200)[0].art, what).toBe(PHOTO)
    expect(hidden(pieces(when + 5000)), what).toBe(true)
  }
})

test("pasted twice in a row past a screenshot, it is the clipboard both times", () => {
  const { frames } = play(3000, ({ clip, press }, t) => {
    if (t === 1000) clip("image", "shot")
    if (t === 2000 || t === 2160) press(key("KeyV", { meta: true }))
  }, { first: "text" })
  const slams = (from: number, to: number) => frames.filter(({ t, view }) => t >= from && t < to && view.parcel!.pieces.at(-1)).map(({ view }) => view.parcel!.pieces.at(-1)!.art)
  expect(slams(2060, 2200).every((art) => art === NOTE)).toBe(true)
  expect(slams(2300, 2440).length).toBeGreaterThan(3)
  expect(slams(2300, 2440).every((art) => art === NOTE)).toBe(true)
})

test("with nothing in the clipboard a screenshot stays where it is", () => {
  const { frames } = play(2600, ({ clip, press }, t) => {
    if (t === 1000) clip("image", "shot")
    if (t === 2000) press(key("KeyV", { meta: true }))
  })
  expect(frames.filter(({ t }) => t > 2000).every(({ view }) => held(view.parcel!.pieces) && !view.parcel!.flash)).toBe(true)
})
