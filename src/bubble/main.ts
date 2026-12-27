import { invoke } from "@tauri-apps/api/core"
import { listen } from "@tauri-apps/api/event"

import type { AppState } from "../rules"

/* What the cat reminds of. A press on it is the end, as on the cat. */

const bubble = document.querySelector<HTMLButtonElement>("#text")!

let said: string | null = null
function say({ timer }: AppState) {
  const text = timer?.rang ? timer.text : null
  if (text === said) return
  said = text
  if (!text) return
  bubble.textContent = text
  const { width, height } = bubble.getBoundingClientRect()
  void invoke("show_bubble", { wide: Math.ceil(width), tall: Math.ceil(height) })
}

bubble.addEventListener("click", () => void invoke("stop_timer"))
addEventListener("contextmenu", (e) => e.preventDefault())
await listen<AppState>("state", ({ payload }) => say(payload))
if (said === null) say(await invoke<AppState>("get_state"))
