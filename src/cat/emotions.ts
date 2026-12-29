import type { CatView, Ears, Tail } from "./cat-art"
import type { Art, Dye } from "./things"

/*
 * What the user asks the cat to feel. An emotion is only a face and what flies around it: the fur, the clothes and the fire
 * stay the cat's own, as they are at that moment. The places are those of a cat that sits; the face goes with the head.
 */

export type EmotionId = "joy" | "laugh" | "love" | "sad" | "cry" | "anger" | "wow" | "mind" | "cool" | "what" | "wink" | "like" | "hug" | "tea" | "party"

/** A picture in the letters of `cat-art.ts`; "-" is the pen the face is drawn with. */
export interface Sketch {
  art: Art
  x: number
  y: number
  dye?: Dye
  /** Of what is in front of everything: it is on the face or begins there, so it moves up with it over a scarf. */
  face?: boolean
}

/** How it looks at one moment. */
export interface Feeling {
  tail: Tail
  ears?: Ears
  /** How much lower the head is than sitting; -1 reaches up. */
  low?: number
  /** So high in the air. */
  air?: number
  /** So far to the right. */
  shake?: number
  eyes: readonly Sketch[]
  mouth: readonly Sketch[]
  /** Another colour of the nose. */
  nose?: string
  /** The head is red with anger. */
  flushed?: boolean
  /** The left paw is not on the keyboard but up. */
  thumb?: { x: number; y: number }
  /** Before the chest, and the paws lie over it. */
  holds?: Sketch
  /** Where the front paws are, the left one first: the lower left cell of each. */
  paws?: readonly [readonly [number, number], readonly [number, number]]
  /** What comes out of the head, under a hat, and how far it throws the hat. */
  cloud?: { art: Sketch; throws: number }
  /** In front of everything. */
  over?: readonly Sketch[]
}

export interface Emotion {
  title: string
  /** The moment that says it best, for a picture that does not move. */
  still?: number
  /** `t` is in ticks of 100 ms, from 0 to EMOTION_TICKS. */
  at(t: number): Feeling
}

/** One round, after it everything begins again. */
export const EMOTION_TICKS = 24

const HEART = [".t.t.", "ttttt", ".ttt.", "..t.."]
const SMALL_HEART = [".....", ".t.t.", ".ttt.", "..t.."]
const both = (color: string) => [color, color] as const
/** Tears, dark and light. */
const WATER: Dye = { b: both("#52a8ff"), B: both("#cce6ff") }
/** Inside of an open mouth, and the tongue. */
const MOUTH: Dye = { d: ["#5c1418", "#5c1418"], p: both("#f75f8f") }
const BLUSH: Dye = { r: ["#a8405f", "#ffb8d2"] }
const MARK: Dye = { "!": both("#ff990a"), "?": both("#3291ff"), "#": both("#ff6166"), w: ["#c9c9c9", "#a1a1a1"], "+": both("#ffffff"), q: both("#f5d90a") }

const dots = (letter: string, places: readonly (readonly [number, number])[], dye?: Dye): Sketch[] => places.map(([x, y]) => ({ art: [letter], x, y, dye }))
const happy: Sketch[] = [{ art: [".-.", "-.-"], x: 5, y: 15 }, { art: [".-.", "-.-"], x: 9, y: 15 }]
const smile: Sketch = { art: ["-...-", ".---."], x: 6, y: 18 }
const cheeks: Sketch[] = [{ art: ["rr"], x: 4, y: 17, dye: BLUSH }, { art: ["rr"], x: 11, y: 17, dye: BLUSH }]
/** Wide open, in the letters of its eyes: so they have their colour, and burn as they do. */
const wide: Sketch[] = ["2", "4"].map((c, i) => ({ art: [c.repeat(3), `${c}d${c}`, c.repeat(3)], x: 5 + i * 4, y: 14, dye: { d: both("#171717") } }))
const gasp: Sketch = { art: [".d.", "dRd", ".d."], x: 7, y: 18, dye: { d: both("#171717"), R: both("#da2f35") } }

/** Closed and at peace. */
const shut: Sketch[] = [5, 9].map((x) => ({ art: ["-.-", ".-."], x, y: 15 }))
const LOVE: Dye = { o: ["#7d1a1e", "#a8203a"], r: both("#f75f8f"), l: both("#ffb8d2") }
const BIG_HEART = [".oo...oo.", "orro.orro", "olrrorrro", "orrrrrrro", ".orrrrro.", "..orrro..", "...ooo..."]
const HUGGED = [".oo...oo.", "olrroorro", "orrrrrrro", ".orrrrro.", "..orrro..", "...ooo..."]
const CHINA: Dye = { o: ["#171717", "#454545"], w: ["#ededed", "#ffffff"], g: both("#c9c9c9"), t: both("#a35829"), r: both("#f75f8f") }
const MUG = ["ooooooooo", "ottttttto", "owwwwwwgo", "owwrwrwgo", "owwrrrwgo", "owwwrwwgo", ".ooooooo."]
const HORN: Dye = { q: both("#f5d90a"), t: both("#f75f8f"), Q: both("#ff990a") }
/** Shut as tight as it can. */
const squeezed: Sketch[] = [{ art: ["-..", ".--", "-.."], x: 5, y: 14 }, { art: ["..-", "--.", "..-"], x: 9, y: 14 }]
const PAPERS: readonly Dye[] = ["#f75f8f", "#f5d90a", "#3291ff", "#62c073", "#ff990a"].map((color) => ({ a: both(color) }))

/** The same for the same numbers, 0 to 1. */
const chance = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}

/** Fire, from the middle to the edge. */
const BLAST: Dye = { a: both("#ffffff"), b: both("#f5d90a"), c: both("#ff990a"), e: both("#ff6166") }
/** The cloud, in the rows from CLOUD to the top of the head, with its stem; `p` is from 0 to 1. */
const CLOUD = 5
function cloudAt(p: number, t: number): Sketch {
  const [half, tall, middle] = [3 + 4 * p, 1.4 + 1.2 * p, 10 - 2.5 * p]
  const art = Array.from({ length: 13 - CLOUD }, (_, r) =>
    Array.from({ length: 17 }, (_, x) => {
      const y = CLOUD + r
      const far = Math.hypot((x - 8) / half, (y - middle) / tall) + (chance(x * 3 + y * 7 + (t >> 1)) - 0.5) * 0.3
      if (far < 1) return far < 0.35 ? "a" : far < 0.6 ? "b" : far < 0.85 ? "c" : "e"
      // Under it the stem, out of the opened head.
      return y > middle && Math.abs(x - 8) <= (y >= 11 ? 2 : 1) ? "bce"[(x + y + t) % 3] : "."
    }).join(""))
  return { art, x: 0, y: CLOUD, dye: BLAST }
}

/** Whatever falls or flies in a round of `every` ticks, how far it is, 0 to 1. */
const round = (t: number, every: number, late = 0) => ((t + late) % every) / every

export const EMOTIONS: Record<EmotionId, Emotion> = {
  joy: {
    title: "Радость",
    at: (t) => {
      const up = t % 8 < 3
      return { tail: up ? "up" : "curl", low: up ? -1 : 0, eyes: happy, mouth: [smile, ...cheeks] }
    },
  },
  laugh: {
    title: "Смех до слёз",
    at: (t) => {
      const tear = (x: number, way: number, late: number): Sketch => {
        const k = (t + late) % 8
        return { art: ["b", "b"], x: x + way * Math.floor(k / 3), y: 15 + k, dye: WATER }
      }
      return { tail: "up", low: t % 4 < 2 ? -1 : 0, eyes: happy, mouth: [{ art: ["ddddd", "ddddd", ".ppp."], x: 6, y: 18, dye: MOUTH }], over: [tear(3, -1, 0), tear(13, 1, 3)] }
    },
  },
  love: {
    title: "Любовь",
    at: (t) => {
      const art = t % 6 < 3 ? ["#.#", "###", ".#."] : ["...", "#.#", ".#."]
      const hearts = [0, 14, 7].flatMap((x, i): Sketch[] => {
        const p = round(t, 24, i * 8)
        return p < 0.75 ? [{ art: p < 0.1 || p > 0.65 ? SMALL_HEART : HEART, x: x + (Math.floor(p * 10) % 2), y: Math.round(9 - p * 12) }] : []
      })
      return { tail: t % 12 < 6 ? "up" : "curl", eyes: [5, 9].map((x) => ({ art, x, y: 14, dye: { "#": ["#ff6166", "#da2f35"] } })), mouth: [smile, ...cheeks], over: hearts }
    },
  },
  sad: {
    title: "Грусть",
    at: (t) => {
      const k = t >> 1
      return {
        tail: "still",
        ears: [true, true],
        eyes: [...dots("2", [[6, 16]]), ...dots("4", [[10, 16]]), ...dots("-", [[5, 15], [6, 14], [10, 14], [11, 15]])],
        mouth: [{ art: [".-.", "-.-"], x: 7, y: 18 }],
        over: k < 9 ? [{ art: k > 1 ? ["B", "b"] : ["b"], x: 5, y: k > 1 ? 16 + k : 17 + k, dye: WATER, face: true }] : [],
      }
    },
  },
  cry: {
    title: "Рёв",
    at: (t) => {
      const streams = Array.from({ length: 9 }, (_, r) => [..."bb.....bb"].map((c, x) => (c === "." || (r + 24 - t + x) % 3 ? c : "B")).join(""))
      // The puddle is not still either.
      const wave = (odd: number) => Array.from({ length: 17 }, (_, x) => (((t >> 1) + x) % 2 === odd ? ((x + t) % 4 ? "b" : "B") : ".")).join("")
      const drops = [0, 1, 2, 3].map((i): Sketch => {
        const k = (t + i * 6) % 12
        return { art: ["b"], x: i % 2 ? Math.min(19, 13 + (k >> 1)) : Math.max(0, 3 - (k >> 2)), y: Math.round(24 - k * 0.8 + 0.08 * k * k), dye: WATER }
      })
      return {
        tail: "still",
        ears: [true, true],
        // The streams begin right under them, over a scarf too.
        eyes: [...shut, { art: [streams[0]], x: 4, y: 17, dye: WATER }],
        mouth: [{ art: t % 4 < 2 ? [".ddd.", "ddddd"] : [".ddd.", "ddddd", ".ppp."], x: 6, y: 18, dye: MOUTH }],
        over: [{ art: streams, x: 4, y: 17, dye: WATER }, { art: [wave(0), wave(1)], x: 0, y: 26, dye: WATER }, ...drops],
      }
    },
  },
  anger: {
    title: "Гнев",
    at: (t) => {
      const steam = [0, 1].flatMap((side) => [0, 4].map((late): Sketch => {
        const p = round(t, 8, late)
        const art = p < 0.4 ? [".ww.", ".ww."] : [".ww.", "wwww", ".ww."]
        return { art, x: side ? 14 + Math.round(p * 3) : 0, y: Math.round(9 - p * 8), dye: MARK }
      }))
      const PEN: Dye = { p: ["#ffffff", "#171717"] }
      return {
        tail: "up",
        ears: [true, true],
        shake: t % 2,
        flushed: true,
        nose: "#ff6166",
        eyes: [...dots("2", [[5, 15], [6, 15], [6, 16]]), ...dots("4", [[10, 15], [11, 15], [10, 16]]), ...dots("p", [[5, 13], [6, 14], [7, 15], [9, 15], [10, 14], [11, 13]], PEN)],
        mouth: [{ art: [".p.p.", "p.p.p"], x: 6, y: 18, dye: PEN }],
        over: [...steam, ...(t % 6 < 4 ? [{ art: ["#.#", "...", "#.#"], x: 18, y: 12, dye: MARK }] : [])],
      }
    },
  },
  wow: {
    title: "Удивление",
    at: (t) => ({
      tail: "up",
      air: [0, 1, 2, 2, 1][t] ?? 0,
      eyes: wide,
      mouth: [gasp],
      over: t < 20 ? [17, 19].map((x) => ({ art: ["!", "!", "!", "!", ".", "!"], x, y: t < 2 ? 3 : 2, dye: MARK })) : [],
    }),
  },
  mind: {
    title: "Взрыв мозга",
    at: (t) => {
      const boom = t - 7
      if (boom < 0) return { tail: "still", shake: t % 2, eyes: wide, mouth: [{ art: ["---"], x: 7, y: 18 }] }
      const p = Math.min(1, (boom + 1) / 4)
      const sparks = Array.from({ length: 10 }, (_, i): Sketch[] => {
        const way = i % 2 ? 1 : -1
        const x = Math.round(8 + way * (3 + boom * (0.7 + chance(i) * 0.5)))
        const y = Math.round(9 - boom * (0.5 + chance(i + 20) * 0.5) + 0.09 * boom * boom)
        return x >= 0 && x < 22 && y >= CLOUD && y < 26 ? [{ art: ["bce"[i % 3]], x, y, dye: BLAST }] : []
      }).flat()
      return { tail: "up", eyes: wide, mouth: [gasp], cloud: { art: cloudAt(p, t), throws: Math.round(6 * p) }, over: sparks }
    },
  },
  cool: {
    title: "Крутой",
    still: 10,
    at: (t) => {
      const glint = t >= 8 && t < 13 ? (t === 8 || t === 12 ? [".+.", "+++", ".+."] : ["..+..", "..+..", "+++++", "..+..", "..+.."]) : null
      return {
        tail: t % 12 < 6 ? "curl" : "right",
        eyes: [...dots("2", [[6, 15], [6, 16]]), ...dots("4", [[10, 15], [10, 16]])],
        mouth: [{ art: ["...-", "---."], x: 7, y: 18 }],
        over: [
          { art: ["dddddddddddd", ".dwdddddwdd.", ".ddwddddddw.", "..ddd..ddd.."], x: 3, y: Math.min(14, 4 + t * 2), dye: { d: ["#000000", "#171717"], w: both("#ffffff") }, face: true },
          ...(glint ? [{ art: glint, x: 13 - (glint.length >> 1), y: 14 - (glint.length >> 1), dye: MARK, face: true }] : []),
        ],
      }
    },
  },
  what: {
    title: "Не понял",
    // It scratches its head.
    at: (t) => {
      const down = t % 4 < 2
      return {
        tail: "right",
        ears: [false, down],
        eyes: [...dots("2", [[7, 14], [7, 15]]), ...dots("4", [[11, 14], [11, 15]])],
        mouth: [{ art: ["---"], x: 7, y: 18 }],
        paws: [[6, 25], [13, down ? 14 : 15]],
        over: [{ art: [".???.", "??.??", "...??", "..??.", ".....", "..??."], x: 0, y: t % 8 < 4 ? 2 : 3, dye: MARK }],
      }
    },
  },
  wink: {
    title: "Подмигнул",
    still: 10,
    at: (t) => {
      // A star flies out of the eye.
      const k = t - 6
      const size = k < 2 || k > 8 ? 0 : k < 4 ? 1 : 2
      const star = size > 1 ? ["..q..", "..q..", "qq+qq", "..q..", "..q.."] : size ? [".q.", "q+q", ".q."] : ["q"]
      return {
        tail: "curl",
        low: k > 0 && k < 10 ? 1 : 0,
        eyes: [...dots("2", [[6, 15], [6, 16]]), ...(k >= 0 && k < 12 ? [{ art: ["..-", "--.", "..-"], x: 9, y: 14 }] : dots("4", [[10, 15], [10, 16]]))],
        mouth: [smile, ...cheeks],
        over: k >= 0 && k < 11 ? [{ art: star, x: Math.round(13 + k * 0.6 - size), y: Math.round(14 - k * 0.8 - size), dye: MARK, face: true }] : [],
      }
    },
  },
  like: {
    title: "Класс",
    at: (t) => {
      const up = t % 8 < 2 ? 1 : 0
      return {
        tail: "curl",
        eyes: happy,
        mouth: [smile],
        thumb: { x: 0, y: 17 - up },
        over: t % 8 > 2 && t % 8 < 6 ? dots("!", [[0, 14], [2, 12], [5, 14]], MARK) : [],
      }
    },
  },
  hug: {
    title: "Обнимаю",
    still: 6,
    at: (t) => {
      // It looks at you, then presses the heart to itself.
      const tight = t >= 12 && t < 21
      const hearts = [0, 12].flatMap((late, i): Sketch[] => {
        const p = round(t, 24, late)
        return p < 0.7 ? [{ art: SMALL_HEART, x: i ? 16 : 0, y: Math.round(11 - p * 9) }] : []
      })
      return {
        tail: "curl",
        low: tight ? 1 : 0,
        eyes: tight ? shut : [...dots("2", [[6, 15], [6, 16]]), ...dots("4", [[10, 15], [10, 16]])],
        mouth: [smile, ...cheeks],
        holds: { art: tight ? HUGGED : BIG_HEART, x: 4, y: tight ? 21 : 20, dye: LOVE },
        paws: tight ? [[4, 25], [11, 25]] : [[3, 25], [12, 25]],
        over: hearts,
      }
    },
  },
  tea: {
    title: "Чай",
    at: (t) => {
      const sips = t >= 15 && t < 21
      const up = sips ? 1 : 0
      const steam = [0, 6].map((late, i): Sketch => {
        const k = Math.floor(((t + late) % 12) / 2)
        return { art: k % 2 ? ["w.", ".w", "w."] : [".w", "w.", ".w"], x: i ? 17 : 0, y: 16 - k, dye: MARK }
      })
      return {
        tail: t % 12 < 6 ? "curl" : "right",
        eyes: sips ? shut : happy,
        mouth: [smile, ...cheeks],
        holds: { art: MUG, x: 4, y: 20 - up, dye: CHINA },
        paws: [[3, 25 - up], [12, 25 - up]],
        over: sips ? [] : steam,
      }
    },
  },
  party: {
    title: "Ура",
    still: 4,
    at: (t) => {
      // A paper horn rolls out of its mouth and back.
      const long = [0, 2, 4, 6, 6, 6, 4, 2, 0, 0, 0, 0][t % 12]
      const horn = [`q${"tq".repeat(4).slice(0, long + 1)}`, `Q${"qt".repeat(4).slice(0, long + 1)}`]
      // Not over the face, and as much of it at any moment.
      const confetti = Array.from({ length: 22 }, (_, i): Sketch => ({ art: [(t + i) % 4 < 2 ? "aa" : "a"], x: (i * 9) % 21, y: Math.round((chance(i) * 24 + t) % 24), dye: PAPERS[i % PAPERS.length] })).filter(({ x, y }) => y < 9 || x < 1 || x > 17)
      return {
        tail: long > 3 ? "up" : "curl",
        eyes: long > 2 ? squeezed : happy,
        mouth: [{ art: horn, x: 8, y: 18, dye: HORN }, ...cheeks],
        paws: [[6, 25], [9, 22]],
        over: confetti,
      }
    },
  },
}

/** The cat as it is, but awake and sitting still, with this on its face. */
export const feeling = (view: CatView, id: EmotionId, t: number): CatView => ({
  ...view,
  act: null,
  state: view.state === "rest" ? "idle" : view.state,
  look: [0, 0],
  press: null,
  second: null,
  paws: undefined,
  eyes: undefined,
  tail: undefined,
  hands: null,
  parcel: null,
  heart: null,
  gift: null,
  lift: undefined,
  film: null,
  emotion: { id, t: t % EMOTION_TICKS },
})
