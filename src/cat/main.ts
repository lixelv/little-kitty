import { invoke } from "@tauri-apps/api/core"
import { listen } from "@tauri-apps/api/event"
import { getCurrentWindow } from "@tauri-apps/api/window"

import { activeEvents, activeOf, asToday, drawnAs, fireOf, openedBy, roomFor, stylesOf, worn, type Active, type AppState, type DrawnId } from "../rules"
import { flipped, isAprilFools } from "./april"
import { CELL, createBrain, restAfter, type InputEvent } from "./brain"
import { createCinema } from "./cinema"
import { skinOf } from "./coats"
import { COLS, createPainter, ROWS } from "./cat-art"
import { EMOTION_TICKS, feeling, type EmotionId } from "./emotions"
import { atMidnight, midnightAt } from "./midnight"
import { createMotion, nextDraw } from "./motion"
import { createOwn } from "./own"
import { createOffline } from "./offline"
import { createParcel } from "./parcel"
import { PAPER } from "./parcel-art"
import { shoot, TRIAL_MS, type Shot } from "./poses"
import { createProps } from "./props"
import { createDrive } from "./props/drive"
import { appearanceOf, type Appearance } from "./sticker"

const canvas = document.querySelector<HTMLCanvasElement>("#cat")!
canvas.width = COLS
canvas.height = ROWS
const paint = createPainter(canvas.getContext("2d")!)
const lightTheme = matchMedia("(prefers-color-scheme: light)")
const motion = createMotion()
const cinema = createCinema()
const parcel = createParcel(navigator.userAgent.includes("Mac"))
const props = createProps([createDrive()])
const offline = createOffline()
const own = createOwn()
/** Points in a cell of the window: the user chooses its size. */
const cell = () => innerWidth / COLS
/** Pixels in a cell of the picture that goes with the pointer. */
const SHARP = 8
const brain = createBrain(performance.now(), () => restAfter(today()))
/** `?now=2026-12-31T23:59:45` shifts the clock while the page is worked on. */
const shift = import.meta.env.DEV ? Date.parse(new URLSearchParams(location.search).get("now") ?? "") - Date.now() || 0 : 0
const today = () => new Date(Date.now() + shift)
/** It lives on the ceiling today. */
let upside = false
/** The window is being dragged. */
let held = false
/** How many times it was pressed. */
let grabs = 0
/** Null until the app has answered. */
let state: AppState | null = null
let next = 0
/** The palette of emotions is open, and what the pointer is on there. */
let palette: { open: boolean; feels: EmotionId | null } = { open: false, feels: null }
/** Ticks since that began. */
let felt = 0
/** It is heard, if it may be. */
/** What the triggers know to be on the cat. */
let told = ""
/** What it tries on, until then. */
let trial: { id: DrawnId; look: string | null; until: number } | null = null
/** How it looks now, for a sticker. */
let appearance: Appearance | null = null

function hear(news: AppState) {
  const now = performance.now()
  state = news
  parcel.clip(news.clip, now)
  props.see(news, now)
}

function draw() {
  if (!state) return
  const { config, progress, prizes, buds, orders, things } = state
  const opened = openedBy(progress, prizes, things)
  const active: Active = shift ? activeEvents([], today()) : activeOf(state)
  if (trial && performance.now() > trial.until) trial = null
  const tried = trial && (things[trial.id] ?? config.accessories.find(({ id }) => id === trial!.id))
  const mine = tried ? [{ id: trial!.id, parts: tried.parts, when: ["always" as const], style: trial!.look ?? undefined }, ...config.accessories.filter(({ id }) => id !== trial!.id)] : config.accessories
  const accessories = asToday(mine, active, opened, orders)
  const rules = brain.news ? roomFor(accessories, brain.news) : accessories
  const on = worn(rules, active, opened)
  if (on.join() !== told) void invoke("wears", { things: on })
  told = on.join()
  const wear = drawnAs(rules, on, buds, opened, things)
  const now = performance.now()
  parcel.stick(wear.includes("usb") && state.drive.state !== "none", now)
  const midnight = midnightAt(today())
  // Whatever is in a box, it burns as before until that is out.
  const { light, coat } = skinOf(config.color, lightTheme.matches)
  const cat = own({ ...brain.view(now, wear, light, fireOf(worn(accessories, active, opened))), coat, flipped: upside }, things, stylesOf(rules), orders, now)
  appearance = appearanceOf(cat)
  const { view, moving } = motion(atMidnight(cinema(offline.view(props.view(parcel.view(cat, now), now), now), state.media.playback === "paused" && state.media.medium === "video", now), midnight), now)
  // It gets up first, and ends what it was doing.
  const { feels } = palette
  paint(feels && !view.act && !view.gift && view.state !== "rest" ? feeling(view, feels, felt % EMOTION_TICKS) : view)
  clearTimeout(next)
  const goesOn = moving || midnight?.kind === "fireworks"
  const wait = nextDraw(goesOn, brain.due(now), now)
  if (wait !== null) next = setTimeout(draw, wait)
  // Not in the middle of anything.
  if (!goesOn && !held && !view.act) upside = isAprilFools(today())
}

await Promise.all([
  listen<AppState>("state", (e) => {
    hear(e.payload)
    draw()
  }),
  listen<InputEvent>("input", (e) => {
    for (const each of [brain, parcel, props]) each.input(e.payload, performance.now())
    draw()
  }),
  listen<{ dx: number; dy: number; carried: number | null; grabs: number }>("pointer", ({ payload: { dx, dy: below, carried, grabs: known } }) => {
    // They are counted from the middle of the picture, which stays there when it is turned over.
    const dy = upside ? -below : below
    const now = performance.now()
    // The brain knows only a cat of the usual size.
    const usual = CELL / cell()
    brain.pointer(dx * usual, dy * usual, now)
    // From the middle of the face, as `follow.rs` counts.
    parcel.pointer(dx / cell() + COLS * 0.39, dy / cell() + ROWS / 2, now, state?.config.clickThrough)
    // Not what was said before the app knew of the last press.
    if ((grabs === 0 || known === grabs) && (carried !== null || held)) {
      brain.carried(carried && carried * usual, now)
      held = carried !== null
    }
    draw()
  }),
  // The app itself copies what is dropped; these are only for the paws.
  // Not those of the settings window.
  listen("tauri://drag-enter", () => (parcel.over(!!state?.config.clipboard), draw()), { target: "cat" }),
  listen("tauri://drag-leave", () => (parcel.over(false), draw()), { target: "cat" }),
  listen("tauri://drag-drop", () => (parcel.over(false), draw()), { target: "cat" }),
  listen<typeof palette>("palette", ({ payload }) => {
    if (payload.feels !== palette.feels) felt = 0
    palette = payload
    draw()
  }),
  listen<{ id: DrawnId; look: string | null }>("trial", ({ payload }) => {
    trial = { ...payload, until: performance.now() + TRIAL_MS }
    draw()
  }),
  listen<DrawnId>("trial-over", ({ payload }) => {
    if (trial?.id !== payload) return
    trial = null
    draw()
  }),
  // A picture for whoever draws a thing through MCP.
  listen<{ shots: Shot[] }>("shoot", ({ payload }) => {
    let png = ""
    try {
      png = shoot(payload.shots)
    } finally {
      void invoke("shot", { png })
    }
  }),
  listen<boolean>("given", ({ payload }) => {
    parcel.given(payload, performance.now())
    draw()
  }),
])
const first = await invoke<AppState>("get_state")
// Something newer may have come while it was on its way.
if (!state) hear(first)
brain.appear(performance.now())
draw()

setInterval(() => {
  const midnight = midnightAt(today())
  const due = state?.prizes.find(({ id }) => id === state!.progress.due)
  felt++
  // While somebody chooses a face it does not sleep, and nothing new comes.
  const prize = brain.tick(performance.now(), state?.media.playback === "playing" || palette.open || !!midnight, palette.open || midnight ? undefined : due)
  if (prize) void invoke("take_prize", { prize })
  draw()
}, 100)

/** What the cat holds is pulled out of its paws: from here on the system carries it. */
async function give({ art, x, y }: NonNullable<ReturnType<typeof parcel.at>>) {
  const [w, h] = [art[0].length, art.length]
  const picture = new OffscreenCanvas(w * SHARP, h * SHARP)
  const ctx = picture.getContext("2d")!
  const { light } = skinOf(state!.config.color, lightTheme.matches)
  // As it is seen.
  const rows = upside ? [...art].reverse() : art
  rows.forEach((line, r) => [...line].forEach((c, i) => {
    if (c === ".") return
    ctx.fillStyle = PAPER[c][light ? 1 : 0]
    ctx.fillRect(i * SHARP, r * SHARP, SHARP, SHARP)
  }))
  const png = new Uint8Array(await (await picture.convertToBlob()).arrayBuffer())
  parcel.take(performance.now())
  draw()
  if (!(await invoke<boolean>("give", { picture: [...png], place: [x, upside ? ROWS - y - h : y, w, h].map((cells) => cells * cell()) }))) parcel.given(false, performance.now())
}
/** The cell of the picture under the pointer. */
const cellAt = (e: MouseEvent) => where(Math.floor(e.clientX / cell()), Math.floor(e.clientY / cell()))
const where = (x: number, y: number) => (upside ? flipped(x, y) : ([x, y] as const))
/** Pressed on what it holds, where; it is taken once the pointer moves. The stick is not taken but opened, when it is let go. */
let pressed: { at: readonly [number, number]; what: NonNullable<ReturnType<typeof parcel.at>> | "stick" } | null = null
/** So far, in points, it is still a click. */
const CLICK = 3
// Not `pointerdown` and the rest: the system keeps the release after a drag to itself, and WebKit then tells of no new press.
addEventListener("mousemove", (e) => {
  if (!pressed || Math.hypot(e.clientX - pressed.at[0], e.clientY - pressed.at[1]) < CLICK) return
  const { what } = pressed
  if (what === "stick") return
  pressed = null
  if (e.buttons & 1) void give(what)
})
addEventListener("mouseup", (e) => {
  if (pressed?.what === "stick" && props.opens(...cellAt(e))) void invoke("open_drive")
  pressed = null
})

addEventListener("mousedown", (e) => {
  if (e.button !== 0) return
  if (palette.open) void invoke("close_palette")
  // What is on top is pressed on.
  const what = e.ctrlKey ? null : props.opens(...cellAt(e)) ? "stick" : parcel.at(...cellAt(e))
  if (what) {
    pressed = { at: [e.clientX, e.clientY], what }
    return
  }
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
  if (appearance) void invoke("open_palette", { look: appearance })
})
