import type { Effect, Scene } from "../../src/cat/burning"
import { COLS, ROWS, isEye, isLowEye } from "../../src/cat/grid"

/* Drafts of four new ways to burn, from which the user chooses. Each keeps the rules of burning.ts: only air, fur and eyes, and it changes only on a tick. */

const grain = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}
const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]

/** What all four need: how strong it is, and a brush that touches only the air. */
function base(rise: number, fall: number) {
  const it = {
    power: 0,
    ticks: 0,
    begin({ raw, colors, step, burning, warm, haste }: Scene) {
      const goal = burning ? 1 : warm ? 0.3 : 0
      if (step) {
        it.ticks++
        it.power = goal > it.power ? Math.min(goal, it.power + rise) : Math.max(goal, it.power - fall * haste)
      }
      const out = [...colors]
      const key = raw.findIndex((c) => c === "k" || c === "K")
      const desk = key >= 0 ? Math.floor(key / COLS) - 1 : ROWS
      const air = (x: number, y: number) => x >= 0 && x < COLS && y >= 0 && y < ROWS && !raw[y * COLS + x]
      const put = (x: number, y: number, color: string) => {
        if (air(x, y)) out[y * COLS + x] = color
      }
      const eyes = (top: string, low: string) => raw.forEach((_, at) => {
        if (isEye(raw, at)) out[at] = isLowEye(raw, at) ? low : top
      })
      return { out, desk, air, put, eyes }
    },
  }
  return it
}

/* 1. Rockets go up behind the cat and burst; what is left of them rains down past it. */

const SHELLS = [["#ffffff", "#ff9ea1", "#ff4d52", "#b3262b"], ["#ffffff", "#ffe066", "#ff990a", "#b35c00"], ["#ffffff", "#99ceff", "#3291ff", "#0058c9"], ["#ffffff", "#a5ecb2", "#46c25f", "#297c3b"], ["#ffffff", "#e0b8ff", "#a64dff", "#6a1fb0"], ["#ffffff", "#ffb8d4", "#f75f8f", "#b3315e"]]
const DEEP = [["#ff6166", "#ff4d52", "#da2f35", "#ffb8ba"], ["#ffb224", "#ff990a", "#d97700", "#ffd9a0"], ["#52a8ff", "#3291ff", "#0070f3", "#b8dcff"], ["#62c073", "#46a758", "#297c3b", "#c2ecca"], ["#c98aff", "#a64dff", "#8a2be2", "#e6ccff"], ["#ff8ab3", "#f75f8f", "#d6336c", "#ffd1e1"]]
const RAYS = [[1, 0], [0.8, 0.6], [0.31, 0.95], [-0.31, 0.95], [-0.8, 0.6], [-1, 0], [-0.8, -0.6], [-0.31, -0.95], [0.31, -0.95], [0.8, -0.6]]

export function createFireworks(light: boolean): Effect {
  const it = base(0.08, 0.05)
  const shells = light ? DEEP : SHELLS
  interface Rocket { x: number; y: number; to: number; tones: string[] }
  interface Burst { x: number; y: number; age: number; size: number; tones: string[] }
  interface Ember { x: number; y: number; dx: number; dy: number; age: number; tones: string[] }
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
        if (burning && --rest < 0 && rockets.length + bursts.length < 7) {
          rest = 1 + Math.floor(Math.random() * 2)
          // By turns on the left, over the head, by the tail: they never burst all in one place.
          const [from, to, high, low] = [[0, 3, 7, 12], [6, 11, 3, 5], [16, 20, 4, 14], [3, 17, 2, 4]][side++ % 4]
          rockets.push({ x: from + Math.floor(Math.random() * (to - from + 1)), y: desk - 1, to: high + Math.random() * (low - high), tones: pick(shells) })
        }
        for (const rocket of rockets) rocket.y -= 3.2
        for (const { x, to, tones } of rockets.filter(({ y, to }) => y <= to)) bursts.push({ x, y: Math.round(to), age: 0, size: 4 + Math.random() * 1.2, tones })
        rockets = rockets.filter(({ y, to }) => y > to)
        for (const burst of bursts) if (++burst.age === 5) for (const [dx, dy] of RAYS) if (Math.random() < 0.8) embers.push({ x: burst.x + dx * burst.size, y: burst.y + dy * burst.size, dx: dx * 0.25, dy: 0.2, age: 0, tones: burst.tones })
        bursts = bursts.filter(({ age }) => age < 8)
        for (const ember of embers) {
          ember.x += ember.dx
          ember.dy = Math.min(1, ember.dy + 0.12)
          ember.y += ember.dy
          ember.age += burning ? 1 : haste
        }
        embers = embers.filter(({ y, age }) => y < desk && age < 14 + 6 * Math.random())
      }
      for (const { x, y, age, tones } of embers) if ((age + Math.floor(x)) % 4) put(Math.round(x), Math.round(y), tones[age < 3 ? 1 : age < 8 ? 2 : 3])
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

/* 2. The cat is the night sky: stars in its fur, a nebula around it, a planet with a ring, and now and then a comet. */

const SKY = {
  dark: { fur: ["#241a4d", "#191238"], mist: ["#2a1b5e", "#3f2585", "#6b34b8", "#b04fd1"], stars: ["#ffffff", "#ffe9a8", "#a8d1ff"], eyes: ["#c9f0ff", "#6fd3ff"], planet: ["#ffd08a", "#f79a4b", "#c4622d"], ring: "#f5e0c0" },
  light: { fur: ["#e6defc", "#cdbdf5"], mist: ["#e4d9fb", "#cdb8f5", "#ae8bea", "#e08ad6"], stars: ["#6b34b8", "#b04fd1", "#3f6fd1"], eyes: ["#8a2be2", "#5a1fb0"], planet: ["#ffc06a", "#f08a34", "#b8541f"], ring: "#8a6a4a" },
}

/** Its ring goes before it below and behind it above. */
const PLANET = ["...000...", "..00011.r", "..0011rr.", "..1rrr1..", "rrr1122..", "...122..."]

export function createSpace(light: boolean): Effect {
  const it = base(0.05, 0.035)
  const tone = SKY[light ? "light" : "dark"]
  let comet: { x: number; y: number } | null = null
  let rest = 10
  return {
    get out() {
      return it.power <= 0.001
    },
    frame(scene) {
      const { out, desk, air, put, eyes } = it.begin(scene)
      const { raw, step, burning } = scene
      const { power, ticks } = it
      if (step) {
        if (comet) {
          comet.x -= 1.7
          comet.y += 0.75
          if (comet.x < -7) comet = null
        } else if (burning && --rest < 0) {
          rest = 14 + Math.floor(Math.random() * 14)
          comet = { x: COLS + 1, y: Math.floor(Math.random() * 5) }
        }
      }
      if (power <= 0.001) return out
      // How far each free cell is from the cat: the mist hugs it.
      const far = new Array<number>(COLS * ROWS).fill(99)
      const next: number[] = []
      raw.forEach((c, at) => {
        if (c && Math.floor(at / COLS) < desk) (far[at] = 0), next.push(at)
      })
      for (const at of next) for (const to of [at % COLS ? at - 1 : -1, at % COLS < COLS - 1 ? at + 1 : -1, at - COLS, at + COLS]) if (to >= 0 && to < far.length && far[to] > far[at] + 1) (far[to] = far[at] + 1), next.push(to)
      for (let y = 0; y < desk; y++) for (let x = 0; x < COLS; x++) {
        if (!air(x, y)) continue
        const t = ticks / 14
        const wave = Math.sin(x * 0.55 + t) + Math.sin(y * 0.45 - t * 0.8) + Math.sin((x + y) * 0.35 + t * 0.6)
        const thick = power * 4.6 + wave * 0.9 - far[y * COLS + x]
        const shade = thick < 0 ? -1 : thick < 1.3 ? 0 : thick < 2.7 ? 1 : thick < 3.9 ? 2 : 3
        if (shade >= 0) put(x, y, tone.mist[shade])
        // Stars stand still, and each twinkles in its own time.
        const star = grain(x + 3, y + 7)
        const own = (ticks + Math.floor(star * 997)) % 23
        if (star > 0.93 && power > (star - 0.93) * 12) put(x, y, tone.stars[own < 3 ? 1 : Math.floor(star * 1000) % 3])
      }
      // The planet goes by slowly behind it all.
      const px = 16.5 + Math.sin(ticks / 40)
      const py = 4 + Math.cos(ticks / 40)
      if (power > 0.55) {
        PLANET.forEach((line, r) => [...line].forEach((c, i) => c !== "." && put(Math.round(px) + i - 4, Math.round(py) + r - 3, c === "r" ? tone.ring : tone.planet[Number(c)])))
      }
      if (comet) for (let n = 0; n < 6; n++) put(Math.round(comet.x + n), Math.round(comet.y - n * 0.45), n < 1 ? tone.stars[0] : tone.stars[n < 4 ? 2 : 1])
      // Its fur is the sky, from the ears down.
      raw.forEach((c, at) => {
        const [x, y] = [at % COLS, Math.floor(at / COLS)]
        if ((c !== "f" && c !== "s") || y >= desk || grain(x, y + 50) > power * 1.6) return
        const star = grain(x + 11, y + 31)
        const lit = star > 0.9 && (ticks + Math.floor(star * 777)) % 19 > 3
        out[at] = lit ? tone.stars[Math.floor(star * 1000) % 3] : tone.fur[c === "f" ? 0 : 1]
      })
      if (power > 0.4) eyes(tone.eyes[0], tone.eyes[1])
      return out
    },
  }
}

/* 3. A mirror ball over its head: coloured rays turn behind the cat, and spots of light fly about. */

const LIGHTS = { dark: ["#ff4d6d", "#ff990a", "#f5d90a", "#46c25f", "#3291ff", "#a64dff"], light: ["#ff8a9e", "#ffb95c", "#f5d90a", "#7fd492", "#7ab8ff", "#c98aff"] }
const BALL = [".ddd.", "dDDDd", "DDDDD", "dDDDd", ".ddd."]

export function createDisco(light: boolean): Effect {
  const it = base(0.07, 0.05)
  const colors = LIGHTS[light ? "light" : "dark"]
  const weak = light ? ["#ffc2cd", "#ffd9a8", "#f9ea8a", "#bfeac8", "#bcdcff", "#e4c8ff"] : ["#a83349", "#a8660c", "#a3910c", "#2f8041", "#2463a8", "#6e35a8"]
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
        if (ray % 1 > 0.52) continue
        // Further away the light is weaker.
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

/* 4. A whirlwind of cherry petals: they go round the cat, behind it and past its sides, and up. */

const PETALS = { dark: ["#ffe3ee", "#ffb8d4", "#f78fb8", "#c9467c"], light: ["#ffc2da", "#f78fb8", "#f0609a", "#c9467c"] }

export function createPetals(light: boolean): Effect {
  const it = base(0.06, 0.045)
  const tones = PETALS[light ? "light" : "dark"]
  interface Petal { angle: number; y: number; wide: number; speed: number; up: number; tone: number }
  const petals: Petal[] = []
  const born = (y: number): Petal => ({ angle: Math.random() * 7, y, wide: 0.75 + Math.random() * 0.45, speed: 0.2 + Math.random() * 0.12, up: 0.22 + Math.random() * 0.25, tone: Math.floor(Math.random() * 3) })
  return {
    get out() {
      return it.power <= 0.001 && !petals.length
    },
    frame(scene) {
      const { out, desk, put, eyes } = it.begin(scene)
      const { step, burning, haste } = scene
      const { power, ticks } = it
      if (step) {
        for (let n = 0; n < 5; n++) if (burning && petals.length < 80 * power) petals.push(born(desk - 1 - (petals.length < 40 ? Math.random() * 24 : Math.random() * 6)))
        for (const petal of petals) {
          petal.angle += petal.speed * (0.5 + power / 2)
          petal.y -= petal.up
        }
        for (let i = petals.length - 1; i >= 0; i--) if (petals[i].y < -1 || (!burning && Math.random() < 0.06 * haste)) petals.splice(i, 1)
      }
      // The wind itself: two thin threads that wind round the cat.
      if (power > 0.3) for (let y = 0; y < desk; y++) for (const thread of [0, Math.PI]) {
        const angle = y * 0.42 + ticks * 0.24 + thread
        if (Math.sin(angle) < 0.35) put(Math.round(10.2 + Math.cos(angle) * (6.5 + (desk - y) * 0.16)), y, light ? "#ffdbe9" : "#5c2f45")
      }
      for (const { angle, y, wide, tone } of petals) {
        const x = 10.2 + Math.cos(angle) * (7 + (desk - y) * 0.16) * wide
        const front = Math.sin(angle) > 0
        const [px, py] = [Math.round(x), Math.round(y + Math.sin(angle) * 1.2)]
        put(px, py, tones[front ? tone : Math.min(3, tone + 1)])
        // Seen flat it is two cells, on its edge one.
        if (front && Math.cos(angle * 2 + tone) > -0.2) put(px + (tone % 2 ? 1 : -1), py + (tone === 1 ? -1 : 0), tones[Math.min(3, tone + 1)])
      }
      if (power > 0.5) eyes(tones[0], tones[2])
      return out
    },
  }
}
