import { useSyncExternalStore } from "react"

import { save, saved } from "./saved"

type Theme = "light" | "dark"

/** What is seen: what the visitor has chosen, or else what the system has. */
export const themeOf = (chosen: string | null, systemDark: boolean): Theme => (chosen === "light" || chosen === "dark" ? chosen : systemDark ? "dark" : "light")
/** The other one. If that is what the system has, there is nothing to remember, and the page follows the system again. */
export const afterSwitch = (now: Theme, systemDark: boolean): Theme | null => {
  const next = now === "dark" ? "light" : "dark"
  return next === themeOf(null, systemDark) ? null : next
}

const system = () => matchMedia("(prefers-color-scheme: dark)")
let chosen: string | null = null
const listeners = new Set<() => void>()

function show() {
  const theme = themeOf(chosen, system().matches)
  document.documentElement.dataset.theme = theme
  document.querySelector<HTMLMetaElement>("meta[name=theme-color]")!.content = theme === "dark" ? "#000000" : "#ffffff"
  listeners.forEach((changed) => changed())
}

/** Once, before anything is drawn. */
export function startTheme() {
  chosen = saved("theme")
  system().addEventListener("change", show)
  // Another tab of the site.
  addEventListener("storage", ({ key }) => key === "theme" && ((chosen = saved("theme")), show()))
  show()
}

export function switchTheme() {
  chosen = afterSwitch(themeOf(chosen, system().matches), system().matches)
  save("theme", chosen)
  show()
}

export const useLight = () =>
  useSyncExternalStore(
    (changed) => (listeners.add(changed), () => void listeners.delete(changed)),
    () => document.documentElement.dataset.theme !== "dark",
  )
