import type { CatView } from "./cat-art"
import { COLS, LEFT, type Cells } from "./grid"
import { split, THINGS, isThing, OnHead, type Art } from "./things"

/*
 * A neon Wi-Fi sign over the cat's head, a thing like any other. By default it is there when the network is not: it comes
 * down, goes out arc by arc and falls askew. A key makes it try again. When the network is back it stands up and lights up
 * green; then it goes away, or is blue again where it is always worn.
 */

/** Lit, not, green again; the dot is red then, bright or dim. */
export type Lamp = "on" | "off" | "back" | "dead" | "dim"
export interface OfflineView {
  /** The dot, then the arcs from the smallest to the largest. */
  lit: readonly [Lamp, Lamp, Lamp, Lamp]
  /** How many rows a column is lower than the one on its left. */
  tilt: number
  /** Rows above the place where it hangs, and the way it has fallen, from 0 to 1. */
  up: number
  fallen: number
  /** Where sparks fly: the lamp and for how many steps already. */
  sparks: readonly (readonly [lamp: number, k: number])[]
}

/** So many rows above its place it is out of the window. */
const HIGH = 12
/** A hat goes first. */
const MAKES_WAY_MS = 220
const COME_MS = 300
/** The largest arc goes out at this time, the next ones so long after each other; before that they flicker. */
const OUT_MS = 700
const NEXT_MS = 280
const FLICKER_MS = 200
const FALL_MS = OUT_MS + 3 * NEXT_MS + 200
const FALLS_MS = 180
const SHAKES_MS = 120
const SPARK_MS = 60
const SPARKS = 5
/** It stands up, the arcs are lit one after the other, and it goes. */
const STAND_MS = 300
const GREEN_MS = 250
const GREENS_MS = 150
const LEAVE_MS = 1200
/** Where it is always, it is blue again so long after that. */
const BLUE_MS = 400
const TILT = 0.3
/** The dot changes this often; and now and then the smallest arc flickers. */
const BLINK_MS = 700
const TRY_MS = 7000

const SIGN: Art = ["...3333333...", ".33.......33.", "3...........3", "....22222....", "..22.....22..", ".....111.....", "....1...1....", ".............", ".....000....."]
/** For the black cat and for the white one. */
const INK: Record<Lamp, readonly [string, string]> = { on: ["#0070f3", "#3291ff"], off: ["#a1a1a1", "#666666"], back: ["#62c073", "#62c073"], dead: ["#da2f35", "#da2f35"], dim: ["#7d1a1e", "#7d1a1e"] }

/** Hats: they would stand where the sign does. */
const isHat = (id: string) => isThing(id) && (THINGS[id] as object) instanceof OnHead

/** Draws into the finished picture, only where `cells` has nothing: it is behind the cat. `crown` is the row of the top of the head. */
export function drawOffline(frame: Cells, cells: Cells, crown: number, { lit, tilt, up, fallen, sparks }: OfflineView, light: boolean) {
  const put = (x: number, y: number, color: string) => {
    const at = y * COLS + x
    if (x >= 0 && x < COLS && y >= 0 && at < frame.length && !cells[at]) frame[at] = color
  }
  const middle = LEFT + 6 + Math.round(fallen)
  const dot = crown - 2 + Math.round(fallen) - Math.round(up)
  SIGN.forEach((line, r) => [...line].forEach((c, i) => {
    if (c !== ".") put(middle - 6 + i, dot - 8 + r + Math.round((i - 6) * tilt), INK[lit[Number(c)]][light ? 1 : 0])
  }))
  for (const [lamp, k] of sparks) for (const side of [-1, 1]) put(middle + side * Math.round(lamp * 2 + 0.7 + k * 0.7), Math.round(dot - lamp * 1.6 + 0.2 * k * k), k < 2 ? "#ffd500" : "#ff990a")
}

/** As it is by itself: where nothing moves, or before anything does. */
const LIT: OfflineView = { lit: ["on", "on", "on", "on"], tilt: 0, up: 0, fallen: 0, sparks: [] }
const OUT: OfflineView = { lit: ["dead", "off", "off", "off"], tilt: TILT, up: 0, fallen: 1, sparks: [] }
/** The sign as one of the things it wears, so many rows above its place. */
export function signOf(wear: readonly string[], lift: Readonly<Record<string, number | undefined>>): OfflineView | null {
  const what = (["wifi", "wifi-off"] as const).find((what) => wear.includes(what))
  return what ? { ...(what === "wifi" ? LIT : OUT), up: lift[what] ?? 0 } : null
}

/** Brings the sign to life: from here on it is no more among what the cat wears. */
export function createOffline() {
  let last: number | null = null
  let has = false
  /** Since when it may come down. */
  let came = -Infinity
  /** It is out since then, or lit again since then. */
  let dark = false
  let out = -Infinity
  let back = -Infinity
  let up = HIGH
  let fallen = 0

  return {
    /** `online` only tells a sign that is taken away because the network is back from one that is not wanted. */
    view(view: CatView, now: number, online = true): CatView {
      const passed = now - (last ?? now)
      last = now
      const off = view.wear.includes("wifi-off")
      const on = off || view.wear.includes("wifi")
      if (on && !has) came = now + MAKES_WAY_MS
      if (on && off && !dark) out = Math.max(now, came)
      if (dark && (on ? !off : has && online)) back = now
      dark = on ? off : dark && !online
      has = on
      const [d, u] = [now - out, now - back]
      const goal = has ? (now >= came ? 0 : HIGH) : u >= LEAVE_MS ? HIGH : 0
      const step = (from: number, to: number, by: number) => (to > from ? Math.min(to, from + by) : Math.max(to, from - by))
      up = step(up, goal, (passed * HIGH) / COME_MS)
      const falls = dark && d >= FALL_MS ? 1 : 0
      fallen = step(fallen, falls, passed / (falls ? FALLS_MS : STAND_MS))

      const seen = has || up < HIGH
      if (!seen && !on) return view
      const wear = view.wear.filter((what) => what !== "wifi" && what !== "wifi-off" && !isHat(split(what).id))
      const starts = dark && d < FALL_MS + FALLS_MS + SHAKES_MS
      const lights = !dark && u < LEAVE_MS + BLUE_MS
      const frames = (up !== goal || fallen !== falls || now < came || starts || lights) && { parcel: { pieces: [], flash: false, ...view.parcel, moving: true } }
      if (view.gift) return { ...view, wear }
      if (up >= HIGH) return { ...view, wear, ...frames }

      const asleep = view.state === "rest"
      const pressed = view.press !== null
      const tries = !asleep && (pressed || [0, 2, 3].includes(Math.floor((now % TRY_MS) / 100)))
      const lamp = (n: number): Lamp => {
        if (!dark) return u < GREEN_MS + n * GREENS_MS ? "off" : lights ? "back" : "on"
        const at = OUT_MS + (3 - n) * NEXT_MS
        if (d < at - FLICKER_MS) return "on"
        if (d < at) return Math.floor(d / 40) % 3 ? "on" : "off"
        if (n === 0) return asleep || Math.floor(now / BLINK_MS) % 2 ? "dead" : "dim"
        return n === 1 && !starts && tries ? "on" : "off"
      }
      const shakes = dark && ((pressed && !asleep && !starts) || (starts && d >= FALL_MS + FALLS_MS))
      const bends = falls ? fallen ** 2 : fallen
      const offline: OfflineView = {
        lit: [lamp(0), lamp(1), lamp(2), lamp(3)],
        tilt: bends * (TILT + (shakes ? 0.1 : 0)),
        up,
        fallen: bends,
        sparks: dark ? [1, 2, 3].map((n) => [n, Math.floor((d - OUT_MS - (3 - n) * NEXT_MS) / SPARK_MS)] as const).filter(([, k]) => k >= 0 && k < SPARKS) : [],
      }
      return { ...view, wear, offline, ...frames }
    },
  }
}
