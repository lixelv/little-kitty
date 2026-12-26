import type { Effect } from "./burning"
import { COLS, ROWS } from "./grid"

/*
 * The cat is snowed in: snow on what faces up, icicles under what faces down, ice that has run down its side, frost in the fur.
 * One number, `cold`, drives it all: each cell has its own at which it freezes, and thaws at the same.
 */

const [WHITE, PALE, SKY, MID] = ["#ffffff", "#cce6ff", "#99ceff", "#52a8ff"]
/** `core` is what is seen through the ice, `soft` is how a cell comes and goes, `ray` is a sparkle from its middle out. */
const TONES = {
  dark: { core: MID, soft: SKY, frost: ["#4b5a68", "#7391ad"], eyes: [PALE, MID], ray: [WHITE, WHITE, PALE], flake: WHITE, arms: PALE, far: "#7391ad", drop: SKY },
  light: { core: WHITE, soft: PALE, frost: ["#e4f2ff", PALE], eyes: ["#3291ff", "#0070f3"], ray: [WHITE, MID, SKY], flake: MID, arms: SKY, far: SKY, drop: MID },
}
/*
 * The head by columns, from ear to ear: rows of snow, small heaps on the ears and a big one between them. Nothing hangs beside
 * the head: it would be taken for drooping ears. Next come
 * the rows of it that are in the shade, as the light comes from the upper left; how far the frost comes down the forehead.
 */
const LEFT_EAR = 3
const HEAP = [1, 1, 0, 3, 4, 4, 4, 3, 2, 0, 1]
const SHADE = [-1, -1, -1, -1, -1, -1, 1, 2, 9, 9, -1]
const FRINGE = [0, 1, 0, 2, 1, 3, 2, 1, 0, 1, 0]
/** The left of the body, from its foot up: ice that sticks out, ice on the outline, and how deep the frost goes. White, pale, sky blue, core. */
const RUN = [["wwp", "", 1], ["w", "p", 2], ["s", "p", 1], ["p", "c", 2], ["w", "c", 1], ["wc", "p", 2], ["w", "c", 1], ["w", "s", 2]] as const
/** Under the tail: the column of an icicle and how long it is. */
const ICICLES = [[17, 3], [18, 1], [19, 5]] as const
/** A sparkle by its age: how far its rays reach. */
const SPARKLE = [0, 1, 2, 2, 1, 0]

/** A number from 0 to 1 that belongs to a place and never changes. */
const grain = (x: number, y = 0) => ((x * 7 + y * 4) % 10) / 10
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
const cross = (x: number, y: number, i: number) => [[x + i, y], [x - i, y], [x, y + i], [x, y - i]]

interface Flying {
  x: number
  y: number
  speed: number
  /** It drips off the ice. The others are flakes, */
  drop: boolean
  /** 0 is far, 2 is near and big; */
  near: number
  turn: number
  age: number
  /** The column where it has come down. It is gone with the next tick. */
  down?: number
}

export function createSnow(light: boolean): Effect {
  const tone = TONES[light ? "light" : "dark"]
  const ink = { w: WHITE, p: PALE, s: SKY, c: tone.core }
  /** 1 ice, 2 frost in the fur, 3 ice that has just come. */
  const ice = new Uint8Array(COLS * ROWS)
  const kept = new Uint8Array(COLS * ROWS)
  /** The flake on top of the snow: its column of the head, and for how long yet. */
  let lies = { i: 0, left: 0 }
  let flying: Flying[] = []
  let cold = 0
  let wait = 0
  let shine = -1
  let dark = 0
  let star: { at: [number, number]; age: number } | null = null
  let rest = 10

  return {
    get out() {
      return cold <= 0.001 && !flying.length
    },
    frame({ raw, crown, colors, step, burning, warm, haste }) {
      const goal = burning ? 1 : warm ? 0.25 : 0
      const melts = !goal || cold > goal
      if (step) cold += clamp(goal - cold, -0.036 * haste, burning ? 0.032 : 0.017)
      const out = [...colors]
      if (cold <= 0.001 && !flying.length) return out
      const cell = (x: number, y: number) => (x < 0 || x >= COLS || y < 0 || y >= ROWS ? null : raw[y * COLS + x])
      const open = (x: number, y: number) => !cell(x, y) && !(x >= 0 && x < COLS && y >= 0 && ice[y * COLS + x])
      const reads = (x: number, y: number, word: string) => [...word].every((c, i) => cell(x + i, y) === c)
      // The keyboard's upper edge: the row above the first keys.
      const key = raw.findIndex((c) => c === "k" || c === "K")
      const desk = key >= 0 ? Math.floor(key / COLS) - 1 : reads(0, ROWS - 1, "oo") ? ROWS - 1 : ROWS
      // The paws are not to be touched.
      kept.fill(0)
      for (let y = 2; y < ROWS; y++) for (let x = 0; x < 14; x++) if (reads(x, y, "osso") && reads(x, y - 1, "offo")) {
        for (let r = y - 2; r <= Math.min(y + 1, ROWS - 1); r++) kept.fill(1, r * COLS + x, r * COLS + x + 4)
      }

      ice.fill(0)
      /** Covers the air or the cat's own outline, once it is that cold. */
      const put = (x: number, y: number, color: string, from: number) => {
        const at = y * COLS + x
        if (cold < from || x < 0 || x >= COLS || y < 0 || y >= ROWS || kept[at] || (raw[at] && (raw[at] !== "o" || y >= desk))) return
        const fresh = cold < from + 0.035
        out[at] = fresh ? tone.soft : color
        ice[at] = fresh ? 3 : 1
      }
      /** Frost in the fur, not beside the eyes. */
      const eye = (at: number) => raw[at] === "2" || raw[at] === "4"
      const rime = (x: number, y: number, much: number, from: number) => {
        const at = y * COLS + x
        if (cold < from || (raw[at] !== "f" && raw[at] !== "s") || kept[at] || eye(at - 1) || eye(at + 1) || eye(at + COLS)) return
        out[at] = tone.frost[cold < from + 0.06 ? 0 : much]
        ice[at] = 2
      }

      // Snow on the head: it grows from the middle.
      const lacks = 5 * (1 - clamp((cold - 0.2) / 0.65, 0, 1))
      if (step) {
        lies.left--
        const flake = flying.find((f) => f.down && !f.drop && f.near && f.down >= LEFT_EAR && f.down < LEFT_EAR + HEAP.length && f.y <= crown)
        if (flake?.down && lies.left <= 0) lies = { i: flake.down - LEFT_EAR, left: 3 + Math.random() * 4 }
        flying = flying.filter((f) => f.down === undefined)
      }
      HEAP.forEach((full, i) => {
        const x = i + LEFT_EAR
        const grown = 0.45 - 0.13 * Math.abs(x - 8) - lacks
        let ground = crown + 1
        while (cell(x, ground - 1) || cell(x, ground - 2)) ground--
        // On something it wears there is less.
        const rows = Math.max(0, grown + ((cell(x, ground) ?? "o") === "o" ? full : Math.min(2, full || 1)))
        const top = ground - Math.round(rows) - (lies.i === i && lies.left > 0 && lacks < 1 ? 1 : 0)
        for (let y = ground; y >= top; y--) put(x, y, y > crown ? (x < 9 ? PALE : SKY) : ground - y <= SHADE[i] ? PALE : WHITE, 0.06 + 0.1 * grain(x))
        if (x < 6 || x > 10) rime(x, crown + 1, x < 8 ? 1 : 0, 0.2)
        if (ice[(crown + 1) * COLS + x]) for (let r = 0; r < FRINGE[i]; r++) rime(x, crown + 2 + r, r + 1 < FRINGE[i] ? 1 : 0, 0.4 + 0.12 * r + 0.1 * grain(x, 1))
      })

      // The body: ice on its left, a thin film on its right shoulder, frost behind both. Its foot is eight rows below the neck, or on the keyboard.
      let foot = desk < ROWS ? desk : crown + 16
      let neck = false
      let arm = false
      for (let y = crown + 8; y < Math.min(desk, ROWS); y++) {
        let left = 0
        let right = 14
        while (left < 14 && (!cell(left, y) || cell(left, y) === "y")) left++
        while (right > left && (!cell(right, y) || cell(right, y) === "y")) right--
        if (!neck && left === 4) {
          neck = true
          foot = y + 8
        }
        arm ||= y < desk - 2 && !!kept[y * COLS + left]
        const row = foot - y
        const from = 0.62 - 0.04 * row + 0.05 * grain(row)
        if (left < 7 && row > 0 && row < 9 && !arm) {
          const [run, edge, deep] = RUN[row - 1]
          for (let n = 0; n < run.length; n++) if (row === 1 || left - run.length + n > 0) put(left - run.length + n, y, ink[run[n] as keyof typeof ink], from + 0.2 - 0.05 * n)
          if (edge) put(left, y, ink[edge], from)
          for (let d = 1; d <= deep; d++) rime(left + d, y, d === 1 ? 1 : 0, from + 0.1 * d)
        }
        if (right > 8 && row > 2) {
          if (row > 5) put(right, y, row === 7 ? PALE : SKY, from + 0.05)
          rime(right - 1, y, 0, from + 0.15)
        }
      }

      // The tail is ice through and through, with snow on top.
      for (let y = crown + 1; y < Math.min(desk, ROWS); y++) for (let x = 15; x < COLS; x++) {
        const c = cell(x, y)
        const row = y - crown
        const from = 0.15 + 0.03 * Math.max(0, row - 8)
        const bare = !cell(x, y - 1)
        const last = !cell(x + 1, y)
        if (c === "o") {
          put(x, y, !cell(x - 1, y) || (bare && !last) ? (row < 12 ? WHITE : PALE) : row % 5 === 1 ? PALE : SKY, from)
          if (bare) put(x, y - 1, last ? PALE : WHITE, 0.45)
        } else if (c) rime(x, y, last || cell(x + 1, y) === "o" ? 0 : 1, from + 0.15)
      }

      // Icicles hang under the tail. As it thaws they drip.
      const icicle = (x: number, y: number, length: number) => {
        const long = ice[(y - 1) * COLS + x] ? Math.round(length * clamp((cold - 0.5) / 0.47, 0, 1)) : 0
        for (let i = 0; i < long && !cell(x, y + i); i++) put(x, y + i, i && i === long - 1 ? MID : i && i === long - 2 ? SKY : PALE, 0)
        if (step && melts && long > 1 && Math.random() < 0.12) flying.push({ x, y: y + long, speed: 0.4, drop: true, near: 0, turn: 0, age: 0 })
      }
      for (const [x, length] of ICICLES) {
        let y = Math.min(ROWS, desk + 1) - 1
        while (y > crown && !cell(x, y)) y--
        if (y > crown + 11) icicle(x, y + 1, length)
      }

      // Light runs over all of it now and then. The eyes freeze from below. On a light page all of it needs an edge: soft for snow, for ice darker away from the light.
      if (step) {
        if (cold > 0.99 && shine < 0 && --dark < 0) shine = 0
        if (shine >= 0) shine += 2.4
        if (shine > COLS + 0.6 * ROWS) {
          shine = -1
          dark = 30 + Math.random() * 40
        }
      }
      const corners: [number, number][] = []
      for (let at = 0; at < out.length; at++) if (ice[at] || eye(at)) {
        const x = at % COLS
        const y = (at - x) / COLS
        const low = raw[at - COLS] === raw[at]
        if (ice[at] === 1) {
          const [up, down, left, right] = [open(x, y - 1), open(x, y + 1), open(x - 1, y), open(x + 1, y)]
          if (light && (up || down || left || right)) out[at] = (down && !up) || (right && !left && y > crown + 3 && grain(x, y) >= 0.3) ? MID : SKY
          if (up && left && x > 1 && y > 1 && x < COLS - 2 && y < ROWS - 2) corners.push([x, y])
        } else if (eye(at) && cold > (low ? 0.27 : 0.36)) out[at] = tone.eyes[low ? 1 : 0]
        if (shine >= 0 && Math.abs(x + 0.6 * y - shine) < 1.4) out[at] = light ? (eye(at) || out[at] === MID || out[at] === SKY ? SKY : WHITE) : ice[at] !== 2 ? WHITE : out[at] === tone.frost[0] ? tone.frost[1] : PALE
      }

      // A sparkle on a corner that faces the light: a dot, a cross, a star and back.
      if (step) {
        if (star && ++star.age >= SPARKLE.length) {
          star = null
          rest = 8 + Math.random() * 14
        }
        if (!star && !melts && cold > 0.7 && --rest < 0 && corners.length) star = { at: corners[Math.floor(Math.random() * corners.length)], age: 0 }
      }
      if (star) for (let i = SPARKLE[star.age]; i >= 0; i--) for (const [x, y] of cross(...star.at, i)) {
        const at = y * COLS + x
        if (!raw[at] || ice[at] === 1) out[at] = tone.ray[i]
      }

      // Quiet snow behind the cat: far flakes are dim and slow, near ones may be big. No two fall close together. What comes down on the head lies there for a moment; as it thaws they melt.
      if (step && cold > 0.03 && !melts && --wait < 0) {
        const x = Math.random() * (COLS - 1)
        const near = Math.floor(Math.random() * 3)
        wait = 2 + Math.random() * 5
        if (flying.every((f) => Math.abs(f.x - x) > 5 || f.y > 10)) flying.push({ x, y: Math.random() * 2, near, speed: 0.24 + 0.1 * near + Math.random() * 0.08, turn: Math.random() * 6, age: 0, drop: false })
      }
      flying = flying.filter((f) => {
        if (step) {
          f.y += f.speed
          f.age++
          if (f.drop) f.speed += 0.2
          else if (melts && Math.random() < 0.5 - 0.42 * cold && --f.near < 0) return false
        }
        const big = f.near === 2 ? 1 : 0
        const y = Math.round(f.y)
        const x = f.drop ? f.x : Math.round(clamp(f.x + 1.2 * Math.sin(f.turn + f.y / 3.5), big, COLS - 1 - big))
        // In between ticks nothing ends: the cat is only passing.
        if (y >= ROWS - 1 || !open(x, y)) return !step
        const landed = !open(x, y + 1)
        const dim = !f.near || f.age < 3 || y > ROWS - 4
        out[y * COLS + x] = f.drop ? tone.drop : dim ? tone.far : tone.flake
        if (big && !dim && !landed) for (const [i, j] of cross(x, y, 1)) if (i >= 0 && i < COLS && j >= 0 && j < ROWS && open(i, j)) out[j * COLS + i] = tone.arms
        if (step && landed) f.down = x
        return true
      })
      return out
    },
  }
}
