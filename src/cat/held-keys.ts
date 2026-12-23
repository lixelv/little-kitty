import { keyPlace, type KeyPlace } from "./cat-art"

/** A tap is shown this long, however short it was. */
export const PRESS_MS = 130

const MODIFIER = /^(Meta|Control|Alt|Shift)/

/**
 * The key the cat's paw is on: of the keys held down, the one pressed last. When it goes
 * up, the paw goes back to the one before it, if that is still held.
 */
export function createHeldKeys() {
  let held: { code: string; place: KeyPlace }[] = []
  let last: { at: number; place: KeyPlace } | null = null
  return {
    /** False for a key that has no place on the cat's keyboard. */
    down(e: { code: string; meta: boolean; repeat: boolean }, now: number): boolean {
      const place = keyPlace(e.code)
      if (place === null) return false
      // A key held down repeats: that is not a new press.
      if (e.repeat && held.some((k) => k.code === e.code)) return true
      last = { at: now, place }
      held = held.filter((k) => k.code !== e.code)
      // macOS sends no keyup for a key let go while Cmd is down: such a key is only tapped.
      if (!e.meta || MODIFIER.test(e.code)) held.push({ code: e.code, place })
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
    at(now: number): KeyPlace | null {
      return last && now - last.at < PRESS_MS ? last.place : (held.at(-1)?.place ?? null)
    },
  }
}
