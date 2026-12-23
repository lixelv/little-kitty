import { CatFire, lookAt, type Accessory, type CatState, type CatView, type Look } from "./cat-art"
import { createHeldKeys } from "./held-keys"
import { createTempo } from "./tempo"

/** What the system tells about the keyboard and the mouse (`InputEvent` in cat-core). */
export type InputEvent =
  | { kind: "key-down"; code: string; repeat: boolean; meta: boolean; ctrl: boolean; alt: boolean }
  | { kind: "key-up"; code: string }
  /** The buttons that are down, as in `PointerEvent.buttons`. */
  | { kind: "buttons"; held: number }
  | { kind: "reset" }

const REST_MS = 60_000
/** The paws stay over the keys this long. */
const TYPING_MS = 900
/** What heats the cat: keys that write something. */
const WRITES = /^(Key\w|Digit\d|Numpad\w+|Space|Enter|Backspace|Tab|Minus|Equal|Bracket\w+|Backslash|IntlBackslash|Semicolon|Quote|Comma|Period|Slash|Backquote)$/

/** What the cat does about the keyboard, the mouse and the time. It knows neither the page nor the system. */
export function createBrain(start: number) {
  const tempo = createTempo()
  const keys = createHeldKeys()
  /** 100 ms steps. */
  let tick = 0
  let state: CatState = "idle"
  /** The tick the state began at. */
  let began = 0
  let seen = start
  let typed = -Infinity
  let buttons = 0
  let look: Look = [0, 0]
  let fire: CatFire | null = null

  const settle = (now: number) => {
    if (keys.any) typed = now
    if (keys.any || buttons) seen = now
    const heat = tempo.check(now)
    const next: CatState = heat === "idle" && now - seen > REST_MS ? "rest" : heat
    if (next !== state) began = tick
    state = next
    if (state === "flow") fire ??= new CatFire()
    if (fire) fire.burning = state === "flow"
    if (fire?.out) fire = null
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
        buttons = e.held
      } else {
        keys.clear()
        buttons = 0
      }
      settle(now)
    },
    /** The pointer moved: how far it is from the middle of the face, in points. */
    pointer(dx: number, dy: number, now: number) {
      seen = now
      look = lookAt(dx, dy)
      settle(now)
    },
    tick(now: number) {
      tick++
      settle(now)
    },
    view(now: number, wear: readonly Accessory[], light: boolean): CatView {
      return { state, tick, since: tick - began, look, typing: now - typed < TYPING_MS, press: keys.at(now), ears: [(buttons & 1) !== 0, (buttons & 2) !== 0], wear, light, fire }
    },
  }
}
