import { expect, test } from "vitest"

import { encodeGif } from "./gif"

/** Reads what the encoder writes: the frames as colours, null where one sees through. */
function decode(gif: Uint8Array) {
  const text = (at: number, length: number) => String.fromCharCode(...gif.slice(at, at + length))
  const word = (at: number) => gif[at] | (gif[at + 1] << 8)
  const [width, height] = [word(6), word(8)]
  const colors = 2 << (gif[10] & 7)
  const table = Array.from({ length: colors }, (_, i) => `#${[...gif.slice(13 + 3 * i, 16 + 3 * i)].map((v) => v.toString(16).padStart(2, "0")).join("")}`)
  let at = 13 + 3 * colors
  const frames: { delay: number; disposal: number; pixels: (string | null)[] }[] = []
  let loops: number | null = null
  let control = { delay: 0, disposal: 0, clear: -1 }
  const blocks = () => {
    const bytes: number[] = []
    while (gif[at]) {
      bytes.push(...gif.slice(at + 1, at + 1 + gif[at]))
      at += 1 + gif[at]
    }
    at++
    return bytes
  }
  while (gif[at] !== 0x3b) {
    if (gif[at] === 0x21) {
      const label = gif[at + 1]
      at += 2
      if (label === 0xff) expect(text(at + 1, 11)).toBe("NETSCAPE2.0")
      const bytes = blocks()
      if (label === 0xff) loops = bytes[12] | (bytes[13] << 8)
      if (label === 0xf9) control = { disposal: (bytes[0] >> 2) & 7, clear: bytes[0] & 1 ? bytes[3] : -1, delay: bytes[1] | (bytes[2] << 8) }
      continue
    }
    expect(gif[at]).toBe(0x2c)
    expect([word(at + 1), word(at + 3), word(at + 5), word(at + 7)]).toEqual([0, 0, width, height])
    const least = gif[at + 10]
    at += 11
    const bytes = blocks()
    const [clear, end] = [1 << least, (1 << least) + 1]
    let [size, bit] = [least + 1, 0]
    let book: number[][] = []
    let last: number[] | null = null
    const pixels: number[] = []
    for (;;) {
      let code = 0
      for (let i = 0; i < size; i++, bit++) code |= ((bytes[bit >> 3] >> (bit & 7)) & 1) << i
      if (code === end) break
      if (code === clear) {
        book = Array.from({ length: end + 1 }, (_, i) => [i])
        size = least + 1
        last = null
        continue
      }
      const word: number[] = book[code] ?? [...last!, last![0]]
      if (last) book.push([...last, word[0]])
      if (book.length === 1 << size && size < 12) size++
      pixels.push(...word)
      last = word
    }
    frames.push({ delay: control.delay, disposal: control.disposal, pixels: pixels.map((i) => (i === control.clear ? null : table[i])) })
  }
  return { header: text(0, 6), width, height, loops, frames }
}

test("what goes in comes out: every frame, larger, with holes in it, for ever", () => {
  const a = ["#ff0000", null, null, "#00ff00"]
  const b = [null, "#0000ff", "#ff0000", null]
  const gif = decode(encodeGif([a, b], 2, 3, 100))
  expect(gif).toMatchObject({ header: "GIF89a", width: 6, height: 6, loops: 0 })
  expect(gif.frames).toHaveLength(2)
  gif.frames.forEach(({ delay, disposal, pixels }, i) => {
    expect(delay).toBe(10)
    // Each frame is wiped before the next, or the holes would show the last one.
    expect(disposal).toBe(2)
    expect(pixels).toEqual(Array.from({ length: 36 }, (_, at) => [a, b][i][Math.floor(Math.floor(at / 6) / 3) * 2 + Math.floor((at % 6) / 3)]))
  })
})

test("a large picture without order fills the book of codes more than once", () => {
  const color = (n: number) => `#${((n * 7919) % 199).toString(16).padStart(2, "0").repeat(3)}`
  const cells = Array.from({ length: 100 * 100 }, (_, i) => color(i * i))
  expect(decode(encodeGif([cells], 100, 1, 100)).frames[0].pixels).toEqual(cells)
})

test("of too many colours the rare ones become the nearest", () => {
  const cells = Array.from({ length: 400 }, (_, i) => `#${i.toString(16).padStart(6, "0")}`)
  const { frames } = decode(encodeGif([cells], 20, 1, 100))
  frames[0].pixels.forEach((color, i) => {
    const blue = (c: string) => parseInt(c.slice(3), 16)
    expect(color).not.toBeNull()
    expect(Math.abs(blue(color!) - blue(cells[i]))).toBeLessThan(260)
  })
})
