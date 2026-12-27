import { BITE_MS, type CatView } from "./cat-art"

/** Between two bites: seldom, and never by the clock. */
const LEAST_MS = 5000
const SPREAD_MS = 11_000
/** The first one, and the one after it was disturbed. */
const SOON_MS = 1500

/** The cat at a film: `view` as the brain has it, with what it does about the popcorn. When the film is paused, it waits. */
export function createCinema(random: () => number = Math.random) {
  let next = 0
  let bit = -Infinity
  return (view: CatView, paused: boolean, now: number): CatView => {
    if (!view.wear.includes("popcorn")) {
      bit = -Infinity
      next = now + SOON_MS
      return view
    }
    // Its paws are needed elsewhere.
    const busy = paused || !!view.act || view.press !== null || view.state === "rest" || view.state === "flow" || !!view.gift || !!view.hands
    if (busy) {
      bit = -Infinity
      next = Math.max(next, now + SOON_MS)
    } else if (now >= next) {
      bit = now
      next = now + BITE_MS + LEAST_MS + random() * SPREAD_MS
    }
    return { ...view, film: { paused, bite: now - bit < BITE_MS ? now - bit : null } }
  }
}
