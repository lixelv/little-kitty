import { expect, test, vi } from "vitest"

import docs from "../../docs/index.html?raw"
import root from "../../index.html?raw"
import { fittingOf, outfit } from "@/lib/fitting"
import { afterSwitch, themeOf } from "@/lib/theme"
import { ALL } from "@app/texts/all"
import { LANGS } from "@app/texts/languages"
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
  expect(["ru", "ru-RU", "RU-ru", "en-US", "uk", "de", "run"].map((language) => led(language, null))).toEqual(["/ru/", "/ru/", "/ru/", "/en/", "/en/", "/de/", "/en/"])
  expect(["de-AT", "es-419", "fr", "ja-JP", "zh-Hans-CN", "ko", "pt-BR"].map((language) => led(language, null))).toEqual(["/de/", "/es/", "/fr/", "/ja/", "/zh/", "/ko/", "/en/"])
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

test("each language has its pages, and every page leads to the others", () => {
  const pages = import.meta.glob<string>("/??/{index,docs/index}.html", { query: "?raw", import: "default", eager: true })
  expect(Object.keys(pages).sort()).toEqual(LANGS.flatMap((lang) => [`/${lang}/docs/index.html`, `/${lang}/index.html`]).sort())
  for (const [file, page] of [...Object.entries(pages), ["/index.html", root], ["/docs/index.html", docs]]) {
    const at = file.includes("docs") ? "docs/" : ""
    const others = [...page.matchAll(/hreflang="(\S+)" href="https:\/\/little\.lixelv\.com(\/\S*)"/g)].map(([, lang, to]) => [lang, to])
    expect(others, file).toEqual([...LANGS.map((lang) => [lang, `/${lang}/${at}`]), ["x-default", `/${at}`]])
    const lang = file.split("/")[1]
    if (file in pages) expect(page, file).toContain(`<link rel="canonical" href="https://little.lixelv.com/${lang}/${at}" />`)
    if (file in pages) expect(page, file).toContain(`<html lang="${lang}">`)
  }
})

test("the page and the things of the app are in the same language", async () => {
  await setLang("ru")
  expect(outfit(fittingOf(["new-year", "winter"])).names).toBe("новогодняя шапка, варежки и шарф")
  expect(outfit(fittingOf([])).names).toBe("ничего")
  expect(t.download("Mac")).toBe("Скачать для Mac")
  for (const to of LANGS) {
    await setLang(to)
    expect(outfit(fittingOf([])).names).toBe(t.fitting.nothing)
    expect(outfit(fittingOf(["winter"])).names.toLowerCase()).toContain(ALL[to].things.scarf.toLowerCase())
  }
  await setLang("en")
})

test("the code is in English", () => {
  const files = import.meta.glob<string>("/src/**/*.{ts,tsx,css}", { query: "?raw", import: "default", eager: true })
  const found = Object.entries(files).filter(([file, text]) => /\p{Script=Cyrillic}/u.test(text) && !file.startsWith("/src/texts/") && file !== "/src/lib/ladder.test.ts")
  expect(found.map(([file]) => file)).toEqual([])
})
