import type { Effect } from "./burning"
import { kindle } from "./kindle"

/*
 * Fireworks: rockets go up behind the cat, on the left, over its head and by its tail in turn, and burst in many colours; what is
 * left of them rains down past it.
 */

const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]

/** From the brightest to the last glow. */
const SHELLS = [["#ffffff", "#ff9ea1", "#ff4d52", "#b3262b"], ["#ffffff", "#ffe066", "#ff990a", "#b35c00"], ["#ffffff", "#99ceff", "#3291ff", "#0058c9"], ["#ffffff", "#a5ecb2", "#46c25f", "#297c3b"], ["#ffffff", "#e0b8ff", "#a64dff", "#6a1fb0"], ["#ffffff", "#ffb8d4", "#f75f8f", "#b3315e"]]
const DEEP = [["#ff6166", "#ff4d52", "#da2f35", "#ffb8ba"], ["#ffb224", "#ff990a", "#d97700", "#ffd9a0"], ["#52a8ff", "#3291ff", "#0070f3", "#b8dcff"], ["#62c073", "#46a758", "#297c3b", "#c2ecca"], ["#c98aff", "#a64dff", "#8a2be2", "#e6ccff"], ["#ff8ab3", "#f75f8f", "#d6336c", "#ffd1e1"]]
const RAYS = [[1, 0], [0.8, 0.6], [0.31, 0.95], [-0.31, 0.95], [-0.8, 0.6], [-1, 0], [-0.8, -0.6], [-0.31, -0.95], [0.31, -0.95], [0.8, -0.6]]

interface Rocket {
  x: number
  y: number
  /** The row where it bursts. */
  to: number
  tones: string[]
}
interface Burst {
  x: number
  y: number
  age: number
  size: number
  tones: string[]
}
interface Ember {
  x: number
  y: number
  dx: number
  dy: number
  age: number
  tones: string[]
}

export function createFireworks(light: boolean): Effect {
  const it = kindle(0.08, 0.05)
  const shells = light ? DEEP : SHELLS
  let rockets: Rocket[] = []
  let bursts: Burst[] = []
  let embers: Ember[] = []
  let rest = 0
  let side = 0
  return {
    get out() {
      return it.power <= 0.001 && !rockets.length && !bursts.length && !embers.length
    },
    frame(scene) {
      const { out, desk, put, eyes } = it.begin(scene)
      const { step, burning, haste } = scene
      if (step) {
        if (burning && --rest < 0 && rockets.length + bursts.length < 11) {
          rest = Math.floor(Math.random() * 2)
          // By turns on the left, over the head, by the tail: they never burst all in one place.
          const [from, to, high, low] = [[0, 3, 7, 12], [6, 11, 3, 5], [16, 20, 4, 14], [3, 17, 2, 4]][side++ % 4]
          rockets.push({ x: from + Math.floor(Math.random() * (to - from + 1)), y: desk - 1, to: high + Math.random() * (low - high), tones: pick(shells) })
        }
        for (const rocket of rockets) rocket.y -= 3.2
        for (const { x, to, tones } of rockets.filter(({ y, to }) => y <= to)) bursts.push({ x, y: Math.round(to), age: 0, size: 4 + Math.random() * 1.2, tones })
        rockets = rockets.filter(({ y, to }) => y > to)
        for (const burst of bursts) if (++burst.age === 5) for (const [dx, dy] of RAYS) if (Math.random() < 0.95) embers.push({ x: burst.x + dx * burst.size, y: burst.y + dy * burst.size, dx: dx * 0.25, dy: 0.2, age: 0, tones: burst.tones })
        bursts = bursts.filter(({ age }) => age < 8)
        for (const ember of embers) {
          ember.x += ember.dx
          ember.dy = Math.min(1, ember.dy + 0.12)
          ember.y += ember.dy
          ember.age += burning ? 1 : haste
        }
        embers = embers.filter(({ y, age }) => y < desk && age < 22 + 6 * Math.random())
      }
      for (const { x, y, age, tones } of embers) if ((age + Math.floor(x)) % 5) put(Math.round(x), Math.round(y), tones[age < 3 ? 1 : age < 8 ? 2 : 3])
      for (const { x, y, tones } of rockets) for (let n = 0; n < 4; n++) put(x, Math.round(y) + n, tones[n])
      for (const { x, y, age, size, tones } of bursts) {
        const far = size * [0.35, 0.62, 0.82, 0.94, 1, 1.04, 1.07, 1.1][age]
        if (age < 2) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + dx, y + dy, tones[0])
        for (const [dx, dy] of RAYS) for (let r = Math.max(1, far - [9, 9, 2.6, 2.6, 2.2, 1.6, 0.9, 0.2][age]); r <= far; r += 0.5) put(Math.round(x + dx * r), Math.round(y + dy * r), tones[age > 5 ? 3 : r > far - 1 ? (age < 4 ? 0 : 1) : r > far - 2 ? 1 : 2])
      }
      const last = bursts.findLast(({ age }) => age < 5)
      if (last && it.power > 0.5) eyes(last.tones[1], last.tones[2])
      return out
    },
  }
}
