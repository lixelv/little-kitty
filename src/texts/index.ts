import type { StyledId } from "../cat/things"
import { en } from "./en"
import type { Lang } from "./languages"

/* All that the pages say. What the menu and the errors say is in crates/cat-core/src/texts. */

export type { Lang }
/** A text that one of the languages lacks does not compile. */
export type Texts = typeof en

/** Those of the language that is spoken now. It changes while the app runs: whoever keeps a part of it keeps an old one. */
export let t: Texts = en
export let lang: Lang = "en"

/** The app has all the languages at hand (`setLang` in `all.ts`), the site loads the one of its page. */
export function speak(to: Lang, texts: Texts) {
  lang = to
  t = texts
  if (typeof document !== "undefined") document.documentElement.lang = to
}

/** A name inside a sentence: "Wi‑Fi sign" and "AirPods" keep their capitals, and in German all of them do. */
export const inside = (name: string) => (lang === "de" || /^\S+?\p{Lu}/u.test(name) ? name : name[0].toLowerCase() + name.slice(1))

/** What a look of one of the app's things is called; "plain" is the one that it comes with. */
export const lookName = (id: StyledId, style: string) => (t.looks[id] as Readonly<Record<string, string>>)[style] ?? style
