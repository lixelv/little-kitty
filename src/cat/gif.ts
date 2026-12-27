import type { Cells } from "./grid"

/* An animated GIF of the cat's cells, that goes round for ever; an empty cell is a hole. */

/** One place in the table is for the holes. */
const MOST = 255

const rgb = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))

/** The colours of all frames, and the number of each. Of too many the rare ones become the nearest of the others. */
function tableOf(frames: readonly Cells[]) {
  const counts = new Map<string, number>()
  for (const frame of frames) for (const color of frame) if (color) counts.set(color, (counts.get(color) ?? 0) + 1)
  const all = [...counts].sort((a, b) => b[1] - a[1]).map(([color]) => color)
  const table = all.slice(0, MOST)
  const known = table.map(rgb)
  const numbers = new Map(table.map((color, i) => [color, i]))
  for (const color of all.slice(MOST)) {
    const [r, g, b] = rgb(color)
    const far = known.map(([R, G, B]) => (r - R) ** 2 + (g - G) ** 2 + (b - B) ** 2)
    numbers.set(color, far.indexOf(Math.min(...far)))
  }
  return { known, numbers }
}

/** LZW, as GIF has it. */
function pack(pixels: Uint8Array, least: number): number[] {
  const bytes: number[] = []
  const [clear, end] = [1 << least, (1 << least) + 1]
  let [size, held, bits] = [least + 1, 0, 0]
  const write = (code: number) => {
    held |= code << bits
    for (bits += size; bits >= 8; bits -= 8) {
      bytes.push(held & 255)
      held >>>= 8
    }
  }
  /** What a code and the pixel after it are called together. */
  let book = new Map<number, number>()
  let next = end + 1
  write(clear)
  let word = pixels[0]
  for (const pixel of pixels.subarray(1)) {
    const longer = (word << 8) | pixel
    const code = book.get(longer)
    if (code !== undefined) {
      word = code
      continue
    }
    write(word)
    if (next < 4096) {
      if (next === 1 << size) size++
      book.set(longer, next++)
    } else {
      write(clear)
      book = new Map()
      next = end + 1
      size = least + 1
    }
    word = pixel
  }
  write(word)
  // The reader has made one more by now.
  if (next === 1 << size && size < 12) size++
  write(end)
  if (bits) bytes.push(held & 255)
  return bytes
}

/** `scale` pixels a cell, `ms` a frame. */
export function encodeGif(frames: readonly Cells[], width: number, scale: number, ms: number): Uint8Array<ArrayBuffer> {
  const { known, numbers } = tableOf(frames)
  const hole = known.length
  const least = Math.max(2, Math.ceil(Math.log2(hole + 1)))
  const word = (n: number) => [n & 255, n >> 8]
  const size = [...word(width * scale), ...word((frames[0].length / width) * scale)]
  const colors = Array.from({ length: 1 << least }, (_, i) => known[i] ?? [0, 0, 0]).flat()
  const parts: (number[] | Uint8Array)[] = [
    [..."GIF89a"].map((c) => c.charCodeAt(0)),
    [...size, 0xf0 | (least - 1), 0, 0, ...colors],
    [0x21, 0xff, 11, ...[..."NETSCAPE2.0"].map((c) => c.charCodeAt(0)), 3, 1, 0, 0, 0],
  ]
  for (const frame of frames) {
    const pixels = new Uint8Array(frame.length * scale * scale)
    const across = width * scale
    frame.forEach((color, at) => {
      const number = color ? numbers.get(color)! : hole
      const from = Math.floor(at / width) * scale * across + (at % width) * scale
      for (let y = 0; y < scale; y++) pixels.fill(number, from + y * across, from + y * across + scale)
    })
    // Wiped before the next one, and seen through where the hole's colour is.
    parts.push([0x21, 0xf9, 4, (2 << 2) | 1, ...word(Math.round(ms / 10)), hole, 0, 0x2c, 0, 0, 0, 0, ...size, 0, least])
    const bytes = pack(pixels, least)
    for (let i = 0; i < bytes.length; i += 255) {
      const block = bytes.slice(i, i + 255)
      parts.push([block.length, ...block])
    }
    parts.push([0])
  }
  parts.push([0x3b])
  const gif = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let at = 0
  for (const part of parts) {
    gif.set(part, at)
    at += part.length
  }
  return gif
}
