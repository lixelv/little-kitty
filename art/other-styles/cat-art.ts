/*
 * The cat, cell by cell: black in the dark theme, white in the light one. It sits at a
 * keyboard and has four states: rest (asleep), idle (awake), warm (about to burn:
 * glowing eyes, embers, smoke) and flow (its eyes are fire and it burns a little).
 * Flat colours, no smoothing; everything moves by whole cells.
 */

export type CatState = "rest" | "idle" | "warm" | "flow"
/** How it takes the end of a run or of the tests: it hops for joy, or is surprised. */
export type Mood = "glad" | "startled"
/** How long, in ticks. */
export const MOOD_TICKS: Record<Mood, number> = { glad: 22, startled: 20 }
/** Where it looks: each is -1, 0 or 1, so there are nine ways. */
export type Look = readonly [x: number, y: number]
/** A key's place on the keyboard: 0 (left) to 1 (right), or one of the bottom row. */
export type KeyPlace = number | keyof typeof BOTTOM
/** Which ears are held down. */
export type Ears = readonly [left: boolean, right: boolean]

type Ink = Record<string, string>
export const COLS = 22
export const ROWS = 31

/** o outline, y whiskers, f fur, s its shade, d the lines beside the legs. The last row stands on the keyboard. */
const SITTING = [
  ".ooo.....ooo.",
  ".offoooooffo.",
  ".ossfffffsso.",
  ".osfffffffso.",
  ".offfffffffo.",
  "yofffffffffoy",
  ".offfffffffo.",
  "yosfffffffsoy",
  "..osfffffso..",
  ".osfffffffso.",
  ".offfffffffo.",
  "osfffffffffso",
  "osfffffffffso",
  "osfdffsffdfso",
  "osfdffsffdfso",
  ".osdffsffdso.",
  "..ooooooooooo",
]
const HEAD_ROWS = 8
/** The top of the head with the ears held down. */
const EARS_DOWN = [".............", "..ooooooooo..", "oosfffffffsoo", "osfffffffffso", ".offfffffffo."]
/** Rows above the keyboard, tick by tick. */
const HOPS = [1, 3, 4, 3, 1, 0, 0, 1, 3, 4, 3, 1, 0, 0, 1, 2, 2, 1]
const START = [2, 3, 2]
/** Where the sparks of joy come up: column, tick. */
const SPARKS = [[2, 0], [18, 2], [10, 4], [1, 7], [16, 9], [6, 12], [19, 13]] as const
/** The tail from the body's right edge, its last nine rows: how it sways. */
const TAILS = {
  still: [".......", "...oo..", "..offo.", "..offo.", "..offo.", ".offfo.", ".sffo..", "ssso...", ".oo...."],
  right: [".......", "....oo.", "...offo", "...offo", "..offo.", ".offfo.", ".sffo..", "ssso...", ".oo...."],
  left: [".......", "..oo...", ".offo..", ".offo..", "..offo.", ".offfo.", ".sffo..", "ssso...", ".oo...."],
  up: ["...oo..", "..offo.", "..offo.", "..offo.", "..offo.", ".offo..", ".sffo..", "ssso...", ".oo...."],
  curl: ["....oo.", "...offo", "..offo.", "..offo.", "..offo.", ".offfo.", ".sffo..", "ssso...", ".oo...."],
} as const
const SWAY = ["still", "still", "right", "right", "still", "left", "left", "still", "up", "curl", "right", "still"] as const
const LYING = [
  ".ooo.....ooo.......",
  ".offoooooffo.......",
  ".ossfffffssooooo...",
  ".osfffffffsoffffo..",
  ".offfffffffofffffo.",
  "yofffffffffoofffffo",
  ".offfffffffofffffso",
  "yosfffffffsoofffsso",
  ".oosfffffsoooooosso",
  ".osssssssosffffffo.",
  "..oooooooooooooooo.",
]
export type Accessory = "airpods" | `headphones-${HeadphoneStyle}` | "santa-hat" | "crown"
/* What it wears, by the head's own cells; x is an outline that does not burn. */
const HAT = ["...xxx..", "..xhhxx.", ".xhhhhwx", ".wwwww.."]
const CROWN = ["x.x.x.x", "xqxqxqx", "xqqqqqx", "xqqqqqx", "xQmlmQx", ".xxxxx."]
/*
 * Headphones. The band goes over the head behind the ears: it is drawn only where there is
 * nothing yet, from four rows above the head down to the cups. The cup is the left one.
 * B shell, D its shade, H what shines on it, U the cushion, M metal.
 */
const LOW = [
  ".................",
  ".....xxxxxxx.....",
  "...xxBBBBBBBxx...",
  "..xBBUUUUUUUBBx..",
  ".xBx.........xBx.",
  ".xBx.........xBx.",
]
const THIN = [
  ".................",
  ".................",
  ".....MMMMMMM.....",
  "...MM.......MM...",
  "..M...........M..",
  "..M...........M..",
]
const HIGH = [
  ".................",
  "....xxxxxxxxx....",
  "..xxUDUDUDUDUxx..",
  ".xMMx.......xMMx.",
  ".xMx.........xMx.",
  ".xMx.........xMx.",
]
const ROUND = [".xx.", "xBBU", "xHBU", "xHBU", "xBBU", ".xx."]
type Style = { band: readonly string[]; cup: readonly string[]; mic?: readonly string[]; dark: Ink; light?: Ink }
const STYLES = {
  max: { band: HIGH, cup: [".xxx", "xBBU", "xBBU", "xBDU", "xBDU", "xDDU", ".xxx"], dark: { B: "#ededed", D: "#a1a1a1", U: "#666666", M: "#c9c9c9" }, light: { B: "#454545", D: "#171717", U: "#8f8f8f", M: "#666666" } },
  marshall: { band: LOW, cup: ["xxGx", "xBBU", "xGBU", "xBBU", "xBBU", "xxxx"], dark: { B: "#454545", U: "#666666", G: "#ff990a" }, light: { B: "#171717", U: "#666666", G: "#ff990a" } },
  retro: { band: THIN, cup: ["..M.", ".BB.", "BHBB", "BBBB", "BBBB", ".BB."], dark: { B: "#ff990a", D: "#da2f35", H: "#ffffff", M: "#c9c9c9" }, light: { B: "#ff990a", D: "#da2f35", H: "#ffffff", M: "#666666" } },
  red: { band: LOW, cup: ROUND, dark: { B: "#da2f35", H: "#ffffff", U: "#454545" }, light: { B: "#da2f35", H: "#ffffff", U: "#454545" } },
  gamer: { band: LOW, cup: [".xx.", "xgBU", "gBBU", "gBBU", "xgBU", ".xx."], mic: ["M....", ".MMMg"], dark: { B: "#454545", U: "#666666", M: "#8f8f8f", g: "#62c073" }, light: { B: "#171717", U: "#454545", M: "#454545", g: "#62c073" } },
  mono: { band: LOW, cup: [".xx.", "xBBU", "xBBU", "xBBU", "xBBU", ".xx."], dark: { B: "#ededed", U: "#8f8f8f" }, light: { B: "#454545", U: "#8f8f8f" } },
  pink: { band: LOW, cup: ROUND, dark: { B: "#f75f8f", H: "#ffffff", U: "#ededed" }, light: { B: "#f75f8f", H: "#ffffff", U: "#e5e5e5" } },
  blue: { band: LOW, cup: [".xx.", "xBBU", "xBHU", "xBHU", "xBBU", ".xx."], dark: { B: "#3291ff", H: "#f5d90a", U: "#ededed" }, light: { B: "#0070f3", H: "#f5d90a", U: "#454545" } },
} satisfies Record<string, Style>
export type HeadphoneStyle = keyof typeof STYLES
const styleOf = (wear: readonly Accessory[]): Style | undefined => {
  const worn = wear.find((w) => w.startsWith("headphones-"))
  return worn && STYLES[worn.slice(11) as HeadphoneStyle]
}
/** The bud is greyer inside the ear, the stem goes down the outer side; the other is its mirror. */
const AIRPOD = ["xaex", "xax.", "xax.", ".x.."]
const mirror = (art: readonly string[]) => art.map((line) => [...line].reverse().join(""))
const Z = ["zzz", ".z.", "zzz"]

const LEFT = 2
const TAIL_LEFT = LEFT + 12
/** The keyboard: eight keys, and a row with the space bar under them. */
const BOARD = ["ooooooooooooooooo", "oKkKkKkKkKkKkKkKo", "okkkkkkkkkkkkkkko", "oKkKkKKKKKKKkKkKo", "ooooooooooooooooo"]
const KEYS = 8
/** The keys of the bottom row by their column; Cmd is where Alt is. */
const BOTTOM = { ctrl: 1, alt: 3, space: 8, altRight: 13, ctrlRight: 15 } as const

/* Only colours the site already has: the tokens of index.css and the Monaco themes. */
const BLACK: Ink = { o: "#000000", x: "#000000", y: "#666666", f: "#1f1f1f", s: "#141414", d: "#000000", n: "#8f8f8f", "2": "#f5d90a", "4": "#f5d90a", "-": "#8f8f8f", j: "#f5d90a", h: "#da2f35", w: "#ededed", z: "#8f8f8f", k: "#1a1a1a", K: "#454545", P: "#3291ff", c: "#454545", g: "#62c073", r: "#ff6166", a: "#ffffff", e: "#a1a1a1", q: "#f5d90a", Q: "#ff990a", m: "#da2f35", l: "#3291ff" }
const WHITE: Ink = { o: "#a1a1a1", x: "#a1a1a1", y: "#a1a1a1", f: "#ffffff", s: "#e5e5e5", d: "#c9c9c9", n: "#f75f8f", "2": "#0070f3", "4": "#ff990a", "-": "#171717", j: "#171717", h: "#da2f35", w: "#ffffff", z: "#8f8f8f", k: "#e5e5e5", K: "#ffffff", P: "#0070f3", c: "#c9c9c9", g: "#297c3b", r: "#da2f35", a: "#ffffff", e: "#c9c9c9", q: "#f5d90a", Q: "#ff990a", m: "#da2f35", l: "#0070f3" }
/** Dark to bright. */
const FIRE = ["#da2f35", "#ff6166", "#ff990a", "#f5d90a"]

export interface CatView {
  state: CatState
  /** 100 ms ticks since the start. */
  tick: number
  /** Ticks since this state began. */
  since: number
  look: Look
  /** Is somebody typing: then the paws are over the keys. */
  typing: boolean
  /** The key that is down. */
  press: KeyPlace | null
  /** The end of a run, and ticks since it. */
  mood: { kind: Mood; age: number } | null
  ears: Ears
  wear: readonly Accessory[]
  /** Rows above the keyboard, for `import this`. */
  lift: number
  light: boolean
  fire: CatFire | null
}

type Cells = (string | null)[]

/** Which way to look at a point that far from the face, in pixels. */
export function lookAt(dx: number, dy: number): Look {
  const far = Math.hypot(dx, dy)
  if (far < 36) return [0, 0]
  // Eight equal sectors.
  const way = (v: number) => (Math.abs(v) / far > Math.sin(Math.PI / 8) ? Math.sign(v) : 0)
  return [way(dx), way(dy)]
}

/** A key's place by its code; null for one that is on neither side. */
export function keyPlace(code: string): KeyPlace | null {
  const letter = /^Key(\w)$/.exec(code)?.[1]
  if (letter) {
    for (const row of ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"]) if (row.includes(letter)) return (row.indexOf(letter) + 0.5) / 10.5
  }
  const digit = /^Digit(\d)$/.exec(code)?.[1]
  if (digit) return ((Number(digit) + 9) % 10) / 10
  const modifier = /^(Control|Alt|Meta)(Left|Right)$/.exec(code)
  if (modifier) {
    const key = modifier[1] === "Control" ? "ctrl" : "alt"
    return modifier[2] === "Left" ? key : `${key}Right`
  }
  if (/^(Tab|Escape|Backquote|\w+Left)$/.test(code) && !/^(Arrow|Bracket)/.test(code)) return 0
  if (/^(Enter|Backspace|Bracket\w+|Backslash|Delete|Arrow\w+|\w+Right|Home|End|Page\w+|Minus|Equal|Quote|Semicolon|Slash|Period|Comma)$/.test(code)) return 1
  return code === "Space" ? "space" : null
}

function cellsOf({ state, tick, since, look: [lookX, lookY], typing, press, mood, ears, wear, lift }: CatView) {
  const cells: Cells = Array(COLS * ROWS).fill(null)
  const eyes: number[] = []
  const put = (x: number, y: number, c: string) => {
    if (c !== "." && x >= 0 && x < COLS && y >= 0 && y < ROWS) cells[y * COLS + x] = c
  }
  const stamp = (art: readonly string[], x: number, y: number) => art.forEach((line, r) => [...line].forEach((c, i) => put(x + i, y + r, c)))
  const desk = ROWS - BOARD.length
  stamp(BOARD, 0, desk)

  const glad = mood?.kind === "glad"
  const startled = mood?.kind === "startled"
  const hop = (glad ? HOPS : startled ? START : [])[mood?.age ?? 0] ?? 0

  // It nods off sitting, then lies down.
  const lying = state === "rest" && (since > 12 || lift > 0)
  const drowsy = state === "rest" && !lying
  const shut = lying || drowsy
  const art = lying ? LYING : SITTING
  const left = LEFT
  const top = desk + 1 - art.length - lift - hop
  const nod = drowsy && since % 6 >= 3 ? 1 : 0
  const tail = glad ? TAILS[mood.age % 4 < 2 ? "up" : "curl"] : startled ? TAILS.up : TAILS[SWAY[Math.floor(tick / (state === "flow" ? 2 : 4)) % SWAY.length]]

  if (lying) {
    stamp(LYING, left, top)
    // Its back goes down a row with every breath.
    if (tick % 34 >= 18) {
      for (let x = 12; x < 17; x++) cells[(top + 2) * COLS + left + x] = null
      stamp([".oooo.", "offfffo"], left + 11, top + 3)
      put(left + 11, top + 3, "o")
    }
  } else {
    if (glad) {
      for (const [x, from] of SPARKS) {
        const up = mood.age - from
        if (up < 0 || up > 8) continue
        const y = 11 - up
        put(x, y, "g")
        if (up > 1 && up < 6) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) put(x + dx, y + dy, "g")
      }
    }
    if (startled) stamp(["rr", "rr", "rr", "..", "rr"], TAIL_LEFT + 4, top - 1)
    stamp(tail, TAIL_LEFT, top + 8)
    stamp(SITTING.slice(HEAD_ROWS), left, top + HEAD_ROWS)
    const [leftDown, rightDown] = ears
    const head = SITTING.slice(0, HEAD_ROWS).map((line, r) => {
      const down = EARS_DOWN[r] ?? line
      return (leftDown ? down : line).slice(0, 6) + (rightDown ? down : line).slice(6)
    })
    stamp(head, left, top + nod)
  }
  const crown = top + nod
  // An ear twitches.
  if (tick % 67 < 2 && state !== "rest" && !mood && !ears[1]) {
    for (const x of [9, 10, 11]) cells[crown * COLS + left + x] = null
    put(left + 9, crown + 1, "o")
    put(left + 10, crown + 1, "o")
  }

  // The face moves over the head as the cat looks around.
  const fx = shut || mood ? 0 : lookX
  const fy = shut || mood ? 0 : lookY
  const blink = !shut && !mood && state !== "flow" && tick % 53 < 2
  for (const [i, column] of [4, 8].entries()) {
    const x = left + column + fx
    const y = crown + 5 + fy
    if (shut || blink) {
      put(x, y + 1, "-")
      put(x + (i ? 1 : -1), y + 1, "-")
      continue
    }
    if (glad) {
      // Squeezed with joy.
      stamp([".j.", "j.j"], x - 1, y - 1)
      continue
    }
    // Surprised, it blinks once in disbelief.
    if (startled && (mood.age === 9 || mood.age === 10)) {
      stamp(["--"], i ? x : x - 1, y)
      continue
    }
    // Two solid cells, no pupils; a surprised cat's go up.
    for (const r of [0, 1]) {
      const at = y + r - (startled ? 1 : 0)
      put(x, at, i ? "4" : "2")
      eyes.push(at * COLS + x)
    }
  }
  put(left + 6 + fx, crown + 7 + Math.min(0, fy), "n")

  if (wear.includes("santa-hat")) stamp(HAT, left + 3, crown - 3)
  if (wear.includes("crown")) stamp(CROWN, left + 3, crown - 4)
  const phones = styleOf(wear)
  if (phones) {
    phones.band.forEach((line, y) => [...line].forEach((c, x) => {
      if (!cells[(crown - 4 + y) * COLS + left - 2 + x]) put(left - 2 + x, crown - 4 + y, c)
    }))
    stamp(phones.cup, left - 2, crown + 2)
    stamp(mirror(phones.cup), left + 11, crown + 2)
    if (phones.mic) stamp(phones.mic, left, crown + 7)
  }
  // Buds stay in the ears when those are held down.
  const [downL, downR] = ears.map(Number)
  if (wear.includes("airpods")) {
    stamp(AIRPOD, left + 1 - downL, crown + 2 + downL)
    stamp(mirror(AIRPOD), left + 9 + downR, crown + 2 + downR)
  }
  if (lying && !lift) {
    for (const late of [0, 22]) {
      const phase = (tick + late) % 44
      if (phase < 30) stamp(Z, left + 13 + (phase % 16 >= 8 ? 1 : 0) + (late ? 2 : 0), top - 2 - Math.floor(phase / 4))
    }
  }
  const tips = lying ? [] : [ears[0] ? (crown + 2) * COLS + left : crown * COLS + left + 1, ears[1] ? (crown + 2) * COLS + left + 12 : crown * COLS + left + 11]
  if (!lying) for (let r = 0; tips.length < 3; r++) if (tail[r].includes("o")) tips.push((top + 8 + r) * COLS + TAIL_LEFT + tail[r].indexOf("o"))
  if (shut || hop) return { cells, eyes, tips, crown }

  // The paws: on the desk, or over the keys while one types; the nearer one hits the key.
  const hit = press === null ? null : typeof press === "string" ? BOTTOM[press] : 1 + 2 * Math.round(press * (KEYS - 1))
  for (const [side, rest] of [[-1, LEFT + 4], [1, LEFT + 7]] as const) {
    const mine = hit !== null && (side < 0 ? hit < KEYS : hit >= KEYS)
    if (!mine) {
      if (typing) for (const dx of [0, 1]) {
        put(rest + dx, desk - 1, "o")
        put(rest + dx, desk - 2, "s")
      }
      continue
    }
    // The leg leaves its place under the body.
    for (let y = desk - 3; y < desk; y++) for (let x = 0; x < 3; x++) put(side < 0 ? rest - 1 + x : rest + x, y, "f")
    const reach = side < 0 ? hit : hit - 1
    // The edge first, then the fur over it: a long reach stays whole.
    const place = [0, 1, 2, 3].map((r) => Math.round(rest + ((reach - rest) * Math.min(3, r + 1)) / 3))
    place.forEach((x, r) => stamp(["oooo"], x - 1, desk - 3 + r))
    place.forEach((x, r) => {
      stamp([r === 3 ? "ss" : "ff"], x, desk - 3 + r)
      // Rows that part by more than a cell are joined.
      const from = r ? place[r - 1] : rest
      for (let c = Math.min(from, x); c <= Math.max(from, x); c++) if (r < 3) put(c, desk - 3 + r, "f")
    })
    if (press === "space") for (let x = 5; x <= 11; x++) put(x, desk + 3, "P")
    else put(hit, desk + (typeof press === "string" ? 3 : 1), "P")
  }
  return { cells, eyes, tips, crown }
}

/** Heat rises from the cat's upper edge and cools on its way; it flares up and dies down slowly. */
export class CatFire {
  private heat = new Float32Array(COLS * ROWS)
  private power = 0
  private ticked = -1
  burning = true

  /** Nothing is left of it. */
  get out() {
    return !this.burning && this.power === 0 && this.heat.every((h) => h < 0.1)
  }

  step(cells: Cells, tick: number, crown: number) {
    if (tick === this.ticked) return
    this.ticked = tick
    this.power = this.burning ? Math.min(1, this.power + 0.06) : Math.max(0, this.power - 0.08)
    const { heat } = this
    for (let y = 0; y < ROWS - 1; y++)
      for (let x = 0; x < COLS; x++) {
        const from = Math.min(COLS - 1, Math.max(0, x + (Math.random() < 0.4 ? (Math.random() < 0.5 ? -1 : 1) : 0)))
        heat[y * COLS + x] = Math.max(0, heat[(y + 1) * COLS + from] - 0.08 - Math.random() * 0.26)
      }
    // The outline burns where nothing is above it, not the keyboard.
    for (let at = COLS; at < heat.length - BOARD.length * COLS; at++) {
      const y = Math.floor(at / COLS)
      if (!cells[at]) continue
      heat[at] = cells[at] !== "o" || cells[at - COLS] || Math.random() < 0.12 ? 0 : this.power * (y <= crown + 1 ? 1 : at % COLS >= TAIL_LEFT ? 0.7 : 0.35) * (0.6 + Math.random() * 0.4)
    }
  }

  /** 0 to 3, or -1 where it does not burn. */
  level(at: number) {
    const h = this.heat[at]
    return h < 0.1 ? -1 : h > 0.62 ? 3 : h > 0.4 ? 2 : h > 0.22 ? 1 : 0
  }
}

/** Draws one frame, a cell being one pixel of the canvas. */
export function drawCat(ctx: CanvasRenderingContext2D, view: CatView) {
  const { cells, eyes, tips, crown } = cellsOf(view)
  const { fire, tick, state } = view
  const phones = styleOf(view.wear)
  const ink = { ...(view.light ? WHITE : BLACK), ...(view.light ? phones?.light ?? phones?.dark : phones?.dark) }
  ctx.clearRect(0, 0, COLS, ROWS)
  fire?.step(cells, tick, crown)
  const dot = (at: number, color: string) => {
    if (at < 0) return
    ctx.fillStyle = color
    ctx.fillRect(at % COLS, Math.floor(at / COLS), 1, 1)
  }
  for (let at = 0; at < cells.length; at++) {
    const c = cells[at]
    const level = fire?.level(at) ?? -1
    if (level >= 0 && (!c || c === "o")) dot(at, FIRE[level])
    else if (c) dot(at, c === "P" && (state === "flow" || state === "warm") ? FIRE[2] : ink[c])
  }
  if (state === "warm") {
    // Embers on the tips of the ears and the tail, smoke going up from them, the eyes glow.
    tips.forEach((tip, i) => {
      const hot = (tick >> 1) % 3 === i
      dot(tip, FIRE[hot ? 3 : 2])
      dot(tip + 1, FIRE[hot ? 2 : 1])
      const up = ((tick >> 1) + i * 3) % 8
      if (up < 6) dot(tip - (up + 1) * COLS + (up % 4 > 1 ? 1 : 0), up === 0 ? FIRE[1] : ink.c)
    })
    eyes.forEach((at, i) => dot(at, FIRE[i % 2 === ((tick >> 2) % 3 ? 0 : 1) ? 2 : 3]))
  }
  if (state === "flow") {
    // Eyes of fire: they flicker, and a tongue goes up from each.
    eyes.forEach((at, i) => {
      dot(at, i % 2 || (tick + at) % 3 ? FIRE[3] : FIRE[2])
      if (i % 2) return
      dot(at - COLS, FIRE[(tick + at) % 4 ? 2 : 1])
      if ((tick * 3 + at) % 5 < 2) dot(at - 2 * COLS, FIRE[1])
    })
  }
}
