import { expect, test } from "vitest"

import type { OwnThing } from "../cat/own"
import type { OwnId } from "../rules"
import * as m from "./model"
import { createSession } from "./session"

const LOOK: m.Place = { kind: "looks", index: 0 }
const dot = (thing: OwnThing, x: number) => m.paint(thing, LOOK, 0, 0, [[x, 6]], "a")
/** An app that answers only when it is told to. */
function app() {
  const files = new Map<OwnId, OwnThing>()
  const calls: string[] = []
  const waiting: (() => void)[] = []
  const it = {
    files, calls, waiting, broken: false, slow: false, worn: false, made: 0, said: [] as (string | null)[],
    save: async (id: OwnId | null, thing: OwnThing) => {
      const name = id ?? (`my-${files.size + 1}` as OwnId)
      calls.push(id ? "save" : "make")
      const broken = it.broken
      if (it.slow) await new Promise<void>((done) => waiting.push(done))
      if (broken) throw "No space"
      files.set(name, thing)
      return name
    },
    drop: async (id: OwnId) => void (calls.push("drop"), files.delete(id)),
    isWorn: () => it.worn,
    onMade: () => void it.made++,
    onFailed: (error: string | null) => void it.said.push(error),
  }
  return it
}
const later = () => new Promise((done) => setTimeout(done))

test("a new one is made once, with the first change, and the rest goes after it", async () => {
  const to = app()
  const session = createSession(null, m.blank(), to)
  expect(await session.flush()).toBe(true)
  expect(to.calls).toEqual([])
  to.slow = true
  session.now = dot(session.now, 3)
  const first = session.flush()
  session.now = dot(session.now, 5)
  const second = session.flush()
  expect(to.calls).toEqual(["make"])
  to.waiting.shift()!()
  await later()
  expect([to.calls, session.id, to.made]).toEqual([["make", "save"], "my-1", 1])
  to.waiting.shift()!()
  expect(await Promise.all([first, second])).toEqual([true, true])
  expect(to.files.get("my-1")).toBe(session.now)
})

test("what could not be saved is not thought saved: the next change and leaving try again", async () => {
  const to = app()
  const session = createSession(null, m.blank(), to)
  to.broken = true
  session.now = dot(session.now, 3)
  expect([await session.flush(), session.id, to.said]).toEqual([false, null, ["No space"]])
  // Whatever the app tells meanwhile is not taken for ours.
  expect(session.heard(m.blank())).toBe(false)
  to.broken = false
  await session.end()
  expect(to.files.get("my-1")).toBe(session.now)
  // It is over: what was said about it goes.
  expect(to.said).toEqual(["No space", null])

  const kept = createSession("my-1", session.now, to)
  to.broken = true
  kept.now = dot(kept.now, 5)
  await kept.flush()
  to.broken = false
  kept.now = dot(kept.now, 7)
  expect(await kept.flush()).toBe(true)
  expect(to.files.get("my-1")).toBe(kept.now)
})

test("one that fails on its way out while more was drawn does not take that with it", async () => {
  const to = app()
  const session = createSession(null, m.blank(), to)
  to.slow = to.broken = true
  session.now = dot(session.now, 3)
  void session.flush()
  session.now = dot(session.now, 5)
  const over = session.end()
  to.slow = to.broken = false
  to.waiting.shift()!()
  await over
  expect(to.files.get("my-1")).toBe(session.now)
})

test("a new one that is back to its start is taken away, unless it is worn", async () => {
  const back = async (worn: boolean, id: OwnId | null = null) => {
    const to = app()
    to.worn = worn
    const session = createSession(id, m.blank(), to)
    session.now = dot(session.now, 3)
    await session.flush()
    session.now = m.blank()
    await session.end()
    return to.calls
  }
  expect(await back(false)).toEqual(["make", "save", "drop"])
  expect(await back(true)).toEqual(["make", "save"])
  // One that was there before stays, however empty.
  expect(await back(false, "my-9")).toEqual(["save", "save"])
})

test("what comes back is its own, what somebody else has written is news", async () => {
  const to = app()
  const session = createSession("my-1", m.blank(), to)
  expect(session.heard(m.blank())).toBe(false)
  session.now = dot(session.now, 3)
  const [first, foreign] = [session.now, dot(m.blank(), 9)]
  // Not over what is not saved yet.
  expect(session.heard(foreign)).toBe(false)
  await session.flush()
  expect(session.heard(structuredClone(first))).toBe(false)
  expect(session.heard(foreign)).toBe(true)
  session.now = foreign
  await session.flush()
  expect(to.calls).toEqual(["save"])
})

test("when the window goes, whatever is not saved is at least sent; what was deleted is not", async () => {
  const to = app()
  const session = createSession("my-1", m.blank(), to)
  session.hurry()
  expect(to.calls).toEqual([])
  to.slow = true
  session.now = dot(session.now, 3)
  void session.flush()
  session.now = dot(session.now, 5)
  session.hurry()
  session.hurry()
  expect(to.calls).toEqual(["save", "save"])
  const gone = createSession("my-1", m.blank(), to)
  gone.now = dot(gone.now, 3)
  gone.stopped = true
  gone.hurry()
  await gone.end()
  expect(to.calls).toHaveLength(2)
})
