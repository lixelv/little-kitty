import { expect, test } from "vitest"

import { blank, clock, FORMS, formOf, minutesOf, nameFor, type Form } from "./templates"

test("every form begins as itself and has a name", () => {
  for (const form of Object.keys(FORMS) as Form[]) {
    expect(formOf(blank(form))).toBe(form)
    // As many letters as a trigger's name may have.
    expect(nameFor(blank(form)).length).toBeLessThanOrEqual(60)
  }
})

test("names say what is chosen", () => {
  expect(nameFor({ kind: "app-open", app: "com.spotify.client", title: "Spotify" })).toBe("Открыт Spotify")
  expect(nameFor(blank("time"))).toBe("С 09:00 до 18:00, будни")
  expect(nameFor({ kind: "time", from: 1320, to: 425, days: [5, 7] })).toBe("С 22:00 до 07:05, пт вс")
  expect(nameFor({ kind: "dates", from: { month: 3, day: 8 }, to: { month: 3, day: 8 } })).toBe("8 марта")
  expect(nameFor({ kind: "battery", below: 20, charging: false })).toBe("Заряд до 20 %, не заряжается")
})

test("time goes to the field and back", () => {
  for (const minutes of [0, 65, 1439]) expect(minutesOf(clock(minutes))).toBe(minutes)
})
