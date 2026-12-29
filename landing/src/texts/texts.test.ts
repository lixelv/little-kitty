import { expect, test, vi } from "vitest"

import docs from "../../docs/index.html?raw"
import root from "../../index.html?raw"
import { fittingOf, outfit } from "@/lib/fitting"
import { afterSwitch, themeOf } from "@/lib/theme"
import { setLang, t } from "."

/** Where `/` leads. */
function led(language: string, saved: string | null | Error, search = "", page = root) {
  const replace = vi.fn()
  const getItem = () => {
    if (saved instanceof Error) throw saved
    return saved
  }
  new Function("navigator", "localStorage", "location", page.match(/<script>([^]*?)<\/script>/)![1])({ language }, { getItem }, { replace, search, hash: "" })
  return replace.mock.calls[0][0]
}

test("the root leads by the browser's language, and by what was chosen here before", () => {
  expect(["ru", "ru-RU", "RU-ru", "en-US", "uk", "de", "run"].map((language) => led(language, null))).toEqual(["/ru/", "/ru/", "/ru/", "/en/", "/en/", "/en/", "/en/"])
  expect(led("ru-RU", "en")).toBe("/en/")
  expect(led("en-US", "ru", "?ref=producthunt")).toBe("/ru/?ref=producthunt")
  expect(led("ru", "nonsense")).toBe("/ru/")
  expect([led("ru-RU", null, "", docs), led("ru-RU", "en", "", docs)]).toEqual(["/ru/docs/", "/en/docs/"])
  expect(led("ru", new Error("the storage is off"))).toBe("/ru/")
})

test("the theme is the system's until it is switched, and again when it is switched back", () => {
  expect([themeOf(null, true), themeOf(null, false), themeOf("light", true), themeOf("nonsense", true)]).toEqual(["dark", "light", "light", "dark"])
  expect(afterSwitch("dark", true)).toBe("light")
  expect(afterSwitch("light", true)).toBeNull()
  expect(afterSwitch("light", false)).toBe("dark")
})

test("in Russian the page and the things of the app are both Russian", () => {
  setLang("ru")
  expect(outfit(fittingOf(["new-year", "winter"])).names).toBe("новогодняя шапка, варежки и шарф")
  expect(outfit(fittingOf([])).names).toBe("ничего")
  expect(t.download("Mac")).toBe("Скачать для Mac")
  setLang("en")
})

test("the code is in English", () => {
  const files = import.meta.glob<string>("/src/**/*.{ts,tsx,css}", { query: "?raw", import: "default", eager: true })
  const found = Object.entries(files).filter(([file, text]) => /\p{Script=Cyrillic}/u.test(text) && !file.startsWith("/src/texts/") && file !== "/src/lib/ladder.test.ts")
  expect(found.map(([file]) => file)).toEqual([])
})
