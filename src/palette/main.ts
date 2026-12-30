import { invoke } from "@tauri-apps/api/core"
import { listen } from "@tauri-apps/api/event"

import { EMOTIONS, EMOTION_TICKS, type EmotionId } from "../cat/emotions"
import { encodeGif } from "../cat/gif"
import { COLS, ROWS, type Cells } from "../cat/grid"
import { stickerFrames, type Appearance } from "../cat/sticker"
import { encodeWebp } from "../cat/webp"
import { t, type Lang } from "../texts"
import { setLang } from "../texts/all"

/** 100 ms, as the cat has them. */
const TICK_MS = 100
/** Pixels in a cell of a sticker, and points in a cell of a tile. */
const SHARP = 16
/** Telegram wants the longer side of a sticker so long. */
const TALL = 512
const CELL = 3
/** What a tile shows while nobody points at it. */
const STILL = 14
/** So far, in points, the hand may have only trembled. */
const STILL_HAND = 3

/** Telegram shows a WebP as a sticker, one can see through it, but it does not move. A GIF moves, and there it gets a background. */
type Format = "webp" | "gif"

interface Tile {
  id: EmotionId
  element: HTMLElement
  ctx: CanvasRenderingContext2D
  frames: Cells[]
  files: Partial<Record<Format, Promise<string>>>
  /** What goes with the pointer. */
  picture: Promise<number[]> | null
}

const main = document.querySelector<HTMLElement>("#tiles")!
const name = document.querySelector<HTMLElement>("#name")!
const formatButton = document.querySelector<HTMLButtonElement>("#format")!
const menu = document.querySelector<HTMLButtonElement>("#menu")!

let format: Format = localStorage.getItem("format") === "gif" ? "gif" : "webp"
let lit: Element | null = null
let playing = 0

const tiles = (Object.keys(EMOTIONS) as EmotionId[]).map((id): Tile => {
  const element = document.createElement("div")
  element.className = "tile"
  element.role = "img"
  const canvas = document.createElement("canvas")
  canvas.width = COLS
  canvas.height = ROWS
  element.append(canvas)
  main.append(element)
  return { id, element, ctx: canvas.getContext("2d")!, frames: [], files: {}, picture: null }
})
const tileOf = (element: Element | null) => tiles.find((tile) => tile.element === element)
const still = ({ id }: Tile) => EMOTIONS[id].still ?? STILL

function paint(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, frame: Cells, cell = 1) {
  ctx.clearRect(0, 0, COLS * cell, ROWS * cell)
  frame.forEach((color, at) => {
    if (!color) return
    ctx.fillStyle = color
    ctx.fillRect((at % COLS) * cell, Math.floor(at / COLS) * cell, cell, cell)
  })
}

/** Twice as sharp as in its tile, for a dense screen. */
async function pictureOf(tile: Tile) {
  const canvas = new OffscreenCanvas(COLS * CELL * 2, ROWS * CELL * 2)
  paint(canvas.getContext("2d")!, tile.frames[still(tile)], CELL * 2)
  return [...new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer())]
}

/** Writes the sticker down, once: when it is pulled, it must be there. */
function fileOf(tile: Tile, format: Format) {
  const make = async () => {
    const picture = format === "gif" ? encodeGif(tile.frames, COLS, SHARP, TICK_MS) : encodeWebp(tile.frames[still(tile)], COLS, SHARP, TALL)
    const named = new TextEncoder().encode(`${t.palette.file(t.emotions[tile.id])}.${format}\0`)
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

/** Each opening and each change of the format prepares all of them anew, and the one before stops. */
let round = 0
async function prepare() {
  const mine = ++round
  for (const tile of tiles) {
    // A GIF takes a while: the pointer and the faces go on between two of them.
    await new Promise((done) => setTimeout(done))
    if (mine !== round) return
    tile.picture ??= pictureOf(tile)
    await fileOf(tile, format).catch(() => {})
  }
}

function say(text: string) {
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
  say(tile ? t.emotions[tile.id] : "")
  if (!tile) return
  let tick = 0
  const play = () => paint(tile.ctx, tile.frames[tick++ % EMOTION_TICKS])
  play()
  playing = setInterval(play, TICK_MS)
}

/** It may have become another language since the last time. */
function speak(lang: Lang) {
  setLang(lang)
  menu.textContent = t.palette.menu
  for (const { id, element } of tiles) element.ariaLabel = t.emotions[id]
  showFormat()
}

function showFormat() {
  formatButton.textContent = format === "gif" ? "GIF" : t.palette.sticker
  formatButton.ariaLabel = t.palette.gives(formatButton.textContent)
}

async function open() {
  light(null)
  const [look, { lang }] = await Promise.all([invoke<Appearance>("palette_look"), invoke<{ lang: Lang }>("get_state")])
  speak(lang)
  for (const tile of tiles) {
    tile.frames = stickerFrames(look, tile.id)
    tile.files = {}
    tile.picture = null
    paint(tile.ctx, tile.frames[still(tile)])
  }
  await invoke("show_palette")
  void prepare()
}

async function give(tile: Tile) {
  try {
    const [file, picture] = await Promise.all([fileOf(tile, format), (tile.picture ??= pictureOf(tile))])
    const { left, top, width, height } = tile.ctx.canvas.getBoundingClientRect()
    await invoke("give_sticker", { file, picture, place: [left, top, width, height] })
  } catch {
    say(t.palette.failed)
  }
}

/** Pressed on a tile, where; it is taken once the pointer moves. */
let pressed: { at: readonly [number, number]; tile: Tile } | null = null
// Not `pointerdown`: see cat/main.ts.
addEventListener("mousedown", (e) => {
  const tile = e.button === 0 && tiles.find(({ element }) => element.contains(e.target as Node))
  pressed = tile ? { at: [e.clientX, e.clientY], tile } : null
})
addEventListener("mousemove", (e) => {
  if (!pressed || !(e.buttons & 1) || Math.hypot(e.clientX - pressed.at[0], e.clientY - pressed.at[1]) < STILL_HAND) return
  const { tile } = pressed
  pressed = null
  void give(tile)
})
addEventListener("mouseup", () => (pressed = null))
addEventListener("contextmenu", (e) => e.preventDefault())

formatButton.addEventListener("click", () => {
  format = format === "gif" ? "webp" : "gif"
  localStorage.setItem("format", format)
  showFormat()
  void prepare()
})
menu.addEventListener("click", () => void invoke("show_menu"))

await Promise.all([
  listen("look", () => void open()),
  listen<[number, number] | null>("hover", ({ payload }) => light(payload && (document.elementFromPoint(...payload)?.closest("button, .tile") ?? null))),
])
await open()
