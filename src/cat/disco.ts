import type { Effect } from "./burning"
import { COLS } from "./grid"
import { kindle } from "./kindle"

/* Disco: a mirror ball comes down over the head, its coloured rays turn behind the cat, and spots of light go slowly over the fur. */

const LIGHTS = { dark: ["#ff4d6d", "#ff990a", "#f5d90a", "#46c25f", "#3291ff", "#a64dff"], light: ["#ff8a9e", "#ffb95c", "#f5d90a", "#7fd492", "#7ab8ff", "#c98aff"] }
/** Further away the light is weaker. */
const WEAK = { dark: ["#a83349", "#a8660c", "#a3910c", "#2f8041", "#2463a8", "#6e35a8"], light: ["#ffc2cd", "#ffd9a8", "#f9ea8a", "#bfeac8", "#bcdcff", "#e4c8ff"] }
const BALL = [".ddd.", "dDDDd", "DDDDD", "dDDDd", ".ddd."]

export function createDisco(light: boolean): Effect {
  const it = kindle(0.07, 0.03)
  const colors = LIGHTS[light ? "light" : "dark"]
  const weak = WEAK[light ? "light" : "dark"]
  return {
    get out() {
      return it.power <= 0.001
    },
    frame(scene) {
      const { out, desk, put, eyes } = it.begin(scene)
      const { power, ticks } = it
      if (power <= 0.001) return out
      const [cx, cy] = [8.5, 4]
      const turn = ticks * 0.045
      for (let y = 0; y < desk; y++) for (let x = 0; x < COLS; x++) {
        const [dx, dy] = [x - cx, y - cy]
        const away = Math.hypot(dx, dy)
        if (away < 3 || away > 3 + power * 26) continue
        const angle = Math.atan2(dy, dx) / (2 * Math.PI) + turn / 6
        const ray = ((angle % 1) + 1) % 1 * 12
        // Between two rays it is dark, or it would all be one bright spot.
        if (ray % 1 > 0.52 * Math.min(1, Math.max(0.45, power * 2))) continue
        put(x, y, (away > 11 ? weak : colors)[Math.floor(ray) % 6])
      }
      // The ball comes down on its cord.
      const top = Math.round(Math.min(0, power * 9 - 7))
      for (let y = 0; y < top + 2; y++) put(8, y, light ? "#8f8f8f" : "#666666")
      BALL.forEach((line, r) => [...line].forEach((c, i) => {
        if (c === ".") return
        const glint = (i * 2 + r * 3 + (ticks >> 1)) % 7
        put(6 + i, top + 2 + r, glint === 0 ? "#ffffff" : glint === 3 ? colors[(ticks >> 2) % 6] : (i + r) % 2 ? "#c9c9c9" : c === "d" ? "#666666" : "#8f8f8f")
      }))
      // Spots on the fur, slow enough not to flicker.
      scene.raw.forEach((c, at) => {
        if (c !== "f" && c !== "s") return
        const [x, y] = [at % COLS, Math.floor(at / COLS)]
        if (y >= desk) return
        for (let n = 0; n < 4; n++) {
          const sx = 8 + 8 * Math.sin(ticks / 17 + n * 1.7)
          const sy = 18 + 6 * Math.cos(ticks / 13 + n * 2.3)
          if (power > 0.6 && Math.hypot(x - sx, y - sy) < 1.1) out[at] = colors[(n * 2 + (ticks >> 4)) % 6]
        }
      })
      if (power > 0.5) eyes(colors[(ticks >> 3) % 6], colors[((ticks >> 3) + 1) % 6])
      return out
    },
  }
}
