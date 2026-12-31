import type { PrizeId, Rarity } from "../rules"
import { deskIn, deskInk, isDesk, type DeskKind } from "./desks"
import { COLS, DESK, LEFT, ROWS, TOP, type Cells } from "./grid"
import { BLUE, isThing, MITTENS, PINK, split, THINGS, YELLOW, type Art, type Dye, type Ink } from "./things"

/*
 * Something new comes to the cat: a box falls on its head, shakes and bursts, what was in it hangs
 * in the air, and the cat leaps into it. Here is what flies around the cat; what the cat does is in `gift.ts`.
 */

/** What comes, and how long ago that began, in ms. */
export interface Gift {
  id: PrizeId
  rarity: Rarity
  t: number
}

/** When the box falls, lands on the head, shakes and bursts; when the cat leaps, has the thing on, and sits again. In ms. */
export const [DROP, HIT, SHAKE, POP, LEAP, CAUGHT, SETTLED] = [400, 760, 1250, 2300, 3300, 3460, 3900]

/** The better the thing, the brighter it is and the more there is of everything. */
const SPLENDOUR: Record<Rarity, { ribbon: Ink; confetti: Art; count: number; rays: number }> = {
  common: { ribbon: ["#a1a1a1", "#a1a1a1"], confetti: ["#a1a1a1", "#8f8f8f"], count: 10, rays: 0 },
  rare: { ribbon: BLUE, confetti: ["#3291ff", "#0070f3", "#52a8ff"], count: 18, rays: 4 },
  epic: { ribbon: PINK, confetti: ["#f75f8f", "#ff6166", "#a1a1a1"], count: 28, rays: 6 },
  legendary: { ribbon: YELLOW, confetti: ["#f5d90a", "#ff990a", "#ff6166", "#62c073", "#3291ff", "#f75f8f"], count: 48, rays: 8 },
}
/** r is the ribbon; the first four rows are the lid. */
const LID = ["..rr.rr..", "...rrr...", "wwwwrwwww", "wwwwrwwww"]
const BOX = [".vvvrvvv.", ".wwwrwww.", ".wwwrwww.", ".wwwrwww."]
const PAPER: Dye = { w: ["#ededed", "#454545"], v: ["#a1a1a1", "#2e2e2e"] }

/** A picture of what cannot hang over the head as it is: mittens go with the paws, buds with the ears, and fire is no thing. */
interface Icon {
  art: Art
  dye: Dye
}
const pair = (art: Art) => art.map((line) => line + "." + [...line].reverse().join(""))
const BUDS = pair(["aaa..", "aaae.", "aaae.", "aa...", "aa...", "aa..."])
const WARM_PAIR = pair([".xxx..", "xvvvx.", "xvvvxx", "xvvvvx", "xvvvx.", "xuuux.", ".xxx.."])
const LINE: Ink = ["#000000", "#a1a1a1"]
/** A little flame flickers, a snowflake turns, a cluster of crystals catches the light. */
const FLAMES = [
  ["...a...", "..aa.a.", ".aaba..", ".abbaa.", "aabcbba", "abcdcba", "abcddca", ".abdcb."],
  ["..a....", "..aa...", ".aaba..", "aabbaa.", "abccbaa", "abcdcba", ".acddca", ".abcdb."],
]
const FLAKES = [
  ["...b...", ".b.b.b.", "..bbb..", "bbbcbbb", "..bbb..", ".b.b.b.", "...b..."],
  [".b...b.", "bb...bb", "..b.b..", "...c...", "..b.b..", "bb...bb", ".b...b."],
]
const SHARDS = [
  ["...a...", "..aab..", "..abb..", "a.abb.b", "aabbbab", ".abbab.", "..abb.."],
  ["...a...", "..cab..", "..cab..", "a.cab.b", "aacabab", ".acaab.", "..abb.."],
]
const GLASS: Dye = { a: ["#cce6ff", "#99ceff"], b: ["#52a8ff", "#3291ff"], c: ["#ffffff", "#ffffff"] }
const FROST: Dye = { a: ["#0070f3", "#0070f3"], b: ["#99ceff", "#3291ff"], c: ["#ffffff", "#0070f3"] }
const FLARE: Dye = { a: ["#0070f3", "#0070f3"], b: ["#3291ff", "#3291ff"], c: ["#99ceff", "#99ceff"], d: ["#ffffff", "#ffffff"] }

const BOLTS = [
  ["..aaaa..", ".aaaaaa.", "aabbbbbb", ".bbbbbb.", "..d.cc..", "...cc..d", ".d.cccc.", "....cc..", "...c...."],
  ["..eeee..", ".eeeeee.", "eeaaaaaa", ".aaaaaa.", "..d.ff..", "...ff..d", ".d.ffff.", "....ff..", "...f...."],
]
const THUNDER: Dye = { a: ["#a1a1a1", "#8f8f8f"], b: ["#666666", "#666666"], c: ["#a64dff", "#8a2be2"], d: ["#52a8ff", "#3291ff"], e: ["#c9c9c9", "#a1a1a1"], f: ["#d9a6ff", "#a64dff"] }
const CODE = ["c..a..b", "b..b.a.", "a.dc.bd", ".dca..c", ".cb.d.b", "abad..a", "...c.d.", "d..b.c."]
const GREENS: Dye = { a: ["#297c3b", "#8ed39b"], b: ["#3f8f50", "#62c073"], c: ["#62c073", "#297c3b"], d: ["#ffffff", "#0f3d1c"] }
/** A rocket bursts, and a mirror ball turns. */
const BURSTS = [
  ["...a...", ".b...b.", "...c...", "a.cdc.a", "...c...", ".b...b.", "...a..."],
  ["a..b..a", ".c...c.", "...d...", "b.d.d.b", "...d...", ".c...c.", "a..b..a"],
]
const SPARKS: Dye = { a: ["#f75f8f", "#d6336c"], b: ["#3291ff", "#0070f3"], c: ["#f5d90a", "#ff990a"], d: ["#ffffff", "#da2f35"] }
const BALLS = [
  ["...e...", "...e...", ".ababa.", "ababcba", "bdbabab", "ababdba", ".bcbab."],
  ["...e...", "...e...", ".babab.", "babdbab", "abababc", "bcbabab", ".abadb."],
]
const MIRRORS: Dye = { a: ["#c9c9c9", "#a1a1a1"], b: ["#8f8f8f", "#666666"], c: ["#ff4d6d", "#ff4d6d"], d: ["#3291ff", "#0070f3"], e: ["#666666", "#8f8f8f"] }
/** A keyboard from above, its keys by their columns. */
const KEYBOARD = ["ooooooooooo", "o1k2k3k4k5o", "okkkkkkkkko", "o1k33333k5o", "ooooooooooo"]
const KEYS = (kind: DeskKind): Dye => {
  const inks = (letter: string, column = 0): Ink => [deskInk(kind, letter, column, false)!, deskInk(kind, letter, column, true)!]
  return { o: inks("o"), k: inks("k"), ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => [n, inks("K", n * 3 - 2)])) }
}

function iconOf(gift: PrizeId, t: number): Icon | null {
  if (gift === "airpods") return { art: BUDS, dye: { a: ["#ffffff", "#171717"], e: ["#a1a1a1", "#666666"] } }
  if (gift === "fire-ice") return { art: SHARDS[Math.floor(t / 300) % 2], dye: GLASS }
  if (gift === "fire-snow") return { art: FLAKES[Math.floor(t / 300) % 2], dye: FROST }
  if (gift === "fire-storm") return { art: BOLTS[Math.floor(t / 130) % 8 < 2 ? 1 : 0], dye: THUNDER }
  if (gift === "fire-matrix") return { art: CODE.map((_, y) => CODE[(y + CODE.length - (Math.floor(t / 130) % CODE.length)) % CODE.length]), dye: GREENS }
  if (gift === "fire-fireworks") return { art: BURSTS[Math.floor(t / 260) % 2], dye: SPARKS }
  if (gift === "fire-disco") return { art: BALLS[Math.floor(t / 200) % 2], dye: MIRRORS }
  if (isDesk(gift)) return { art: KEYBOARD, dye: KEYS(deskIn(gift)) }
  if (gift.startsWith("fire-")) return { art: FLAMES[Math.floor(t / 120) % 2], dye: FLARE }
  const { id, style } = split(gift)
  if (id !== "mittens") return null
  return { art: WARM_PAIR, dye: { x: LINE, u: ["#ededed", "#454545"], v: ["#a1a1a1", "#2e2e2e"], ...(style && MITTENS.variants[style]?.dye) } }
}

/** How far above its place on a cat that sits it hangs over its head, as far as the window reaches. */
export function hangs(gift: PrizeId): number {
  const { id } = split(gift)
  if (id === "headphones") return 7
  if (!isThing(id)) return 0
  const { art, y } = THINGS[id].fit({ left: LEFT, top: TOP, desk: DESK, lies: false })
  return Math.min(TOP + y, Math.max(4, y + art.length + 3))
}
/** It rises out of the box, for the last few cells, and hangs there, a little lower and higher. */
export const rises = (t: number, high: number) => high - Math.max(0, Math.min(high, 4) - 1 - Math.floor((t - POP) / 120)) - (t > POP + 400 && t < LEAP && Math.floor((t - POP) / 260) % 2 ? 1 : 0)

/** Always the same for the same number, from 0 to 1. */
const chance = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453
  return x - Math.floor(x)
}
/** Confetti: where the scraps of a burst are so many steps of 40 ms later. */
function* scraps(burst: number, count: number, x: number, y: number, speed: number, steps: number) {
  for (let i = 0; i < count; i++) {
    const [a, v] = [(i / count) * 2 * Math.PI + chance(burst + i) * 0.4, speed * (0.5 + chance(burst + i + 0.5))]
    // The air holds them back and they fall.
    yield { i, x: Math.round(x + (Math.cos(a) * v * (1 - 0.97 ** steps)) / 0.03), y: Math.round(y + (Math.sin(a) * speed - 0.25) * steps + 0.014 * steps * (steps - 1)) }
  }
}

/** Draws it over a frame. `cat` is what is under it, `crown` the top of the head. */
export function drawGift(frame: Cells, cat: Cells, crown: number, { id, rarity, t }: Gift, light: boolean) {
  const { ribbon, confetti, count, rays } = SPLENDOUR[rarity]
  const theme = light ? 1 : 0
  const put = (x: number, y: number, color: string) => {
    if (x >= 0 && x < COLS && y >= 0 && y < ROWS) frame[y * COLS + x] = color
  }
  const free = (x: number, y: number) => x >= 0 && x < COLS && y >= 0 && y < DESK && !frame[y * COLS + x]
  const stamp = (art: Art, x: number, y: number, dye: Dye) => art.forEach((line, r) => [...line].forEach((c, i) => c !== "." && put(x + i, y + r, dye[c][theme])))

  const icon = t >= POP && t < CAUGHT ? iconOf(id, t) : null
  if (icon) stamp(icon.art, LEFT + 6 - (icon.art[0].length >> 1), TOP + 1 - icon.art.length - rises(t, 4), icon.dye)

  // Light behind it all.
  if (t >= POP && t < SETTLED + 500) {
    const far = t < SETTLED ? Math.min(20, (t - POP) / 25) : 20 - (t - SETTLED) / 25
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * 2 * Math.PI + Math.floor(t / 120) * 0.09
      for (let r = 5; r < far; r += 0.5) {
        const [x, y] = [Math.round(8 + Math.cos(a) * r), Math.round(5 + Math.sin(a) * r)]
        if (free(x, y)) put(x, y, ribbon[theme])
      }
    }
  }
  if (t >= DROP && t < POP) {
    // It falls ever faster, and stands on the head between the ears.
    const y = t < HIT ? Math.round(-8 + (crown + 1) * ((t - DROP) / (HIT - DROP)) ** 2) : crown - 7
    // Whatever is shut in there knocks at the lid.
    const shakes = shaking(t)
    const side = shakes ? (Math.floor(t / 80) % 2 ? 1 : -1) : 0
    const dye = { ...PAPER, r: ribbon }
    stamp(BOX, LEFT + 2 + side, y + LID.length, dye)
    stamp(LID, LEFT + 2 + side, y - (shakes && (t - SHAKE) % 160 < 80 ? 1 : 0), dye)
  }
  // A flash.
  if (t >= POP && t < POP + 120) {
    for (let y = 0; y < 12; y++) for (let x = 0; x < COLS; x++) {
      const far = Math.hypot(x - 8, y - 5)
      if (far < 4 + (t - POP) / 25 && far > (t - POP) / 18) put(x, y, light ? ribbon[1] : "#ffffff")
    }
  }
  // The best things make the cat itself shine, from the ears down.
  if (rays >= 6 && t >= SETTLED) {
    const wave = (t - SETTLED) / 22
    for (let at = 0; at < DESK * COLS; at++) if (cat[at] === "o" && Math.abs(Math.floor(at / COLS) - wave) < 2.5) frame[at] = ribbon[theme]
  }
  for (const [burst, from, many, y, speed] of [[1, POP, Math.ceil(count / 2), 6, 0.55], [100, SETTLED, count, 8, 0.8]] as const) {
    if (t < from) continue
    // Every third falls before the cat, the others behind it.
    for (const scrap of scraps(burst, many, 8, y, speed, (t - from) / 40 + 1)) {
      if (free(scrap.x, scrap.y) || (scrap.i % 3 === 0 && scrap.y > crown + 10 && scrap.y < DESK - 1)) put(scrap.x, scrap.y, confetti[scrap.i % confetti.length])
    }
  }
}

/** The box shakes by fits. */
export const shaking = (t: number) => t >= SHAKE && t < POP && (t - SHAKE) % 520 < 330
