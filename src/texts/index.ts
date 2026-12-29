import type { StyledId } from "../cat/things"
import { en } from "./en"
import { ru } from "./ru"

/* All that the pages say. What the menu and the errors say is in crates/cat-core/src/texts. */

/** The same as `Lang` in cat-core. */
export type Lang = "en" | "ru"
/** A text that one of the languages lacks does not compile. */
export type Texts = typeof en

/** Those of the language that is spoken now. It changes while the app runs: whoever keeps a part of it keeps an old one. */
export let t: Texts = en
export let lang: Lang = "en"

/** Before anything is drawn. */
export function setLang(to: Lang) {
  lang = to
  t = { en, ru }[to]
  if (typeof document !== "undefined") document.documentElement.lang = to
}

/** A name inside a sentence: "Wi‑Fi sign" and "AirPods" keep their capitals. */
export const inside = (name: string) => (/^\S+?\p{Lu}/u.test(name) ? name : name[0].toLowerCase() + name.slice(1))

/** What a look of one of the app's things is called; "plain" is the one that it comes with. */
export const lookName = (id: StyledId, style: string) => (t.looks[id] as Readonly<Record<string, string>>)[style] ?? style
