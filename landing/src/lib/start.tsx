import { StrictMode, type ReactNode } from "react"
import { createRoot } from "react-dom/client"

import "../index.css"
import { startTheme } from "./theme"
import { setLang } from "@/texts"

/** `/en/…` and `/ru/…` are two pages with the same script. */
export function start(page: ReactNode) {
  setLang(document.documentElement.lang === "ru" ? "ru" : "en")
  startTheme()
  createRoot(document.getElementById("root")!).render(<StrictMode>{page}</StrictMode>)
}
