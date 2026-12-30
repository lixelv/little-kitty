import { speak, type Lang, type Texts as AppTexts } from "@app/texts"

import { en } from "./en"

export type { Lang }
/** A text that one of the languages lacks does not compile. */
export type Texts = typeof en

/** Those of this page. What the app itself says, the names of things above all, is taken from it. */
export let t: Texts = en
export let lang: Lang = "en"

const SITE = import.meta.glob<Record<string, Texts>>("./??.ts")
const APP = import.meta.glob<Record<string, AppTexts>>("../../../src/texts/??.ts")

/** Before anything is drawn. A page loads only its own language. */
export async function setLang(to: Lang) {
  const [site, app] = await Promise.all([SITE[`./${to}.ts`](), APP[`../../../src/texts/${to}.ts`]()])
  lang = to
  t = site[to]
  speak(to, app[to])
}
