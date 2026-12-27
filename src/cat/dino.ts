import type { AppState } from "../rules"
import type { InputEvent } from "./brain"
import type { Accessory, CatView } from "./cat-art"
import { clamp } from "./props"
import { split, THINGS, isThing, OnNeck, type Art, type Dye } from "./things"

/*
 * There is no network: the cat gets into a dinosaur's costume, its keyboard becomes a desert, and every key is a jump over a cactus.
 * When nobody types it waits, and nothing moves.
 */

export interface DinoView {
  /** How far the costume is on, from 0 to 1. */
  on: number
  /** How high it is in the air. */
  air: number
  /** How far it has run, in cells. */
  run: number
  /** Where the cacti are, and which. */
  cacti: { x: number; kind: number }[]
}

/** So long without a network until it is worth a costume, and so long with one until it goes. */
const GONE_MS = 5000
const BACK_MS = 3000
/** What it wore goes first; then the costume comes, and goes, in this time. */
const MAKES_WAY_MS = 220
const DRESS_MS = 420
/** One jump, and how high it is at each time. */
const JUMP_MS = 480
const JUMP: readonly (readonly [ms: number, up: number])[] = [[0, 1], [33, 2], [66, 3], [110, 4], [360, 3], [405, 2], [445, 1], [JUMP_MS, 0]]
/** Pressed so long before it lands, a key is the next jump. */
const EARLY_MS = 260
/** Cells in a second, and how long it takes to stand still. */
const SPEED = 46
const STOP_MS = 420
/** A cactus comes in here and is gone there. */
const COMES = 22
const GOES = -5

export const CACTI: readonly Art[] = [["..c..", "c.cJc", "cccJ.", "..cJ."], [".c.", ".cJ", "ccJ", ".cJ"], ["c...c", "cJ.cJ", ".cccJ", "..cJ."]]
export const DESERT: Dye = {
  G: ["#62c073", "#62c073"], g: ["#297c3b", "#297c3b"], b: ["#c2ecca", "#e9f9ec"], x: ["#000000", "#297c3b"], w: ["#ffffff", "#ffffff"], e: ["#ffffff", "#ffffff"], p: ["#000000", "#171717"],
  q: ["#ff990a", "#ff990a"], c: ["#297c3b", "#297c3b"], J: ["#1b5327", "#62c073"], s: ["#c98b40", "#f3dcb8"], S: ["#a8702c", "#e2c194"], l: ["#e0a458", "#c98b40"],
}
/** From one column left of the head. The face looks out from under the teeth; its first row is six above the head. */
export const HOOD: Art = [
  ".......q.......",
  "...q..qqq..q...",
  "..xxxxxxxxxxx..",
  ".xGeeGGGGGeeGx.",
  ".xGepGGGGGpeGx.",
  ".xGGGGxGxGGGGx.",
  "xGGGGGGGGGGGGGx",
  "xGwGwGwGwGwGwGx",
  "xG...........Gx",
  "xg...........gx",
  "xg...........gx",
  ".xg.........gx.",
  ".xg.........gx.",
  "..xgg.....ggx..",
]
export const HOOD_UP = 6
/** Beside the body, from the eighth row under the top of the head. */
export const DINO_TAIL: Art = ["....xx.", "...xGGx", "..qxGGx", "...xGGx", ".q.xGGx", "..xGGx.", "xxGGgx.", "GGGgx..", "xxxx..."]
/** What it is on in the body. */
export const BELLY: Art = [".............", ".....bbb.....", "....bbbbb....", "....bbbbb....", "....bbbbb....", "....bbbbb....", ".....bbb....."]

/** Under the hood there is no room for these. */
const hides = (what: Accessory) => {
  const { id } = split(what)
  return id !== "mittens" && !(isThing(id) && (THINGS[id] as object) instanceof OnNeck)
}
const heightOf = (t: number) => (t >= JUMP_MS ? 0 : JUMP.findLast(([from]) => t >= from)![1])

export function createDino() {
  let online = true
  let since = 0
  let wanted = false
  let on = 0
  /** Since when nothing is in the hood's way. */
  let free = Infinity
  let jumped = -Infinity
  let next = false
  let run = 0
  let cacti: { from: number; kind: number }[] = []
  let count = 0
  let last = 0
  let ran = -Infinity

  const jump = (now: number) => {
    jumped = now
    next = false
    cacti.push({ from: run, kind: count++ % CACTI.length })
  }
  return {
    see(state: Pick<AppState, "online">, now: number) {
      if (state.online === online) return
      online = state.online
      since = now
    },
    input(e: InputEvent, now: number) {
      if (e.kind !== "key-down" || e.repeat || on < 1) return
      const t = now - jumped
      if (t >= JUMP_MS) jump(now)
      else if (t >= JUMP_MS - EARLY_MS) next = true
    },
    view(view: CatView, now: number): CatView {
      const passed = Math.min(100, now - last)
      last = now
      if (!online && now - since >= GONE_MS) wanted = true
      if (online && now - since >= BACK_MS) wanted = false
      const { act } = view
      const up = act?.kind === "carry" || act?.kind === "land" || act?.kind === "startle"
      if (!wanted || view.gift) free = Infinity
      else free = Math.min(free, now + MAKES_WAY_MS)
      const goal = wanted && now >= free ? 1 : 0
      if (!up || !wanted) on = clamp(on + ((goal ? 1 : -1) * passed) / DRESS_MS)
      if (on === 0 && !wanted) {
        cacti = []
        next = false
        return view
      }
      // Its paws are needed on the ground, or it is not there at all.
      const still = up || view.state === "rest" || !!view.hands || act?.kind === "pet" || on < 1
      if (still) next = false
      if (next && now - jumped >= JUMP_MS) jump(now)
      const air = still ? 0 : heightOf(now - jumped)
      const runs = now - jumped < JUMP_MS || cacti.length > 0
      if (runs) ran = now
      const speed = SPEED * clamp(1 - (now - ran) / STOP_MS)
      run += (speed * passed) / 1000
      cacti = cacti.filter(({ from }) => COMES - (run - from) > GOES)
      const moving = on !== goal || (wanted && now < free) || speed > 0
      return {
        ...view,
        wear: view.wear.filter((what) => !hides(what)),
        ...(on === 1 && { press: null, second: null }),
        dino: { on, air, run: Math.floor(run), cacti: cacti.map(({ from, kind }) => ({ x: Math.round(COMES - (run - from)), kind })) },
        ...(moving && { parcel: { pieces: [], flash: false, ...view.parcel, moving: true } }),
      }
    },
  }
}
