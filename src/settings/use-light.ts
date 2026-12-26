import { useSyncExternalStore } from "react"

const theme = matchMedia("(prefers-color-scheme: light)")

/** Is the system's theme light? */
export const useLight = () =>
  useSyncExternalStore(
    (changed) => {
      theme.addEventListener("change", changed)
      return () => theme.removeEventListener("change", changed)
    },
    () => theme.matches,
  )
