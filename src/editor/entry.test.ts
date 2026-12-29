import { expect, test } from "vitest"

import { inkOf } from "../cat/cat-art"
import type { OwnThing } from "../cat/own"
import { OnHead, OnNeck, THINGS, type Thing } from "../cat/things"
import { t } from "../texts"
import { entryOf } from "./entry"
import * as m from "./model"

const LOOK: m.Place = { kind: "looks", index: 0 }
const read = (entry: string) => Object.entries(new Function("OnHead", "OnNeck", `return {${entry}}`)(OnHead, OnNeck) as Record<string, Thing>)[0]
/** All that there is to see of it, by colours: the letters may be others. */
function seen(thing: Thing) {
  const cells: unknown[] = []
  for (const lies of [false, true]) thing.draw((art, x, y) => art.forEach((line, r) => [...line].forEach((c, i) => c !== "." && cells.push([lies, x + i, y + r, ...inkOf(c)]))), { left: 0, top: 0, desk: 99, lies })
  return cells
}

test("a copy of an app's thing gives that thing back", () => {
  for (const id of m.SIMPLE) {
    const { entry, notes } = entryOf(id, m.copyOf(id))
    const [name, thing] = read(entry)
    expect(name).toBe(id)
    expect(notes[0]).toContain(`"${t.things[id]}, copy"`)
    expect(seen(thing), id).toEqual(seen(THINGS[id]))
    expect(notes.length, id).toBe(Object.keys((THINGS[id] as Thing).variants).length ? 2 : 1)
  }
})

test("empty edges go, and a colour that there is no ink for gets the nearest one, and that is said", () => {
  const drawn = m.paint(m.paint(m.blank(), LOOK, 0, 0, [[8, 6], [9, 6], [2, 2]], "a"), LOOK, 0, 0, [[2, 2]], null)
  const { entry, notes } = entryOf("my-hat", m.setColor({ ...drawn, name: "My “hat”" }, "a", ["#f4d80b", "#f5d90a"]))
  expect(entry).toBe(`  "my-hat": new OnHead(${8 - 2}, ["qq"], ${6 - 10}),`)
  expect(notes).toEqual([expect.stringContaining("My “hat”"), expect.stringContaining("#f4d80b")])
})

test("on the neck it hangs as low as it was drawn, and without a lying picture shows its top", () => {
  const hung = m.hangPiece(m.paint(m.blank(), LOOK, 0, 0, [[8, 19], [8, 20], [9, 21], [9, 22]], "a"), LOOK, 0, "neck")
  const [, thing] = read(entryOf("tag", hung).entry)
  expect(thing.fit({ left: 0, top: 0, desk: 99, lies: false })).toEqual({ art: ["..", "q.", "q.", ".q", ".q"], y: 8 })
  expect(thing.fit({ left: 0, top: 0, desk: 99, lies: true }).art).toEqual(["..", "q.", "q."])
})

test("what cannot be one still picture is refused", () => {
  const cases: [OwnThing, RegExp][] = [
    [m.blank(), /empty/],
    [m.addPiece(m.blank(), LOOK, "neck"), /one piece/],
    [m.hangPiece(m.paint(m.blank(), LOOK, 0, 0, [[3, 3]], "a"), LOOK, 0, "side"), /head or on the neck/],
    [m.addFrame(m.paint(m.blank(), LOOK, 0, 0, [[3, 3]], "a"), LOOK, 0), /stands still/],
    [m.putBehind(m.paint(m.blank(), LOOK, 0, 0, [[3, 3]], "a"), LOOK, 0, true), /behind/],
    [m.hangPiece(m.paint(m.blank(), LOOK, 0, 0, [[3, 3]], "a"), LOOK, 0, "neck"), /above the neck/],
  ]
  for (const [thing, why] of cases) expect(() => entryOf("x", thing)).toThrow(why)
})
