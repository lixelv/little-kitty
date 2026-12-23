import { invoke } from "@tauri-apps/api/core"
import { listen } from "@tauri-apps/api/event"
import { useEffect, useState } from "react"

import type { AppState } from "../rules"

/** Null until the app has answered. */
export function useAppState(): AppState | null {
  const [state, setState] = useState<AppState | null>(null)
  useEffect(() => {
    const listening = listen<AppState>("state", (e) => setState(e.payload))
    // Something newer may have come while the answer was on its way.
    void listening.then(() => invoke<AppState>("get_state")).then((first) => setState((s) => s ?? first))
    return () => void listening.then((stop) => stop())
  }, [])
  return state
}
