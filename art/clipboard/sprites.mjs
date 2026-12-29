// What the cat may hold: each kind in four looks. A letter is an ink: [on the black cat, on the white one].
const same = (c) => [c, c]
export const INK = {
  x: ["#000000", "#8f8f8f"], w: same("#ffffff"), g: same("#a1a1a1"), e: ["#c9c9c9", "#c9c9c9"],
  b: ["#3291ff", "#0070f3"], B: ["#52a8ff", "#52a8ff"], r: same("#da2f35"), R: same("#ff6166"), p: same("#f75f8f"),
  q: same("#f5d90a"), Q: same("#ff990a"), E: ["#62c073", "#62c073"],
  // Contrast, as on the mittens: light on the black cat, dark on the white one.
  u: ["#ededed", "#454545"], U: ["#a1a1a1", "#2e2e2e"], v: ["#8f8f8f", "#a1a1a1"], V: ["#171717", "#ffffff"],
}
/** Rows of colours, null where there is nothing. */
export const grid = (art, light, ink = INK) => art.map((line) => [...line].map((c) => (c === "." ? null : ink[c][light ? 1 : 0])))

export const FILES = [
  { title: "Sheet", art: ["xxxxx..", "xwwwgx.", "xwwwwwx", "xwgggwx", "xwwwwwx", "xwggwwx", "xwwwwwx", "xxxxxxx"] },
  { title: "Contrasting", art: ["xxxxx..", "xuuuUx.", "xuuuuux", "xuvvvux", "xuuuuux", "xuvvuux", "xuuuuux", "xxxxxxx"] },
  { title: "With a paw", art: ["xxxxx..", "xwwwgx.", "xwpwpwx", "xpwwwpx", "xwwpwwx", "xwpppwx", "xwpppwx", "xxxxxxx"] },
  { title: "With a label", art: ["xxxxx..", "xwwwgx.", "xwwwwwx", "xwgggwx", "xwwwwwx", "xrrrrrx", "xrrrrrx", "xxxxxxx"] },
]
/** In a note T is its text: a blank one has none. */
export const NOTES = [
  { title: "Sticky note", base: "q", text: "Q", art: ["xxxxxxx", "xqqqqqx", "xqTTTqx", "xqqqqqx", "xqTTqqx", "xqqqqQx", "xqqqQx.", "xxxxx.."] },
  { title: "Notebook", base: "w", text: "g", art: [".g.g.g.", "xgxgxgx", "xwwwwwx", "xwTTTwx", "xwwwwwx", "xwTTwwx", "xwwwwwx", "xxxxxxx"] },
  { title: "Scroll", base: "w", text: "g", art: [".xxxxxxx.", "xuuuuuuux", ".xwwwwwx.", ".xwTTTwx.", ".xwwwwwx.", ".xwTTwwx.", "xuuuuuuux", ".xxxxxxx."] },
  { title: "Letter A", base: "u", text: "V", art: ["xxxxxxx", "xuuuuux", "xuuTuux", "xuTuTux", "xuTTTux", "xuTuTux", "xuuuuux", "xxxxxxx"] },
]
export const STACKS = [{ title: "A stack of sheets" }, { title: "A fan" }, { title: "Tied up" }, { title: "In a folder" }]
const PILE = ["..xxxxxxx..", ".xwwwwwwwx.", ".xgggggggxx", "xwwwwwwwwwx", "xxgggggggx.", ".xwwwwwwwwx", ".xggggggggx", "..xxxxxxxx."]
const TIED = ["...R.R...", "xxxxrxxxx", "xwwwrwwwx", "xgggrgggx", "xwwwrwwwx", "xgggrgggx", "xwwwrwwwx", "xxxxxxxxx"]
const FOLDER = ["..xxxxxx.", "xxxwwwwwx", "xbbxgggwx", "xbbbxxxxx", "xBBBBBBBx", "xBBBBBBBx", "xBBBBBBBx", "xxxxxxxxx"]

/** Several pictures, the last one on top. */
export function layers(w, h, list) {
  const out = Array.from({ length: h }, () => Array(w).fill(null))
  for (const [pic, x, y] of list) pic.forEach((row, r) => row.forEach((c, i) => c && out[y + r] && x + i >= 0 && x + i < w && (out[y + r][x + i] = c)))
  return out
}
/** A sheet behind the first one leans to its side, and is a little darker. */
const lean = (pic, side, light) => {
  const paper = pic[2][1]
  return pic.map((row, r) => { const line = Array(pic[0].length + 3).fill(null); const by = 3 - Math.floor(r / 2); row.forEach((_, i) => (line[i + (side < 0 ? 3 - by : by)] = r === 0 || r === pic.length - 1 || i === 0 || i === row.length - 1 ? INK.x[light ? 1 : 0] : paper === INK.w[0] ? INK.e[0] : INK.U[light ? 1 : 0])); return line })
}

export const fileOf = (n, light) => grid(FILES[n].art, light)
export const noteOf = (n, light, written = 9) => { const { art, base, text } = NOTES[n]; let row = 0; return grid(art.map((line) => (line.includes("T") ? line.replaceAll("T", row++ < written ? text : base) : line)), light) }
export const twoOf = (n, light) => { const f = fileOf(n, light); return layers(10, 8, [[lean(f, 1, light), 0, 0], [f, 0, 0]]) }
export function stackOf(n, file, light) {
  const f = fileOf(file, light)
  if (n === 1) return layers(13, 8, [[lean(f, -1, light), 0, 0], [lean(f, 1, light), 3, 0], [f, 3, 0]])
  return grid([PILE, null, TIED, FOLDER][n], light)
}

/** Popcorn: `top` is where the corn begins above the container, `x` its left edge. */
export const CORN = [
  { title: "Red bucket", x: 4, art: ["xrwrwrwrx", "xrwrwrwrx", ".xwrwrwx.", ".xwrwrwx.", ".xxxxxxx."] },
  { title: "Black and white bucket", x: 4, art: ["xUwUwUwUx", "xUwUwUwUx", ".xwUwUwx.", ".xwUwUwx.", ".xxxxxxx."] },
  { title: "Bowl", x: 3, art: ["xuuuuuuuuux", "xuuupupuuux", "xuuupppuuux", ".xuuupuuux.", "..xxxxxxx.."] },
  { title: "Bag and soda", x: 3, soda: true, art: ["xrwrwrx", "xrwrwrx", "xrwrwrx", "xrwrwrx", "xxxxxxx"] },
]
export const SODA = ["...r.", "..r..", "xxxxx", "xwwwx", "xBBBx", "xwwwx", ".xxx."]
export const GLASSES = [
  { title: "3D glasses", art: ["uuuuuuuuu", "uRRRubbbu", "uRRRubbbu", ".uuu.uuu."] },
  { title: "Dark glasses", art: ["kkkkkkkkk", "kwkk.kwkk", "kkkk.kkkk", ".kk...kk."], ink: { ...INK, k: ["#000000", "#171717"] } },
  { title: "No glasses", art: null },
  { title: "No glasses", art: null },
]

export const flat = (pic, w, h) => Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, i) => pic[Math.floor((r * pic.length) / h)][Math.floor((i * pic[0].length) / w)]))
export const turn = (pic, times) => { let p = pic; for (let k = 0; k < ((times % 4) + 4) % 4; k++) p = p[0].map((_, i) => p.map((row) => row[i]).reverse()); return p }
/** A sheet folded into a plane, of the colour of what it was. */
export const plane = (light, colour = "w") => grid(["......xxx", "...xxxCCx", "xxxCCCgCx", "xCCCCgCx.", ".xxCgCCx.", "...xxCCx.", ".....xCx.", "......x.."], light, { ...INK, C: INK[colour] })
/** A piece of selected text under the pointer. */
export const picked = (light) => grid(["bbbbbbbbbbb", "bwwwbwwwwbb", "bbbbbbbbbbb", "bwwbwwwbwwb", "bbbbbbbbbbb"], light)
