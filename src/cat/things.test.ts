import { expect, test } from "vitest"

import config from "../../crates/cat-core/src/config.rs?raw"
import ladder from "../../crates/cat-core/src/progress.rs?raw"
import list from "../accessories.json"
import { inkOf } from "./cat-art"
import { DESKS } from "./desks"
import { MITTENS, OnHead, OnNeck, split, THINGS, type Dye, type Thing } from "./things"

/* What is easy to forget when a thing is added: the whole list is at the top of things.ts. */

/** Those that are not in THINGS: they are drawn elsewhere, or are not drawn. */
const SPECIAL = ["airpods", "headphones", "mittens", "wifi", "usb", "none", ...["red", "blue", "snow", "ice", "storm", "matrix", "fireworks", "disco"].map((kind) => `fire-${kind}`), ...Object.keys(DESKS).map((kind) => `desk-${kind}`)]
/** What typing does not have to open. The app knows only the prizes and takes all else for open, so whoever adds a thing says here which it is. */
const FROM_THE_START = ["airpods", "headphones", "wifi", "usb", "none", "mittens", "scarf", "santa-hat", "graduation-cap", "pumpkin", "popcorn", "mask", "wreath", "straw-hat", "maple-leaf", "fire-red", "fire-snow"]

const things: [string, Thing][] = Object.entries(THINGS)
const listed = list.map(({ id }) => id)
const kebab = (name: string) => name.replace(/(?!^)[A-Z]/g, "-$&").toLowerCase()
const enumOf = (name: string) => [...config.split(`pub enum ${name} {`)[1].split("\n}")[0].matchAll(/^ {4}(\w+),/gm)].map(([, one]) => kebab(one))
const prizes = [...ladder.matchAll(/^ {4}after\(.*?"([\w-]+)", Rarity::\w+\)/gm)].map(([, id]) => id)
/** Those of `all` that are not `known`. */
const missing = (all: readonly string[], known: readonly string[]) => all.filter((id) => !known.includes(id))

test("whatever has a picture is in the list, and the other way round", () => {
  const drawn = [...Object.keys(THINGS), ...SPECIAL]
  expect(missing(drawn, listed), "no line in src/accessories.json").toEqual([])
  expect(missing(listed, drawn), "neither in THINGS nor drawn elsewhere").toEqual([])
  expect(missing(listed, enumOf("AccessoryId")), "not in AccessoryId of config.rs").toEqual([])
  expect(missing(enumOf("AccessoryId"), listed), "only in AccessoryId of config.rs").toEqual([])
})

test("a thing takes the part that it is on", () => {
  for (const [id, thing] of things) {
    const parts = list.find((rule) => rule.id === id)?.parts
    // The test above says so.
    if (!parts) continue
    if (thing instanceof OnHead) expect(parts, id).toContain("top")
    if (thing instanceof OnNeck) expect(parts, id).toContain("neck")
  }
})

test("a thing is won by typing, or said to be open from the start", () => {
  expect(missing(listed, [...prizes, ...FROM_THE_START]), "neither in PRIZES of progress.rs nor in FROM_THE_START above").toEqual([])
  expect(FROM_THE_START.filter((id) => prizes.includes(id)), "both").toEqual([])
  expect(missing(FROM_THE_START, listed), "there is no such thing").toEqual([])
})

test("every letter of a picture has a colour, and a picture has straight edges", () => {
  for (const [id, thing] of things) for (const lies of [false, true]) {
    thing.draw((art, _x, _y, dye: Dye = {}) => {
      const letters = [...new Set(art.join("").replaceAll(".", ""))]
      expect(letters.filter((letter) => !dye[letter] && !inkOf(letter).every(Boolean)), `${id}: letters without an ink`).toEqual([])
      expect(new Set(art.map((line) => line.length)).size, `${id}: lines of one length`).toBe(1)
    }, { left: 0, top: 0, desk: 99, lies })
  }
})

test("the looks of a thing are known everywhere", () => {
  const rust = new Map([...config.split("fn styles(self)")[1].split("\n    }")[0].matchAll(/AccessoryId::(\w+) => &\[(.*?)\]/g)].map(([, id, styles]) => [kebab(id), styles.split(", ").map(kebab)]))
  const dyed: [string, Pick<Thing, "variants">][] = [...things, ["mittens", MITTENS]]
  for (const [id, { variants }] of dyed) {
    const styles = Object.keys(variants)
    expect(rust.get(id) ?? [], `${id}: styles() of config.rs`).toEqual(styles)
    for (const style of styles) {
      expect(split(`${id}-${style}` as "scarf-red"), `${id}: STYLED of things.ts`).toEqual({ id, style })
      // The red mittens come with the New Year.
      expect([...prizes, "mittens-red"], "PRIZES of progress.rs").toContain(`${id}-${style}`)
    }
  }
})
