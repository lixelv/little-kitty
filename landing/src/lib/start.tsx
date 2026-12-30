import { StrictMode, type ReactNode } from "react"
import { createRoot } from "react-dom/client"

import "../index.css"
import { langOf } from "@app/texts/languages"
import { startTheme } from "./theme"
import { setLang } from "@/texts"

/** `/en/…`, `/ru/…` and the others are pages with the same script. `load` is what else has to be there before the page is drawn. */
export async function start(page: ReactNode, load?: () => Promise<void>) {
  startTheme()
  await setLang(langOf(document.documentElement.lang))
  await load?.()
  createRoot(document.getElementById("root")!).render(<StrictMode>{page}</StrictMode>)
}
