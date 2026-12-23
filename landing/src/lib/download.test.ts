import { expect, test } from "vitest"

import { downloadUrl } from "./download"

const DMG = "https://github.com/someone/littlekitty/releases/latest/download/LittleKitty.dmg"

test("a direct https link is taken, spaces around it are not", () => {
  expect(downloadUrl(DMG)).toBe(DMG)
  expect(downloadUrl(`  ${DMG}\n`)).toBe(DMG)
})

test.each([undefined, "", "   ", "http://github.com/a.dmg", "javascript:alert(1)", "github.com/a.dmg", "скоро"])("%j is no link", (raw) => {
  expect(downloadUrl(raw)).toBeNull()
})
