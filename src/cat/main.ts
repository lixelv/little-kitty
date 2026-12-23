import { invoke } from "@tauri-apps/api/core"
import { listen } from "@tauri-apps/api/event"
import { getCurrentWindow } from "@tauri-apps/api/window"

import { activeEvents, drawnAs, worn, type AppState } from "../rules"
import { createBrain, type InputEvent } from "./brain"
import { COLS, createPainter, ROWS } from "./cat-art"

const canvas = document.querySelector<HTMLCanvasElement>("#cat")!
canvas.width = COLS
canvas.height = ROWS
const paint = createPainter(canvas.getContext("2d")!)
const lightTheme = matchMedia("(prefers-color-scheme: light)")
const brain = createBrain(performance.now())
/** Null until the app has answered. */
let state: AppState | null = null

function draw() {
  if (!state) return
  const { accessories, color } = state.config
  // Asked every time, so the hat comes at midnight.
  const wear = drawnAs(accessories, worn(accessories, activeEvents(state.events, new Date())))
  paint(brain.view(performance.now(), wear, color === "system" ? lightTheme.matches : color === "white"))
}

await Promise.all([
  listen<AppState>("state", (e) => {
    state = e.payload
    draw()
  }),
  listen<InputEvent>("input", (e) => {
    brain.input(e.payload, performance.now())
    draw()
  }),
  listen<{ dx: number; dy: number }>("pointer", (e) => brain.pointer(e.payload.dx, e.payload.dy, performance.now())),
])
const first = await invoke<AppState>("get_state")
// Something newer may have come while it was on its way.
state ??= first
draw()

setInterval(() => {
  brain.tick(performance.now())
  draw()
}, 100)

addEventListener("pointerdown", (e) => {
  if (e.button === 0) void getCurrentWindow().startDragging()
})
addEventListener("contextmenu", (e) => {
  e.preventDefault()
  void invoke("show_menu")
})
