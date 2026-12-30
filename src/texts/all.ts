import { speak, type Texts } from "."
import { de } from "./de"
import { en } from "./en"
import { es } from "./es"
import { fr } from "./fr"
import { ja } from "./ja"
import { ko } from "./ko"
import type { Lang } from "./languages"
import { ru } from "./ru"
import { zh } from "./zh"

export const ALL: Record<Lang, Texts> = { en, ru, de, es, fr, ja, zh, ko }

/** Before anything is drawn. */
export const setLang = (to: Lang) => speak(to, ALL[to])
