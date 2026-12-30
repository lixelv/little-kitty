import { expect, test } from "vitest"

import dates from "../crates/cat-core/src/triggers/dates.json"
import list from "./accessories.json"
import type { OwnThing } from "./cat/own"
import { activeEvents, asToday, drawnAs, fireOf, openedBy, stylesOf, worn, SEASONS, type AccessoryRule, type AllOrders, type EventId, type Prize, type Progress, type TriggerId } from "./rules"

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

test("every day is in one season", () => {
  const season = (day: string) => [...activeEvents([], new Date(`${day}T12:00`))].filter((event) => SEASONS.includes(event))
  expect(["2027-02-28", "2027-03-01", "2027-05-31", "2027-06-01", "2027-08-31", "2027-09-01", "2027-11-30", "2027-12-01"].map(season)).toEqual([["winter"], ["spring"], ["spring"], ["summer"], ["summer"], ["autumn"], ["autumn"], ["winter"]])
})

// The app itself goes by its Lua triggers, and they are tested with the same table.
test("the calendar is the one of the app", () => {
  for (const [day, on] of dates as [string, string[]][]) expect([...activeEvents([], new Date(`${day}T12:00`))].sort(), day).toEqual(["always", ...on].sort())
})

test("what a trigger has ordered goes before what was chosen, but not before what is locked", () => {
  const list: AccessoryRule[] = [{ id: "octopus", parts: ["top"], when: ["my-lamp", "winter"], style: "blue", styles: { winter: "red", "my-lamp": "pink" } }]
  const look = (active: TriggerId[], ordered?: string, opened = (_: string) => true) => asToday(list, new Set(active), opened, ordered ? { octopus: { look: ordered, fill: null, play: null } } : {})[0].style
  expect(look(["winter"])).toBe("red")
  // The user's own trigger counts before the app's.
  expect(look(["winter", "my-lamp"])).toBe("pink")
  expect(look(["winter", "my-lamp"], "green")).toBe("green")
  expect(look(["winter"], "green", (id) => id !== "octopus-green")).toBe("red")
})

test("the sign of the network is out while it is told so", () => {
  const list: AccessoryRule[] = [{ id: "wifi", parts: ["top"], when: ["offline"] }]
  const drawn = (look: string) => drawnAs(asToday(list, new Set<TriggerId>(["offline"]), undefined, { wifi: { look, fill: null, play: null } }), ["wifi"])
  expect(drawn("off")).toEqual(["wifi-off"])
  expect(drawn("back")).toEqual(["wifi"])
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

test("a thing is drawn in the style chosen, headphones without one are the plain ones", () => {
  const styled = (style?: "max" | "mono") => drawnAs(rules.map((r) => (r.id === "headphones" ? { ...r, style } : r)), ["headphones", "airpods"])
  expect(styled("max")).toEqual(["headphones-max", "airpod-left", "airpod-right"])
  expect(styled()).toEqual(["headphones-mono", "airpod-left", "airpod-right"])
  const list: AccessoryRule[] = [{ id: "octopus", parts: ["top"], when: ["always"], style: "blue" }, { id: "mittens", parts: ["paws"], when: ["always"] }]
  expect(drawnAs(list, ["octopus", "mittens"])).toEqual(["octopus-blue", "mittens"])
})

const prizes: Prize[] = [
  { id: "bow", rarity: "common", at: 15 },
  { id: "headphones-max", rarity: "epic", at: 2310 },
  { id: "fire-blue", rarity: "epic", at: 3300 },
  { id: "airpods", rarity: "legendary", at: 5400 },
]
const opened = (open: Progress["open"], all = false) => openedBy({ open, all }, prizes)

test("what has not been opened is not worn, and what is under it is", () => {
  const list: AccessoryRule[] = [{ id: "bow", parts: ["top"], when: ["always"] }, ...rules]
  const all: EventId[] = ["airpods-connected", "audio-playing"]
  const put = (open: Progress["open"], everything = false) => worn(list, activeEvents(all, new Date("2026-12-20T12:00")), opened(open, everything))
  // With AirPods in, music puts on the plain headphones until the AirPods are opened.
  expect(put([])).toEqual(["headphones"])
  expect(put(["airpods"])).toEqual(["airpods", "santa-hat"])
  expect(put(["airpods", "bow"])).toEqual(["bow", "airpods"])
  expect(put([], true)).toEqual(["bow", "airpods"])
})

test("a style that has not been opened is the plain one", () => {
  expect(drawnAs(rules, ["headphones"], "both", opened([]))).toEqual(["headphones-mono"])
  expect(drawnAs(rules, ["headphones"], "both", opened(["headphones-max"]))).toEqual(["headphones-max"])
})

/** What a new cat has on, and how it burns. */
function newCat(date: string, system: EventId[] = [], open: Progress["open"] = []) {
  const active = activeEvents(system, new Date(`${date}T12:00`))
  const on = worn(list as AccessoryRule[], active, opened(open))
  return { wear: drawnAs(asToday(list as AccessoryRule[], active, opened(open)), on), fire: fireOf(on) }
}

test("a new cat over the year", () => {
  expect(newCat("2026-12-26")).toEqual({ wear: ["santa-hat", "mittens-red", "scarf"], fire: "snow" })
  expect(newCat("2026-12-26", ["audio-playing"])).toEqual({ wear: ["headphones-mono", "mittens-red", "scarf"], fire: "snow" })
  // After the holidays the mittens are plain again.
  expect(newCat("2027-01-11")).toEqual({ wear: ["mittens", "scarf"], fire: "snow" })
  expect(newCat("2027-03-01")).toEqual({ wear: ["wreath"], fire: "red" })
  expect(newCat("2027-07-01").wear).toEqual(["straw-hat"])
  expect(newCat("2027-10-01").wear).toEqual(["maple-leaf"])
  // The mask waits for nothing unless the user says so.
  expect(newCat("2027-07-01", ["focus"]).wear).toEqual(["straw-hat"])
  expect(newCat("2027-07-01", ["focus", "video-fullscreen"]).wear).toEqual(["popcorn", "straw-hat"])
  expect(newCat("2027-09-01").wear).toEqual(["graduation-cap"])
  expect(newCat("2027-10-31").wear).toEqual(["pumpkin"])
})

test("a day's look counts only while its condition holds and it is open", () => {
  const mittens = (rule: Partial<AccessoryRule>, active: EventId[], open?: Progress["open"]) =>
    drawnAs(asToday([{ id: "mittens", parts: ["paws"], when: ["winter", "new-year"], style: "green", ...rule }], new Set(active), open && openedBy({ all: false, open }, [{ id: "mittens-red", rarity: "common", at: 1 }])), ["mittens"])[0]
  const styles = { winter: "blue", "new-year": "red" } as const
  expect(mittens({ styles }, ["always"])).toBe("mittens-green")
  expect(mittens({ styles }, ["always", "winter"])).toBe("mittens-blue")
  // A holiday is rarer than the winter, whatever the order of the conditions.
  expect(mittens({ styles }, ["always", "winter", "new-year"])).toBe("mittens-red")
  expect(mittens({ styles }, ["always", "winter", "new-year"], [])).toBe("mittens-green")
  // A holiday without a look of its own is as usual, even in the winter.
  expect(mittens({ styles: { winter: "blue" } }, ["winter", "new-year"])).toBe("mittens-green")
  expect(mittens({ styles: { "new-year": null } }, ["new-year"])).toBe("mittens")
  expect(mittens({ styles, when: ["winter"] }, ["new-year", "winter"])).toBe("mittens-blue")
})

test("without a rule for it the cat does not burn", () => {
  const none = (list as AccessoryRule[]).map((rule) => (rule.id.startsWith("fire-") ? { ...rule, when: [] } : rule))
  expect(fireOf(worn(none, activeEvents([], new Date("2026-12-26T12:00"))))).toBeNull()
})

test("mittens are for the whole winter, with a hat or headphones", () => {
  const list: AccessoryRule[] = [...rules.slice(0, 3), { id: "mittens", parts: ["paws"], when: ["winter"] }, ...rules.slice(3)]
  expect(["2026-11-30", "2027-01-20", "2028-02-29", "2027-03-01"].map((day) => wear([], day, list))).toEqual([[], ["mittens"], ["mittens"], []])
  expect(wear([], "2026-12-20", list)).toEqual(["santa-hat", "mittens"])
  expect(wear(["audio-playing"], "2026-12-20", list)).toEqual(["headphones", "mittens"])
})

test("only the bud that is in an ear is drawn", () => {
  expect(drawnAs(rules, ["airpods", "santa-hat"], "left")).toEqual(["airpod-left", "santa-hat"])
  expect(drawnAs(rules, ["airpods"], "right")).toEqual(["airpod-right"])
})

test("the cap is for the first of September, the pumpkin for the last three days of October", () => {
  const list: AccessoryRule[] = [{ id: "graduation-cap", parts: ["top"], when: ["knowledge-day"] }, { id: "pumpkin", parts: ["top"], when: ["halloween"] }, ...rules]
  expect(["2027-08-31", "2027-09-01", "2027-09-02"].map((day) => wear([], day, list))).toEqual([[], ["graduation-cap"], []])
  expect(["2027-10-28", "2027-10-29", "2027-10-30", "2027-10-31", "2027-11-01"].map((day) => wear([], day, list))).toEqual([[], ["pumpkin"], ["pumpkin"], ["pumpkin"], []])
})

test("a thing of one's own is worn while its file is there, and in any look it has", () => {
  const rules: AccessoryRule[] = [
    { id: "my-lamp", parts: ["top"], when: ["always"], style: "off" },
    { id: "bow", parts: ["top"], when: ["always"] },
    { id: "none", parts: ["top"], when: ["always"] },
  ]
  const lamp: OwnThing = { format: 1, name: "Lamp", parts: ["top"], colors: {}, looks: [{ id: "usual", name: "Usual", pieces: [] }], moves: [] }
  const active = new Set<TriggerId>(["always"])
  const without = openedBy({ all: false, open: [] }, [])
  expect(worn(rules, active, without)).toEqual(["bow"])
  const opened = openedBy({ all: false, open: [] }, [], { "my-lamp": lamp })
  expect(worn(rules, active, opened)).toEqual(["my-lamp"])
  expect(drawnAs(rules, ["my-lamp"], "both", opened)).toEqual(["my-lamp"])
  const looks = (orders: AllOrders) => stylesOf(asToday(rules, active, opened, orders))["my-lamp"]
  expect([looks({}), looks({ "my-lamp": { look: "glow", fill: null, play: null } })]).toEqual(["off", "glow"])
})
