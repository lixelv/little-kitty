import { setLang as setAppLang, type Lang } from "@app/texts"

import { en } from "./en"
import { ru } from "./ru"

export type { Lang }
/** A text that one of the languages lacks does not compile. */
export type Texts = typeof en

/** Those of this page. What the app itself says, the names of things above all, is taken from it. */
export let t: Texts = en
export let lang: Lang = "en"

/** Before anything is drawn. */
export function setLang(to: Lang) {
  lang = to
  t = { en, ru }[to]
  setAppLang(to)
}
