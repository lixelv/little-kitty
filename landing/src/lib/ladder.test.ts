import { split } from "@app/cat/things"
import { expect, test } from "vitest"

import source from "../../../crates/cat-core/src/progress.rs?raw"
import { LADDER, lasting } from "./ladder"

test("the page promises what the app gives", () => {
  const minutes = (at: string) => at.split(" + ").reduce((sum, part) => sum + part.split(" * ").reduce((all, n) => all * (n === "HOUR" ? 60 : n === "HALF" ? 30 : Number(n)), 1), 0)
  const app = [...source.matchAll(/^ {4}after\((.*?), "([\w-]+)", Rarity::(\w+)\)/gm)]
    .map(([, at, id, rarity]) => ({ id, at: minutes(at), rarity: rarity.toLowerCase() }))
    .filter(({ id }) => !split(id as Parameters<typeof split>[0]).style)
  // The page has them by rarity.
  const order = LADDER.map(({ rarity }) => rarity as string)
  app.sort((a, b) => order.indexOf(a.rarity) - order.indexOf(b.rarity) || a.at - b.at)
  expect(LADDER.flatMap(({ rarity, things }) => things.map((thing) => ({ ...thing, rarity })))).toEqual(app)
})

test("how long it takes, in words", () => {
  expect([15, 60, 90, 120, 660, 1260, 3300].map(lasting)).toEqual(["15 минут", "1 час", "1,5 часа", "2 часа", "11 часов", "21 час", "55 часов"])
})
