import { expect, test } from "vitest"

import { frameOf, type CatView } from "../cat/cat-art"
import { COLS, LEFT } from "../cat/grid"
import { stillOf, type OwnThing } from "../cat/own"
import type { ThingId } from "../cat/things"
import * as m from "./model"

const LOOK: m.Place = { kind: "looks", index: 0 }
/** All that is made here: a test of cat-core reads it, too. */
const made: OwnThing[] = []
const make = (thing: OwnThing) => (made.push(thing), thing)

const dots = () => m.paint(m.blank(), LOOK, 0, 0, [[8, 6], [9, 6], [9, 7]], "a")
const dotted = () => make(dots())
const art = (thing: OwnThing, place = LOOK, at = 0, frame = 0) => m.piecesOf(thing, place)[at].frames[frame]
const cat = (thing: OwnThing, look?: string): CatView => ({ state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: ["my-a"], own: { "my-a": stillOf(thing, look) }, light: false, fire: null })

test("what is painted is where it was painted, and the picture is no larger than it must be", () => {
  const thing = dotted()
  expect(art(thing)).toEqual(["aa", ".a"])
  expect([m.letterAt(thing, LOOK, 0, 0, [9, 7]), m.letterAt(thing, LOOK, 0, 0, [8, 7])]).toEqual(["a", null])
  expect(frameOf(cat(thing))[7 * COLS + 9]).toBe("#f5d90a")
  // Up and to the left of what there was, and wiped out again.
  const more = make(m.paint(thing, LOOK, 0, 0, [[5, 4], [-1, 3], [30, 3]], "b"))
  expect(art(more)).toEqual(["b....", ".....", "...aa", "....a"])
  expect(m.paint(more, LOOK, 0, 0, [[5, 4]], null)).toEqual(thing)
  expect(art(make(m.paint(thing, LOOK, 0, 0, [[8, 6], [9, 6], [9, 7]], null)))).toEqual([])
})

test("the bucket fills what touches, up to another colour", () => {
  const ring = m.paint(m.blank(), LOOK, 0, 0, [[5, 5], [6, 5], [7, 5], [5, 6], [7, 6], [5, 7], [6, 7], [7, 7]], "a")
  expect(art(make(m.fill(ring, LOOK, 0, 0, [6, 6], "b")))).toEqual(["aaa", "aba", "aaa"])
  expect(art(make(m.fill(ring, LOOK, 0, 0, [5, 5], "b")))).toEqual(["bbb", "b.b", "bbb"])
  // Nothing around it: the whole canvas but the ring.
  expect(art(make(m.fill(ring, LOOK, 0, 0, [0, 0], "b")))[6]).toBe("bbbbba.abbbbbbbbbbbbbb")
})

test("the other side of the face", () => {
  expect([m.mirrored([8, 3]), m.mirrored([2, 10])]).toEqual([[8, 3], [14, 10]])
})

test("a frame moves by itself or with the others, and never out of sight", () => {
  const two = m.addFrame(dotted(), LOOK, 0)
  const up = make(m.shift(two, LOOK, 0, 1, 0, -1))
  expect([m.letterAt(up, LOOK, 0, 0, [8, 6]), m.letterAt(up, LOOK, 0, 1, [8, 5])]).toEqual(["a", "a"])
  expect(art(up, LOOK, 0, 1)).toEqual(["aa", ".a", ".."])
  const all = make(m.shift(two, LOOK, 0, null, 2, 0))
  expect([0, 1].map((frame) => m.letterAt(all, LOOK, 0, frame, [10, 6]))).toEqual(["a", "a"])
  let far = two
  for (let i = 0; i < 100; i++) far = m.shift(far, LOOK, 0, null, -1, 0)
  expect(m.letterAt(make(far), LOOK, 0, 0, [0, 6])).toBe("a")
})

test("frames are added, moved and dropped in all the pieces at once", () => {
  const pieces = m.addPiece(m.addFrame(dotted(), LOOK, 0), LOOK, "neck")
  expect(m.piecesOf(pieces, LOOK).map(({ frames }) => frames.length)).toEqual([2, 2])
  const drawn = make(m.paint(pieces, LOOK, 1, 1, [[8, 20]], "b"))
  expect(art(m.moveFrame(drawn, LOOK, 1, 0), LOOK, 1, 0)).toEqual(["b"])
  expect(m.moveFrame(drawn, LOOK, 1, 2)).toBe(drawn)
  expect(m.framesOf(m.piecesOf(make(m.dropFrame(drawn, LOOK, 0)), LOOK))).toBe(1)
  let many = drawn
  for (let i = 0; i < 40; i++) many = m.addFrame(many, LOOK, 0)
  expect(m.framesOf(m.piecesOf(make(many), LOOK))).toBe(m.MOST.frames)
  expect(m.dropFrame(m.dropFrame(drawn, LOOK, 0), LOOK, 0).looks[0].pieces[0].frames).toHaveLength(1)
})

test("a piece hung on something else stays where it is, and its part is taken", () => {
  const thing = make(m.hangPiece(dotted(), LOOK, 0, "paw-right"))
  expect(m.letterAt(thing, LOOK, 0, 0, [9, 7])).toBe("a")
  expect(thing.parts).toEqual(["top", "paws"])
  expect(make(m.togglePart(thing, "top")).parts).toEqual(["paws"])
  expect(m.togglePart(m.togglePart(thing, "top"), "paws").parts).toEqual(["paws"])
  expect(make(m.putBehind(thing, LOOK, 0, true)).looks[0].pieces[0].behind).toBe(true)
  expect(m.putBehind(m.putBehind(thing, LOOK, 0, true), LOOK, 0, false)).toEqual(thing)
  expect(make(m.dropPiece(thing, LOOK, 0)).looks[0].pieces).toEqual([])
})

test("the cat that lies may have a picture of its own", () => {
  const thing = m.setLying(m.paint(m.addPiece(m.blank(), LOOK, "neck"), LOOK, 1, 0, [[8, 20]], "a"), LOOK, 1, true)
  const drawn = make(m.paint(thing, LOOK, 1, m.LYING, [[9, 20]], "b"))
  const { frames, lying } = drawn.looks[0].pieces[1]
  expect([frames, lying]).toEqual([[["a."]], ["ab"]])
  expect(m.setLying(drawn, LOOK, 1, false).looks[0].pieces[1].lying).toBeUndefined()
})

test("looks come and go, and the movements between them with them", () => {
  const two = m.renameLook(m.addLook(dotted(), 0), 1, " Out ")
  expect(two.looks.map(({ id, name }) => [id, name])).toEqual([["usual", "Usual"], ["look-2", "Out"]])
  expect(m.renameLook(two, 1, "  ").looks[1].name).toBe("Out")
  const moved = make(m.addMove(m.addMove(two, ["usual", "look-2"]), undefined))
  expect(moved.moves.map(({ id, from, to }) => [id, from, to])).toEqual([["move-1", "usual", "look-2"], ["move-2", undefined, undefined]])
  expect(m.addMove(moved, ["usual", "look-2"])).toBe(moved)
  expect(art(moved, { kind: "moves", index: 0 })).toEqual(["aa", ".a"])
  expect(make(m.dropLook(moved, 1)).moves.map(({ id }) => id)).toEqual(["move-2"])
  // The id of one that was dropped is free, that of one that is there is not.
  const again = m.addLook(m.dropLook(m.addLook(two, 0), 1), 0)
  expect(new Set(again.looks.map(({ id }) => id)).size).toBe(3)
  expect(m.dropLook(m.blank(), 0)).toEqual(m.blank())
  expect(make(m.fillUp(two, 1, true)).looks[1].by).toBe("fill")
  let many = moved
  for (let i = 0; i < 40; i++) many = m.addMove(m.addLook(many, 0))
  expect([make(many).looks.length, many.moves.length]).toEqual([m.MOST.looks, m.MOST.moves])
})

test("a colour is of the whole thing or of one look, and one that goes leaves nothing behind", () => {
  const [thing, letter] = m.addColor(dotted(), ["#111111", "#222222"])!
  expect(letter).toBe("c")
  const two = make(m.setColor(m.addLook(thing, 0), "a", ["#333333", "#444444"], 1))
  expect([m.colorsAt(two, 0).a, m.colorsAt(two, 1).a]).toEqual([["#f5d90a", "#f5d90a"], ["#333333", "#444444"]])
  expect(frameOf(cat(two, "look-2"))[7 * COLS + 9]).toBe("#333333")
  const without = make(m.dropColor(two, "a"))
  expect([art(without), without.looks[1].colors]).toEqual([["..", ".."], {}])
  let many = thing
  for (let next = m.addColor(many, ["#000000", "#000000"]); next; next = m.addColor(many, ["#000000", "#000000"])) [many] = next
  expect(Object.keys(make(many).colors)).toHaveLength(m.MOST.colors)
})

test("a copy of an app's thing looks as that does, sitting and lying", () => {
  for (const id of m.SIMPLE) {
    // The nose of who wears antlers is red, and that is no picture; and what one is oneself nobody covers one's eyes with.
    if (id === "antlers" || id === "scarf") continue
    const copy = make(m.copyOf(id as ThingId))
    for (const light of [false, true]) for (const pose of [{}, { state: "rest" as const, since: 100 }]) for (const look of copy.looks) {
      const style = look.id === "usual" ? id : (`${id}-${look.id}` as ThingId)
      expect(frameOf({ ...cat(copy, look.id), ...pose, light }), `${style} ${light}`).toEqual(frameOf({ ...cat(copy), wear: [style], light, ...pose }))
    }
  }
  make(m.copyOf("scarf"))
  make(m.blankDesk())
})

test("one step back, and forth again; a stroke is one step", () => {
  const [a, b, c] = [m.blank(), dotted(), m.blankDesk()]
  const h = m.did(m.did(m.did(m.begin(a), b), c, true), a)
  expect(m.undo(h).now).toBe(c)
  expect(m.undo(m.undo(h)).now).toBe(a)
  expect(m.undo(m.undo(m.undo(h))).now).toBe(a)
  expect(m.redo(m.undo(h))).toEqual(h)
  expect(m.did(m.undo(h), b).future).toEqual([])
})

test("what is under the cursor is of the piece that is worked on, or else of the topmost one", () => {
  const two = m.paint(m.addPiece(dots(), LOOK, "neck"), LOOK, 1, 0, [[9, 6], [3, 3]], "b")
  const three = m.paint(m.addPiece(two, LOOK, "side"), LOOK, 2, 0, [[3, 3]], "x")
  const under = (at: number, cell: m.Cell) => m.pieceUnder(three, LOOK, at, 0, cell)
  expect([under(0, [9, 6]), under(1, [9, 6]), under(2, [9, 6])]).toEqual([0, 1, 1])
  expect([under(0, [3, 3]), under(1, [3, 3])]).toEqual([2, 1])
  expect(under(0, [0, 0])).toBeNull()
  // Lying, the others have no pictures of their own to change.
  expect(m.pieceUnder(m.setLying(three, LOOK, 1, true), LOOK, 0, m.LYING, [3, 3])).toBe(1)
})

test("a part goes with the last piece that hung there, one where nothing hung stays", () => {
  const hung = (thing: OwnThing) => m.letGo(thing, m.hangPiece(thing, LOOK, 0, "neck")).parts
  expect(hung(dots())).toEqual(["neck"])
  expect(hung(m.togglePart(dots(), "paws"))).toEqual(["paws", "neck"])
  // Another look or a movement still has one there.
  expect(hung(m.addLook(dots(), 0))).toEqual(["top", "neck"])
  expect(hung(m.addMove(dots()))).toEqual(["top", "neck"])
  // What the user says of the parts themselves is no business of the pieces, and there is always one part.
  const ticked = m.togglePart(dots(), "neck")
  expect(m.letGo(dots(), ticked)).toBe(ticked)
  expect(m.letGo(dots(), m.dropPiece(dots(), LOOK, 0)).parts).toEqual(["top"])
})

test("a simple thing uses nothing more, and every other one does", () => {
  expect([m.blank(), dots(), m.blankDesk(), m.copyOf("crown")].map(m.usesMore)).toEqual([false, false, false, false])
  const more = [m.addLook(dots(), 0), m.addLook(m.blankDesk(), 0), m.addMove(dots()), m.addFrame(dots(), LOOK, 0), m.addPiece(dots(), LOOK, "neck"), m.setLying(m.hangPiece(dots(), LOOK, 0, "neck"), LOOK, 0, true), m.dropPiece(dots(), LOOK, 0), m.putBehind(dots(), LOOK, 0, true), m.fillUp(dots(), 0, true)]
  expect(more.map(m.usesMore)).toEqual(more.map(() => true))
})

test("how many cells a colour has, in all the pictures", () => {
  const thing = m.addFrame(m.paint(dots(), LOOK, 0, 0, [[4, 4]], "b"), LOOK, 0)
  expect([m.cellsOf(thing, "a"), m.cellsOf(thing, "b"), m.cellsOf(thing, "w")]).toEqual([6, 2, 0])
  expect(m.cellsOf(m.addMove(thing), "a")).toBe(9)
  expect(m.cellsOf(m.setLying(m.hangPiece(dots(), LOOK, 0, "neck"), LOOK, 0, true), "a")).toBe(6)
})

test("a new thing has a name of its own", () => {
  expect(m.freeName("Hat", [])).toBe("Hat")
  expect(m.freeName("Hat", ["Hat", "Hat 2", "Hat 4"])).toBe("Hat 3")
})

test("a new thing goes where it was asked to, and hangs there", () => {
  for (const part of m.TAKES) {
    const thing = make(m.blank(part))
    expect(thing.parts).toEqual([part])
    for (const { on } of m.piecesOf(thing, LOOK)) expect(m.PART[on]).toBe(part)
  }
  expect(m.piecesOf(m.blank("ears"), LOOK).map(({ on }) => on)).toEqual(["ear-left", "ear-right"])
  // On the face it lies over the eyes: there it was asked for.
  const mask = make(m.paint(m.blank("face"), LOOK, 0, 0, [[LEFT + 3, 13], [LEFT + 9, 13]], "a"))
  expect(frameOf(cat(mask))[13 * COLS + LEFT + 3]).toBe("#f5d90a")
})

test("a keyboard and a picture in one thing", () => {
  const both = make(m.togglePart(dots(), "desk"))
  expect(both.parts).toEqual(["top", "desk"])
  expect(["o", "k", "K", "P"].every((letter) => letter in both.colors)).toBe(true)
  const seen = make(m.setColor(both, "K", ["#123456", "#123456"], null))
  const frame = frameOf(cat(seen))
  expect(frame).toContain("#123456")
  expect(frame[7 * COLS + 9]).toBe("#f5d90a")
  expect(m.togglePart(both, "desk")).toEqual(dots())
  // What was painted with a letter of the keyboard keeps its colour under another one.
  const scarfs = m.togglePart(m.copyOf("sushi"), "desk")
  expect(frameOf(cat(make(scarfs)))).toEqual(frameOf(cat(m.togglePart(scarfs, "desk"))))
})

test("a thing of the app in a file looks as it did", () => {
  const plain: CatView = { ...cat(m.blank()), own: undefined }
  for (const id of m.SIMPLE) for (const light of [false, true]) for (const state of ["idle", "rest"] as const) {
    const file = { [id]: stillOf(m.readyOf(id)) }
    const drawn = frameOf({ ...plain, state, light, wear: [id], own: file })
    expect(drawn, id).toEqual(frameOf({ ...plain, state, light, wear: [id] }))
  }
})

test("what is locked is not there to be changed", () => {
  const scarf = m.readyOf("scarf")
  expect(m.withOpen("scarf", scarf, (id) => id === "scarf").looks.map(({ id }) => id)).toEqual(["usual"])
  expect(m.withOpen("scarf", scarf, () => true)).toBe(scarf)
})

// The last one: `npx vitest run -u` writes it anew.
test("whatever is made here cat-core takes", async () => {
  await expect(`${JSON.stringify(made, null, 1)}\n`).toMatchFileSnapshot("made.json")
})

test("cat-core has the app's things as they came", async () => {
  await expect(`${JSON.stringify(Object.fromEntries(m.SIMPLE.map((id) => [id, m.readyOf(id)])))}\n`).toMatchFileSnapshot("app-things.json")
})

test("a picture that is half out of the canvas can still be painted", () => {
  const wide = m.paint(m.blank("side"), LOOK, 0, 0, Array.from({ length: COLS }, (_, x) => [x, 20] as const), "a")
  const moved = Array.from({ length: 6 }).reduce<OwnThing>((thing) => m.shift(thing, LOOK, 0, null, 1, 0), wide)
  const painted = m.paint(moved, LOOK, 0, 0, [[0, 20]], "b")
  expect(m.letterAt(painted, LOOK, 0, 0, [0, 20])).toBe("b")
  expect(m.letterAt(painted, LOOK, 0, 0, [10, 20])).toBe("a")
  expect(Math.max(...m.piecesOf(painted, LOOK)[0].frames[0].map((row) => row.length))).toBeLessThanOrEqual(COLS)
})

test("each ear and each paw has a piece of its own", () => {
  for (const part of ["ears", "paws"] as const) {
    const thing = m.blank(part)
    const [left, right] = [[2, 8], [18, 8]] as const
    expect([m.pieceAt(thing, LOOK, 0, left), m.pieceAt(thing, LOOK, 0, right), m.pieceAt(thing, LOOK, 1, left), m.pieceAt(thing, LOOK, 1, right)]).toEqual([0, 1, 0, 1])
    // With one of them only there is nowhere else to go.
    expect(m.pieceAt(m.dropPiece(thing, LOOK, 1), LOOK, 0, right)).toBe(0)
  }
  expect(m.pieceAt(m.blank(), LOOK, 0, [18, 8])).toBe(0)
})

test("a look can give up its own colour", () => {
  const two = m.addLook(m.blank(), 0)
  const own = m.setColor(two, "a", ["#010101", "#020202"], 1)
  expect([m.hasOwnColor(own, "a", 1), m.hasOwnColor(own, "a", 0), m.hasOwnColor(own, "b", 1)]).toEqual([true, false, false])
  expect(m.shareColor(own, "a", 1)).toEqual(two)
  expect(m.shareColor(m.setColor(own, "b", ["#030303", "#040404"], 1), "a", 1).looks[1].colors).toEqual({ b: ["#030303", "#040404"] })
})

test("the only part cannot go, and a keyboard needs room for its colours", () => {
  expect([m.canToggle(m.blank(), "top"), m.canToggle(m.blank(), "desk")]).toEqual([false, true])
  let full = m.blank()
  for (let added = m.addColor(full, ["#000000", "#000000"]); added; added = m.addColor(full, ["#000000", "#000000"])) full = added[0]
  expect(m.canToggle(full, "desk")).toBe(false)
})
