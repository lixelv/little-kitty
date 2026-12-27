import type { Art, Dye } from "./things"

/* What the cat holds: a sheet, a folder, a note. What is written there nobody can tell from them. */

export type ParcelKind = "file" | "files" | "text" | "image"

/** Light on the black cat, dark on the white one, as the mittens. */
export const PAPER: Dye = {
  x: ["#000000", "#8f8f8f"], u: ["#ededed", "#454545"], U: ["#a1a1a1", "#2e2e2e"], v: ["#8f8f8f", "#a1a1a1"],
  w: ["#ffffff", "#ffffff"], g: ["#a1a1a1", "#a1a1a1"], b: ["#3291ff", "#0070f3"], B: ["#52a8ff", "#52a8ff"], q: ["#f5d90a", "#f5d90a"], Q: ["#ff990a", "#ff990a"], G: ["#62c073", "#297c3b"],
}
export const SHEET: Art = ["xxxxx..", "xuuuUx.", "xuuuuux", "xuvvvux", "xuuuuux", "xuvvuux", "xuuuuux", "xxxxxxx"]
export const TWO: Art = ["xxxxxxxxxx", "xuuuUxUUUx", "xuuuuuxUx.", "xuvvvuxUx.", "xuuuuuxx..", "xuvvuuxx..", "xuuuuux...", "xxxxxxx..."]
export const FOLDER: Art = ["..xxxxxx.", "xxxwwwwwx", "xbbxgggwx", "xbbbxxxxx", "xBBBBBBBx", "xBBBBBBBx", "xBBBBBBBx", "xxxxxxxxx"]
export const NOTE: Art = ["xxxxxxx", "xqqqqqx", "xqQQQqx", "xqqqqqx", "xqQQqqx", "xqqqqQx", "xqqqQx.", "xxxxx.."]
/** A picture, whatever is on it: a sun over the hills. */
export const PHOTO: Art = ["xxxxxxxxx", "xwwwwwwwx", "xwbbbbqwx", "xwbGbbbwx", "xwGGGbGwx", "xwGGGGGwx", "xwwwwwwwx", "xxxxxxxxx"]
/** Text as it is dragged: selected. */
export const PICKED: Art = ["bbbbbbbbbbb", "bwwwbwwwwbb", "bbbbbbbbbbb", "bwwbwwwbwwb", "bbbbbbbbbbb"]
export const PICTURES: Record<ParcelKind, Art> = { file: SHEET, files: FOLDER, text: NOTE, image: PHOTO }

/** The picture pressed or stretched from its sides. */
export const squeezed = (art: Art, width: number): Art => art.map((line) => Array.from({ length: width }, (_, i) => line[Math.floor((i * line.length) / width)]).join(""))
