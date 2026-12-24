import { expect, test } from "vitest"

import type { AccessoryRule, Config } from "../rules"
import { move, setIgnored, setStyle, toggleEvent } from "./edit"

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
  expect(added[1].when).toEqual(["new-year", "always"])
  expect(toggleEvent(added, "santa-hat", "new-year")[1].when).toEqual(["always"])
  expect(rules[1].when).toEqual(["new-year"])
})

test("`none` keeps its condition", () => {
  expect(toggleEvent(rules, "none", "always")).toEqual(rules)
})

test("only headphones have a style", () => {
  const styled = setStyle(rules, "mono")
  expect(styled[0].style).toBe("mono")
  expect(styled.slice(1)).toEqual(rules.slice(1))
})

test("an app is an exception once, until it is taken off", () => {
  const config: Config = { color: "system", clickThrough: false, autostart: true, audio: { ignore: [] }, accessories: rules }
  const once = setIgnored(setIgnored(config, "a.b", true), "a.b", true)
  expect(once.audio.ignore).toEqual(["a.b"])
  expect(setIgnored(once, "a.b", false).audio.ignore).toEqual([])
  expect(config.audio.ignore).toEqual([])
})
