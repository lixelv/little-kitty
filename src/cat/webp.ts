import type { Cells } from "./grid"

/* A lossless WebP of the cat's cells, an empty cell is a hole. Telegram shows such a file as a sticker. Browsers do not all write WebP, so it is
   written here: https://developers.google.com/speed/webp/docs/webp_lossless_bitstream_specification */

const ORDER = [17, 18, 0, 1, 2, 3, 4, 5, 16, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
/** The longest copy. */
const LONGEST = 4096
/** Codes of the distances: the pixel above, and the one before. */
const [ABOVE, BEFORE] = [0, 1]

/** How long the Huffman code of each symbol is, zero for those that are not there; none is longer than `most`. */
function lengthsOf(counts: readonly number[], most: number): number[] {
  let nodes = counts.flatMap((count, symbol) => (count ? [{ count, symbols: [symbol] }] : []))
  const lengths = counts.map(() => 0)
  while (nodes.length > 1) {
    nodes.sort((a, b) => b.count - a.count)
    const [a, b] = [nodes.pop()!, nodes.pop()!]
    const symbols = [...a.symbols, ...b.symbols]
    for (const symbol of symbols) lengths[symbol]++
    nodes.push({ count: a.count + b.count, symbols })
  }
  // Too deep: the rare ones are made less rare.
  return Math.max(...lengths) > most ? lengthsOf(counts.map((count) => count && (count >> 1) + 1), most) : lengths
}

/** The codes themselves, as they lie in the file: the first bit is the lowest. */
function codesOf(lengths: readonly number[]): number[] {
  const codes = lengths.map(() => 0)
  let code = 0
  for (let length = 1; length <= 15; length++, code <<= 1)
    lengths.forEach((l, symbol) => {
      if (l !== length) return
      for (let i = 0; i < length; i++) codes[symbol] |= ((code >> i) & 1) << (length - 1 - i)
      code++
    })
  return codes
}

/** `scale` pixels a cell, in the middle of `height` pixels. */
export function encodeWebp(frame: Cells, width: number, scale: number, height: number): Uint8Array<ArrayBuffer> {
  const across = width * scale
  const top = (height - (frame.length / width) * scale) >> 1
  const pixels = new Uint32Array(across * height)
  frame.forEach((color, at) => {
    if (!color) return
    const from = (top + Math.floor(at / width) * scale) * across + (at % width) * scale
    for (let y = 0; y < scale; y++) pixels.fill(0xff000000 + parseInt(color.slice(1), 16), from + y * across, from + y * across + scale)
  })

  const bytes: number[] = []
  let [held, bits] = [0, 0]
  const write = (value: number, count: number) => {
    held |= value << bits
    for (bits += count; bits >= 8; bits -= 8) {
      bytes.push(held & 255)
      held >>>= 8
    }
  }

  // Which code of which tree, or so many bits as they are.
  const [GREEN, RED, BLUE, ALPHA, FAR] = [0, 1, 2, 3, 4]
  const steps: ({ tree: number; symbol: number } | { extra: number; bits: number })[] = []
  const same = (at: number, back: number) => {
    let length = 0
    if (at >= back) while (length < LONGEST && at + length < pixels.length && pixels[at + length] === pixels[at + length - back]) length++
    return length
  }
  for (let at = 0; at < pixels.length; ) {
    const [above, before] = [same(at, across), same(at, 1)]
    const length = Math.max(above, before)
    if (length < 2) {
      const pixel = pixels[at++]
      steps.push({ tree: GREEN, symbol: (pixel >> 8) & 255 }, { tree: RED, symbol: (pixel >> 16) & 255 }, { tree: BLUE, symbol: pixel & 255 }, { tree: ALPHA, symbol: pixel >>> 24 })
      continue
    }
    at += length
    const value = length - 1
    const high = 31 - Math.clz32(value)
    const extra = value < 4 ? 0 : high - 1
    steps.push({ tree: GREEN, symbol: 256 + (value < 4 ? value : 2 * high + ((value >> extra) & 1)) })
    if (extra) steps.push({ extra: value & ((1 << extra) - 1), bits: extra })
    steps.push({ tree: FAR, symbol: above >= before ? ABOVE : BEFORE })
  }

  write(0x2f, 8)
  write(across - 1, 14)
  write(height - 1, 14)
  // It has holes; the version; no transforms, no cache of colours, one set of codes for all of it.
  write(1, 1)
  write(0, 3 + 3)
  const trees = [280, 256, 256, 256, 40].map((size, tree) => {
    const counts = Array<number>(size).fill(0)
    for (const step of steps) if ("tree" in step && step.tree === tree) counts[step.symbol]++
    const used = counts.flatMap((count, symbol) => (count ? [symbol] : []))
    if (used.length < 2) {
      // Known without a single bit.
      write(1, 1)
      write(0, 1)
      write(1, 1)
      write(used[0] ?? 0, 8)
      return { lengths: counts.map(() => 0), codes: counts }
    }
    const lengths = lengthsOf(counts, 15)
    const inner = lengthsOf(ORDER.map((_, length) => lengths.filter((l) => l === length).length), 7)
    const innerCodes = codesOf(inner)
    write(0, 1)
    write(ORDER.length - 4, 4)
    for (const symbol of ORDER) write(inner[symbol], 3)
    write(0, 1)
    for (const length of lengths) write(innerCodes[length], inner[length])
    return { lengths, codes: codesOf(lengths) }
  })
  for (const step of steps) {
    if ("tree" in step) write(trees[step.tree].codes[step.symbol], trees[step.tree].lengths[step.symbol])
    else write(step.extra, step.bits)
  }
  if (bits) bytes.push(held & 255)

  const long = (n: number) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, n >>> 24]
  const word = (text: string) => [...text].map((c) => c.charCodeAt(0))
  const odd = bytes.length % 2
  return new Uint8Array([...word("RIFF"), ...long(12 + bytes.length + odd), ...word("WEBPVP8L"), ...long(bytes.length), ...bytes, ...Array<number>(odd).fill(0)])
}
