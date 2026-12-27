import type { AppState } from "../rules"
import type { CatView } from "./cat-art"
import { COLS, LEFT, type Cells } from "./grid"
import { split, THINGS, isThing, OnHead, type Art } from "./things"

/*
 * There is no network: a neon Wi-Fi sign comes down over the cat's head, goes out arc by arc and falls askew on it.
 * A key makes it try again. When the network is back it stands up, lights up green and goes away.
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

/** So long without a network until it is worth a sign, and so long with one until it goes. */
const GONE_MS = 5000
const BACK_MS = 3000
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
const LEFT_MS = 1500
const TILT = 0.3
/** The dot changes this often; and now and then the smallest arc flickers. */
const BLINK_MS = 700
const TRY_MS = 7000

const SIGN: Art = ["...3333333...", ".33.......33.", "3...........3", "....22222....", "..22.....22..", ".....111.....", "....1...1....", ".............", ".....000....."]
/** For the black cat and for the white one. */
const INK: Record<Lamp, readonly [string, string]> = { on: ["#0070f3", "#3291ff"], off: ["#a1a1a1", "#666666"], back: ["#62c073", "#62c073"], dead: ["#da2f35", "#da2f35"], dim: ["#7d1a1e", "#7d1a1e"] }

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const phase = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
const soft = (p: number) => 1 - (1 - p) ** 2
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

export function createOffline() {
  let online = true
  let since = 0
  let wanted = false
  /** When the sign came, and when it began to go. */
  let came = Infinity
  let goes = -Infinity

  return {
    see(state: Pick<AppState, "online">, now: number) {
      if (state.online === online) return
      online = state.online
      since = now
    },
    view(view: CatView, now: number): CatView {
      if (!online && !wanted && now - since >= GONE_MS) {
        wanted = true
        came = now + MAKES_WAY_MS
        goes = Infinity
      }
      if (online && wanted && now - since >= BACK_MS) {
        wanted = false
        goes = now
      }
      const [t, u] = [now - came, now - goes]
      if ((!wanted && !(u < LEFT_MS)) || view.gift) return view
      const wear = view.wear.filter((what) => !isHat(split(what).id))
      const starts = t < FALL_MS + FALLS_MS + SHAKES_MS
      const frames = { parcel: { pieces: [], flash: false, ...view.parcel, moving: true } }
      if (t < 0) return { ...view, wear, ...frames }

      const asleep = view.state === "rest"
      const pressed = view.press !== null
      const tries = !asleep && (pressed || [0, 2, 3].includes(Math.floor((now % TRY_MS) / 100)))
      const lamp = (n: number): Lamp => {
        if (u >= 0) return u >= GREEN_MS + n * GREENS_MS ? "back" : "off"
        const out = OUT_MS + (3 - n) * NEXT_MS
        if (t < out - FLICKER_MS) return "on"
        if (t < out) return Math.floor(t / 40) % 3 ? "on" : "off"
        if (n === 0) return asleep || Math.floor(now / BLINK_MS) % 2 ? "dead" : "dim"
        return n === 1 && !starts && tries ? "on" : "off"
      }
      const fallen = u >= 0 ? 1 - soft(phase(u, 0, STAND_MS)) : phase(t, FALL_MS, FALL_MS + FALLS_MS) ** 2
      const shakes = u < 0 && ((pressed && !asleep && !starts) || (t >= FALL_MS + FALLS_MS && t < FALL_MS + FALLS_MS + SHAKES_MS))
      const offline: OfflineView = {
        lit: [lamp(0), lamp(1), lamp(2), lamp(3)],
        tilt: fallen * (TILT + (shakes ? 0.1 : 0)),
        up: 12 * (1 - soft(phase(t, 0, COME_MS)) + phase(u, LEAVE_MS, LEFT_MS) ** 2),
        fallen,
        sparks: [1, 2, 3].map((n) => [n, Math.floor((t - OUT_MS - (3 - n) * NEXT_MS) / SPARK_MS)] as const).filter(([, k]) => k >= 0 && k < SPARKS),
      }
      return { ...view, wear, offline, ...((starts || u >= 0) && frames) }
    },
  }
}
