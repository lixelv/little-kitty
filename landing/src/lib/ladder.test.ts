import { split } from "@app/cat/things"
import { expect, test } from "vitest"

import source from "../../../crates/cat-core/src/progress.rs?raw"
import { setLang, t } from "@/texts"
import { LADDER } from "./ladder"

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

test("how long it takes, in words", async () => {
  const all = [15, 60, 90, 120, 660, 1260, 3300]
  expect(all.map(t.prizes.lasting)).toEqual(["15 minutes", "1 hour", "1.5 hours", "2 hours", "11 hours", "21 hours", "55 hours"])
  expect([t.prizes.between(15, 540), t.prizes.between(240, 780)]).toEqual(["15 minutes to 9 hours", "4 to 13 hours"])
  await setLang("ru")
  expect(all.map(t.prizes.lasting)).toEqual(["15 минут", "1 час", "1,5 часа", "2 часа", "11 часов", "21 час", "55 часов"])
  expect([t.prizes.between(15, 540), t.prizes.between(240, 780)]).toEqual(["от 15 минут до 9 часов", "от 4 до 13 часов"])
  await setLang("fr")
  expect([60, 90, 120].map(t.prizes.lasting)).toEqual(["1 heure", "1,5 heure", "2 heures"])
  await setLang("ja")
  expect([t.prizes.lasting(90), t.prizes.between(15, 540)]).toEqual(["1.5時間", "15分〜9時間"])
  await setLang("en")
})
