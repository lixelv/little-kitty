import { expect, test } from "vitest"

import { activeEvents, drawnAs, worn, type AccessoryRule, type EventId } from "./rules"

const rules: AccessoryRule[] = [
  { id: "airpods", parts: ["ears"], when: ["airpods-connected"] },
  { id: "headphones", parts: ["ears", "top"], when: ["audio-playing"], style: "max" },
  { id: "santa-hat", parts: ["top"], when: ["new-year"] },
  { id: "none", parts: ["ears", "top"], when: ["always"] },
  { id: "crown", parts: ["top"], when: ["always"] },
]
const wear = (system: EventId[], date = "2026-12-20", list = rules) => worn(list, activeEvents(system, new Date(`${date}T12:00`)))

test("December", () => {
  expect(wear([])).toEqual(["santa-hat"])
  expect(wear(["audio-playing"])).toEqual(["headphones"])
  expect(wear(["airpods-connected"])).toEqual(["airpods", "santa-hat"])
  expect(wear(["airpods-connected", "audio-playing"])).toEqual(["airpods", "santa-hat"])
})

test("the hat's first and last days", () => {
  expect(["2026-11-30", "2026-12-01", "2027-01-10", "2027-01-11"].map((day) => wear([], day).length)).toEqual([0, 1, 1, 0])
})

test("nothing under `none` is worn, and the crown is once it is above", () => {
  expect(wear([], "2026-06-01")).toEqual([])
  const raised = [rules[4], ...rules.slice(0, 4)]
  expect(wear(["audio-playing"], "2026-06-01", raised)).toEqual(["crown"])
  expect(wear(["airpods-connected"], "2026-06-01", raised)).toEqual(["crown", "airpods"])
})

// AirPods already have the ears, so `none` cannot take them: what is under it stays off all the same.
test("`none` ends the list even when a part is taken above it", () => {
  expect(wear(["airpods-connected"], "2026-06-01")).toEqual(["airpods"])
})

test("an accessory without conditions is never worn", () => {
  const list = rules.map((r) => (r.id === "santa-hat" ? { ...r, when: [] } : r))
  expect(wear([], "2026-12-20", list)).toEqual([])
})

test("headphones are drawn in the style chosen, AirPods Max by default", () => {
  const styled = (style?: "max" | "mono") => drawnAs(rules.map((r) => (r.id === "headphones" ? { ...r, style } : r)), ["headphones", "airpods"])
  expect(styled("mono")).toEqual(["headphones-mono", "airpods"])
  expect(styled()).toEqual(["headphones-max", "airpods"])
})
