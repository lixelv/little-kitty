import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import { Settings } from "./settings"

createRoot(document.querySelector("#root")!).render(
  <StrictMode>
    <Settings />
  </StrictMode>,
)
