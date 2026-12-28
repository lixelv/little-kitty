import { expect, test } from "vitest"

import { search } from "./search"

const ALL = ["Всегда", "Новый год", "Видео на весь экран", "Экран заблокирован", "Чёрная пятница", "Открыт Spotify"].map((name) => ({ name }))
const found = (typed: string) => search(ALL, typed).map(({ name }) => name)

test("any part of any word finds it, without case", () => {
  expect(found("экран")).toEqual(["Видео на весь экран", "Экран заблокирован"])
  expect(found("  ЭКР вид ")).toEqual(["Видео на весь экран"])
  expect(found("spot")).toEqual(["Открыт Spotify"])
  expect(found("год я")).toEqual([])
})

test("ё and е are the same", () => {
  expect(found("черная")).toEqual(["Чёрная пятница"])
  expect(found("чёрная")).toEqual(["Чёрная пятница"])
})

test("nothing typed is all of them", () => expect(found(" ")).toHaveLength(ALL.length))
