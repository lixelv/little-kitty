import type { Lang } from "@app/texts/languages"

import type { Docs } from "."
import { de } from "./de"
import { en } from "./en"
import { es } from "./es"
import { fr } from "./fr"
import { ja } from "./ja"
import { ko } from "./ko"
import { ru } from "./ru"
import { zh } from "./zh"

/** For the tests and for the build. A page loads only its own, with `loadDocs`. */
export const ALL: Record<Lang, Docs> = { en, ru, de, es, fr, ja, zh, ko }
