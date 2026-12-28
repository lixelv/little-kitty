import { fireIn, type FireKind, type Prize, type PrizeId } from "../rules"
import { CatFire, depthOf, hangsAfter, HEART_TICKS, HIGH, LAND, LIES, lookAt, lowOf, wakeTicks, type Act, type Accessory, type CatState, type CatView, type Ears, type Look } from "./cat-art"
import { ablaze, asWorn, lasting, unwrap } from "./gift"
import { CAUGHT } from "./gift-art"
import { createHeldKeys } from "./held-keys"
import { createTempo } from "./tempo"

/** What the system tells about the keyboard and the mouse (`InputEvent` in cat-core). */
export type InputEvent =
  | { kind: "key-down"; code: string; repeat: boolean; meta: boolean; ctrl: boolean; alt: boolean }
  | { kind: "key-up"; code: string }
  /** The buttons that are down, as in `PointerEvent.buttons`. */
  | { kind: "buttons"; held: number }
  /** The wheel turns, wherever the pointer is. */
  | { kind: "scroll" }
  | { kind: "reset" }

/** By day it falls asleep after a minute, by night twice as soon. */
const DAY_MS = 60_000
const NIGHT_MS = 30_000

/** How long nothing must happen before it falls asleep: between 21 and 22 and between 7 and 8 it goes evenly from one to the other. */
export function restAfter(date: Date): number {
  const hour = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600
  const day = Math.min(1, Math.max(0, Math.min(hour - 7, 22 - hour)))
  return NIGHT_MS + (DAY_MS - NIGHT_MS) * day
}

/** It yawns this long before it falls asleep. */
const YAWN_MS = 2300
/** Points in a cell of a cat of the usual size: all it is told is counted in them. */
export const CELL = 4
/** To pet it one rubs its head for this many cells: more than a pointer that only passes by, over the head and out. */
const RUB = 20
/** The hand may leave the head or rest on it for this long, and the wheel may stop. */
const HAND_MS = 700
/** Petted, the burning cat goes out this many times faster. */
const SOOTHES = 5
/** In ticks of petting: the first heart, and then every so many. */
const HEART = 24
const HEARTS = 28
/** A click folds the ear this long, however short it was. */
const EAR_MS = 100
/** The paws stay over the keys this long. */
const TYPING_MS = 900
/** Something new comes when nobody has typed for so long, and stays on for a while. */
const PAUSE_MS = 2000
const TRY_MS = 30_000
/** What heats the cat: keys that write something. */
const WRITES = /^(Key\w|Digit\d|Numpad\w+|Space|Enter|Backspace|Tab|Minus|Equal|Bracket\w+|Backslash|IntlBackslash|Semicolon|Quote|Comma|Period|Slash|Backquote)$/

/** What the cat does about the keyboard, the mouse and the time. It knows neither the page nor the system. */
export function createBrain(start: number, rest: () => number = () => DAY_MS) {
  const tempo = createTempo()
  const keys = createHeldKeys()
  /** 100 ms steps. */
  let tick = 0
  let state: CatState = "idle"
  /** When the state began. */
  let began = start
  let seen = start
  let typed = -Infinity
  let buttons = 0
  /** When each ear was pressed. */
  let clicks: readonly [left: number, right: number] = [-Infinity, -Infinity]
  let look: Look = [0, 0]
  let fire: CatFire | null = null
  /** What it burns with; without anything it does not. What it burnt with last is still going out. */
  let fuel: FireKind | null = "red"
  let burnt: FireKind = "red"
  /** What it does in passing, and when that began. */
  let doing: "wake" | "land" | "pet" | "unwrap" | null = null
  let did = start
  /** How deep in sleep it was when woken or taken, in ticks, */
  let from = 0
  /** and if it was not asleep, how much lower than sitting its head was when taken. */
  let low = 0
  /** At the start it falls on the keyboard from above. */
  let high = false
  let heart = -Infinity
  /** When the user's hand was last on it, petting or carrying. */
  let touched = -Infinity
  /** The hand by the head, in cells from the middle of the face; `on` the head, `over` the cat with its body; `at` is when it last rubbed. */
  const hand = { x: 0, y: 0, on: false, over: false, rubbed: 0, at: -Infinity }
  /** When the wheel last turned over it: the cat likes it as much. */
  let scrolled = -Infinity
  /** The window in the user's hand: where it is, where it was a tick ago, and how the legs swing behind it. */
  let carry: { x: number | null; was: number | null; began: number; swing: number; before: number; speed: number } | null = null
  /** When it last ticked. */
  let ticked = start
  /** What has come in the box; when `until` is known, it has been unwrapped and is tried on. */
  let news: { prize: Prize; until: number | null } | null = null
  /** The last one that has been shown, until that is told. */
  let shown: PrizeId | null = null
  let last: PrizeId | null = null

  const begin = (what: typeof doing, now: number) => {
    if (doing === "unwrap") news = null
    doing = what
    did = now
    high = false
  }
  /** How long ago that began, in ticks. */
  const lasts = (now: number) => (now - did) / 100
  const depth = (now: number) => (state === "rest" ? Math.min(LIES, (now - began) / 100) : 0)
  const act = (now: number): Act | null => {
    // The window's place comes once in a while: the tail goes evenly from one swing to the next.
    if (carry) return { kind: "carry", t: (now - carry.began) / 100, swing: carry.before + (carry.swing - carry.before) * Math.min(1, (now - ticked) / 100), from, low }
    const t = lasts(now)
    if (doing === "land") return { kind: "land", t, high }
    if (doing === "wake") return { kind: "startle", t, from }
    if (doing === "pet") return { kind: "pet", t, touch: hand.on }
    const yawn = (now - seen - rest() + YAWN_MS) / 100
    return state === "idle" && yawn >= 0 ? { kind: "yawn", t: yawn } : null
  }
  const folded = (i: 0 | 1, now: number) => (buttons & (1 << i)) !== 0 || now - clicks[i] < EAR_MS
  /** The fire that has come and is tried on; while it is in the box, nobody knows. */
  const newFire = (now: number) => (news && (news.until !== null || now - did >= CAUGHT) ? fireIn(news.prize.id) : null)
  /** It has just been given another fire and shows it. */
  const flares = (now: number) => doing === "unwrap" && ablaze({ id: news!.prize.id, t: now - did })
  const settle = (now: number) => {
    if (keys.any) typed = now
    if (carry || hand.rubbed > 0 || doing === "pet") touched = now
    if (keys.any || buttons) seen = now
    const heat = tempo.check(now, doing === "pet" ? SOOTHES : 1)
    const next: CatState = heat === "idle" && now - seen > rest() ? "rest" : heat
    if (next !== state) {
      if (state === "rest" && !carry && wakeTicks(depth(now)) > 0) {
        from = depth(now)
        begin("wake", now)
      }
      began = now
    }
    state = next
    if (doing === "unwrap" && now - did >= lasting(news!.prize.id)) {
      shown = last = news!.prize.id
      news!.until = now + TRY_MS
      doing = null
      // Not another box right after it.
      touched = now
    }
    // A new fire is not taken away while the cat burns with it.
    if (news?.until && now >= news.until && !(fire && fireIn(news.prize.id))) news = null
    const burning = (state === "flow" && fuel !== null) || flares(now)
    const warm = state === "warm" && fuel !== null
    if (burning || warm) fire ??= new CatFire()
    if (fire) Object.assign(fire, { burning, warm, haste: doing === "pet" ? SOOTHES : 1 })
    if (fire?.out) fire = null
    if (now - hand.at > HAND_MS) hand.rubbed = 0
    const t = lasts(now)
    const purrs = now - scrolled < HAND_MS
    const busy = now - typed < TYPING_MS || buttons !== 0
    // Whoever types needs its paws: then it does not purr.
    if (doing === "land" && t >= LAND) doing = null
    if (doing === "wake" && t >= wakeTicks(from)) doing = null
    const petted = !carry && !busy && state !== "rest" && (hand.rubbed >= RUB || purrs)
    if (doing === "pet" && (busy || state === "rest" || (hand.rubbed === 0 && !purrs))) doing = null
    if (!doing && petted) begin("pet", now)
    if (doing === "pet" && lasts(now) >= HEART && now - heart >= HEARTS * 100) heart = now
  }

  return {
    input(e: InputEvent, now: number) {
      if (e.kind === "key-down") {
        seen = now
        if (!e.repeat && !e.ctrl && !e.meta && !e.alt && WRITES.test(e.code)) tempo.key(now)
        if (keys.down(e, now)) typed = now
      } else if (e.kind === "key-up") keys.up(e.code)
      else if (e.kind === "buttons") {
        seen = now
        // The button that carries it is not a click.
        if (!carry) clicks = [e.held & ~buttons & 1 ? now : clicks[0], e.held & ~buttons & 2 ? now : clicks[1]]
        buttons = e.held
      } else if (e.kind === "scroll") {
        // Elsewhere it is none of the cat's business: it does not even wake.
        if (!hand.over) return
        seen = now
        scrolled = now
      } else {
        keys.clear()
        buttons = 0
        clicks = [-Infinity, -Infinity]
      }
      settle(now)
    },
    /** The pointer moved: how far it is from the middle of the face, in points. */
    pointer(dx: number, dy: number, now: number) {
      seen = now
      look = lookAt(dx, dy, look)
      const [x, y] = [dx / CELL, dy / CELL]
      const on = Math.abs(x) <= 7 && y >= -8 && y <= 0
      if (on && hand.on) {
        const way = Math.hypot(x - hand.x, y - hand.y)
        hand.rubbed += way
        if (way > 0) hand.at = now
      }
      Object.assign(hand, { x, y, on, over: Math.abs(x) <= 7 && y >= -8 && y <= 11 })
      settle(now)
    },
    /** Its window is in the user's hand, `x` points from the left; null when it was let go. */
    carried(x: number | null, now: number) {
      seen = now
      if (x === null) {
        if (carry) {
          const taken = act(now)!
          const deep = depthOf({ act: taken })
          carry = null
          // Before it hangs it has nowhere to fall from: it only gets up.
          if (taken.kind !== "carry" || taken.t >= hangsAfter(taken)) begin("land", now)
          else {
            begin(wakeTicks(deep) > 0 ? "wake" : null, now)
            from = deep
          }
          touched = now
        }
      } else {
        this.grab(now)
        carry!.x = x
        carry!.was ??= x
      }
      settle(now)
    },
    /** The user has just taken it, where the window is will be told later. */
    grab(now: number) {
      if (!carry) {
        const was = { act: act(now), state, since: depth(now) }
        low = lowOf(was)
        from = depthOf(was)
        clicks = [-Infinity, -Infinity]
      }
      seen = now
      carry ??= { x: null, was: null, began: now, swing: 0, before: 0, speed: 0 }
      begin(null, now)
      hand.rubbed = 0
      settle(now)
    },
    /** It has just come: it falls on the keyboard from above. */
    appear(now: number) {
      begin("land", now + HIGH * 100)
      high = true
      touched = now
    },
    /** What is new on it, or in the box over it: its other things make room for that. */
    get news() {
      return news && { id: news.prize.id, boxed: news.until === null }
    },
    /**
     * To music it does not fall asleep, and wakes. `due` is what has been earned and not shown yet: it comes when
     * nobody types, and once all of it has been seen, its name is returned.
     */
    tick(now: number, music = false, due: Prize | null = null): PrizeId | null {
      tick++
      ticked = now
      if (music) seen = now
      if (carry) {
        seen = now
        // A pendulum that lags behind the hand.
        const pull = -4 * Math.tanh(((carry.x ?? 0) - (carry.was ?? 0)) / CELL / 8)
        carry.was = carry.x
        carry.before = carry.swing
        carry.speed = (carry.speed + (pull - carry.swing) * 0.4) * 0.8
        carry.swing += carry.speed
      }
      settle(now)
      // It has been told, so the same may be given again: it may have been taken back.
      if (!due) last = null
      const calm = !doing && !carry && !buttons && state === "idle"
      const still = now - Math.max(typed, touched)
      // Not when it is about to yawn: it would fall asleep in the middle.
      const awake = (ms: number) => now - seen <= rest() - YAWN_MS - ms
      if (due && due.id !== last && calm && still > PAUSE_MS && awake(lasting(due.id))) {
        begin("unwrap", now)
        news = { prize: due, until: null }
      }
      const told = shown
      shown = null
      return told
    },
    /** When something is to be seen no longer, and nothing else tells of it: a tap is over, or a click. */
    due(now: number): number {
      const ears = clicks.map((at, i) => (now - at < EAR_MS && !(buttons & (1 << i)) ? at + EAR_MS : Infinity))
      return Math.min(keys.due(now), ...ears)
    },
    /** `kind` is how it burns when one types fast; with null it does not. */
    view(now: number, wear: readonly Accessory[], light: boolean, kind: FireKind | null = "red"): CatView {
      fuel = newFire(now) ?? kind
      burnt = fuel ?? burnt
      const heat = fuel || state === "rest" ? state : "idle"
      const doingNow = act(now)
      const [press = null, second = null] = keys.at(now)
      // The button that carries it does not hold its ear; a hand folds the ear it is on.
      const ears: Ears = carry ? [false, false] : doingNow?.kind === "pet" ? [hand.on && hand.x < -2, hand.on && hand.x > 2] : [folded(0, now), folded(1, now)]
      const flies = (now - heart) / 100
      const view: CatView = { act: doingNow, state: flares(now) ? "flow" : heat, tick, since: (now - began) / 100, look, press, second, struck: keys.struck, ears, wear, light, fire, kind: burnt, heart: flies < HEART_TICKS ? flies : null }
      if (!news) return view
      if (doing === "unwrap") return unwrap(view, { ...news.prize, t: now - did })
      return { ...view, wear: [...wear, ...asWorn(news.prize.id)] }
    },
  }
}
