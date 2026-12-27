import type { Art } from "../things"

/* What stands on the sign for a language: two letters of its own name or one character. Letters of 5 by 6 cells are drawn by hand, the rest is taken from the system's font. */

/** So much room there is on the board. */
export const LABEL_COLS = 13
export const LABEL_ROWS = 8

const LETTERS: Record<string, string> = {
  A: ".###. #...# #...# ##### #...# #...#", B: "####. #...# ####. #...# #...# ####.", C: ".#### #.... #.... #.... #.... .####", D: "####. #...# #...# #...# #...# ####.",
  E: "##### #.... ####. #.... #.... #####", F: "##### #.... ####. #.... #.... #....", G: ".#### #.... #.### #...# #...# .###.", H: "#...# #...# ##### #...# #...# #...#",
  I: "##### ..#.. ..#.. ..#.. ..#.. #####", J: "..### ...#. ...#. ...#. #..#. .##..", K: "#...# #..#. ###.. #..#. #...# #...#", L: "#.... #.... #.... #.... #.... #####",
  M: "#...# ##.## #.#.# #...# #...# #...#", N: "#...# ##..# #.#.# #..## #...# #...#", O: ".###. #...# #...# #...# #...# .###.", P: "####. #...# #...# ####. #.... #....",
  Q: ".###. #...# #...# #.#.# #..#. .##.#", R: "####. #...# #...# ####. #..#. #...#", S: ".#### #.... .###. ....# ....# ####.", T: "##### ..#.. ..#.. ..#.. ..#.. ..#..",
  U: "#...# #...# #...# #...# #...# .###.", V: "#...# #...# #...# #...# .#.#. ..#..", W: "#...# #...# #...# #.#.# ##.## #...#", X: "#...# .#.#. ..#.. ..#.. .#.#. #...#",
  Y: "#...# #...# .#.#. ..#.. ..#.. ..#..", Z: "##### ....# ...#. .##.. #.... #####",
  Б: "##### #.... ####. #...# #...# ####.", Г: "##### #.... #.... #.... #.... #....", Д: ".###. .#.#. .#.#. .#.#. ##### #...#", З: "####. ....# .###. ....# ....# ####.",
  И: "#...# #..## #.#.# ##..# #...# #...#", Й: ".###. #...# #..## #.#.# ##..# #...#", Л: "..### .#..# .#..# .#..# .#..# #...#", П: "##### #...# #...# #...# #...# #...#",
  У: "#...# #...# .#### ....# ....# ####.", Ў: ".###. #...# #...# .#### ....# ####.", Ъ: "##... .#... .###. .#..# .#..# .###.", Ы: "#...# #...# ##..# #.#.# #.#.# ##..#",
  Қ: "#..#. #.#.. ##... #.#.. #..#. #...#", Λ: "..#.. ..#.. .#.#. .#.#. #...# #...#",
}
/** The same as a letter of ours in another script. */
const TWINS: Record<string, string> = { А: "A", В: "B", Е: "E", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", Х: "X", І: "I", Ε: "E", Κ: "K" }
const SIGNS: Record<string, Art> = {
  中: ["....#....", "....#....", "#########", "#...#...#", "#...#...#", "#########", "....#....", "....#...."],
  日: ["#######", "#.....#", "#.....#", "#######", "#.....#", "#.....#", "#######", "......."],
  한: ["..#....#.", "#####..#.", ".###...##", "#...#..#.", ".###...#.", ".........", ".#.......", ".#######."],
}

/** What to write for a language that calls itself so. */
export function labelOf(language: string, name: string): string {
  const base = language.toLowerCase().split(/[-_]/)[0]
  if (base === "zh" || base === "yue") return "中"
  const own = [...new Intl.Segmenter(language || "en", { granularity: "grapheme" }).segment(name.replace(/^\p{Script=Arabic}*?ال(?=\p{L}{2})/u, "").trim())].map(({ segment }) => segment).filter((one) => /\p{L}/u.test(one))
  const first = own[0]
  if (!first || /\p{Script=Latin}/u.test(first)) return base.slice(0, 2).toUpperCase()
  // One such character says enough, and there is no room for two.
  if (!/[\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Armenian}\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Georgian}]/u.test(first)) return first
  const two = first + (own[1] ?? "")
  // Georgian has capitals that nobody uses.
  return /\p{Script=Georgian}/u.test(first) ? two : two.toUpperCase()
}

/** The letters side by side. Null when one of them is not ours. */
export function lettered(label: string): Art | null {
  if (SIGNS[label]) return SIGNS[label]
  const drawn = [...label].map((letter) => LETTERS[TWINS[letter] ?? letter]?.split(" "))
  return drawn.length && drawn.every(Boolean) ? Array.from({ length: 6 }, (_, r) => drawn.map((art) => art![r]).join(".")) : null
}

/** How much of a cell must be ink. */
const INK = 0.42
const FINE = 12

/** Any other script by the system's font, cell for cell. */
function printed(label: string): Art {
  const [w, h] = [LABEL_COLS * FINE, LABEL_ROWS * FINE]
  const ctx = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!
  const font = (size: number) => (ctx.font = `600 ${size}px -apple-system, system-ui, sans-serif`)
  font(100)
  const box = ctx.measureText(label)
  const [wide, tall] = [box.actualBoundingBoxLeft + box.actualBoundingBoxRight, box.actualBoundingBoxAscent + box.actualBoundingBoxDescent]
  if (!wide || !tall) return []
  const size = Math.min(w / wide, h / tall)
  font(100 * size)
  ctx.fillText(label, (w - wide * size) / 2 + box.actualBoundingBoxLeft * size, (h - tall * size) / 2 + box.actualBoundingBoxAscent * size)
  const { data } = ctx.getImageData(0, 0, w, h)
  return Array.from({ length: LABEL_ROWS }, (_, r) => Array.from({ length: LABEL_COLS }, (_, c) => {
    let ink = 0
    for (let y = 0; y < FINE; y++) for (let x = 0; x < FINE; x++) ink += data[((r * FINE + y) * w + c * FINE + x) * 4 + 3]
    return ink / (255 * FINE * FINE) > INK ? "#" : "."
  }).join(""))
}

const known = new Map<string, Art>()
export function drawnLabel(label: string): Art {
  if (!known.has(label)) known.set(label, lettered(label) ?? printed(label))
  return known.get(label)!
}
