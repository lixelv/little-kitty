import { invoke } from "@tauri-apps/api/core"
import { listen } from "@tauri-apps/api/event"

import { EMOTIONS, EMOTION_TICKS, type EmotionId } from "../cat/emotions"
import { encodeGif } from "../cat/gif"
import { COLS, ROWS, type Cells } from "../cat/grid"
import { stickerFrames, type Appearance } from "../cat/sticker"

/** 100 ms, as the cat has them. */
const TICK_MS = 100
/** Pixels in a cell of a sticker, and points in a cell of a tile. */
const SHARP = 16
const CELL = 3
/** What a tile shows while nobody points at it. */
const STILL = 14
/** So far, in points, it is still a click. */
const CLICK = 3

type Format = "gif" | "png"

interface Tile {
  id: EmotionId
  button: HTMLButtonElement
  ctx: CanvasRenderingContext2D
  frames: Cells[]
  /** Its files, once somebody seems to want them. */
  files: Partial<Record<Format, Promise<string>>>
}

const main = document.querySelector<HTMLElement>("#tiles")!
const name = document.querySelector<HTMLElement>("#name")!
const formatButton = document.querySelector<HTMLButtonElement>("#format")!
const menu = document.querySelector<HTMLButtonElement>("#menu")!

let format: Format = localStorage.getItem("format") === "png" ? "png" : "gif"
let lit: Element | null = null
let playing = 0
let note = 0

const tiles = (Object.keys(EMOTIONS) as EmotionId[]).map((id): Tile => {
  const button = document.createElement("button")
  button.type = "button"
  button.className = "tile"
  button.ariaLabel = EMOTIONS[id].title
  const canvas = document.createElement("canvas")
  canvas.width = COLS
  canvas.height = ROWS
  button.append(canvas)
  main.append(button)
  return { id, button, ctx: canvas.getContext("2d")!, frames: [], files: {} }
})
const tileOf = (element: Element | null) => tiles.find(({ button }) => button === element)
const still = ({ id }: Tile) => EMOTIONS[id].still ?? STILL

function paint(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, frame: Cells, cell = 1) {
  ctx.clearRect(0, 0, COLS * cell, ROWS * cell)
  frame.forEach((color, at) => {
    if (!color) return
    ctx.fillStyle = color
    ctx.fillRect((at % COLS) * cell, Math.floor(at / COLS) * cell, cell, cell)
  })
}

async function pictureOf(tile: Tile, cell: number) {
  const canvas = new OffscreenCanvas(COLS * cell, ROWS * cell)
  paint(canvas.getContext("2d")!, tile.frames[still(tile)], cell)
  return new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer())
}

/** Writes the sticker down, once; it takes a moment, so it begins when the pointer comes. */
function fileOf(tile: Tile, format: Format) {
  const make = async () => {
    const picture = format === "gif" ? encodeGif(tile.frames, COLS, SHARP, TICK_MS) : await pictureOf(tile, SHARP)
    const named = new TextEncoder().encode(`Котик ${EMOTIONS[tile.id].title}.${format}\0`)
    const body = new Uint8Array(named.length + picture.length)
    body.set(named)
    body.set(picture, named.length)
    return invoke<string>("keep_sticker", body)
  }
  const file = (tile.files[format] ??= make())
  // Once it has failed it may be tried again.
  file.catch(() => delete tile.files[format])
  return file
}

function say(text: string) {
  clearTimeout(note)
  name.textContent = text
}

/** The pointer is on this now: a tile comes alive, and the cat makes the same face. */
function light(element: Element | null) {
  if (element === lit) return
  const before = tileOf(lit)
  lit?.classList.remove("lit")
  element?.classList.add("lit")
  lit = element
  clearInterval(playing)
  if (before) paint(before.ctx, before.frames[still(before)])
  const tile = tileOf(element)
  void invoke("feel", { id: tile?.id ?? null })
  say(tile ? EMOTIONS[tile.id].title : "")
  if (!tile) return
  let t = 0
  const play = () => paint(tile.ctx, tile.frames[t++ % EMOTION_TICKS])
  play()
  playing = setInterval(play, TICK_MS)
  // Not while the pointer only passes by.
  setTimeout(() => tile === tileOf(lit) && void fileOf(tile, format).catch(() => {}), TICK_MS)
}

function showFormat() {
  formatButton.textContent = format === "gif" ? "GIF" : "Картинка"
  formatButton.ariaLabel = `Стикер: ${formatButton.textContent}`
}

async function open() {
  light(null)
  const look = await invoke<Appearance>("palette_look")
  for (const tile of tiles) {
    tile.frames = stickerFrames(look, tile.id)
    tile.files = {}
    paint(tile.ctx, tile.frames[still(tile)])
  }
  await invoke("show_palette")
}

async function copy(tile: Tile) {
  const done = await fileOf(tile, format).then((file) => invoke<boolean>("copy_sticker", { file })).catch(() => false)
  say(done ? "Скопировано" : "Не получилось")
  note = setTimeout(() => say(tile === tileOf(lit) ? EMOTIONS[tile.id].title : ""), 1500)
}

async function give(tile: Tile) {
  try {
    const [file, picture] = await Promise.all([fileOf(tile, format), pictureOf(tile, CELL * 2)])
    const { left, top, width, height } = tile.ctx.canvas.getBoundingClientRect()
    await invoke("give_sticker", { file, picture: [...picture], place: [left, top, width, height] })
  } catch {
    say("Не получилось")
  }
}

/** Pressed on a tile, where; it is taken once the pointer moves. */
let pressed: { at: readonly [number, number]; tile: Tile } | null = null
addEventListener("pointerdown", (e) => {
  const tile = e.button === 0 && tiles.find(({ button }) => button.contains(e.target as Node))
  pressed = tile ? { at: [e.clientX, e.clientY], tile } : null
  if (tile) void fileOf(tile, format).catch(() => {})
})
addEventListener("pointermove", (e) => {
  if (!pressed || !(e.buttons & 1) || Math.hypot(e.clientX - pressed.at[0], e.clientY - pressed.at[1]) < CLICK) return
  const { tile } = pressed
  pressed = null
  void give(tile)
})
addEventListener("pointerup", () => {
  if (pressed) void copy(pressed.tile)
  pressed = null
})
// A click without a pointer: from the screen reader.
for (const tile of tiles) tile.button.addEventListener("click", (e) => e.detail === 0 && void copy(tile))
addEventListener("contextmenu", (e) => e.preventDefault())

formatButton.addEventListener("click", () => {
  format = format === "gif" ? "png" : "gif"
  localStorage.setItem("format", format)
  showFormat()
})
menu.addEventListener("click", () => void invoke("show_menu"))

showFormat()
await Promise.all([
  listen("look", () => void open()),
  listen<[number, number] | null>("hover", ({ payload }) => light(payload && (document.elementFromPoint(...payload)?.closest("button") ?? null))),
])
await open()
