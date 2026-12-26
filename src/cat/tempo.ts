/* How fast one types. */

const FADE_MS = 6000
/** The heat at which each begins and ends. */
const WARM = { enter: 11, leave: 5 }
const FLOW = { enter: 18, leave: 8 }

export type Tempo = "idle" | "warm" | "flow"

/**
 * Keys heat it, time cools it. About 4 keys a second for 8 seconds is the flow, half
 * of that is warm; a pause to think does not end them at once.
 */
export function createTempo() {
  let heat = 0
  let last = 0
  let tempo: Tempo = "idle"
  const cool = (now: number, haste = 1) => {
    heat *= Math.exp((-(now - last) * haste) / FADE_MS)
    last = now
  }
  return {
    key(now: number) {
      cool(now)
      heat += 1
      if (heat >= FLOW.enter) tempo = "flow"
      else if (heat >= WARM.enter && tempo === "idle") tempo = "warm"
      return tempo
    },
    /** `haste`: since the last time it cooled that many times faster. */
    check(now: number, haste = 1) {
      cool(now, haste)
      if (tempo === "flow" && heat < FLOW.leave) tempo = "warm"
      if (tempo === "warm" && heat < WARM.leave) tempo = "idle"
      return tempo
    },
  }
}
