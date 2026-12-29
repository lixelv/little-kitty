import { expect, test } from "vitest"

import { blank, clock, FORMS, formOf, minutesOf, nameFor } from "./templates"

test("every form begins as itself and has a name", () => {
  for (const form of FORMS) {
    expect(formOf(blank(form))).toBe(form)
    // As many letters as a trigger's name may have.
    expect(nameFor(blank(form)).length).toBeLessThanOrEqual(60)
  }
})

test("names say what is chosen", () => {
  expect(nameFor({ kind: "app-open", app: "com.spotify.client", title: "Spotify" })).toBe("Spotify is open")
  expect(nameFor(blank("time"))).toBe("09:00 to 18:00, weekdays")
  expect(nameFor({ kind: "time", from: 1320, to: 425, days: [5, 7] })).toBe("22:00 to 07:05, Fri Sun")
  expect(nameFor({ kind: "dates", from: { month: 3, day: 8 }, to: { month: 3, day: 8 } })).toBe("March 8")
  expect(nameFor({ kind: "battery", below: 20, charging: false })).toBe("Battery at 20% or less, not charging")
})

test("time goes to the field and back", () => {
  for (const minutes of [0, 65, 1439]) expect(minutesOf(clock(minutes))).toBe(minutes)
})
