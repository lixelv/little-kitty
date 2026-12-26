import { invoke } from "@tauri-apps/api/core"
import { listen } from "@tauri-apps/api/event"
import { getCurrentWindow } from "@tauri-apps/api/window"

import { activeEvents, asToday, drawnAs, fireOf, openedBy, roomFor, worn, type AppState } from "../rules"
import { createBrain, restAfter, type InputEvent } from "./brain"
import { COLS, createPainter, ROWS } from "./cat-art"
import { createMotion, FRAME_MS } from "./motion"

const canvas = document.querySelector<HTMLCanvasElement>("#cat")!
canvas.width = COLS
canvas.height = ROWS
const paint = createPainter(canvas.getContext("2d")!)
const lightTheme = matchMedia("(prefers-color-scheme: light)")
const motion = createMotion()
const brain = createBrain(performance.now(), () => restAfter(new Date()))
/** The window is being dragged. */
let held = false
/** How many times it was pressed. */
let grabs = 0
/** Null until the app has answered. */
let state: AppState | null = null
let next = 0

function draw() {
  if (!state) return
  const { config, progress, prizes, buds } = state
  const opened = openedBy(progress, prizes)
  // Asked every time, so the hat comes at midnight.
  const active = activeEvents(state.events, new Date())
  const accessories = asToday(config.accessories, active, opened)
  const rules = brain.news ? roomFor(accessories, brain.news) : accessories
  const wear = drawnAs(rules, worn(rules, active, opened), buds, opened)
  const now = performance.now()
  const light = config.color === "system" ? lightTheme.matches : config.color === "white"
  // Whatever is in a box, it burns as before until that is out.
  const { view, moving } = motion(brain.view(now, wear, light, fireOf(worn(accessories, active, opened))), now)
  paint(view)
  clearTimeout(next)
  if (moving) next = setTimeout(draw, FRAME_MS)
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
  listen<{ dx: number; dy: number; carried: number | null; grabs: number }>("pointer", ({ payload: { dx, dy, carried, grabs: known } }) => {
    const now = performance.now()
    brain.pointer(dx, dy, now)
    // Not what was said before the app knew of the last press.
    if ((grabs === 0 || known === grabs) && (carried !== null || held)) {
      brain.carried(carried, now)
      held = carried !== null
    }
    draw()
  }),
])
const first = await invoke<AppState>("get_state")
// Something newer may have come while it was on its way.
state ??= first
brain.appear(performance.now())
draw()

setInterval(() => {
  const due = state?.prizes.find(({ id }) => id === state!.progress.due)
  const prize = brain.tick(performance.now(), state?.events.includes("audio-playing"), due)
  if (prize) void invoke("take_prize", { prize })
  draw()
}, 100)

addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return
  // With Ctrl it is a right click on a Mac.
  if (!e.ctrlKey) {
    held = true
    brain.grab(performance.now())
    draw()
    void invoke("grab", { count: ++grabs })
  }
  void getCurrentWindow().startDragging()
})
addEventListener("contextmenu", (e) => {
  e.preventDefault()
  void invoke("show_menu")
})
