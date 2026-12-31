import { expect, test } from "vitest"

import { ALL } from "./all"
import { LANGS } from "./languages"

/** As macOS 27 calls it in the Shortcuts app. */
const OPEN_URLS = { en: "Open URLs", ru: "Открыть URL", de: "URLs öffnen", es: "Abrir direcciones URL", fr: "Ouvrir les URL", ja: "URLを開く", zh: "打开URL", ko: "URL 열기" }

test("the hint names the action of Shortcuts as it is called there", () => {
  for (const lang of LANGS) expect(ALL[lang].forms.shortcutHint, lang).toContain(OPEN_URLS[lang])
})
