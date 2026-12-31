/*
 * The cat, cell by cell: black in the dark theme, white in the light one. It sits at a
 * keyboard and has four states: rest (asleep), idle (awake), warm (about to burn:
 * glowing eyes, embers, smoke) and flow (its eyes are fire and it burns, or it freezes: `burning.ts`).
 * Flat colours, no smoothing; everything moves by whole cells, and a cell at a time where the eye can follow.
 */

import { turned } from "./april"
import { drawMidnight, type Midnight } from "./midnight"
import type { DrawnId, FireKind } from "../rules"
import { deskIn, deskInk, isDesk, type DeskId } from "./desks"
import { activeOf, CatFire, embersOf } from "./burning"
import { COATS, hangingMarks, lyingMarks, type Coat } from "./coats"
import { drawOffline, signOf, type OfflineView } from "./offline"
import { BESIDE, STANDS, stickDye } from "./props/stick-art"
import type { Hook, OwnFrames } from "./own"
import { EMOTIONS, type EmotionId, type Sketch } from "./emotions"
import { drawGift, type Gift } from "./gift-art"
import { PAPER } from "./parcel-art"
import type { ParcelView } from "./parcel"
import { COLS, DESK, LEFT, ROWS, TOP, type Cells } from "./grid"
import { BUCKET, CORN, FACE, HEADPHONES, isThing, MITTENS, NECK, OnNeck, split, THINGS, type Art, type Dye, type Phones, type Pose, type SignalId, type Styled, type Thing, type ThingId } from "./things"

export { CatFire, COLS, ROWS }

export type CatState = "rest" | "idle" | "warm" | "flow"
/** Where it looks: each is -1, 0 or 1, so there are nine ways. */
export type Look = readonly [x: number, y: number]
/** A key's place on the keyboard: 0 (left) to 1 (right), or one of the bottom row. */
export type KeyPlace = number | keyof typeof BOTTOM
/** Which ears are held down. */
export type Ears = readonly [left: boolean, right: boolean]

type Inks = Record<string, string>

/** o outline, y whiskers, f fur, s its shade. The last row stands on the keyboard. The front paws are apart, see PAW. */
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
  "osfffffffffso",
  "osfffffffffso",
  ".osfffffffso.",
  "..ooooooooooo",
]
/** A front paw: the same one at rest and on a key. */
const PAW = [".oo.", "offo", "osso"]
/** The same paw in a mitten: light on the black cat, dark on the white one. */
const MITTEN = [".xx.", "xuux", "xvvx"]
const HEAD_ROWS = NECK
/** The columns of the eyes, from the head's; their upper cell is five rows below its top. */
const EYES = [4, 8] as const
const aroundEye = (x: number, y: number) => [[0, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [0, 2]].map(([dx, dy]) => (y + dy) * COLS + x + dx)
const PAW_HOOKS = ["paw-left", "paw-right"] as const
/** The right ear's first column, from the head's. */
const EAR_RIGHT = 8
/** The top of the head with the ears held down. */
const EARS_DOWN = [".............", "..ooooooooo..", "oosfffffffsoo", "osfffffffffso", ".offfffffffo."]
/** The tail from the body's right edge, its last nine rows: how it sways. */
const TAILS = {
  still: [".......", "...oo..", "..offo.", "..offo.", "..offo.", ".offfo.", ".sffo..", "ssso...", ".oo...."],
  right: [".......", "....oo.", "...offo", "...offo", "..offo.", ".offfo.", ".sffo..", "ssso...", ".oo...."],
  left: [".......", "..oo...", ".offo..", ".offo..", "..offo.", ".offfo.", ".sffo..", "ssso...", ".oo...."],
  up: ["...oo..", "..offo.", "..offo.", "..offo.", "..offo.", ".offo..", ".sffo..", "ssso...", ".oo...."],
  curl: ["....oo.", "...offo", "..offo.", "..offo.", "..offo.", ".offfo.", ".sffo..", "ssso...", ".oo...."],
} as const
export type Tail = keyof typeof TAILS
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
export type Accessory = "airpod-left" | "airpod-right" | "mittens" | SignalId | ThingId | DeskId | Styled | DrawnId
/** How far a cup slides down with its ear, when a mouse button holds it. */
const CUP_DOWN = 1
/** The bud is greyer inside the ear, the stem goes down the outer side; the other is its mirror. */
const AIRPOD = ["ae", "a."]
const mirror = (art: Art) => art.map((line) => [...line].reverse().join(""))
const Z = ["zzz", ".z.", "zzz"]

/** Ticks of rest: when it starts to lie down, and when it lies. */
const SETTLE = 12
export const LIES = SETTLE + 15
/** Before it lies down it nods off sitting, twice. */
const NOD = [0, 0, 1, 1, 2, 2, 1, 0, 0, 1, 1, 1, 1]
/** Then its head goes down a row in so many ticks. */
const SINK = 3
const TAIL_LEFT = LEFT + 12
/** The keyboard: eight keys, and a row with the space bar under them. */
const BOARD = ["ooooooooooooooooo", "oKkKkKkKkKkKkKkKo", "okkkkkkkkkkkkkkko", "oKkKkKKKKKKKkKkKo", "ooooooooooooooooo"]
const KEYS = 8
const COLS_OF_BOARD = BOARD[0].length
/** Lifted so high, as things are when they are put on, nothing of another keyboard is seen yet. */
const DESK_UP = 12
/** The keys of the bottom row by their column; Cmd is where Alt is. */
const BOTTOM = { ctrl: 1, alt: 3, space: 8, altRight: 13, ctrlRight: 15 } as const

/* Only colours the site already has: the tokens of index.css and the Monaco themes. */
const BLACK: Inks = { o: "#000000", x: "#000000", y: "#666666", f: "#2e2e2e", s: "#1f1f1f", u: "#ededed", v: "#a1a1a1", n: "#8f8f8f", "2": "#f5d90a", "4": "#f5d90a", "-": "#8f8f8f", h: "#da2f35", w: "#ededed", z: "#8f8f8f", k: "#1a1a1a", K: "#454545", P: "#3291ff", c: "#454545", a: "#ffffff", e: "#a1a1a1", q: "#f5d90a", Q: "#ff990a", m: "#da2f35", l: "#3291ff", t: "#f75f8f", C: "#666666", g: "#a1a1a1", E: "#62c073", H: "#ff6166", i: "#ffffff", d: "#000000", G: "#666666", J: "#297c3b" }
const WHITE: Inks = { o: "#a1a1a1", x: "#a1a1a1", y: "#a1a1a1", f: "#ffffff", s: "#e5e5e5", u: "#454545", v: "#2e2e2e", n: "#f75f8f", "2": "#0070f3", "4": "#ff990a", "-": "#171717", h: "#da2f35", w: "#ffffff", z: "#8f8f8f", k: "#e5e5e5", K: "#ffffff", P: "#0070f3", c: "#c9c9c9", a: "#171717", e: "#666666", q: "#f5d90a", Q: "#ff990a", m: "#da2f35", l: "#0070f3", t: "#f75f8f", C: "#2e2e2e", g: "#c9c9c9", E: "#297c3b", H: "#ff6166", i: "#2e2e2e", d: "#171717", G: "#8f8f8f", J: "#62c073" }

/** What the cat does besides its states; t is in ticks since it began, and not a whole number. */
export type Act =
  | { kind: "pet"; t: number; touch: boolean }
  | { kind: "yawn"; t: number }
  /** Woken; `from` is for how many ticks it had been lying down. */
  | { kind: "startle"; t: number; from?: number }
  /** `from` as above: it may be taken asleep. Else `low` is how much lower than sitting its head was (`motion.ts`). */
  | { kind: "carry"; t: number; swing: number; from?: number; low?: number }
  /** `high`: not from the hand but from above the window, as the app starts; then t begins below zero. */
  | { kind: "land"; t: number; high?: boolean }

/** Where a cat that sits and looks ahead has whatever can be hung on it, and the cells that stay free around its eyes. */
export const cornerOf = (hook: Hook): readonly [x: number, y: number] =>
  ({ head: [LEFT, TOP], face: [LEFT, TOP + FACE], "ear-left": [LEFT, TOP], "ear-right": [LEFT + EAR_RIGHT, TOP], neck: [LEFT, TOP + NECK], "paw-left": [REST[0] - 1, DESK - 3], "paw-right": [REST[1] - 1, DESK - 3], side: [BESIDE, DESK] } as const)[hook]
/** So much lower its head is when it lies. */
export const LOWER_LYING = DESK + 1 - LYING.length - TOP
export const EYE_CELLS: readonly number[] = EYES.flatMap((x) => aroundEye(LEFT + x, TOP + 5))
/** The colours that letters of a picture have by themselves, on the black cat and on the white one. */
export const inkOf = (letter: string): [dark: string, light: string] => [BLACK[letter], WHITE[letter]]

type Frames = readonly (readonly [t: number, value: number])[]
/** The value at a time between those given, by whole cells. */
function at(frames: Frames, t: number): number {
  const next = frames.findIndex(([when]) => when > t)
  if (next === 0) return frames[0][1]
  if (next < 0) return frames.at(-1)![1]
  const [[t0, a], [t1, b]] = [frames[next - 1], frames[next]]
  return Math.round(a + ((b - a) * (t - t0)) / (t1 - t0))
}

/** A row takes the head so many ticks at the least: a little more than there are between two frames, or a row would be skipped. */
const ROW = 0.36
/** Woken it gets up this many times faster than it lay down, then leaps: how much lower than sitting its head is, below zero it is in the air. */
const GET_UP = 8
const LEAP: Frames = [[0, 1], [0.5, 0], [1.25, -2], [1.9, -3], [2.5, -3], [3.3, -1], [3.7, 0], [4.5, 2], [5.1, 1], [5.8, 0]]
/** How long that takes, in ticks. Who only began to doze has nothing to leap from. */
export const wakeTicks = (from: number) => Math.max(0, from - SETTLE) / GET_UP + (from >= LIES ? LEAP.at(-1)![0] : 0)
/** The leap by itself, without getting up, */
export const leapAct = (t: number): Act => ({ kind: "startle", from: LIES, t: (LIES - SETTLE) / GET_UP + t })
/** and how much lower than sitting its head is then. */
export const leapAt = (t: number) => at(LEAP, t)
/** After the fall, which takes a tick, it sits down deep and gets up. */
const SQUASH: Frames = [[1, 1], [1.75, 3], [2.2, 3], [3, 2], [3.8, 1], [4.8, 0]]
export const LAND = SQUASH.at(-1)![0]
/** From above the window it falls this long before that, */
export const HIGH = 2.5
/** from so many rows up. It comes into the picture falling already, and goes faster and faster until it sits. */
const ABOVE = 27
const fallen = (share: number) => ABOVE * (0.35 * share + 0.65 * share ** 2)
/** Taken from its sleep it first sits up as when it is woken: after so many ticks it hangs. */
export const hangsAfter = ({ from = 0, low = 0 }: Extract<Act, { kind: "carry" }>) => (from >= SETTLE ? (from - SETTLE) / GET_UP : Math.max(0, low) * ROW)

/** Below the head: held by the scruff, all four legs hang. */
const HANG = [
  "..osfffffso..",
  ".osfffffffso.",
  "osfffffffffso",
  "offofffffoffo",
  "offofffffoffo",
  "ossofffffosso",
  ".oosfffffsoo.",
  "..osfffffso..",
  "..offfofffo..",
  "..offo.offo..",
  "..offo.offo..",
  "..osso.osso..",
  "...oo...oo...",
]
/** Let go: the paws are thrown apart, the ground is near. */
const FALL = ["..osfffffso..", ".osfffffffso.", ".offfffffffo.", ".offfffffffo.", ".osfffffffso.", "..ooooooooo.."]
const HANG_TAIL = ["oo....", "ffoo..", "offfo.", ".ooffo", "...offo", "...offo", "...osso", "....oo."]
const HEART = [".t.t.", "ttttt", ".ttt.", "..t.."]
/** It flies up for so long. */
export const HEART_TICKS = 16
/** As it comes and goes. */
const SMALL_HEART = [".....", ".t.t.", ".ttt.", "..t.."]
/** Open, half open and a blink look where the cat looks, the others straight ahead. */
export type Eyes = "open" | "half" | "blink" | "shut" | "happy" | "squint" | "yawn"
/** The lower left cell of a paw's fur. */
export type Place = readonly [x: number, y: number]

/** At a film: how long ago it took a piece of popcorn, in ms, and what is on its way: how far the bucket has come out, and the glasses gone up. */
export interface Film {
  paused: boolean
  bite: number | null
  bucket?: number
  up?: number
}

export interface CatView {
  act?: Act | null
  state: CatState
  /** 100 ms ticks since the start. */
  tick: number
  /** Ticks since this state began. */
  since: number
  look: Look
  /** The key that is down. */
  press: KeyPlace | null
  /** Another one, down at the same time. */
  second?: KeyPlace | null
  /** When each of these two was pressed: by that they are known, for two letters may have one place, and one may be pressed again. */
  struck?: readonly number[]
  ears: Ears
  wear: readonly Accessory[]
  /** The pictures of the user's own things, and of those of the app that the user has changed (`own.ts`). */
  own?: OwnFrames
  light: boolean
  /** With a coat `light` is the theme. */
  coat?: Coat | null
  fire: CatFire | null
  /** How it burns. Red by itself. */
  kind?: FireKind
  /** Ticks since a heart flew out of it. */
  heart?: number | null
  /* On its way from one thing to another (`motion.ts`); without these everything is where it belongs. */
  paws?: readonly [left: Place, right: Place]
  eyes?: Eyes
  tail?: Tail
  /** How much lower than sitting its head is, below zero it is higher. */
  low?: number
  /** Of two keys one is up: the other keeps its paw. */
  kept?: Hit | null
  /** How far above its place a thing is, while it is put on or taken off. */
  lift?: Partial<Record<Accessory, number>>
  /** Ticks since it was hot: the last smoke is still rising. */
  cooled?: number
  film?: Film | null
  /** What was copied, and where the paws are with it. */
  parcel?: ParcelView | null
  hands?: readonly [Place, Place] | null
  /** Something new has come in a box. */
  gift?: Gift | null
  /** There is no network, and a sign over its head says so. */
  offline?: OfflineView | null
  /** The last seconds of the year, or the first of the next one. */
  midnight?: Midnight | null
  /** It hangs upside down today (`april.ts`): what is to be read must be turned. */
  flipped?: boolean
  /** The user has asked for a face; `t` in ticks. Such a view comes from `feeling`: the cat sits and does nothing else. */
  emotion?: { id: EmotionId; t: number } | null
}

/** Which way to look at a point that far from the face, in pixels. Where it looked before holds a little, or on a border between two ways the eyes would jitter. */
export function lookAt(dx: number, dy: number, was?: Look): Look {
  const far = Math.hypot(dx, dy)
  if (far < (was?.some(Boolean) ? 30 : 36)) return [0, 0]
  // Eight equal sectors.
  const way = (v: number, before?: number) => (Math.abs(v) / far > Math.sin(Math.PI / 8) + (before === undefined ? 0 : before ? -0.07 : 0.07) ? Math.sign(v) : 0)
  // From the middle there is no way to hold on to.
  const [x, y] = was?.some(Boolean) ? was : []
  return [way(dx, x), way(dy, y)]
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
  if (/^(Numpad\w+|Enter|Backspace|Bracket\w+|Backslash|Delete|Arrow\w+|\w+Right|Home|End|Page\w+|Minus|Equal|Quote|Semicolon|Slash|Period|Comma)$/.test(code)) return 1
  return code === "Space" ? "space" : null
}

/** Two paws side by side share an outline. */
export const PAW_COLS = 3
/** Where the paws stand, a cell higher than on a key. */
const REST = [LEFT + 4, LEFT + 7] as const
const RESTING: readonly [Place, Place] = [[REST[0], DESK - 1], [REST[1], DESK - 1]]

/** The bucket comes out of the keyboard so many cells, with the corn on top; then the paws hold it. */
export const BUCKET_UP = 8
const AT_BUCKET: readonly [Place, Place] = [[BUCKET.x - 1, DESK - 2], [BUCKET.x + 8, DESK - 2]]
/** On the forehead the glasses are this much higher. */
export const GLASSES_UP = 4
/** The paw goes for a piece, takes it to the mouth and comes back, so far to the left and up. */
const BITE: Frames = [[0, 0], [250, 2], [350, 2], [550, 3], [750, 3], [1000, 0]]
export const BITE_MS = BITE.at(-1)![0]
/** Not where the keyboard goes down or the paws are elsewhere. */
export const hasBucket = ({ wear, act, state, gift, hands }: CatView) => wear.includes("popcorn") && state !== "rest" && !gift && !hands && (!act || act.kind === "pet" || act.kind === "yawn")
/** Where the paws are when they have nothing to do. */
export function standing(view: CatView, bucket = hasBucket(view)): readonly [Place, Place] {
  if (view.hands) return view.hands
  if (!bucket) return RESTING
  const [left, [x, y]] = AT_BUCKET
  const hand = at(BITE, view.film?.bite ?? 0)
  return [left, [x - hand, y - hand]]
}

/** The column of the cat's keyboard that a key is in. */
const columnOf = (key: KeyPlace) => (typeof key === "string" ? BOTTOM[key] : 1 + 2 * Math.round(key * (KEYS - 1)))
/** By itself such a key is the left paw's. */
export const isLeft = (key: KeyPlace) => columnOf(key) < KEYS

/** A key by its column, and the paw that has it: 0 is the left one. */
export interface Hit {
  key: KeyPlace
  /** 0 for `press`, 1 for `second`. */
  n: number
  hit: number
  paw: 0 | 1
  at: Place
}
/** The paws where they belong with these keys down, else they `stand`; and the keys. What is `kept` is the only key and does not change its paw. */
export function pawPlaces(press: KeyPlace | null, second: KeyPlace | null = null, stand = RESTING, kept: Hit | null = null): { places: [Place, Place]; keys: Hit[] } {
  if (kept) {
    // The other one stands, but not where this one is.
    const { paw, at } = kept
    const [[left, y], [right, z]] = stand
    return { places: paw ? [[Math.min(left, at[0] - PAW_COLS), y], at] : [at, [Math.max(right, at[0] + PAW_COLS), z]], keys: [kept] }
  }
  // To hit a key the paw goes to it; of two paws the nearer one does.
  // Of two keys the left paw takes the left one, so on one half of the keyboard the other paw comes over, and they never cross.
  const keys = [press, second].flatMap((key, n) => (key === null ? [] : [{ key, n, hit: columnOf(key) }]))
  // If both have one place, the paw of that side stays on the first one.
  keys.sort((a, b) => a.hit - b.hit || Number(a.key) - Number(b.key) || (isLeft(a.key) ? b.n - a.n : a.n - b.n))
  // There are fewer keys than letters: of two neighbours on one key the second goes to the next.
  if (keys.length === 2 && keys[0].hit === keys[1].hit && typeof keys[0].key === "number" && typeof keys[1].key === "number") {
    if (keys[1].hit + 2 < COLS_OF_BOARD) keys[1].hit += 2
    else keys[0].hit -= 2
  }
  /** Right above the key; the space bar is hit from the upper row, like the letters. */
  const above = (key: KeyPlace) => (typeof key === "string" && key !== "space" ? DESK + 2 : DESK)
  const places: [Place, Place] = [...stand]
  if (keys.length === 2) {
    const [a, b] = keys
    if (b.hit - a.hit >= 4) {
      places[0] = [a.hit, above(a.key)]
      places[1] = [b.hit - 1, above(b.key)]
    } else {
      // Side by side, with one outline between them, and above both rows, or one would hide the other's key.
      const at = Math.min(a.hit - 1, COLS_OF_BOARD - 5)
      places[0] = [at, DESK]
      places[1] = [Math.max(at + 3, Math.min(b.hit, COLS_OF_BOARD - 2)), DESK]
    }
  } else if (keys.length === 1) {
    const [{ key, hit }] = keys
    // Near the middle it stays on its own side, or it would lie on the paw that stands.
    if (isLeft(key)) places[0] = [Math.min(hit, REST[0]), above(key)]
    else places[1] = [Math.max(hit - 1, REST[1]), above(key)]
  }
  return { places, keys: keys.map((it, i) => {
    const paw = keys.length > 1 ? (i as 0 | 1) : isLeft(it.key) ? 0 : 1
    return { ...it, paw, at: places[paw] }
  }) }
}

/** The left paw with its thumb up. */
const THUMB = [".xx...", ".xux..", ".xuxxx", "xuuuux", "xvuuux", "xvvvux", ".xxxx."]
/** The same in a mitten: the wool, and the cuff under it. */
const THUMB_MITTEN = [".xx...", ".xvx..", ".xvxxx", "xvvvvx", "xvvvvx", "xuuuux", ".xxxx."]
/** How red it is with anger. */
const FLUSH = 0.25
/** A colour on its way to another. */
const mix = (from: string, to: string, share: number) => {
  const part = (color: string, i: number) => parseInt(color.slice(1 + 2 * i, 3 + 2 * i), 16)
  return `#${[0, 1, 2].map((i) => Math.round(part(from, i) + (part(to, i) - part(from, i)) * share).toString(16).padStart(2, "0")).join("")}`
}

/** For how many ticks it has been lying down, or as if it had, when it gets up. */
export function depthOf({ act, state, since = 0 }: Partial<CatView>): number {
  if (act?.kind === "startle") return Math.max(0, (act.from ?? LIES) - act.t * GET_UP)
  if (act?.kind === "carry") return act.from && act.from >= SETTLE ? Math.max(0, act.from - act.t * GET_UP) : 0
  return state === "rest" && !act ? since : 0
}

/** How much lower than sitting its head belongs, below zero it is higher. */
export function lowOf(view: Pick<CatView, "act" | "state" | "since">): number {
  const { act } = view
  const depth = depthOf(view)
  if (depth >= LIES) return LOWER_LYING
  if (depth >= SETTLE) return Math.floor((depth - SETTLE) / SINK) + 1
  switch (act?.kind) {
    case "startle": {
      const from = act.from ?? LIES
      return from >= LIES ? at(LEAP, act.t - (from - SETTLE) / GET_UP) : 0
    }
    case "land":
      if (act.t >= 1) return at(SQUASH, act.t)
      return act.high ? 1 - ABOVE + Math.round(fallen((act.t + HIGH) / (1 + HIGH))) : act.t < 0.65 ? 0 : 1
    case "pet":
      // It reaches up for the next stroke; the ears fold under the hand.
      return act.touch ? 0 : -1
    case "yawn":
      return act.t >= 2 && act.t < 12 ? -1 : 0
  }
  // The ticks are not quite even, and it is not to fall between two of them.
  return NOD[Math.round(depth)]
}

/** When it blinks, in ticks of a round: not by the clock, and once twice in a row. */
const BLINK_ROUND = 223
const BLINKS = [0, 38, 95, 101, 162]

const isCold = (kind: FireKind = "red") => kind === "snow" || kind === "ice"

export function eyesOf(view: CatView): Eyes {
  const { act, state, tick } = view
  switch (act?.kind) {
    case "pet":
      return "happy"
    // Its eyes stay heavy after it, until it sleeps.
    case "yawn":
      return act.t < 2 ? "open" : act.t < 13 ? "yawn" : "half"
    case "land":
      return act.t >= 1 && act.t < 3.8 ? "squint" : "open"
    case "startle":
      return depthOf(view) > SETTLE ? "shut" : "open"
    case "carry":
      return depthOf(view) > SETTLE ? "shut" : "open"
  }
  if (state === "rest") return "shut"
  const blink = BLINKS.map((at) => (tick % BLINK_ROUND) - at).find((t) => t >= 0 && t < 3)
  return state === "flow" || blink === undefined ? "open" : blink === 1 ? "blink" : "half"
}

export function tailOf({ act, state, tick, kind }: CatView): Tail {
  switch (act?.kind) {
    case "pet":
      return act.t % 12 < 6 ? "up" : "curl"
    case "yawn":
      return "curl"
    case "land":
      return act.t < 3.8 ? "up" : "still"
    case "startle":
      return depthOf({ act }) > SETTLE ? "still" : "up"
    case "carry":
      if (depthOf({ act }) > SETTLE) return "still"
  }
  return state === "rest" ? "still" : SWAY[Math.floor(tick / (state === "flow" && !isCold(kind) ? 2 : 4)) % SWAY.length]
}

function cellsOf(view: CatView) {
  const { state, look: [lookX, lookY], press, second = null, wear, lift = {}, act } = view
  const felt = view.emotion ? EMOTIONS[view.emotion.id].at(view.emotion.t) : null
  const ears = felt ? (felt.ears ?? [false, false]) : view.ears
  const cells: Cells = Array(COLS * ROWS).fill(null)
  /** Where a coat has another colour than the letter says. The letter stays: by it fire and snow know the fur. */
  const tints: Cells = Array(COLS * ROWS).fill(null)
  const coat = view.coat ? COATS[view.coat] : null
  const marked: Inks = coat ? { ...coat.marks, p: coat.paw[0], q: coat.paw[1] } : {}
  const eyes: number[] = []
  const put = (x: number, y: number, c: string, tint: string | null = null) => {
    if (c === "." || x < 0 || x >= COLS || y < 0 || y >= ROWS) return
    cells[y * COLS + x] = c
    tints[y * COLS + x] = tint
  }
  /** A cell of a dyed picture is a colour already, the others are letters. */
  const dyed = (c: string, dye?: Dye) => dye?.[c]?.[view.light ? 1 : 0] ?? c
  const stamp = (art: Art, x: number, y: number, dye?: Dye) => art.forEach((line, r) => [...line].forEach((c, i) => put(x + i, y + r, dyed(c, dye))))
  /** A part of the cat itself: `marks` are its coat's, `own` the colours of a part that is not like the rest. */
  const fur = (art: Art, x: number, y: number, marks: Art = [], own?: readonly [f: string, s: string]) => art.forEach((line, r) => [...line].forEach((c, i) => {
    const isFur = c === "f" || c === "s"
    put(x + i, y + r, c, coat && isFur ? (marked[marks[r]?.[i]] ?? own?.[c === "f" ? 0 : 1] ?? null) : null)
  }))
  const brush = (row: number) => (coat?.tail[row] ?? ".").repeat(7)
  /** The tail that stands beside the cat. */
  const wag = (art: Art, x: number, y: number) => fur(art, x, y, art.map((_, r) => brush(r)), coat?.brush)
  const desk = DESK
  // The keyboard goes down as the cat is lifted, and meets it when it falls.
  const hung = act?.kind === "carry" ? act.t - hangsAfter(act) : -1
  const hangs = hung >= 0
  const sunk = hangs ? at([[0, 1], [1.2, BOARD.length]], hung) : act?.kind === "land" && !act.high ? at([[0, 4], [0.9, 0]], act.t) : 0
  /** Another keyboard is laid over the usual one from the left, and taken away again. */
  const theirOwn = (what: Accessory) => view.own?.[what as DrawnId]
  const other = wear.find((what) => isDesk(what) || theirOwn(what)?.desk)
  const laid = other ? COLS_OF_BOARD * (1 - Math.min(1, (lift[other] ?? 0) / DESK_UP)) : 0
  const plate = (x: number, c: string) => (other && x < laid ? (isDesk(other) ? deskInk(deskIn(other), c, x, view.light) : (theirOwn(other)!.dye[c]?.[view.light ? 1 : 0] ?? null)) : null)

  // It nods off sitting, then lies down.
  const depth = depthOf(view)
  const lying = depth >= LIES
  const art = lying ? LYING : SITTING
  const left = LEFT + (felt?.shake ?? 0)
  let top = desk + 1 - art.length
  let nod = 0
  const tail = TAILS[felt?.tail ?? view.tail ?? tailOf(view)]
  const folded = coat ? lyingMarks(coat) : []

  const worn = wear.filter((what) => !theirOwn(what)).map((what) => ({ ...split(what), up: lift[what] ?? 0 }))
  const mitten = worn.find(({ id }) => id === "mittens")
  const wool = mitten?.style && MITTENS.variants[mitten.style]?.dye
  /** What the user's own things have behind the cat: cells and colours. */
  const behind: [at: number, color: string][] = []
  let hang: (hook: Hook, x: number, y: number, floor?: number) => void = () => {}
  /** Which paw has its mitten: they are put on one after the other. */
  const mittens = [0, 1].map((i) => mitten !== undefined && mitten.up <= (i ? 0 : 6))
  /** A front paw, 0 is the left one: `x` and `y` of the lower left cell of its fur. Above the keyboard it has an outline below, too: standing on it, the edge is one. */
  const paw = (i: number, x: number, y: number) => {
    if (y + 1 < desk + sunk) stamp([mittens[i] ? ".xx." : ".oo."], x - 1, y + 1, mittens[i] ? wool : undefined)
    if (mittens[i]) stamp(MITTEN, x - 1, y - 2, wool)
    else fur(PAW, x - 1, y - 2, [], coat?.paw)
    hang(PAW_HOOKS[i], x - 1, y - 2)
  }
  const headAt = (x: number, y: number, down: Ears = ears) => fur(SITTING.slice(0, HEAD_ROWS).map((line, r) => {
    const low = EARS_DOWN[r] ?? line
    return (down[0] ? low : line).slice(0, 6) + (down[1] ? low : line).slice(6)
  }), x, y, coat?.head)
  /** Sits with the head that much lower, or a little higher. */
  const sit = (low: number) => {
    nod = low
    wag(tail, TAIL_LEFT, top + 8)
    fur(SITTING.slice(HEAD_ROWS), left, top + HEAD_ROWS, coat?.body)
    for (let y = top; y < top + HEAD_ROWS + low; y++) for (let x = 0; x < TAIL_LEFT; x++) cells[y * COLS + x] = null
    if (low < 0) stamp([".osfffffffso."], left, top + HEAD_ROWS - 1)
    headAt(left, top + low)
  }
  /** Draws the front paws, when everything else is there: nothing it wears lies over them. */
  let front = () => {}
  /** Hangs with the legs that many cells shorter than they are. */
  const dangle = (short: number, swing: number) => {
    // Held by the scruff: only the tail swings, the lower the further.
    const lag = (r: number) => Math.round((Math.max(-2, Math.min(2, swing / 2)) * Math.max(0, r - 2)) / 5)
    // Its tip is the lowest.
    HANG_TAIL.forEach((line, r) => fur([line], left + 10 + lag(r), top + 13 - short + r, [brush(HANG_TAIL.length - 1 - r)], coat?.brush))
    const kept = (_: string, r: number) => r < 11 - short || r > 10
    fur(HANG.filter(kept), left, top + HEAD_ROWS, coat ? hangingMarks(coat).filter(kept) : [])
    front = () => {
      for (const [i, x] of [0, 9].entries()) {
        fur(HANG.slice(3, 6).map((line) => line.slice(x, x + 4)), left + x, top + HEAD_ROWS + 3, ["....", ".pp.", ".qq."])
        if (mittens[i]) stamp(["uu", "vv"], left + x + 1, top + HEAD_ROWS + 4, wool)
        hang(PAW_HOOKS[i], left + x, top + HEAD_ROWS + 3)
      }
    }
    headAt(left, top)
  }
  const falling = act?.kind === "land" && act.t < 1
  /** In the air: how much higher than it sits. */
  let air = 0
  const low = view.low ?? lowOf(view)
  if (act?.kind === "carry" && hangs) {
    top += low
    dangle(at([[0, 3], [1.2, 0]], hung), act.swing)
  } else if (falling && !act.high && act.t < 0.35) {
    // It draws its legs up.
    top += low
    dangle(at([[0, 1], [0.35, 3]], act.t), 0)
  } else if (falling) {
    top += low
    wag(TAILS.up, TAIL_LEFT - 1, top + 3)
    fur(FALL, left, top + HEAD_ROWS, coat?.body)
    headAt(left, top)
    front = () => {
      for (const x of [1, 8]) {
        if (top + 16 < desk + sunk) stamp([".oo."], left + x, top + 16)
        fur(PAW, left + x, top + 13, [], coat?.paw)
      }
      paw(0, left - 1, top + 11)
      paw(1, left + 12, top + 11)
    }
  } else if (lying) {
    fur(LYING, left, top, folded)
  } else if (depth >= SETTLE + 9) {
    // Its legs are folded, now it lets its side down, and the tail sinks behind it.
    nod = low
    const floor = desk + 1 - LYING.length
    const side = at([[SETTLE + 9, 5], [LIES, 0]], depth)
    const down = at([[SETTLE + 9, 8], [LIES, 13]], depth)
    wag(TAILS.still.slice(0, Math.max(0, desk - top - down)), TAIL_LEFT, top + down)
    fur(LYING.map((line) => line.slice(8)), left + 8 - side, floor, folded.map((line) => line.slice(8)))
    fur(LYING.slice(8).map((line) => line.slice(0, 11)), left, floor + 8, folded.slice(8))
    for (let y = top + nod + HEAD_ROWS; y < floor + 9; y++) stamp([".osfffffffso"], left, y)
    headAt(left, top + nod)
  } else if (depth >= SETTLE) {
    sit(low)
  } else if (felt) {
    air = felt.air ?? 0
    top -= air
    sit(felt.low ?? 0)
  } else {
    // Only a cat that reaches up or yawns gets longer, any other one is in the air.
    if (low < (act?.kind === "pet" || act?.kind === "yawn" ? -1 : 0)) air = -low
    top -= air
    sit(low + air)
  }
  const crown = top + nod

  // The face moves over the head as the cat looks around.
  const mood = view.eyes ?? eyesOf(view)
  const looks = mood === "open" || mood === "half" || mood === "blink"
  const [fx, fy] = looks ? [lookX, lookY] : [0, 0]
  /** The cells of the open eyes and those beside, above and under them, not the corners. A blink changes nothing here, or what it wears would flicker. */
  const nearEyes = new Set<number>()
  // The glasses of the cinema would hide the face.
  const raised = felt ? GLASSES_UP : (view.film?.up ?? 0)
  const shaded = !raised && worn.some(({ id, up }) => id === "popcorn" && !up)
  for (const [i, column] of EYES.entries()) {
    const x = left + column + fx
    const y = crown + 5 + fy
    for (const at of aroundEye(x, y)) nearEyes.add(at)
    // Not a lid looks out from behind the glasses.
    if (shaded || felt) continue
    if (mood === "happy") {
      const middle = x + (i ? 1 : -1)
      put(middle, y, "-")
      put(middle - 1, y + 1, "-")
      put(middle + 1, y + 1, "-")
      continue
    }
    if (mood === "yawn") {
      put(x, y, "-")
      put(x + (i ? 1 : -1), y, "-")
      continue
    }
    if (mood === "shut" || mood === "blink" || mood === "squint") {
      put(x, y + 1, "-")
      put(x + (i ? 1 : -1), y + 1, "-")
      continue
    }
    // Two solid cells, no pupils; under a heavy lid there is one.
    for (const r of mood === "half" ? [1] : [0, 1]) {
      put(x, y + r, i ? "4" : "2")
      eyes.push((y + r) * COLS + x)
    }
  }
  /** A part of the face: it goes with the head. On a coat the pen is that of its shut eyes. */
  const pen = coat ? coat.lid : view.light ? WHITE["-"] : "#c9c9c9"
  const sketch = ({ art, x, y, dye }: Sketch, dx = 0, dy = 0) => art.forEach((line, r) => [...line].forEach((c, i) => {
    put(x + i + dx, y + r + dy, c === "-" ? pen : (dye?.[c]?.[view.light || coat ? 1 : 0] ?? c))
  }))
  const [aside, down] = [left - LEFT, crown - TOP]
  const things = worn.flatMap(({ id, style, up }) => {
    if (!isThing(id)) return []
    const thing: Thing = THINGS[id]
    return [{ thing, up: up + (id === "popcorn" ? raised : 0), dye: style && thing.variants[style]?.dye }]
  })
  /** One of the app's that was changed keeps what is special about it. */
  const theirs = wear.flatMap((id) => {
    const own = theirOwn(id)
    return own ? [{ ...own, up: lift[id] ?? 0, trait: isThing(id) ? (THINGS[id] as Thing) : null }] : []
  })
  const onTheNeck = wear.some((id) => theirOwn(id)?.pieces.some(({ on, behind }) => on === "neck" && !behind))
  /** With something on the neck the whole face moves up a row: there is no room for a mouth under it. */
  const tight = felt && (things.some(({ thing }) => thing instanceof OnNeck) || onTheNeck) ? 1 : 0
  for (const part of felt?.eyes ?? []) {
    sketch(part, aside, down - tight)
    part.art.forEach((line, r) => [...line].forEach((c, i) => {
      const at = (part.y + r + down - tight) * COLS + part.x + i + aside
      if (c !== ".") nearEyes.add(at)
      if (c === "2" || c === "4") eyes.push(at)
    }))
  }
  const yawns = act?.kind === "yawn" && act.t >= 2 && act.t < 13
  if (!things.some(({ thing, up }) => thing.hidesNose && !up)) put(left + 6 + fx, crown + 7 + Math.min(0, fy) - (yawns ? 1 : 0) - tight, felt?.nose ?? things.find(({ thing, up }) => thing.nose && !up)?.thing.nose ?? theirs.find(({ trait, up }) => trait?.nose && !up)?.trait?.nose ?? "n")
  if (act?.kind === "pet" && act.t > 6) for (const x of [3, 9]) put(left + x, crown + 7, "t")

  // Whatever it wears goes on through here: nothing but the scarf touches the eyes.
  const dress = (art: Art, x: number, y: number, dye?: Dye) => art.forEach((line, r) => [...line].forEach((c, i) => {
    if (!nearEyes.has((y + r) * COLS + x + i)) put(x + i, y + r, dyed(c, dye))
  }))
  /** Up to the eyes and their lids, which lie over it. */
  const wrap = (art: Art, x: number, y: number, dye?: Dye) => art.forEach((line, r) => [...line].forEach((c, i) => {
    if (!["2", "4", "-"].includes(cells[(y + r) * COLS + x + i] ?? "")) put(x + i, y + r, dyed(c, dye))
  }))
  /** Over the eyes, too. What of them is not seen does not burn. */
  const cover = (art: Art, x: number, y: number, dye?: Dye) => {
    stamp(art, x, y, dye)
    const seen = eyes.filter((at) => {
      const c = art[Math.floor(at / COLS) - y]?.[(at % COLS) - x]
      return !c || c === "."
    })
    eyes.splice(0, eyes.length, ...seen)
  }
  const pose: Pose = { left, top: crown, desk, lies: depth >= SETTLE + 9 }
  /** Hangs the pieces of the user's own things on this, with its corner there: nothing below the row `floor`. */
  hang = (hook, x, y, floor = ROWS) => {
    for (const { pieces, dye, up, trait } of theirs) for (const { on, art, lying: folded, behind: isBehind, ...piece } of pieces) {
      if (on !== hook) continue
      // What is drawn for a chin on the keyboard may lie on its edge, as the app's own things do.
      const seen = pose.lies && folded ? folded.slice(0, Math.max(0, floor + 1 - y - piece.y)) : art.slice(0, Math.max(0, floor - y - piece.y))
      if (!isBehind) (on === "face" || trait?.coversEyes ? cover : dress)(seen, x + piece.x, y + piece.y - up, dye)
      else seen.forEach((line, r) => [...line].forEach((c, i) => {
        const [col, row] = [x + piece.x + i, y + piece.y - up + r]
        if (c !== "." && col >= 0 && col < COLS && row >= 0 && row < ROWS) behind.push([row * COLS + col, dyed(c, dye)])
      }))
    }
  }
  const [onNeck, onHead] = [true, false].map((neck) => things.filter(({ thing }) => thing instanceof OnNeck === neck))
  const putOn = ({ thing, up, dye }: (typeof things)[number]) => thing.draw((art, x, y, own = dye) => (thing.coversEyes ? stamp : thing.hidesNose ? wrap : dress)(art, x, y, own || undefined), pose, up)
  onNeck.forEach(putOn)
  hang("neck", left, crown + NECK, desk)
  // The chin comes down over what is on the neck.
  if (yawns) {
    const wide = act.t >= 4 && act.t < 11
    const mouth = wide ? ["hhh", "hhh", "ttt"] : ["hhh"]
    // On something red a red mouth needs a chin around it.
    if (onNeck.length || onTheNeck) stamp([...mouth.map(() => "fffff"), ".ooo."], left + 4, crown + 7)
    stamp(mouth, left + 5, crown + 7)
  }
  if (felt) {
    if (tight) {
      const tall = Math.max(...felt.mouth.map(({ art, y }) => y + art.length)) - TOP - HEAD_ROWS - tight
      fur([...Array(Math.max(1, tall)).fill("fffffff"), ".ooooo."], left + 3, crown + HEAD_ROWS)
    }
    for (const part of felt.mouth) sketch(part, aside, down - tight)
    if (felt.cloud) sketch(felt.cloud.art, 0, down)
  }
  // Thrown up, but not out of the picture.
  for (const hat of onHead) if (felt?.cloud) hat.up += Math.min(felt.cloud.throws, Math.max(0, crown + hat.thing.fit(pose).y - hat.up))
  if (felt?.cloud) for (const hat of theirs) {
    const highest = Math.min(...hat.pieces.map(({ on, y }) => (on === "head" ? y : ROWS)))
    if (highest < 0) hat.up += Math.min(felt.cloud.throws, Math.max(0, crown + highest - hat.up))
  }
  hang("face", left, crown + FACE - tight, desk)
  onHead.forEach(putOn)
  hang("head", left, crown, desk)
  const headphones = worn.find(({ id }) => id === "headphones")
  const phones: Phones | undefined = headphones && HEADPHONES[headphones.style as keyof typeof HEADPHONES]
  if (headphones && phones) {
    const crown = top + nod - headphones.up + (phones.low ? 1 : 0)
    phones.band.forEach((line, y) => [...line].forEach((c, x) => {
      if (!cells[(crown - 4 + y) * COLS + left - 2 + x]) dress([c], left - 2 + x, crown - 4 + y, phones.dye)
    }))
    // A cup goes down with its ear, and its side of the band gets longer; an ear folded by a hand slips out of it.
    const rod = phones.band.at(-1)!.slice(0, 4)
    for (const [side, folded] of ears.entries()) {
      const down = folded && act?.kind !== "pet"
      const flip = (art: Art) => (side ? mirror(art) : art)
      const x = side ? left + 11 : left - 2
      const y = crown + 2
      if (down) dress(flip(Array(CUP_DOWN).fill(rod)), x, y, phones.dye)
      dress(flip(phones.cup), x, y + (down ? CUP_DOWN : 0), phones.dye)
      // Not on the keyboard, when the head is down on it.
      const mouth = y + 5 + (down ? CUP_DOWN : 0)
      if (phones.mic && !side) dress(phones.mic.slice(0, Math.max(0, desk - mouth)), left, mouth, phones.dye)
    }
  }
  // Buds stay in the ears when those are held down.
  const [downL, downR] = ears.map(Number)
  // They come from the sides.
  const away = (bud: Accessory) => Math.ceil((lift[bud] ?? 0) / 3)
  if (wear.includes("airpod-left")) dress(AIRPOD, left + 2 - downL - away("airpod-left"), crown + 2 + downL)
  if (wear.includes("airpod-right")) dress(mirror(AIRPOD), left + 9 + downR + away("airpod-right"), crown + 2 + downR)
  hang("ear-left", left - downL, crown + downL, desk)
  hang("ear-right", left + EAR_RIGHT + downR, crown + downR, desk)
  if (lying && state === "rest" && !act) {
    // The first one goes up as it has lain down, the other follows.
    const lain = Math.round(view.since - LIES)
    for (const late of [0, 22]) {
      if (lain < late) continue
      const phase = (lain - late) % 44
      if (phase < 30) stamp(Z, left + 13 + (phase % 16 >= 8 ? 1 : 0) + (late ? 2 : 0), top - 2 - Math.floor(phase / 4))
    }
  }
  const tips = lying ? [] : [ears[0] ? (crown + 2) * COLS + left : crown * COLS + left + 1, ears[1] ? (crown + 2) * COLS + left + 12 : crown * COLS + left + 11]
  // The tail is elsewhere then: only the ears glow.
  if (!lying && !act) for (let r = 0; tips.length < 3; r++) if (tail[r].includes("o")) tips.push((top + 8 + r) * COLS + TAIL_LEFT + tail[r].indexOf("o"))
  // The bucket stands before it and goes down into the keyboard, or with it.
  const bucket = view.film?.bucket ?? (hasBucket(view) ? BUCKET_UP : 0)
  if (bucket) {
    // What is still in the keyboard is not seen; the corn is two rows of it.
    const row = desk + 1 - bucket + sunk
    stamp(CORN.art.slice(0, bucket), BUCKET.x, row, CORN.dye)
    stamp(BUCKET.art.slice(0, Math.max(0, bucket - 2)), BUCKET.x, row + 2, BUCKET.dye)
  }
  for (const { art, x, y, front, dye = PAPER, beside } of view.parcel?.pieces ?? []) if (front) stamp(beside ? art : art.slice(0, Math.max(0, desk + 1 - y)), x, y, dye)
  if (wear.includes("usb")) stamp(STANDS, BESIDE, ROWS - STANDS.length - (lift.usb ?? 0), stickDye(true))
  hang("side", BESIDE, desk)
  if (felt?.holds) sketch(felt.holds)

  // From the back to the front: the fire (`frameOf`), the cat, what it wears and holds, the keyboard, the front paws.
  // The keyboard goes with the theme, not with the coat.
  BOARD.forEach((line, r) => [...line].forEach((c, i) => put(i, desk + sunk + r, c, plate(i, c) ?? (coat && c === "o" ? (view.light ? WHITE : BLACK).o : null))))
  const sits = !(depth >= SETTLE + 9 || falling || hangs)
  const types = sits && !felt && act?.kind !== "pet" && air <= 0
  const { places, keys } = pawPlaces(press, second, standing(view), view.kept)
  if (types) {
    // While it burns, a key that is down has the colour of the fire, whatever the keyboard.
    const hot = view.state === "flow" || view.state === "warm"
    const down = (x: number) => (hot ? activeOf(view.kind ?? "red", plate(x, "K") ?? (view.light ? WHITE : BLACK).K) : plate(x, "P"))
    if (view.parcel?.flash) for (let x = 1; x < COLS_OF_BOARD; x += 2) put(x, desk + 1, "P", down(x))
    for (const { key, hit } of keys) {
      if (key === "space") for (let x = 5; x <= 11; x++) put(x, desk + 3, "P", down(8))
      else put(hit, desk + (typeof key === "string" ? 3 : 1), "P", down(hit))
    }
  }
  // The paws are sprites of their own. Lying it has none before it.
  front()
  if (!sits) return { cells, tints, eyes, tips, crown, top, behind }
  if (felt) {
    const places = felt.paws ?? standing(view)
    for (const i of [1, 0]) if (i || !felt.thumb) paw(i, places[i][0], places[i][1] - air)
    if (felt.thumb) {
      const { x, y } = felt.thumb
      const bare: Dye = coat ? { x: [coat.o, coat.o], u: [coat.paw[0], coat.paw[0]], v: [coat.paw[1], coat.paw[1]] } : { u: ["#ffffff", "#454545"], v: ["#c9c9c9", "#2e2e2e"] }
      stamp(mittens[0] ? THUMB_MITTEN : THUMB, x, y, mittens[0] ? wool : bare)
    }
    for (const part of felt.over ?? []) sketch(part, 0, part.face ? -tight : 0)
    return { cells, tints, eyes, tips, crown, top, behind }
  }
  if (!types) {
    // Kneading, one presses after the other.
    for (const [i, [x, y]] of (view.paws ?? standing(view)).entries()) paw(i, x, y - air + (act?.kind === "pet" && act.t % 14 < 7 === (i === 0) ? 1 : 0))
    return { cells, tints, eyes, tips, crown, top, behind }
  }
  // One that stands comes first: one that has left its place lies over it.
  const order = places[0][1] < desk ? [0, 1] : [1, 0]
  for (const i of order) paw(i, ...(view.paws ?? places)[i])
  const bite = view.film?.bite ?? null
  if (bite !== null && hasBucket(view)) {
    const [x, y] = (view.paws ?? places)[1]
    if (bite >= 300 && bite < 700) stamp(CORN.piece, x - 1, y - 3, CORN.dye)
    if (bite >= 550 && bite < 800) put(left + 6, crown + 8, "h")
  }
  return { cells, tints, eyes, tips, crown, top, behind }
}

/** The colour of every cell in one frame. */
export function frameOf(view: CatView): Cells {
  const { cells, tints, eyes, tips, crown, top, behind } = cellsOf(view)
  const { fire, tick, state, light, kind = "red", heart = null } = view
  // Behind the cat is only what the cat leaves free.
  for (const { art, x, y, front } of view.parcel?.pieces ?? []) if (!front) art.forEach((line, r) => [...line].forEach((c, i) => {
    const at = (y + r) * COLS + x + i
    if (c !== "." && x + i >= 0 && x + i < COLS && y + r <= DESK) cells[at] ??= PAPER[c][light ? 1 : 0]
  }))
  for (const [at, color] of behind) cells[at] ??= color
  const theme = light ? WHITE : BLACK
  const coat = view.coat ? COATS[view.coat] : null
  const ink: Inks = coat ? { ...theme, o: coat.o, f: coat.f, s: coat.s, n: coat.n, y: "#a1a1a1", "-": coat.lid, "2": coat.eye, "4": coat.eye } : theme
  const FIRE = embersOf(kind, light)
  let frame: Cells = cells.map((c, at) => c && (tints[at] ?? ink[c] ?? c))
  if (view.emotion && EMOTIONS[view.emotion.id].at(view.emotion.t).flushed) {
    frame = frame.map((color, at) => (color && "fs".includes(cells[at]!) && at < (crown + HEAD_ROWS) * COLS && at % COLS < TAIL_LEFT + 2 ? mix(color, "#ff4040", FLUSH) : color))
  }
  const dot = (at: number, color: string) => {
    if (at >= 0) frame[at] = color
  }
  /** Embers and smoke are behind the cat, as all of the fire is; a tongue from an `eye` goes over its fur. */
  const spark = (at: number, color: string, eye = false) => {
    if (at >= 0 && (!cells[at] || cells[at] === "y" || (eye && "fs".includes(cells[at])))) dot(at, color)
  }
  const cooled = state === "warm" ? 0 : (view.cooled ?? Infinity)
  if (FIRE && cooled < 12) {
    // Embers on the tips of the ears and the tail, smoke going up from them, the eyes glow.
    tips.forEach((tip, i) => {
      const hot = (tick >> 1) % 3 === i
      if (state === "warm") {
        spark(tip - COLS, FIRE[hot ? 3 : 2])
        spark(tip + 1 - COLS, FIRE[hot ? 2 : 1])
      }
      const up = ((tick >> 1) + i * 3) % 8
      // Only what an ember has let go: none goes up before it glows, and the last goes on after it.
      if (up < 6 && up * 2 >= cooled && (state !== "warm" || up * 2 <= view.since)) spark(tip - (up + 1) * COLS + (up % 4 > 1 ? 1 : 0), up === 0 ? FIRE[1] : ink.c)
    })
  }
  // An eye may be behind the scarf.
  const seen = (at: number) => cells[at] === "2" || cells[at] === "4"
  if (FIRE && state === "warm") {
    eyes.forEach((at, i) => seen(at) && dot(at, FIRE[i % 2 === ((tick >> 2) % 3 ? 0 : 1) ? 2 : 3]))
  }
  if (FIRE && state === "flow") {
    // Eyes of fire: they flicker, and a tongue goes up from each.
    eyes.forEach((at, i) => {
      if (!seen(at)) return
      dot(at, i % 2 || (tick + at) % 3 ? FIRE[3] : FIRE[2])
      if (i % 2) return
      spark(at - COLS, FIRE[(tick + at) % 4 ? 2 : 1], true)
      if ((tick * 3 + at) % 5 < 2) spark(at - 2 * COLS, FIRE[1], true)
    })
  }
  if (fire) frame = fire.over({ raw: cells.map((c) => (c && c.length > 1 ? "x" : c)), colors: frame, crown, tick }, kind, light)
  const sign = view.offline ?? signOf(view.wear, view.lift ?? {})
  if (sign) drawOffline(frame, cells, crown, sign, light)
  if (heart !== null && heart < HEART_TICKS) {
    const [x, y] = [LEFT + 9 + (heart % 8 >= 4 ? 1 : 0), top - 5 - Math.floor(heart / 3)]
    const art = heart < 1.5 || heart >= HEART_TICKS - 1.5 ? SMALL_HEART : HEART
    // It flies in front of everything, flames and snow too.
    art.forEach((line, r) => [...line].forEach((c, i) => c !== "." && x + i < COLS && dot((y + r) * COLS + x + i, ink[c])))
  }
  if (view.gift) drawGift(frame, cells, crown, view.gift, light)
  if (view.midnight) drawMidnight(frame, view.midnight, light)
  return frame
}

function paint(ctx: CanvasRenderingContext2D, frame: Cells) {
  ctx.clearRect(0, 0, COLS, ROWS)
  frame.forEach((color, at) => {
    if (!color) return
    ctx.fillStyle = color
    ctx.fillRect(at % COLS, Math.floor(at / COLS), 1, 1)
  })
}

/** Draws one frame, a cell being one pixel of the canvas. */
export function drawCat(ctx: CanvasRenderingContext2D, view: CatView) {
  paint(ctx, frameOf(view))
}

/** Each colour as four bytes, red first, in one number: all of them are opaque, `#rrggbb`. */
const BYTES = new Map<string, number>()
function bytesOf(color: string): number {
  let bytes = BYTES.get(color)
  if (bytes === undefined) {
    const rgb = parseInt(color.slice(1), 16)
    // Turned round: the lowest byte lies first.
    bytes = ((0xff << 24) | ((rgb & 0xff) << 16) | (rgb & 0xff00) | (rgb >> 16)) >>> 0
    BYTES.set(color, bytes)
  }
  return bytes
}

/**
 * Draws frame after frame, but not the same one twice: any painting wakes WebKit's whole pipeline.
 * The canvas is the cat's alone, a pixel a cell: the frame goes there as one picture, which costs less than hundreds of cells.
 */
export function createPainter(ctx: CanvasRenderingContext2D) {
  const picture = ctx.createImageData(COLS, ROWS)
  const pixels = new Uint32Array(picture.data.buffer)
  let last: Cells = []
  return (view: CatView) => {
    const upright = frameOf(view)
    const frame = view.flipped ? turned(upright) : upright
    if (last.length && frame.every((color, at) => color === last[at])) return
    last = frame
    for (let at = 0; at < pixels.length; at++) {
      const color = frame[at]
      pixels[at] = color ? bytesOf(color) : 0
    }
    ctx.putImageData(picture, 0, 0)
  }
}
