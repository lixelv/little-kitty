import type { EmotionId, Feeling, Sketch } from "../../src/cat/emotions"
import type { Dye } from "../../src/cat/things"

/*
 * Drafts: other ways to show every emotion, on the cat of the app as it is: its cells, its head, body and keyboard.
 * Only the face, the paws, how it moves and what is around it differ. Not used by the app.
 */

const both = (color: string) => [color, color] as const
const D: Dye = {
  // The mouth, its tongue and teeth.
  d: ["#5c1418", "#5c1418"], p: both("#f75f8f"), W: both("#ffffff"), k: both("#171717"), X: ["#000000", "#171717"],
  // Water, hearts, blush.
  b: both("#52a8ff"), B: both("#cce6ff"), h: both("#f75f8f"), H: ["#a8203a", "#a8203a"], j: both("#ffb8d2"), r: ["#a8405f", "#ffb8d2"],
  // Marks, fire, grey.
  y: both("#f5d90a"), O: both("#ff990a"), R: both("#ff6166"), U: both("#3291ff"), V: both("#62c073"), G: ["#c9c9c9", "#a1a1a1"], g: ["#8f8f8f", "#8f8f8f"], c: both("#a35829"), e: both("#c9c9c9"), Z: ["#171717", "#454545"], q: both("#ededed"),
}
const on = (art: readonly string[], x: number, y: number): Sketch => ({ art, x: Math.round(x), y: Math.round(y), dye: D })
const TURN = Math.PI * 2
const wave = (t: number, times = 1, late = 0) => Math.sin(((t + late) / 24) * TURN * times)
const chance = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
const step = (t: number, at: readonly (readonly [number, number])[]) => at.filter(([from]) => t >= from).at(-1)![1]
/** Only what is in the picture. */
const seen = (all: Sketch[]) => all.flatMap(({ art, x, y, dye }) => art.flatMap((line, r) => [...line].flatMap((c, i) => (c === "." || x + i < 0 || x + i > 21 || y + r < 0 || y + r > 30 ? [] : [{ art: [c], x: x + i, y: y + r, dye }]))))

const EYES = {
  open: [on(["2", "2"], 6, 15), on(["4", "4"], 10, 15)], happy: [on([".-.", "-.-"], 5, 15), on([".-.", "-.-"], 9, 15)], shut: [on(["-.-", ".-."], 5, 15), on(["-.-", ".-."], 9, 15)],
  squeeze: [on(["-..", ".--", "-.."], 5, 14), on(["..-", "--.", "..-"], 9, 14)], wide: [on(["222", "2k2", "222"], 5, 14), on(["444", "4k4", "444"], 9, 14)],
  wet: [on(["222", "2Wk", "bBb"], 5, 14), on(["444", "4Wk", "bBb"], 9, 14)], heart: [on(["h.h", "hhh", ".h."], 5, 14), on(["h.h", "hhh", ".h."], 9, 14)], hearts: [on(["...", "h.h", ".h."], 5, 14), on(["...", "h.h", ".h."], 9, 14)],
  angry: [on(["-..", "2--", "22."], 5, 14), on(["..-", "--4", ".44"], 9, 14)], half: [on(["---", ".2."], 5, 15), on(["---", ".4."], 9, 15)], none: [],
  wink: [on(["2", "2"], 6, 15), on(["..-", "--.", "..-"], 9, 14)], left: [on(["2", "2"], 5, 14), on(["4", "4"], 9, 14)], up: [on(["2", "2"], 7, 14), on(["4", "4"], 11, 14)], doubt: [on(["--.", "...", ".2.", ".2."], 5, 13), on(["---", ".4."], 9, 15)],
  sad: [on(["..-", "--.", ".2."], 4, 14), on(["-..", ".--", ".4."], 10, 14)],
} satisfies Record<string, Sketch[]>
const MOUTH = {
  cat: [on(["-.-.-", ".-.-."], 6, 18)], smile: [on(["-...-", ".---."], 6, 18)], open: [on(["ddddd", ".ppp."], 6, 18)], big: [on(["ddddd", "ddddd", ".ppp."], 6, 18)], o: [on([".d.", "ddd", ".d."], 7, 18)], tall: [on([".d.", "ddd", "ddd", "ppp"], 7, 18)],
  frown: [on([".-.", "-.-"], 7, 18)], wail: [on([".ddd.", "ddddd", ".ppp."], 6, 18)], teeth: [on(["WWWWW", "kWkWk"], 6, 18)], roar: [on(["WdddW", "ddddd", "WpppW"], 6, 18)], flat: [on(["---"], 7, 18)], smirk: [on(["...-", "---."], 7, 18)], tongue: [on(["-----", "..pp.", "..pp."], 6, 18)], kiss: [on(["--", ".-", "--"], 8, 18)], none: [],
} satisfies Record<string, Sketch[]>
const blush = [on(["rr"], 4, 17), on(["rr"], 11, 17)]
/** Where the paws are: on the keys, on one of them, or up. */
const KEYS = 25
type Paws = NonNullable<Feeling["paws"]>
const REST: Paws = [[6, KEYS], [9, KEYS]]
const CHEEKS: Paws = [[2, 20], [12, 20]]
const drum = (t: number, every = 4): Paws => (t % every < every / 2 ? [[4, KEYS + 1], [10, KEYS - 2]] : [[4, KEYS - 2], [10, KEYS + 1]])
const face = (eyes: keyof typeof EYES, mouth: keyof typeof MOUTH, red = false) => ({ eyes: EYES[eyes], mouth: red ? [...MOUTH[mouth], ...blush] : MOUTH[mouth] })
const HEART = [".h.h.", "hWhhh", "hhhhh", ".hhh.", "..h.."], SMALL = ["h.h", "hhh", ".h."], TINY = ["h"]
const heart = (size: number, x: number, y: number) => { const art = size > 1 ? HEART : size > 0 ? SMALL : TINY; return on(art, x - (art[0].length >> 1), y - (art.length >> 1)) }
const star = (x: number, y: number, size: number, c = "y") => on(size > 1 ? ["..#..", "..#..", "##W##", "..#..", "..#.."].map((l) => l.replaceAll("#", c)) : size ? [`.${c}.`, `${c}W${c}`, `.${c}.`] : [c], x - size, y - size)
const paper = (t: number, i: number, x: number, y: number) => on([(t + i) % 4 < 2 ? "hyUVO"[i % 5].repeat(2) : "hyUVO"[i % 5]], x, y)
const QUESTION = [".UUU.", "UU.UU", "...UU", "..UU.", ".....", "..UU."]
const drop = (x: number, y: number) => on(["B", "b"], x, y)
const splash = (x: number, k: number) => (k < 1 ? [on(["b"], x, 25)] : k < 3 ? [on(["b.b"], x - 1, 24)] : [])

type Way = (t: number) => Feeling
const make = (f: Feeling): Feeling => ({ ...f, over: f.over && seen([...f.over]) })

const ALL: Record<EmotionId, [string, Way][]> = {
  joy: [
    ["Jumps and claps", (t) => {
      const k = t % 8, air = [0, 1, 3, 4, 4, 3, 1, 0][k]
      return { tail: air > 1 ? "up" : "curl", air, low: k === 0 || k === 7 ? 1 : 0, ...face("happy", "open", true), paws: k < 2 || k > 5 ? [[6, 23], [9, 23]] : [[1, 20], [13, 20]], over: k === 0 || k === 7 ? [star(2, 20, 0), star(14, 20, 0)] : [] }
    }],
    ["Drums on the keys", (t) => ({
      tail: t % 8 < 4 ? "left" : "right", low: t % 4 < 2 ? 0 : -1, ...face("happy", "open", true), paws: drum(t),
      over: [0, 8, 16].flatMap((l, i) => { const k = (t + l) % 24; return k < 18 ? [on(i % 2 ? [".UU", ".U.", "UU.", "UU."] : [".OOO", ".O.O", "OO.O", "OO.O"].slice(0, 3), [17, 0, 18][i] + (k % 6 < 3 ? 0 : 1), 11 - k * 0.6)] : [] }),
    })],
    ["Beams", (t) => ({
      tail: t % 12 < 6 ? "curl" : "up", low: t % 12 < 6 ? 0 : -1, ...face("happy", "smile", true), paws: CHEEKS,
      over: [[2, 6, 0], [18, 4, 8], [19, 12, 16], [8, 4, 12]].flatMap(([x, y, l]) => { const k = (t + l) % 24; return k < 10 ? [star(x, y, [0, 1, 1, 2, 2, 2, 1, 1, 0, 0][k])] : [] }),
    })],
  ],
  laugh: [
    ["Pounds the keyboard", (t) => {
      const hit = t % 4 < 2
      return { tail: "up", low: hit ? 2 : 0, ...face("squeeze", "big"), paws: [[6, 25], [13, hit ? KEYS + 1 : 20]], over: [...tears(t), ...(hit ? [on(["e.e"], 17, 24), on(["e"], 18, 22)] : [])] }
    }],
    ["Giggles into a paw", (t) => ({ tail: t % 8 < 4 ? "curl" : "right", low: t % 4 < 2 ? 0 : 1, shake: t % 4 < 2 ? 0 : 1, ...face("happy", "none", true), paws: [[6, 20 + (t % 4 < 2 ? 0 : 1)], [9, 20 + (t % 4 < 2 ? 0 : 1)]], over: tears(t) })],
    ["Ha ha", (t) => ({
      tail: "up", low: t % 4 < 2 ? -1 : 0, ...face("squeeze", "big"),
      over: [...tears(t), ...[0, 12].flatMap((l, i) => { const k = (t + l) % 24; return k < 16 ? [on(["R.R..R.", "R.R.R.R", ".R..RRR", "R.R.R.R", "R.R.R.R"].map((s) => s), i ? 14 : 0, (i ? 3 : 4) - (k >> 2))] : [] })],
    })],
  ],
  love: [
    ["Melts, paws at the cheeks", (t) => ({ tail: t % 12 < 6 ? "up" : "curl", low: t % 12 < 6 ? 0 : 1, ...face(t % 6 < 3 ? "heart" : "hearts", "smile", true), paws: [[2 + (t % 12 < 6 ? 0 : 1), 20], [12 - (t % 12 < 6 ? 0 : 1), 20]], over: floating(t) })],
    ["Blows a kiss", (t) => {
      const k = t - 8
      return { tail: "curl", ...face(t < 4 ? "open" : t < 10 ? "shut" : "wink", t > 3 && t < 10 ? "kiss" : "smile", true), paws: t < 4 ? REST : t < 9 ? [[6, KEYS], [9, 21]] : t < 18 ? [[6, KEYS], [14, 18]] : REST, over: k >= 0 && k < 14 ? [heart(k < 2 ? 0 : k < 5 ? 1 : 2, Math.min(18, 14 + k), 15 - k * 0.8)] : [] }
    }],
    ["A heart above the head", (t) => {
      const beat = [0, 1, 1, 0, 1, 1][t % 6], burst = t - 18
      return { tail: "up", low: beat ? 0 : 1, ...face(burst >= 0 ? "happy" : "heart", "smile", true), paws: burst >= 0 ? [[0, 15], [14, 15]] : [[2, 13], [12, 13]], over: burst < 0 ? [t < 3 ? heart(1, 8, 6) : on(beat ? BIG : HEART, beat ? 4 : 6, beat ? 1 : 3)] : [0, 1, 2, 3, 4, 5].map((i) => heart(burst < 4 ? 1 : 0, 8 + Math.cos(i * 1.05) * (3 + burst * 1.4), 5 + Math.sin(i * 1.05) * (2 + burst * 0.7))) }
    }],
  ],
  sad: [
    ["A tear on the keys", (t) => { const k = t % 24; return { tail: "still", ears: [true, true], low: 1, ...face("wet", "frown"), over: k < 6 ? [drop(4, 18)] : k < 12 ? [drop(4, 17 + (k - 5) * 1.3)] : splash(4, (k - 12) / 2) } }],
    ["A cloud of its own", (t) => ({ tail: "still", ears: [true, true], low: 2, ...face("sad", "frown"), over: [...rain(t), on(["....gggg......", "..ggGGGGggg...", ".gGGGGGGGGGgg.", "gGGGGGGGGGGGGg", ".gggggggggggg."], 1 + Math.round(wave(t)), 1)] })],
    ["Fell face down on the keys", (t) => { const low = step(t, [[0, 2], [3, 3], [5, 4], [17, 4], [20, 3], [22, 2]]); return { tail: "still", ears: [true, true], low, ...face(low > 3 ? "shut" : "sad", low > 3 ? "none" : "frown"), paws: [[2, 26], [12, 26]], over: t > 7 && t < 17 ? [on(["GG", "GG"], 16 + (t - 7) * 0.3, 17 - (t - 7) * 0.6), on(["G"], 15, 20)] : [] } }],
  ],
  cry: [
    ["Fountains", (t) => ({ tail: "still", ears: [true, true], low: t % 4 < 2 ? 0 : 1, ...face("shut", "wail"), over: [...fountain(t), ...puddle(t)] })],
    ["Rubs its eyes", (t) => { const a = t % 4 < 2 ? 0 : 1; return { tail: "still", ears: [true, true], low: 1, shake: a, ...face("none", "wail"), paws: [[4 + a, 18], [10 + a, 18]], over: [0, 6, 12, 18].map((l, i) => { const k = (t + l) % 24 % 12; return drop(i % 2 ? 14 + k * 0.4 : 1 - k * 0.1, 16 + k * 0.9) }) } }],
    ["Cried a sea", (t) => {
      const level = Math.round(step(t, Array.from({ length: 24 }, (_, i) => [i, i < 15 ? 29 - i * 0.6 : i < 19 ? 20 : 20 + (i - 18) * 1.7] as const)))
      return { tail: "up", ears: [true, true], low: -1 + (t % 6 < 3 ? 0 : 1), ...face("shut", "wail"), paws: [[1, level - 1], [13, level - 1]], over: [...(t < 19 ? fountain(t) : []), on([sea(t), ...Array(Math.max(0, 30 - level)).fill("b".repeat(22))], 0, level)] }
    }],
  ],
  anger: [
    ["Hits the keys", (t) => { const hit = t % 6 < 3; return { tail: "up", ears: [true, true], flushed: true, nose: "#ff6166", low: hit ? 1 : -1, ...face("angry", hit ? "teeth" : "roar"), paws: hit ? [[3, KEYS + 1], [11, KEYS + 1]] : [[1, 17], [13, 17]], over: Array.from({ length: 5 }, (_, i) => { const k = (t % 12) + 1; return on(["qe", "ee"], 8 + (i - 2) * (0.8 + k * 0.45) + 1, 24 - k * (1.6 + chance(i)) + k * k * 0.17) }).filter(({ y }) => y < 24) } }],
    ["Smoke from the ears", (t) => ({ tail: "up", ears: [true, true], flushed: true, nose: "#ff6166", shake: t % 2, ...face("angry", "teeth"), over: [0, 1].flatMap((side) => [0, 4, 8].flatMap((l) => { const k = ((t + l) % 12) / 12; return [on(k < 0.3 ? ["GG", "GG"] : k < 0.7 ? [".GG.", "GGGG", "GGGG", ".GG."] : [".G..", "G.G.", ".G.G"], side ? 14 + k * 5 : 0 + (1 - k) * 1, 10 - k * 9)] })) })],
    ["Head on fire", (t) => ({ tail: "up", ears: [true, true], flushed: true, nose: "#ff6166", low: t % 4 < 2 ? 0 : 1, ...face("angry", "roar"), paws: [[1, 23 + (t % 4 < 2 ? 0 : 1)], [13, 23 + (t % 4 < 2 ? 0 : 1)]], over: flames(t) })],
  ],
  wow: [
    ["Jumped up", (t) => { const air = step(t, [[0, 0], [1, 3], [2, 5], [3, 6], [5, 5], [6, 3], [7, 1], [8, 0]]); return { tail: "up", air, low: t === 0 || t === 8 ? 1 : 0, ...face("wide", "o"), paws: air ? [[0, 21], [14, 21]] : REST, over: t > 1 && t < 21 ? [on(["O", "O", "O", ".", "O"], 17, 2), on(["O", "O", "O", ".", "O"], 20, 2)] : [] } }],
    ["Paws to the cheeks", (t) => { const a = t < 3; return { tail: "up", low: a ? 0 : -1, ...face(a ? "open" : "wide", a ? "flat" : "tall"), shake: !a && t < 9 ? t % 2 : 0, paws: a ? REST : [[2, 21], [12, 21]], over: a || t > 20 ? [] : [on(["O..", ".O."], 0, 7), on(["..O", ".O."], 14, 7), on(["O", "O"], 8, 5 - (t % 4 < 2 ? 0 : 1))] } }],
    ["Jaw down to the keys", (t) => { const n = step(t, [[0, 0], [3, 2], [4, 4], [5, 6], [6, 5], [18, 5], [20, 2], [22, 0]]); return { tail: "still", low: 0, ...face(n ? "wide" : "open", "none"), mouth: n ? [on([".ddd.", ...Array(n - 1).fill("ddddd"), "dpppd", ".ppp."].slice(0, 8), 6, 18)] : MOUTH.flat, paws: [[2, KEYS], [12, KEYS]], over: n > 4 ? [on(["OO", ".."], 17, 9), on(["O", "O"], 18, 5)] : [] } }],
  ],
  mind: [
    ["Holds its head", (t) => { const b = t - 6; return { tail: "up", shake: b < 0 ? t % 2 : 0, ...face("wide", b < 0 ? "flat" : "o"), paws: b < 0 ? [[1 + (t % 2), 14], [13 + (t % 2), 14]] : [[0, 18], [14, 18]], cloud: b < 0 ? undefined : { art: mushroom(Math.min(1, (b + 1) / 4), t), throws: Math.round(6 * Math.min(1, (b + 1) / 4)) } } }],
    ["Bursts into sparks", (t) => { const b = t - 7; return { tail: b < 0 ? "still" : "up", low: b < 0 ? Math.min(2, t >> 1) : b < 3 ? -1 : 0, ...face(b < 0 ? "squeeze" : "wide", b < 0 ? "flat" : "tall"), paws: b < 0 ? CHEEKS : [[0, 20], [14, 20]], over: b < 0 ? [] : Array.from({ length: 24 }, (_, i) => { const a = Math.PI + (i / 23) * Math.PI, v = 0.8 + chance(i) * 0.9; return on([b < 5 ? "WyyO"[i % 4] + "yOOR"[i % 4] : "yOR"[i % 3]], 8 + Math.cos(a) * v * b * 1.1, 9 + Math.sin(a) * v * b * 0.9 + b * b * 0.03) }) } }],
    ["A thought short-circuits", (t) => { const b = t % 12 < 8; return { tail: b ? "up" : "still", shake: b ? t % 2 : 0, ...face("wide", b ? "o" : "flat"), over: b ? [on(t % 4 < 2 ? ["..yy", ".yy.", "yyyy", "..yy", ".yy.", ".y.."] : [".yy.", "yy..", "yyyy", ".yy.", "yy..", "y..."], 6, 3), on(["O", "O"], 2, 6), on(["O", "O"], 14, 6), on(["OO"], 0, 10), on(["OO"], 15, 10)] : [on(["GG", "GG"], 8, 7 - ((t % 12) - 8)), on(["G"], 10, 5 - ((t % 12) - 8))] } }],
  ],
  cool: [
    ["Adjusts the glasses", (t) => { const up = t >= 9 && t < 14; return { tail: t % 12 < 6 ? "curl" : "right", ...face("half", "smirk"), paws: up ? [[6, KEYS], [12, 18]] : REST, over: [shades(Math.min(15, 3 + t * 2) - (up ? 1 : 0)), ...(t >= 11 && t < 17 ? [star(12, 15, [0, 1, 2, 2, 1, 0][t - 11], "W")] : [])] } }],
    ["Crosses its paws, nods", (t) => ({ tail: t % 12 < 6 ? "right" : "left", low: t % 6 < 3 ? 0 : 1, ...face("none", "smirk"), paws: [[8, 23], [6, 23]], over: [shades(14 + (t % 6 < 3 ? 0 : 1)), ...(t % 12 < 4 ? [star(5, 15, [0, 1, 1, 0][t % 12], "W")] : [])] })],
    ["A look over the glasses", (t) => { const down = step(t, [[0, 0], [6, 1], [7, 2], [8, 3], [17, 2], [18, 1], [19, 0]]); return { tail: "curl", ...face("half", "smirk"), eyes: down > 1 ? [on(["---", ".2."], 5, 13), on([".4."], 9, 14), on(["---"], 9, 12)] : [], paws: down && down < 3 ? [[6, KEYS], [12, 19]] : REST, over: [shades(14 + down)] } }],
  ],
  what: [
    ["Spreads its paws", (t) => { const u = t > 4 && t < 19; return { tail: "curl", ears: [false, u], low: u ? 1 : 0, ...face("doubt", "flat"), paws: u ? [[0, 22], [14, 22]] : REST, over: u ? [on(QUESTION, 16, 3 + (t % 6 < 3 ? 0 : 1))] : [] } }],
    ["Scratches the back of its head", (t) => ({ tail: "right", ears: [false, t % 4 < 2], ...face("up", "flat"), paws: [[6, KEYS], [13, 14 + (t % 4 < 2 ? 0 : 1)]], over: [on(QUESTION, 0, 2 + (t % 8 < 4 ? 0 : 1))] })],
    ["Questions pour", (t) => ({ tail: "curl", ears: [t % 12 < 6, t % 12 >= 6], ...face(t % 12 < 6 ? "left" : "up", "o"), over: [0, 8, 16].flatMap((l, i) => { const k = (t + l) % 24; return k < 20 ? [on([".UU", "..U", ".U.", "...", ".U."], [0, 7, 16][i], 8 - k * 0.45)] : [] }) })],
  ],
  wink: [
    ["A star out of the eye", (t) => { const k = t - 6; return { tail: "curl", low: k > 0 && k < 10 ? 1 : 0, ...face(k >= 0 && k < 12 ? "wink" : "open", "smile", true), over: k >= 0 && k < 11 ? [star(13 + k * 0.6, 14 - k * 0.8, k < 2 || k > 8 ? 0 : k < 4 ? 1 : 2)] : [] } }],
    ["Waves a paw", (t) => ({ tail: t % 8 < 4 ? "left" : "right", ...face(t % 24 > 7 && t % 24 < 17 ? "wink" : "open", "open", true), paws: [[6, KEYS], [14 + (t % 6 < 3 ? 0 : 2), 16 + (t % 6 < 3 ? 0 : 1)]], over: [on(t % 6 < 3 ? [".G", "G."] : ["G.", ".G"], 18, 12)] })],
    ["Showed its tongue", (t) => { const k = t > 5 && t < 18; return { tail: k ? "up" : "curl", shake: k ? 1 : 0, ears: [k, false], ...face(k ? "wink" : "open", k ? "tongue" : "smile", true), over: k ? [on(["h.h", "hhh", ".h."], 17, 9 - ((t - 5) >> 1))] : [] } }],
  ],
  like: [
    ["Thumbs up with sparks", (t) => { const up = step(t, [[0, 5], [2, 2], [4, 0], [6, 1], [7, 0], [19, 2], [21, 4], [23, 5]]); return { tail: "curl", ...face("happy", "open", true), thumb: { x: 0, y: 15 + up }, over: up < 2 ? [star(2, 11, t % 6 < 3 ? 1 : 0), star(7, 9, t % 6 < 3 ? 0 : 1)] : [] } }],
    ["Five stars", (t) => ({ tail: "up", low: t % 4 < 2 ? 0 : -1, ...face("happy", "smile", true), paws: t % 4 < 2 ? [[6, 23], [9, 23]] : [[3, 22], [12, 22]], over: [0, 1, 2, 3, 4].map((i) => on((t >= 2 + i * 3 ? [".y.", "yyy", ".y."] : [".g.", "ggg", ".g."]), 1 + i * 4, 4 - (t === 2 + i * 3 || t === 3 + i * 3 ? 1 : 0))) })],
    ["A check mark", (t) => { const n = Math.max(0, Math.min(9, (t - 3) * 2)); return { tail: "curl", low: t > 3 && t < 7 ? -1 : 0, ...face("happy", "open", true), thumb: { x: 0, y: 17 - (t % 8 < 4 ? 0 : 1) }, over: [on(["........V", ".......VV", "V.....VV.", "VV...VV..", ".VV.VV...", "..VVV....", "...V....."].map((l) => l.slice(0, n).padEnd(9, ".")), 10, 1)] } }],
  ],
  hug: [
    ["Come here for a hug", (t) => { const k = t > 8 && t < 21; return { tail: "curl", low: k ? 1 : 0, ...face(k ? "shut" : "open", "smile", true), holds: k ? on([".HH...HH.", "HhhH.HhhH", "HWhhHhhhH", "HhhhhhhhH", ".HhhhhhH.", "..HhhhH..", "...HHH..."].slice(0, 7), 4, 20) : undefined, paws: k ? [[3, 25], [12, 25]] : [[0, 20 - (t % 4 < 2 ? 0 : 1)], [14, 20 - (t % 4 < 2 ? 0 : 1)]], over: k ? floating(t) : [] } }],
    ["Hugs a kitten", (t) => { const s = Math.round(wave(t)); return { tail: t % 12 < 6 ? "curl" : "right", shake: s > 0 ? 1 : 0, low: 1, ...face("shut", "smile", true), holds: on([".g.....g.", ".qgggggq.", "gqqqqqqqg", "gqkqqqkqg", "gqqqhqqqg", ".gqqqqqg.", "..ggggg.."], 4 + (s > 0 ? 1 : 0), 20), paws: [[3 + (s > 0 ? 1 : 0), 25], [12 + (s > 0 ? 1 : 0), 25]], over: floating(t) } }],
    ["A heart with a plaster", (t) => { const beat = t % 12 < 3 ? 1 : 0; return { tail: "curl", low: 0, ...face(t > 8 && t < 20 ? "happy" : "open", "smile", true), holds: on([".HH...HH.", "HhhH.HhhH", "HhhhHhcqh".slice(0, 8) + "H", "HhhhcqqcH", ".HhcqqcH.", "..HqcH...".slice(0, 9), "...HHH..."], 4, 20 - beat), paws: [[3, 25 - beat], [12, 25 - beat]], over: floating(t) } }],
  ],
  tea: [
    ["Heart-shaped steam", (t) => { const k = t % 24; return { tail: t % 12 < 6 ? "curl" : "right", ...face("happy", "smile", true), holds: on(MUG, 4, 20), paws: [[3, 25], [12, 25]], over: [heart(k < 6 ? 0 : k < 11 ? 1 : 2, 18 + Math.round(wave(t, 2)), 17 - k * 0.6)].filter(() => k < 21) } }],
    ["Drinks it up", (t) => { const up = step(t, [[0, 0], [5, 1], [7, 2], [9, 3], [16, 2], [18, 0]]); return { tail: "curl", low: up > 1 ? -1 : 0, ...face(up > 1 ? "shut" : "happy", "smile", true), holds: on(up > 1 ? ["ZZZZZZZZZ", ...MUG.slice(2)] : MUG, 4, 20 - up), paws: [[3, 24 - up], [12, 24 - up]], over: up > 0 ? [] : steam(t) } }],
    ["Treats you", (t) => { const g = t > 7 && t < 20; return { tail: g ? "up" : "curl", ...face(g ? "happy" : "open", g ? "open" : "smile", true), paws: [[4, 24], [12, g ? 21 : 24]], over: [on(["ZZZZZZ.", "ZccccZZ", "ZqhhqZZ", "ZqqqqZ.", ".ZZZZ.."], 13 - (g ? -1 : 0), g ? 16 : 20), ...(g ? [on(t % 6 < 3 ? ["G.", ".G", "G."] : [".G", "G.", ".G"], 16, 12), heart(1, 3, 12 - (t - 7) * 0.6)] : [])] } }],
  ],
  party: [
    ["A party popper", (t) => { const b = t - 5; return { tail: "up", low: b < 0 ? 1 : b < 4 ? -1 : t % 4 < 2 ? 0 : -1, ...face(b < 0 ? "shut" : "happy", b < 0 ? "smile" : "big", true), paws: [b < 0 ? [6, KEYS] : [0, 17], [13, 21]], over: [on([".yy.", "yyyO", "UyO.", "UU.."], 15, 16), ...(b >= 0 ? Array.from({ length: 20 }, (_, i) => { const a = -2.9 + chance(i) * 1.7, v = 0.9 + chance(i + 30) * 1.2; return paper(t, i, 18 + Math.cos(a) * v * b, 15 + Math.sin(a) * v * b + b * b * 0.055) }).filter(({ x, y }) => x > 14 || y < 9) : []), ...(b >= 0 && b < 2 ? [star(18, 14, 2, "W")] : [])] } }],
    ["Blows a party horn", (t) => { const n = [0, 2, 4, 6, 6, 6, 4, 2, 0, 0, 0, 0][t % 12]; return { tail: n > 3 ? "up" : "curl", ...face(n > 2 ? "squeeze" : "happy", "none", true), mouth: [on(["y" + "hy".repeat(4).slice(0, n + 1) + "", "O" + "yh".repeat(4).slice(0, n + 1)], 8, 18), ...blush], paws: [[6, KEYS], [9, 22]], over: confetti(t) } }],
    ["Dances", (t) => { const a = t % 8 < 4; return { tail: a ? "left" : "right", shake: a ? 0 : 1, low: t % 4 < 2 ? 0 : 1, ears: [a, !a], ...face("happy", "open", true), paws: a ? [[0, 15], [12, 23]] : [[3, 23], [15, 15]], over: confetti(t) } }],
  ],
}
const BIG = [".hh...hh.", "hhhh.hhhh", "hWhhhhhhh", "hWhhhhhhh", ".hhhhhhh.", "..hhhhh..", "...hhh...", "....h...."]
const MUG = ["ZZZZZZZZZ", "ZcccccccZ", "ZqqqqqqeZ", "ZqqhqhqeZ", "ZqqhhhqeZ", "ZqqqhqqeZ", ".ZZZZZZZ."]
function tears(t: number) { return [[-1, 0], [1, 6], [-1, 12], [1, 18]].flatMap(([way, l]) => { const k = ((t + l) % 24) / 13; return k < 1 ? [on(["b", "b"], 8 + way * (6 + k * 4) + (way > 0 ? 0 : 0), 14 - Math.sin(k * 3) * 4 + k * k * 8)] : [] }) }
function floating(t: number) { return [[1, 0], [18, 8], [16, 16]].flatMap(([x, l]) => { const k = ((t + l) % 24) / 24; return k < 0.8 ? [heart(k < 0.12 || k > 0.65 ? 0 : 1, x + (k * 10 % 2 < 1 ? 0 : 1), 11 - k * 10)] : [] }) }
function rain(t: number) { return Array.from({ length: 9 }, (_, i) => drop(1 + ((i * 5) % 15), 6 + ((t * 1.5 + chance(i) * 18) % 18))).filter(({ x, y }) => x < 2 || x > 14 || y < 10) }
function fountain(t: number) { return [-1, 1].flatMap((way) => Array.from({ length: 16 }, (_, i) => { const k = i / 15; return on([(i - t + 48) % 4 < 1 ? "B" : "b", "b"], 8 + way * (3 + k * 6) , 15 - Math.sin(k * 2.7) * 4 + k * k * 11) })) }
function sea(t: number) { return Array.from({ length: 22 }, (_, x) => (((x + t) >> 1) % 3 ? "B" : ".")).join("") }
function puddle(t: number) { return [on([sea(t).slice(0, 17), "b".repeat(17)], 0, 25)] }
function steam(t: number) { return [0, 6].map((l, i) => { const k = ((t + l) % 12) >> 1; return on(k % 2 ? ["G.", ".G", "G."] : [".G", "G.", ".G"], i ? 17 : 0, 17 - k) }) }
function shades(y: number) { return on(["XXXXXXXXXXXXX", ".XWXXX.XWXXX.", ".XXWXX.XXWXX.", "..XXX...XXX.."], 2, y) }
function confetti(t: number) { return Array.from({ length: 22 }, (_, i) => paper(t, i, (i * 9) % 21, (chance(i) * 24 + t) % 24)).filter(({ x, y }) => y < 9 || x < 1 || x > 17) }
function flames(t: number) { return Array.from({ length: 13 }, (_, x) => { const n = 2 + Math.round((1 - Math.abs(x - 6) / 8) * 4 + chance(x * 7 + (t >> 1)) * 3); return on(Array.from({ length: n }, (_, r) => (r < 1 ? "R" : r < n * 0.45 ? "O" : r < n * 0.8 ? "y" : x > 3 && x < 9 ? "W" : "y")), 2 + x, 11 - n + (t % 4 < 2 ? 0 : 1)) }) }
function mushroom(p: number, t: number): Sketch {
  const [half, tall] = [4 + 4 * p, 1.6 + 1.6 * p]
  return on(Array.from({ length: 9 }, (_, r) => Array.from({ length: 19 }, (_, x) => { const far = Math.hypot((x - 9) / half, (r + 0.2 - 3) / tall) + (chance(x * 3 + r * 7 + (t >> 1)) - 0.5) * 0.25; return far < 1 ? (far < 0.35 ? "W" : far < 0.6 ? "y" : far < 0.85 ? "O" : "R") : r > 3 && Math.abs(x - 9) <= (r > 6 ? 2 : 1) ? "yOR"[(x + r + t) % 3] : "." }).join("")), -1, 4)
}
export const VARIANTS = Object.fromEntries(Object.entries(ALL).map(([id, ways]) => [id, ways.map(([title, way]) => ({ title, at: (t: number) => make(way(t)) }))])) as Record<EmotionId, { title: string; at: Way }[]>
