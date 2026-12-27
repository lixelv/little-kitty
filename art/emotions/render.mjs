// The twelve emotions as the app draws them, on cats that differ: node render.mjs
import { writeFileSync } from "node:fs"
import path from "node:path"
import { load } from "../bundle.mjs"

const { EMOTIONS, encodeGif, stickerFrames } = await load(path.join(import.meta.dirname, "all.ts"))
const [COLS, ROWS, GAP, ACROSS] = [22, 31, 2, 6]
const LOOKS = {
  black: { wear: ["santa-hat", "mittens-red", "scarf"], light: false, coat: null, kind: null },
  burning: { wear: ["headphones-mono"], light: false, coat: null, kind: "red" },
  calico: { wear: ["bow-tie"], light: true, coat: "calico", kind: null },
}
for (const [name, look] of Object.entries(LOOKS)) {
  const all = Object.keys(EMOTIONS).map((id) => stickerFrames(look, id))
  const width = ACROSS * (COLS + GAP) + GAP
  const height = Math.ceil(all.length / ACROSS) * (ROWS + GAP) + GAP
  const frames = all[0].map((_, t) => {
    const sheet = Array(width * height).fill(look.light ? "#e5e5e5" : "#8f8f8f")
    all.forEach((frames, i) => frames[t].forEach((color, at) => {
      const [x, y] = [GAP + (i % ACROSS) * (COLS + GAP) + (at % COLS), GAP + Math.floor(i / ACROSS) * (ROWS + GAP) + Math.floor(at / COLS)]
      if (color) sheet[y * width + x] = color
    }))
    return sheet
  })
  writeFileSync(path.join(import.meta.dirname, `${name}.gif`), encodeGif(frames, width, 6, 100))
}
