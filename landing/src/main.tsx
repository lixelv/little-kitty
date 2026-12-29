import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import { App } from "./App"
import "./index.css"
import { startTheme } from "./lib/theme"
import { setLang } from "./texts"

// `/en/` and `/ru/` are two pages with the same script.
setLang(document.documentElement.lang === "ru" ? "ru" : "en")
startTheme()
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
