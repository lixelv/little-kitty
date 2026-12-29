import { afterEach, expect, test } from "vitest"

import { HEADPHONES, MITTENS, THINGS, type StyledId, type Thing } from "../cat/things"
import { looksOf, named, titleOf, triggerName } from "../settings/names"
import { copied, FORMS, nameFor, starter } from "../settings/templates"
import { inside, setLang, t, type Lang } from "."
import { en } from "./en"
import { ru } from "./ru"

afterEach(() => setLang("en"))
const both = (check: (lang: Lang) => void) => (["en", "ru"] as const).forEach((lang) => (setLang(lang), check(lang)))

test("every look has a name in both languages, and no name is left over", () => {
  const looks: Record<string, string[]> = { headphones: Object.keys(HEADPHONES), mittens: ["plain", ...Object.keys(MITTENS.variants)] }
  for (const [id, thing] of Object.entries(THINGS) as [string, Thing][]) if (Object.keys(thing.variants).length) looks[id] = ["plain", ...Object.keys(thing.variants)]
  for (const { looks: names } of [en, ru]) {
    expect(Object.keys(names).sort()).toEqual(Object.keys(looks).sort())
    for (const id of Object.keys(looks)) expect(Object.keys(names[id as StyledId]).sort(), id).toEqual(looks[id].sort())
  }
})

test("a change of the language is seen by whoever asks again", () => {
  expect([looksOf("scarf").map(({ title }) => title), titleOf("bow-tie-pink"), named("wifi")]).toEqual([["Red", "Black and white"], "bow tie “Pink”", "Wi‑Fi sign"])
  setLang("ru")
  expect([looksOf("scarf").map(({ title }) => title), titleOf("bow-tie-pink"), named("wifi")]).toEqual([["Красный", "Чёрно-белый"], "бабочка «Розовая»", "значок Wi‑Fi"])
  expect(["AirPods", "USB stick", "Нимб"].map(inside)).toEqual(["AirPods", "USB stick", "нимб"])
})

test("in Russian it says what it said before there was English", () => {
  setLang("ru")
  expect(nameFor({ kind: "app-open", app: "x", title: "Spotify" })).toBe("Открыт Spotify")
  expect(nameFor({ kind: "time", from: 1320, to: 425, days: [5, 7] })).toBe("С 22:00 до 07:05, пт вс")
  expect(nameFor({ kind: "dates", from: { month: 3, day: 8 }, to: { month: 3, day: 8 } })).toBe("8 марта")
  expect([0, 1, 2, 5, 21].map(t.editor.dropColor)).toEqual(["Убрать цвет", "Убрать цвет и 1 клетку", "Убрать цвет и 2 клетки", "Убрать цвет и 5 клеток", "Убрать цвет и 21 клетку"])
})

test("a trigger of the app is called as the page calls it, also in a copy", () => {
  both((lang) => {
    expect(triggerName("winter", [])).toBe({ en: "Winter", ru: "Зима" }[lang])
    expect(copied("-- x\ntrigger(\"Winter\", function() end)", t.events.winter)).toBe(`-- x\ntrigger("${t.events.winter}", function() end)`)
    expect(starter()).toContain(t.triggers.starter)
    for (const form of FORMS) expect(t.forms.kinds[form]).toBeTruthy()
  })
  expect(triggerName("my-a", [{ id: "my-a", name: "Mine" }])).toBe("Mine")
  expect(triggerName("my-gone", [])).toBe("my-gone")
})

/** Russian letters are only where somebody has to read or type them. */
const RUSSIAN = ["/src/texts/", "/src/settings/search", "/src/settings/settings.tsx", "/src/settings/advanced.tsx", "/crates/cat-core/src/texts/ru.rs", "/crates/cat-core/src/ids.rs", "/crates/cat-core/src/config.rs", "/crates/cat-core/src/triggers/lua_tests.rs", "/src-tauri/src/palette.rs"]
test("the code is in English", () => {
  const files = import.meta.glob<string>(["/src/**/*.{ts,tsx,css,json}", "/crates/**/*.{rs,lua,txt,js}", "/src-tauri/src/**/*.rs", "/*.html"], { query: "?raw", import: "default", eager: true })
  expect(Object.keys(files).length).toBeGreaterThan(100)
  const found = Object.entries(files).filter(([file, text]) => /\p{Script=Cyrillic}/u.test(text) && !RUSSIAN.some((start) => file.startsWith(start)))
  expect(found.map(([file]) => file)).toEqual([])
})
