import { isLeft, keyPlace, type KeyPlace } from "./cat-art"

/** A tap is shown this long, however short it was. */
export const PRESS_MS = 130

const MODIFIER = /^(Meta|Control|Alt|Shift)/

/**
 * The keys the cat's paws are on: of the keys held down, the two pressed last. When one goes
 * up, its paw goes to the one before them, if that is still held.
 */
export function createHeldKeys() {
  /** `pressed` is when: a key that repeats was pressed once. */
  let held: { code: string; place: KeyPlace; pressed: number }[] = []
  /** The presses, the last one first, while they are to be seen. */
  let taps: { at: number; code: string; place: KeyPlace; pressed: number }[] = []
  const isHeld = (code: string) => held.some((k) => k.code === code)
  /** Two at the most, the last one first. Cmd is where Alt is, so together they are one. */
  const shown = (now: number) => {
    const down = [...taps.filter((t) => now - t.at < PRESS_MS), ...held.toReversed()]
    return down.filter((k, i) => down.findIndex((other) => other.code === k.code || (typeof k.place === "string" && other.place === k.place)) === i).slice(0, 2)
  }
  return {
    /** False for a key that has no place on the cat's keyboard. */
    down(e: { code: string; meta: boolean; repeat: boolean }, now: number): boolean {
      const place = keyPlace(e.code)
      if (place === null) return false
      // A key held down repeats: that is not a new press.
      if (e.repeat && isHeld(e.code)) return true
      const pressed = (e.repeat && taps.find((t) => t.code === e.code)?.pressed) || now
      // Its paw goes on to the next key once this one is let go. Or the other paw would start over to it for a moment, and turn back.
      const leaves = (t: (typeof taps)[number]) => t.code === e.code || (!isHeld(t.code) && isLeft(t.place) === isLeft(place))
      taps = [{ at: now, code: e.code, place, pressed }, ...taps.filter((t) => !leaves(t) && now - t.at < PRESS_MS)]
      held = held.filter((k) => k.code !== e.code)
      // macOS sends no keyup for a key let go while Cmd is down: such a key is only tapped.
      if (!e.meta || MODIFIER.test(e.code)) held.push({ code: e.code, place, pressed })
      return true
    },
    up(code: string) {
      // For the same reason nothing held before Cmd is trusted after it, but other modifiers.
      held = held.filter((k) => k.code !== code && (!code.startsWith("Meta") || MODIFIER.test(k.code)))
    },
    /** The system stopped telling about keys: no keyup will come. */
    clear() {
      held = []
    },
    get any() {
      return held.length > 0
    },
    /** When the first of the taps to be seen is over; a key that is still held goes on. */
    due(now: number): number {
      return Math.min(Infinity, ...taps.filter((t) => now - t.at < PRESS_MS && !isHeld(t.code)).map((t) => t.at + PRESS_MS))
    },
    /** The two the paws are on, the last one first. */
    at: (now: number): KeyPlace[] => shown(now).map((k) => k.place),
    /** When each of them was pressed. */
    struck: (now: number): number[] => shown(now).map((k) => k.pressed),
  }
}
