import { expect, test } from "vitest"

import { blank, clock, FORMS, formOf, minutesOf, nameFor, offered, spanned, spanOf, SPANS, took } from "./templates"
import { filled, nameOfForm } from "./trigger-form"

test("every form begins as itself and has a name", () => {
  for (const form of [...FORMS.map(blank), ...SPANS.map(spanned)]) {
    expect(formOf(form)).toBe(form.kind === "time" || form.kind === "dates" ? "date" : form.kind)
    // As many letters as a trigger's name may have.
    expect(nameFor(form).length).toBeLessThanOrEqual(60)
  }
  expect(SPANS.map((span) => spanOf(spanned(span)))).toEqual(SPANS)
})

test("links copied from a form that was left still lead to the trigger that is saved after it", () => {
  const first = blank("shortcut")
  expect(blank("shortcut")).toEqual(first)
  took(blank("battery"))
  expect(blank("shortcut")).toEqual(first)
  took(first)
  const next = blank("shortcut")
  expect(next).not.toEqual(first)
  // It is saved once more: the next one keeps its key.
  took(first)
  expect(blank("shortcut")).toEqual(next)
})

test("names say what is chosen", () => {
  const apps = [{ id: "com.spotify.client", name: "Spotify" }, { id: "ru.keepcoder.Telegram", name: "Telegram" }]
  expect(nameFor({ kind: "app-open", apps })).toBe("Open: Spotify, Telegram")
  expect(nameFor({ kind: "app-front", apps: apps.slice(1) })).toBe("In Telegram")
  expect(nameFor(blank("date"))).toBe("09:00 to 18:00")
  expect(nameFor(spanned("weekly"))).toBe("09:00 to 18:00, weekdays")
  expect(nameFor({ kind: "time", from: 1320, to: 425, days: [5, 7] })).toBe("22:00 to 07:05, Fri Sun")
  expect(nameFor({ kind: "dates", from: { month: 3, day: 8, time: 0 }, to: { year: 2027, month: 3, day: 9, time: 65 } })).toBe("March 8, 00:00 to March 9, 2027, 01:05")
  expect(nameFor({ kind: "battery", from: 0, to: 20, charging: false })).toBe("Battery 0 to 20%, not charging")
})

test("a name that the form has made changes with the form, the user's own does not", () => {
  const form = spanned("weekly")
  const read = filled([nameFor(form), form])
  expect(nameOfForm({ ...read, form: { ...form, to: 1200 } as typeof form })).toBe("09:00 to 20:00, weekdays")
  expect(nameOfForm({ ...filled(["Work", form]), form: spanned("daily") })).toBe("Work")
})

test("time goes to the field and back", () => {
  for (const minutes of [0, 65, 1439]) expect(minutesOf(clock(minutes))).toBe(minutes)
})

test("the form for Shortcuts is only on a Mac, unless there is one already", () => {
  expect(offered("date", true)).toEqual(FORMS)
  expect(offered("date", false)).toEqual(["app-open", "app-front", "date", "battery"])
  expect(offered("shortcut", false)).toEqual(FORMS)
})
