import type { AccessoryId, EventId, Part } from "@app/rules"
import { looksOf } from "@app/settings/names"
import { expect, test } from "vitest"

import { fittingOf, outfit, pick, RULES, setLook, turn } from "./fitting"

const fit = (events: EventId[]) => outfit(fittingOf(events))

test("the same as the table in CLAUDE.md", () => {
  expect(fit([])).toMatchObject({ wear: [], names: "ничего", kind: "red" })
  expect(fit(["new-year", "winter"])).toMatchObject({ wear: ["santa-hat", "mittens-red", "scarf"], names: "новогодняя шапка, варежки и шарф", kind: "snow" })
  expect(fit(["new-year", "winter", "audio-playing"]).wear).toEqual(["headphones-mono", "mittens-red", "scarf"])
  expect(fit(["new-year", "winter", "airpods-connected", "audio-playing"])).toMatchObject({ wear: ["airpod-left", "airpod-right", "santa-hat", "mittens-red", "scarf"], names: "AirPods, новогодняя шапка, варежки и шарф" })
  expect(fit(["winter"])).toMatchObject({ wear: ["mittens", "scarf"], kind: "snow" })
})

const EVENTS: EventId[] = ["new-year", "winter", "knowledge-day", "halloween", "audio-playing", "airpods-connected"]

test("whatever is picked is on the cat at once, whatever is going on, in any look", () => {
  let fitting = fittingOf(EVENTS)
  for (const { id, parts } of [...RULES, ...[...RULES].reverse()]) {
    if (id === "none") continue
    fitting = pick(fitting, parts[0], id)
    expect(outfit(fitting).on, id).toContain(id)
    for (const { style } of looksOf(id)) {
      const styled = outfit(setLook(fitting, id, style))
      expect(styled.wear, `${id} ${style}`).toContain(style ? `${id}-${style}` : id)
      expect(styled.styles[id], id).toBe(style)
    }
  }
})

test("nothing is nothing, on that part alone", () => {
  const winter = fittingOf(["new-year", "winter"])
  expect(outfit(pick(winter, "top", null)).on).toEqual(["mittens", "fire-snow", "scarf"])
  expect(outfit(pick(winter, "fire", null)).kind).toBeNull()
  const all = (["top", "ears", "neck", "paws", "fire"] as Part[]).reduce((fitting, part) => pick(fitting, part, null), fittingOf(EVENTS))
  expect(outfit(all)).toMatchObject({ on: [], wear: [], kind: null })
})

test("an event turned on later puts its things over what was picked", () => {
  const crowned = setLook(pick(pick(fittingOf([]), "top", "crown"), "paws", "mittens"), "mittens", "blue")
  expect(outfit(crowned).wear.toSorted()).toEqual(["crown", "mittens-blue"])
  const holiday = turn(crowned, "new-year", true)
  expect(outfit(holiday).wear).toEqual(["santa-hat", "mittens-red"])
  expect(outfit(turn(holiday, "new-year", false)).wear).toEqual([])
  expect(outfit(turn(pick(fittingOf([]), "fire", "fire-ice"), "winter", true)).kind).toBe("snow")
  // Even in December: whichever was turned on last is seen.
  const december = fittingOf(["always", "new-year", "winter"])
  expect(outfit(turn(december, "halloween", true)).on.toSorted()).toEqual(["fire-snow", "mittens", "pumpkin", "scarf"])
  for (const [event, id] of [["knowledge-day", "graduation-cap"], ["halloween", "pumpkin"], ["audio-playing", "headphones"], ["new-year", "santa-hat"]] as const) {
    expect(outfit(turn(pick(fittingOf(EVENTS.filter((e) => e !== event && e !== "airpods-connected")), "top", "bow"), event, true)).on, event).toContain(id)
  }
  // With AirPods in, music brings nothing and takes nothing off.
  const buds = pick(fittingOf(["airpods-connected"]), "top", "crown")
  expect(outfit(turn(buds, "audio-playing", true)).on).toEqual(["airpods", "fire-red", "crown"])
  // Headphones take the head and the ears.
  const music = turn(pick(fittingOf([]), "top", "crown" satisfies AccessoryId), "audio-playing", true)
  expect(outfit(music).on).toEqual(["headphones", "fire-red"])
  expect(outfit(pick(music, "top", "bow")).on).toEqual(["bow", "fire-red"])
})
