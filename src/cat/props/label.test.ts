import { expect, test } from "vitest"

import { LABEL_COLS, LABEL_ROWS, labelOf, lettered } from "./label"

test("a language is known by its own name", () => {
  const named = { "ru русский": "РУ", "en English": "EN", "et eesti": "ET", "vi Tiếng Việt": "VI", "de Deutsch": "DE", "ko 한국어": "한", "ja 日本語": "日", "zh-Hans 简体中文": "中", "zh-Hant 繁體中文": "中", "ar العربية": "عر", "hi हिन्दी": "हि", "he עברית": "עב", "el Ελληνικά": "ΕΛ", "uk українська": "УК", "xx ": "XX", "fa فارسی": "فا" }
  for (const [both, label] of Object.entries(named)) {
    const at = both.indexOf(" ")
    expect(labelOf(both.slice(0, at), both.slice(at + 1)), both).toBe(label)
  }
})

test("what is drawn by hand fits the board", () => {
  for (const label of ["РУ", "EN", "УК", "БЕ", "БЪ", "ҚА", "КЫ", "ΕΛ", "МО", "中", "日", "한", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"]) {
    const art = lettered(label)!
    expect(art, label).toBeTruthy()
    expect(new Set(art.map((line) => line.length)).size, label).toBe(1)
    expect(art[0].length, label).toBeLessThanOrEqual(LABEL_COLS)
    expect(art.length, label).toBeLessThanOrEqual(LABEL_ROWS)
  }
  expect(lettered("עב")).toBeNull()
})
