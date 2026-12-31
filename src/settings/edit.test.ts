import { expect, test } from "vitest"

import list from "../accessories.json"
import { activeEvents, asToday, drawnAs, lookOn, openedBy, worn, type AccessoryId, type AccessoryRule, type Config, type Part } from "../rules"
import { choose, chosen, dropOutfit, isAlways, isOn, move, saveOutfit, setIgnored, setStyle, settle, toggleEvent, wearOutfit, winner, wornOn } from "./edit"

const rules: AccessoryRule[] = [
  { id: "headphones", parts: ["ears", "top"], when: ["audio-playing"], style: "max" },
  { id: "santa-hat", parts: ["top"], when: ["new-year"] },
  { id: "none", parts: ["ears", "top"], when: ["always"] },
  { id: "crown", parts: ["top"], when: ["always"] },
]
const ids = (list: AccessoryRule[]) => list.map((r) => r.id)

test("a line moves, the others keep their order", () => {
  expect(ids(move(rules, 3, 0))).toEqual(["crown", "headphones", "santa-hat", "none"])
  expect(ids(move(rules, 0, 2))).toEqual(["santa-hat", "none", "headphones", "crown"])
  expect(ids(rules)[0]).toBe("headphones")
})

test("a line does not leave the list", () => {
  expect(ids(move(rules, 0, -1))).toEqual(ids(rules))
  expect(ids(move(rules, 3, 4))).toEqual(ids(rules))
})

test("a condition is added and taken away", () => {
  const added = toggleEvent(rules, "santa-hat", "always")
  // Whoever wants it always wants it over the music, too.
  expect(added[0]).toMatchObject({ id: "santa-hat", when: ["new-year", "always"] })
  expect(toggleEvent(added, "santa-hat", "new-year")[0].when).toEqual(["always"])
  expect(rules[1].when).toEqual(["new-year"])
})

test("`none` keeps its condition", () => {
  expect(toggleEvent(rules, "none", "always")).toEqual(rules)
})

const wardrobe: AccessoryRule[] = [
  { id: "headphones", parts: ["ears", "top"], when: ["audio-playing"] },
  { id: "santa-hat", parts: ["top"], when: ["new-year"] },
  { id: "sprout", parts: ["top"], when: ["always"] },
  { id: "airpods", parts: ["ears"], when: ["airpods-connected", "always"] },
  { id: "scarf", parts: ["neck"], when: ["winter", "always"] },
  { id: "none", parts: ["ears", "top", "paws", "neck"], when: ["always"] },
  { id: "crown", parts: ["top"], when: ["always"] },
]
const always = (list: AccessoryRule[]) => list.filter((r) => r.when.includes("always")).map((r) => r.id)

test("a part of the body has one thing for always", () => {
  // Headphones are on the ears and on the head.
  expect(always(toggleEvent(wardrobe, "headphones", "always"))).toEqual(["headphones", "scarf", "none"])
  expect(always(toggleEvent(wardrobe, "santa-hat", "always"))).toEqual(["santa-hat", "airpods", "scarf", "none"])
  // Other conditions may meet.
  expect(toggleEvent(wardrobe, "sprout", "new-year").filter((r) => r.when.includes("new-year"))).toHaveLength(2)
})

test("what is under `none` is not chosen, and choosing it brings it up", () => {
  expect(chosen(wardrobe, "top")).toBe("sprout")
  expect(chosen(wardrobe, "paws")).toBeNull()
  const crowned = choose(wardrobe, "top", "crown")
  expect(chosen(crowned, "top")).toBe("crown")
  // Under what comes with the holidays and music.
  expect(ids(crowned)).toEqual(["headphones", "santa-hat", "sprout", "airpods", "scarf", "crown", "none"])
  // The order that the user gave stays.
  expect(ids(choose(wardrobe, "top", "sprout"))).toEqual(ids(wardrobe))
})

test("what is chosen by hand is over all that comes by itself", () => {
  const wears = (part: Part, id: AccessoryId, date: string) => {
    const on = worn(choose(list as AccessoryRule[], part, id), activeEvents([], new Date(`${date}T12:00`)))
    return on.filter((id) => (list as AccessoryRule[]).find((rule) => rule.id === id)!.parts.includes(part))
  }
  expect(wears("top", "ushanka", "2027-07-01")).toEqual(["ushanka"])
  expect(wears("top", "crown", "2027-07-01")).toEqual(["crown"])
  expect(wears("neck", "bow-tie", "2027-01-20")).toEqual(["bow-tie"])
  expect(wears("fire", "fire-blue", "2027-01-20")).toEqual(["fire-blue"])
  expect(wears("fire", "fire-red", "2027-01-20")).toEqual(["fire-red"])
  expect(wears("top", "ushanka", "2026-12-31")).toEqual(["ushanka"])
  expect(wears("top", "santa-hat", "2027-07-01")).toEqual(["santa-hat"])
})

test("nothing is nothing on that part alone, and holidays come all the same", () => {
  const bare = choose(wardrobe, "top", null)
  expect(chosen(bare, "top")).toBeNull()
  expect(always(bare)).toEqual(["airpods", "scarf", "none"])
  expect(bare[1].when).toEqual(["new-year"])
  // Headphones for always are off both parts at once.
  expect(always(choose(choose(wardrobe, "ears", "headphones"), "top", null))).toEqual(["scarf", "none"])
})

test("a thing takes a style and gives it back", () => {
  const styled = setStyle(rules, "headphones", "mono")
  expect(styled[0].style).toBe("mono")
  expect(styled.slice(1)).toEqual(rules.slice(1))
  expect(setStyle(styled, "headphones")[0]).toEqual({ id: "headphones", parts: ["ears", "top"], when: ["audio-playing"] })
  expect(setStyle(styled, "crown")[0].style).toBe("mono")
})

test("a day may have a look of its own", () => {
  const plain: AccessoryRule[] = [{ id: "mittens", parts: ["paws"], when: ["new-year", "winter"] }]
  const red = setStyle(plain, "mittens", "red", "new-year")
  expect(red[0]).toEqual({ ...plain[0], styles: { "new-year": "red" } })
  expect([lookOn(red[0]), lookOn(red[0], "winter"), lookOn(red[0], "new-year")]).toEqual([undefined, undefined, "red"])
  // The usual look changes, the day's stays; the plain one may be a day's too.
  const blue = setStyle(red, "mittens", "blue")
  expect(blue[0]).toEqual({ ...plain[0], style: "blue", styles: { "new-year": "red" } })
  const bare = setStyle(blue, "mittens", undefined, "new-year")
  expect(bare[0]).toEqual({ ...plain[0], style: "blue", styles: { "new-year": null } })
  expect(lookOn(bare[0], "new-year")).toBeUndefined()
  // The same as usual: nothing of its own is left.
  expect(setStyle(bare, "mittens", "blue", "new-year")[0]).toEqual({ ...plain[0], style: "blue" })
})

test("what is chosen for a day is what the cat wears on it", () => {
  const list: AccessoryRule[] = [{ id: "mittens", parts: ["paws"], when: ["new-year", "winter"], styles: { "new-year": "red" } }]
  const christmas = activeEvents([], new Date("2026-12-26T12:00"))
  const plain = setStyle(setStyle(list, "mittens", "red", "winter"), "mittens", undefined, "new-year")
  expect(lookOn(plain[0], "new-year")).toBeUndefined()
  expect(drawnAs(asToday(plain, christmas), ["mittens"])).toEqual(["mittens"])
  expect(drawnAs(asToday(plain, activeEvents([], new Date("2027-02-01T12:00"))), ["mittens"])).toEqual(["mittens-red"])
  // A locked look is the usual one, in the settings too.
  const opened = openedBy({ all: false, open: [] }, [{ id: "mittens-blue", rarity: "common", at: 1 }])
  const blue = setStyle(setStyle(list, "mittens", "red"), "mittens", "blue", "new-year")
  expect(lookOn(blue[0], "new-year", opened)).toBe("red")
  expect(drawnAs(asToday(blue, christmas, opened), ["mittens"], "both", opened)).toEqual(["mittens-red"])
})

test("fire is a part like any other", () => {
  const fires: AccessoryRule[] = [
    { id: "fire-snow", parts: ["fire"], when: ["winter"] },
    { id: "fire-red", parts: ["fire"], when: ["always"] },
    { id: "fire-ice", parts: ["fire"], when: [] },
    { id: "none", parts: ["ears", "top", "paws", "neck", "fire"], when: ["always"] },
  ]
  expect(chosen(fires, "fire")).toBe("fire-red")
  expect(always(choose(fires, "fire", "fire-ice"))).toEqual(["fire-ice", "none"])
  expect(chosen(choose(fires, "fire", null), "fire")).toBeNull()
})

test("an app is an exception once, until it is taken off", () => {
  const config: Config = { language: "system", color: "system", clickThrough: false, autostart: true, clipboard: true, size: "normal", hidden: false, mcp: false, audio: { ignore: [] }, accessories: rules, outfits: [] }
  const once = setIgnored(setIgnored(config, "a.b", true), "a.b", true)
  expect(once.audio.ignore).toEqual(["a.b"])
  expect(setIgnored(once, "a.b", false).audio.ignore).toEqual([])
  expect(config.audio.ignore).toEqual([])
})

test("an outfit is put on as it was saved", () => {
  const config: Config = { language: "system", color: "ginger", clickThrough: false, autostart: true, clipboard: true, size: "normal", hidden: false, mcp: false, audio: { ignore: [] }, accessories: rules, outfits: [] }
  const saved = saveOutfit(config, " Work ")!
  expect(saved.outfits.map(({ name }) => name)).toEqual(["Work"])
  expect(isOn(saved, saved.outfits[0])).toBe(true)
  const changed: Config = { ...saved, color: "black", accessories: choose(saved.accessories, "top", "crown") }
  expect(isOn(changed, changed.outfits[0])).toBe(false)
  const back = wearOutfit(changed, "Work")
  expect([back.color, back.accessories]).toEqual(["ginger", rules])
  // The same name replaces it, in its place.
  const two = saveOutfit(changed, "Home")!
  const again = saveOutfit({ ...two, color: "white" }, "Work")!
  expect(again.outfits.map(({ name, color }) => [name, color])).toEqual([["Work", "white"], ["Home", "black"]])
  expect(dropOutfit(again, "Work").outfits.map(({ name }) => name)).toEqual(["Home"])
  expect(wearOutfit(again, "No such one")).toBe(again)
  expect([saveOutfit(config, "  "), saveOutfit(config, "x".repeat(41))]).toEqual([null, null])
  const full = Array.from({ length: 12 }, (_, i) => `${i}`).reduce((all, name) => saveOutfit(all, name)!, config)
  expect(saveOutfit(full, "12")).toBeNull()
  expect(saveOutfit(full, "11")).not.toBeNull()
})

test("what is on a part of the body now", () => {
  const on = (part: Part) => wornOn(wardrobe, ["headphones", "scarf"], part)
  expect([on("ears"), on("top"), on("neck"), on("paws")]).toEqual(["headphones", "headphones", "scarf", undefined])
})

test("a thing that has grown takes its new parts for itself, once it is worn always", () => {
  // The scarf now covers the head, too.
  const grown = settle(wardrobe, "scarf", ["neck"], ["neck", "top"])
  expect(always([...grown])).toEqual(["airpods", "scarf", "none"])
  expect(grown.find(({ id }) => id === "santa-hat")).toEqual(wardrobe[1])
  // Nothing new, nobody in the way, not worn always, or under `none`: all stays as it is.
  expect(settle(wardrobe, "scarf", ["neck", "top"], ["neck", "top"])).toBe(wardrobe)
  expect(settle(wardrobe, "scarf", ["neck"], ["neck", "paws"])).toBe(wardrobe)
  expect(settle(wardrobe, "headphones", ["ears"], ["ears", "top"])).toBe(wardrobe)
  expect(settle(wardrobe, "crown", ["top"], ["top", "neck"])).toBe(wardrobe)
  expect(settle(wardrobe, "my-gone", [], ["top"])).toBe(wardrobe)
  expect(["scarf", "headphones", "crown", null].map((id) => isAlways(wardrobe, id as AccessoryId | null))).toEqual([true, false, false, false])
})

test("a trigger brings a thing out from under Nothing, and it is known what is worn instead of it", () => {
  const list: AccessoryRule[] = [
    { id: "santa-hat", parts: ["top"], when: ["new-year"] },
    { id: "none", parts: [], when: ["always"] },
    { id: "crown", parts: ["top"], when: [] },
  ]
  expect(toggleEvent(list, "crown", "winter").map(({ id }) => id)).toEqual(["santa-hat", "crown", "none"])
  expect(toggleEvent(toggleEvent(list, "crown", "winter"), "crown", "winter").map(({ id }) => id)).toEqual(["santa-hat", "crown", "none"])
  expect([winner(list, ["santa-hat"], "crown"), winner(list, ["santa-hat"], "santa-hat"), winner(list, [], "crown")]).toEqual(["santa-hat", undefined, undefined])
})
