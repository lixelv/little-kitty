import type { OwnThing } from "../cat/own"
import { copyOf, SIMPLE } from "./model"

/* A thing that was drawn in the editor as a line of THINGS in things.ts. Only `art/entry.mjs` uses it. */

type Pair = readonly [dark: string, light: string]
/** The inks that the app's own things are drawn with. */
const INKS: ReadonlyMap<string, Pair> = new Map(SIMPLE.flatMap((id) => Object.entries(copyOf(id).colors)))

const channels = (pair: Pair) => pair.flatMap((color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)))
const apart = (a: Pair, b: Pair) => channels(a).reduce((sum, value, i) => sum + (value - channels(b)[i]) ** 2, 0)
const nearest = (pair: Pair) => [...INKS].reduce((best, ink) => (apart(ink[1], pair) < apart(best[1], pair) ? ink : best))

const isEmpty = (line: string) => /^\.*$/.test(line)
/** As a neck is seen under a chin: as many rows as there are above the keyboard. */
const FOLDED = 3

/** The line itself, and what there is to say about it. */
export function entryOf(id: string, thing: OwnThing): { entry: string; notes: string[] } {
  const [look, ...others] = thing.looks
  if (look.pieces.length !== 1) throw new Error("It must have one piece.")
  const [piece] = look.pieces
  if (piece.on !== "head" && piece.on !== "neck") throw new Error("It must hang on the head or on the neck.")
  if (piece.behind) throw new Error("It is behind the cat.")
  if (piece.frames.length > 1) throw new Error("It has more than one frame, and a thing of the app stands still.")
  const neck = piece.on === "neck"
  const drawn = [piece.frames[0], ...(neck && piece.lying ? [piece.lying] : [])]
  const lines = drawn.flat().filter((line) => !isEmpty(line))
  if (!lines.length) throw new Error("It is empty.")
  if (neck && piece.y < 0) throw new Error("Some of it is above the neck.")

  const notes = [`Its name goes into src/texts, under "things": ${JSON.stringify(thing.name)}.`]
  const inks = new Map<string, string>()
  for (const letter of new Set(lines.join("").replaceAll(".", ""))) {
    const pair = { ...thing.colors, ...look.colors }[letter]
    const [ink, its] = nearest(pair)
    inks.set(letter, ink)
    if (apart(pair, its)) notes.push(`There is no ink ${pair.join(" and ")}: "${ink}", ${its.join(" and ")}, is the nearest.`)
  }
  if (others.length) notes.push(`Only its first look is here. The others go into its variants: ${others.map(({ name }) => name).join(", ")}.`)
  if (thing.moves.length) notes.push("Its movements are left out.")

  // Without the empty edges; on the neck the rows above it count.
  const from = Math.min(...lines.map((line) => line.search(/[^.]/)))
  const to = Math.max(...lines.map((line) => line.trimEnd().replace(/\.+$/, "").length))
  const inked = (art: readonly string[]) => art.slice(0, art.findLastIndex((line) => !isEmpty(line)) + 1).map((line) => [...line.slice(from, to)].map((c) => inks.get(c) ?? ".").join(""))
  const lowered = (art: string[]) => [...Array<string>(piece.y).fill(".".repeat(to - from)), ...art]
  const start = `  ${/^[a-z]+$/.test(id) ? id : JSON.stringify(id)}: new ${neck ? "OnNeck" : "OnHead"}(${piece.x + from}, `
  const written = (art: readonly string[]) => `[${art.map((line) => JSON.stringify(line)).join(", ")}]`
  if (neck) {
    const art = lowered(inked(piece.frames[0]))
    return { entry: `${start}${written(art)}, ${written(piece.lying ? lowered(inked(piece.lying)) : art.slice(0, FOLDED))}),`, notes }
  }
  const art = inked(piece.frames[0])
  const last = piece.y + art.length - 1
  return { entry: `${start}${written(art.slice(art.findIndex((line) => !isEmpty(line))))}${last ? `, ${last}` : ""}),`, notes }
}
