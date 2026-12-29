import type { Effect } from "./burning"
import { COLS, ROWS, isEye, isLowEye } from "./grid"

/*
 * Ice, the opposite of a flame: where fire has tongues, ice has crystals. They stand behind the cat, shoot up in
 * two or three ticks, slowly lose their points and shoot up again; frost comes into the fur from its edges.
 */

/** The faces of a crystal: a is the lit edge, h a highlight, b the body, c its shade, d the dark edge, e the root. F and G are frosted fur, H and I the eyes, O the cold outline. */
type Face = "a" | "h" | "b" | "c" | "d" | "e" | "F" | "G" | "H" | "I" | "O"
type Turn = Partial<Record<Face, Face>>
/** The last row of a crystal is a step `deeper`, what shoots up or shines is `brighter`. */
const LOOKS: Record<"dark" | "light", { ink: Record<Face, string>; deeper: Turn; brighter: Turn }> = {
  dark: {
    ink: { a: "#ffffff", h: "#cce6ff", b: "#cce6ff", c: "#99ceff", d: "#52a8ff", e: "#3291ff", F: "#6b8299", G: "#465260", H: "#cce6ff", I: "#52a8ff", O: "#11263b" },
    deeper: { a: "b", h: "c", b: "c", c: "d", d: "e" },
    brighter: { e: "d", d: "c", c: "b", b: "a", h: "a", G: "F", F: "c", O: "F", I: "H", H: "a" },
  },
  light: {
    ink: { a: "#99ceff", h: "#ffffff", b: "#cce6ff", c: "#cce6ff", d: "#3291ff", e: "#3291ff", F: "#cce6ff", G: "#ebf5ff", H: "#52a8ff", I: "#0070f3", O: "#8fadcc" },
    deeper: { h: "b", b: "a", c: "a", d: "e" },
    brighter: { e: "a", d: "a", a: "b", b: "h", c: "h", F: "G", O: "a", I: "H" },
  },
}
/** From the point down; those further on stand in front. `on` what it grows, `x` and `y`: where the first column and the last row are from there, `when` it comes, 0 to 1. */
const CRYSTALS = [
  // The crown between the ears.
  { on: "head", x: 2, y: -1, when: 0.5, art: ["a", "ad", "abd", ".abd", "..abd", "...abd"] },
  { on: "head", x: 10, y: -1, when: 0.8, art: ["...a", "...ad", "..abd", "..abd", ".abd", "abd"] },
  { on: "head", x: 7, y: -1, when: 0.1, art: [".a", ".ad", "aad", "aacd", "ahcd", "ahcd", "ahcd", "ahcd", "ahcd"] },
  // The shards on the left, the last one on the keyboard.
  { on: "head", x: 0, y: 4, when: 0.34, art: ["a", "ad", "ad", "abd", "abd", ".abd", ".abd", "..abd", "..abd"] },
  { on: "body", x: 0, y: -2, when: 0.42, art: ["a", "ad", "ad", "abd", "abd", ".abd", ".abd", "..abd", "..abd"] },
  { on: "desk", x: 0, y: -1, when: 0.7, art: ["a", "ad", "abd", "abd"] },
  // The back and the tip of the tail.
  { on: "body", x: 14, y: -4, when: 0.6, art: ["a", "ad", "abd", "abd", "abd"] },
  { on: "tail", x: 0, y: -1, when: 0.15, art: [".a", ".ad", ".ad", "abd", "abd", "abd", "abd"] },
  { on: "tail", x: 2, y: 0, when: 0.9, art: [".a", "ad", "ad", "d"] },
] as const
/** The icing on the head, from its second row and the fifth column. Below it: how deep the frost is on the left and on the right, by row. */
const HEAD = ["FG.....GG", "GFFGFFFGG", "FG..G...G", "G........"]
const SIDES = [[1, 1, 2, 2, 2], [0, 1, 2, 2, 1]]
const PLUS = [[0, -1], [-1, 0], [1, 0], [0, 1]]
const CROSS = [[-1, -1], [1, -1], [-1, 1], [1, 1]]
/** Where the middle of a row is. */
const middle = (line: string) => (line.search(/[^.]/) + line.length) / 2

export function createCrystals(light: boolean): Effect {
  const { ink, deeper, brighter } = LOOKS[light ? "light" : "dark"]
  const crystals = CRYSTALS.map((c) => ({ ...c, art: c.art as readonly string[], now: 0, goal: 0, wait: 0, grown: false, shoots: false }))
  let flakes: { x: number; y: number; v: number; t: number; large: boolean; left: number }[] = []
  let drips: { x: number; y: number; v: number; down?: boolean }[] = []
  let glints: { x: number; y: number; t: number }[] = []
  let cold = 0
  let shine = 99
  let snow = 0

  return {
    get out() {
      return cold === 0 && crystals.every((c) => Math.round(c.now) < 2) && !flakes.length && !drips.length && !glints.length
    },
    frame({ raw, crown, colors, step, burning, warm, haste }) {
      const on = burning || warm
      if (step) cold = burning ? Math.min(1, cold + 0.04) : warm && cold <= 0.3 ? Math.min(0.3, cold + 0.02) : Math.max(warm ? 0.3 : 0, cold - 0.035 * haste)
      const out = [...colors]
      const ice: (Face | "")[] = Array(COLS * ROWS).fill("")
      const inside = (x: number, y: number) => x >= 0 && x < COLS && y >= 0 && y < ROWS
      const cell = (x: number, y: number) => (inside(x, y) ? raw[y * COLS + x] : null)
      const iceAt = (x: number, y: number) => (inside(x, y) ? ice[y * COLS + x] : "")
      const dot = (x: number, y: number, face: Face) => {
        if (inside(x, y) && !cell(x, y)) out[y * COLS + x] = ink[face]
      }

      // The keyboard's upper edge, it sinks when the cat is lifted, and the tail's highest cell.
      const key = raw.findIndex((c) => c === "k" || c === "K")
      const tip = raw.findIndex((c, at) => c === "o" && at % COLS > 14 && at > crown * COLS)
      const desk = key >= 0 ? Math.floor(key / COLS) - 1 : raw[(ROWS - 1) * COLS] ? ROWS - 1 : 2 * ROWS
      const held = desk > ROWS - 5
      const paws = held ? crown + 11 : desk - 3
      const tail = Math.floor(tip / COLS)
      const root = { head: [0, crown + 1], body: [0, held ? crown + 15 : desk], desk: [0, desk], tail: [tip % COLS, tip < 0 ? 2 * ROWS : tail] }

      // The outline cools from above, the head gets an icing, the flanks get patches, the tail freezes from its tip. Not the paws.
      const frost = (c: string | null, x: number, y: number): Face | "" => {
        const r = y - crown - 1
        const down = y - tail
        if (isEye(raw, y * COLS + x)) return cold <= (on ? 0.05 : 0.4) ? "" : isLowEye(raw, y * COLS + x) ? "I" : "H"
        if (c === "o" && (r === 0 || r === 1) && !cell(x, y - 1) && cold > 0.1 + Math.abs(x - 8) * 0.08) return "b"
        if (c === "o") return (x > 14 ? cold * 12 > down + 3 : y < paws && cold * 20 > r + 4) ? "O" : ""
        if (c !== "f" && c !== "s") return ""
        if (x > 14) return cold * 5 > down + 2.5 ? "F" : cold * 5 > down + 0.5 ? "G" : ""
        if (r < HEAD.length) return cold * 5 > r + 1 ? ((HEAD[r]?.[x - 4] ?? "").replace(".", "") as Face | "") : ""
        const side = x < 8 ? 0 : 1
        let deep = 0
        while (deep < 3 && cell(x + (side ? deep + 1 : -deep - 1), y) !== "o") deep++
        const much = y < paws ? cold * (SIDES[side][r - 7] ?? 0) - deep : 0
        return much > 1.5 ? "F" : much >= 0.5 ? "G" : ""
      }
      for (let y = 0; y < Math.min(desk, ROWS); y++) for (let x = 0; x < COLS; x++) ice[y * COLS + x] = frost(cell(x, y), x, y)

      for (const c of crystals) {
        const n = c.art.length
        const was = c.now
        if (step) {
          if (!burning || cold <= c.when) {
            c.goal = c.wait = 0
            c.grown = false
          } else if (!c.goal || (was === c.goal && --c.wait < 0)) {
            // Grown it stands for a while, then it loses a few rows and shoots up again.
            c.grown = !c.grown
            c.goal = c.grown ? n : n - 1 - Math.floor((Math.random() * n) / 3)
            c.wait = c.grown ? 6 + Math.random() * 34 : 1
          }
          // It melts the slower the earlier it came.
          const goal = warm && cold > c.when ? 3 : c.goal
          c.now = goal > was ? Math.min(goal, Math.ceil(was + Math.max(1, (goal - was) / 2))) : Math.max(goal, was - (on ? 0.35 : (haste * n) / (24 - 12 * c.when)))
          c.shoots = c.now > was
        }
        const len = Math.round(c.now)
        if (len < 2) continue
        // It slides out along itself, also a slanting one: whatever row comes last is at the root.
        const left = root[c.on][0] + c.x + Math.trunc(middle(c.art[n - 1]) - middle(c.art[len - 1]))
        const top = root[c.on][1] + c.y - len + 1
        c.art.slice(0, len).forEach((line, r) => [...line].forEach((letter, i) => {
          if (letter === "." || !inside(left + i, top + r) || cell(left + i, top + r)) return
          const face = letter as Face
          const turn = c.shoots ? brighter : r === len - 1 && len > 2 ? deeper : {}
          ice[(top + r) * COLS + left + i] = turn[face] ?? face
        }))
        if (!step) continue
        const x = left + c.art[0].length - 1
        if (burning && was === n && Math.random() < 0.008) glints.push({ x, y: top, t: 0 })
        if (!on && len > 2 && Math.random() < 0.1) drips.push({ x: Math.random() < 0.5 ? x : left, y: top + 1, v: 0.2 })
      }

      // Now and then a shine runs over the ice from the upper left.
      if (step) shine = !burning ? 99 : shine > 60 && Math.random() < 0.05 ? 0 : shine + 3
      ice.forEach((face, at) => {
        const x = at % COLS
        const y = Math.floor(at / COLS)
        // A lone cell of a crystal that is hidden otherwise would look like dirt.
        if (!face || (!raw[at] && !PLUS.some(([dx, dy]) => !cell(x + dx, y + dy) && iceAt(x + dx, y + dy)))) return
        for (let i = Math.abs(x + y - shine); i < 2; i++) face = brighter[face] ?? face
        out[at] = ink[face]
      })

      // Snow: small flakes near and far and, one at a time, a large one that turns. It is gone when it touches something.
      const clear = (x: number, y: number, far: number) => {
        for (let dy = -far; dy <= far; dy++) for (let dx = -far; dx <= far; dx++) if (cell(x + dx, y + dy) || iceAt(x + dx, y + dy)) return false
        return true
      }
      if (step && on && --snow < 0) {
        snow = 8 + Math.random() * 10
        const large = !flakes.some((f) => f.large) && Math.random() < 0.7
        flakes.push({ x: large ? 17 + Math.random() * 3 : Math.random() * 13, y: -1.6, v: 0.2 + Math.random() * 0.2, t: Math.random() * 6, large, left: 30 })
      }
      flakes = flakes.filter((f) => {
        if (step) {
          f.y += f.v
          f.t += 0.22
          if (!on) f.left -= (1 + Math.random()) * haste
        }
        const x = Math.round(f.x + 1.3 * Math.sin(f.t))
        const y = Math.round(f.y)
        if (f.left < 0 || y > ROWS) return false
        // In between ticks nothing ends: the cat is only passing.
        if (!clear(x, y, 1)) return !step
        if (step && (f.left < 15 || !clear(x, y, 2))) f.large = false
        dot(x, y, light ? (f.large ? "d" : f.v > 0.3 ? "H" : "a") : f.large || f.v > 0.3 ? "a" : "c")
        if (f.large) for (const [dx, dy] of f.t % 2.6 < 1.3 ? PLUS : CROSS) dot(x + dx, y + dy, light ? "a" : "c")
        return true
      })

      // Now and then the point of a crystal glints.
      if (step) glints = glints.filter((g) => ++g.t <= 3)
      for (const g of glints) for (const [dx, dy] of g.t === 2 ? PLUS : [PLUS[0]]) dot(g.x + dx, g.y + dy, light ? "a" : g.t === 2 ? "b" : "c")

      // Melting they drip: a drop comes out from under the ice and splashes on the keyboard.
      const drop = (x: number, y: number, face: Face) => {
        if (!iceAt(x, y)) dot(x, y, face)
      }
      drips = drips.filter((d) => {
        // A splash is seen until the next tick.
        if (step && d.down) return false
        if (step) d.y += d.v += 0.16
        const y = Math.round(d.y)
        const floor = d.x < 17 ? desk : 2 * ROWS
        if (y < floor) {
          drop(d.x, y - 1, light ? "a" : "c")
          drop(d.x, y, "d")
        } else for (const side of [-1, 1]) drop(d.x + side, floor - 1, "d")
        if (step) d.down = y >= floor
        return y <= ROWS || !step
      })
      return out
    },
  }
}
