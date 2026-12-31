import { afterEach, expect, test } from "vitest"

import { HEADPHONES, MITTENS, THINGS, type StyledId, type Thing } from "../cat/things"
import { looksOf, named, titleOf, triggerName } from "../settings/names"
import { copied, FORMS, nameFor, starter } from "../settings/templates"
import { inside, t } from "."
import { ALL, setLang } from "./all"
import { FLAG, flagOf } from "./flags"
import { LANGS, langOf, type Lang } from "./languages"

afterEach(() => setLang("en"))
const each = (check: (lang: Lang) => void) => LANGS.forEach((lang) => (setLang(lang), check(lang)))

test("every look has a name in every language, and no name is left over", () => {
  const looks: Record<string, string[]> = { headphones: Object.keys(HEADPHONES), mittens: ["plain", ...Object.keys(MITTENS.variants)] }
  for (const [id, thing] of Object.entries(THINGS) as [string, Thing][]) if (Object.keys(thing.variants).length) looks[id] = ["plain", ...Object.keys(thing.variants)]
  for (const { looks: names } of Object.values(ALL)) {
    expect(Object.keys(names).sort()).toEqual(Object.keys(looks).sort())
    for (const id of Object.keys(looks)) expect(Object.keys(names[id as StyledId]).sort(), id).toEqual(looks[id].sort())
  }
})

test("a change of the language is seen by whoever asks again", () => {
  expect([looksOf("scarf").map(({ title }) => title), titleOf("bow-tie-pink"), named("wifi")]).toEqual([["Red", "Black and white"], "bow tie “Pink”", "Wi‑Fi sign"])
  setLang("ru")
  expect([looksOf("scarf").map(({ title }) => title), titleOf("bow-tie-pink"), named("wifi")]).toEqual([["Красный", "Чёрно-белый"], "бабочка «Розовая»", "значок Wi‑Fi"])
  expect(["AirPods", "USB stick", "Нимб"].map(inside)).toEqual(["AirPods", "USB stick", "нимб"])
  setLang("de")
  expect(named("crown")).toBe("Krone")
})

/** Every text, by its path; what a function says is asked for with made-up words. */
function said(texts: unknown, path = ""): [path: string, text: string][] {
  if (typeof texts === "string") return [[path, texts]]
  if (typeof texts === "function") return [[path, String(texts(...(SAYS[path] ?? ["Aa", "Bb", "Cc"])))]]
  return Object.entries(texts as object).flatMap(([key, text]) => said(text, path ? `${path}.${key}` : key))
}
const SAYS: Record<string, unknown[]> = {
  "prizes.open": [3, 40], "editor.dropColor": [2], "editor.at": [4, 5, "#ffffff"], "outfits.most": [12], "prizes.hours": [2], "prizes.minutes": [5],
  "naming.time": ["22:00", "07:05", [5, 7]], "naming.dates": [{ day: 1, month: 3, clock: "10:00" }, { day: 8, month: 4, year: 2027, clock: "11:00" }], "naming.battery": [5, 20, true],
}
test("every language says all that the English one says, and with the same words in it", () => {
  const english = said(ALL.en)
  each((lang) => {
    const own = said(ALL[lang])
    expect(own.map(([path]) => path)).toEqual(english.map(([path]) => path))
    for (const [i, [path, text]] of own.entries()) {
      const [, wanted] = english[i]
      // A language may do without a word where a form has one: "from" is nothing in Japanese.
      if (wanted && path !== "forms.from") expect(text, `${lang} ${path}`).not.toBe("")
      expect(text, `${lang} ${path}`).not.toMatch(/undefined|∅|\s{2}/)
      const names = (from: string) => from.match(/\b(Aa|Bb|Cc|Claude Code|LittleKitty|GitHub|config\.json|macOS|Cmd\+Z|true|false|nil)\b/g)?.sort() ?? []
      if (!SAYS[path]) expect([...new Set(names(text))], `${lang} ${path}: ${text}`).toEqual([...new Set(names(wanted))])
    }
  })
})

test("each language is named in the one that is spoken, and has a flag of its own", () => {
  setLang("ru")
  expect([t.languages.ru, t.languages.en]).toEqual(["Русский", "Английский"])
  for (const texts of Object.values(ALL)) expect(new Set(LANGS.map((lang) => texts.languages[lang])).size).toBe(LANGS.length)
  expect(new Set(LANGS.map((lang) => JSON.stringify(flagOf(lang)))).size).toBe(LANGS.length)
  for (const lang of LANGS) expect(flagOf(lang)[0].path, lang).toMatch(/^M/)
  expect([FLAG.width, FLAG.height]).toEqual([17, 11])
  expect(["ru-RU", "zh-Hans-CN", "KO", "pt-BR", "de_AT", ""].map(langOf)).toEqual(["ru", "zh", "ko", "en", "de", "en"])
})

test("in Russian the words agree with the numbers", () => {
  setLang("ru")
  expect(nameFor({ kind: "app-open", apps: [{ id: "x", name: "Spotify" }] })).toBe("Открыто: Spotify")
  expect(nameFor({ kind: "time", from: 1320, to: 425, days: [5, 7] })).toBe("С 22:00 до 07:05, пт вс")
  expect(nameFor({ kind: "dates", from: { month: 3, day: 8, time: 0 }, to: { month: 3, day: 9, time: 1080 } })).toBe("С 8 марта, 00:00 по 9 марта, 18:00")
  expect([0, 1, 2, 5, 21].map(t.editor.dropColor)).toEqual(["Убрать цвет", "Убрать цвет и 1 клетку", "Убрать цвет и 2 клетки", "Убрать цвет и 5 клеток", "Убрать цвет и 21 клетку"])
})

test("a trigger of the app is called as the page calls it, also in a copy", () => {
  each((lang) => {
    expect(triggerName("winter", [])).toBe({ en: "Winter", ru: "Зима", de: "Winter", es: "Invierno", fr: "Hiver", ja: "冬", zh: "冬天", ko: "겨울" }[lang])
    expect(copied("-- x\ntrigger(\"Winter\", function() end)", t.events.winter)).toBe(`-- x\ntrigger("${t.events.winter}", function() end)`)
    expect(starter()).toContain(t.triggers.starter)
    for (const form of FORMS) expect(t.forms.kinds[form]).toBeTruthy()
  })
  expect(triggerName("my-a", [{ id: "my-a", name: "Mine" }])).toBe("Mine")
  expect(triggerName("my-gone", [])).toBe("my-gone")
})

/** Russian letters are only where somebody has to read or type them. */
const RUSSIAN = ["/src/texts/", "/src/settings/search", "/crates/cat-core/src/texts/ru.rs", "/crates/cat-core/src/ids.rs", "/crates/cat-core/src/config.rs", "/crates/cat-core/src/triggers/lua_tests.rs", "/src-tauri/src/palette.rs"]
test("the code is in English", () => {
  const files = import.meta.glob<string>(["/src/**/*.{ts,tsx,css,json}", "/crates/**/*.{rs,lua,txt,js}", "/src-tauri/src/**/*.rs", "/*.html"], { query: "?raw", import: "default", eager: true })
  expect(Object.keys(files).length).toBeGreaterThan(100)
  const found = Object.entries(files).filter(([file, text]) => /\p{Script=Cyrillic}/u.test(text) && !RUSSIAN.some((start) => file.startsWith(start)))
  expect(found.map(([file]) => file)).toEqual([])
})
