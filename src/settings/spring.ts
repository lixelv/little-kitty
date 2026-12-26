/** How far a thing is from its place, and how fast it goes, a second. */
export interface Moving {
  at: number
  speed: number
}

/** Seconds: how soon it comes to its place. */
const RESPONSE = 0.3
const W = (2 * Math.PI) / RESPONSE

/** A spring that never overshoots, `dt` seconds later. It may be sent elsewhere at any moment and keeps its speed. */
export function settle({ at, speed }: Moving, dt: number): Moving {
  const pull = speed + W * at
  const fade = Math.exp(-W * dt)
  const next = { at: (at + pull * dt) * fade, speed: (speed - W * pull * dt) * fade }
  return Math.abs(next.at) < 0.3 && Math.abs(next.speed) < 10 ? { at: 0, speed: 0 } : next
}

/** Past the edge it follows the hand less and less. */
export const resist = (past: number, room = 60) => (past * room) / (room + Math.abs(past))
