import { expect, test } from "vitest"

import { COLS, ROWS } from "./grid"
import { stickerFrames } from "./sticker"
import { encodeWebp } from "./webp"

/** Reads as much of a lossless WebP as the encoder writes. */
function decode(file: Uint8Array) {
  const text = (at: number) => String.fromCharCode(...file.slice(at, at + 4))
  const long = (at: number) => file[at] | (file[at + 1] << 8) | (file[at + 2] << 16) | (file[at + 3] << 24)
  expect([text(0), long(4), text(8), text(12)]).toEqual(["RIFF", file.length - 8, "WEBP", "VP8L"])
  let at = 20 * 8
  const read = (count: number) => {
    let value = 0
    for (let i = 0; i < count; i++, at++) value |= ((file[at >> 3] >> (at & 7)) & 1) << i
    return value
  }
  expect(read(8)).toBe(0x2f)
  const [width, height, alpha, version] = [read(14) + 1, read(14) + 1, read(1), read(3)]
  // No transforms, no cache of colours, one set of codes.
  expect([alpha, version, read(1), read(1), read(1)]).toEqual([1, 0, 0, 0, 0])
  const symbolBy = (lengths: number[]) => {
    const codes = new Map<string, number>()
    let code = 0
    for (let length = 1; length <= 15; length++, code <<= 1)
      lengths.forEach((l, symbol) => l === length && codes.set((code++).toString(2).padStart(length, "0"), symbol))
    // A full tree: every code means something.
    expect(lengths.reduce((sum, l) => sum + (l && 2 ** -l), 0)).toBe(1)
    return () => {
      let bits = ""
      while (!codes.has(bits)) bits += read(1)
      return codes.get(bits)!
    }
  }
  const tree = (size: number) => {
    if (read(1)) {
      expect(read(1)).toBe(0)
      const only = read(read(1) ? 8 : 1)
      return () => only
    }
    const order = [17, 18, 0, 1, 2, 3, 4, 5, 16, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
    const lengths = Array<number>(19).fill(0)
    for (let i = 0, n = read(4) + 4; i < n; i++) lengths[order[i]] = read(3)
    const next = symbolBy(lengths)
    expect(read(1)).toBe(0)
    return symbolBy(Array.from({ length: size }, next))
  }
  const [green, red, blue, clear, far] = [280, 256, 256, 256, 40].map(tree)
  const value = (prefix: number) => {
    if (prefix < 4) return prefix + 1
    const extra = (prefix - 2) >> 1
    return ((2 + (prefix & 1)) << extra) + read(extra) + 1
  }
  const pixels: string[] = []
  const hex = (n: number) => n.toString(16).padStart(2, "0")
  while (pixels.length < width * height) {
    const g = green()
    if (g < 256) {
      const [r, b, a] = [red(), blue(), clear()]
      pixels.push(`#${hex(r)}${hex(g)}${hex(b)}${hex(a)}`)
      continue
    }
    const length = value(g - 256)
    // The first two of the short distances: the pixel above, and the one before.
    const back = [width, 1][value(far()) - 1]
    for (let i = 0; i < length; i++) pixels.push(pixels[pixels.length - back])
  }
  expect(pixels).toHaveLength(width * height)
  return { width, height, pixels }
}

test("the picture reads back, in the middle of its height and see-through where it is empty", () => {
  const { width, height, pixels } = decode(encodeWebp(["#ff0000", null, "#00ff80", "#010203"], 2, 3, 10))
  expect([width, height]).toEqual([6, 10])
  const row = (y: number) => pixels.slice(y * width, (y + 1) * width)
  const empty = Array(6).fill("#00000000")
  expect([row(0), row(1), row(8), row(9)]).toEqual([empty, empty, empty, empty])
  for (const y of [2, 3, 4]) expect(row(y)).toEqual([...Array(3).fill("#ff0000ff"), ...Array(3).fill("#00000000")])
  for (const y of [5, 6, 7]) expect(row(y)).toEqual([...Array(3).fill("#00ff80ff"), ...Array(3).fill("#010203ff")])
})

test("a cat of one colour, or none, reads back too", () => {
  expect(new Set(decode(encodeWebp(["#ffffff"], 1, 4, 4)).pixels)).toEqual(new Set(["#ffffffff"]))
  expect(new Set(decode(encodeWebp([null], 1, 4, 4)).pixels)).toEqual(new Set(["#00000000"]))
})

test("a burning cat is a sticker as Telegram wants it", () => {
  const [frame] = stickerFrames({ wear: ["santa-hat", "scarf", "popcorn"], light: true, coat: "calico", kind: "red" }, "anger")
  const file = encodeWebp(frame, COLS, 16, 512)
  const { width, height, pixels } = decode(file)
  expect([width, height]).toEqual([COLS * 16, 512])
  expect(file.length).toBeLessThan(64 * 1024)
  const top = (512 - ROWS * 16) / 2
  frame.forEach((color, at) => expect(pixels[(top + Math.floor(at / COLS) * 16 + 7) * width + (at % COLS) * 16 + 7]).toBe(color ? `${color}ff` : "#00000000"))
})
