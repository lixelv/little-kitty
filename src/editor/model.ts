import { cornerOf, inkOf } from "../cat/cat-art"
import { COLS, LEFT, ROWS } from "../cat/grid"
import type { Hook, OwnColors, OwnLook, OwnMove, OwnPiece, OwnThing } from "../cat/own"
import { NECK, OnHead, OnNeck, THINGS, type Art, type Dye, type Pose, type StyledId, type Thing, type ThingId } from "../cat/things"
import { isOwn, type DrawnId, type Opened, type Part, type PrizeId } from "../rules"
import { lookName, t } from "../texts"

/* What the editor does to a thing. Each gives a new copy, and each copy is one that cat-core accepts. */

/** As in things.rs. */
export const MOST = { looks: 12, moves: 24, frames: 24, pieces: 12, colors: 24, name: 40 } as const

/** A look or a movement: by its place in the list. */
export type Place = { kind: "looks" | "moves"; index: number }
/** One of its pictures; -1 is the one for the cat that lies. */
export type FrameNo = number
export const LYING = -1
/** A cell of the canvas, where the cat sits. */
export type Cell = readonly [x: number, y: number]
export type Letter = string | null

const replaced = <T>(list: readonly T[], at: number, by: T) => list.map((one, i) => (i === at ? by : one))
const without = <T>(list: readonly T[], at: number) => list.filter((_, i) => i !== at)

export const partOf = (thing: OwnThing, { kind, index }: Place): OwnLook | OwnMove => thing[kind][index]
export const piecesOf = (thing: OwnThing, place: Place) => partOf(thing, place)?.pieces ?? []
const withPieces = (thing: OwnThing, { kind, index }: Place, pieces: OwnPiece[]): OwnThing =>
  kind === "looks" ? { ...thing, looks: replaced(thing.looks, index, { ...thing.looks[index], pieces }) } : { ...thing, moves: replaced(thing.moves, index, { ...thing.moves[index], pieces }) }

/* Pictures. While it is worked on, one is a map of its cells, from the corner of what it hangs on. */

type Sheet = Map<string, string>
const key = (x: number, y: number) => `${x},${y}`
const cellOf = (at: string) => at.split(",").map(Number) as [number, number]

const sheetOf = (art: Art, { x, y }: OwnPiece): Sheet => new Map(art.flatMap((line, r) => [...line].flatMap((c, i) => (c === "." ? [] : [[key(x + i, y + r), c] as const]))))

/** The smallest box that has them all in it. An empty piece stays where it was. */
function pieceOf(piece: OwnPiece, sheets: readonly Sheet[], lying?: Sheet): OwnPiece {
  const all = [...sheets, ...(lying ? [lying] : [])].flatMap((sheet) => [...sheet.keys()].map(cellOf))
  const [xs, ys] = [all.map(([x]) => x), all.map(([, y]) => y)]
  const [x, y] = all.length ? [Math.min(...xs), Math.min(...ys)] : [piece.x, piece.y]
  const [w, h] = all.length ? [Math.max(...xs) - x + 1, Math.max(...ys) - y + 1] : [0, 0]
  const drawn = (sheet: Sheet) => Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, i) => sheet.get(key(x + i, y + r)) ?? ".").join(""))
  const { lying: _, ...rest } = piece
  return { ...rest, x, y, frames: sheets.map(drawn), ...(lying && { lying: drawn(lying) }) }
}

function edit(thing: OwnThing, place: Place, at: number, frame: FrameNo, change: (sheet: Sheet, corner: Cell) => Sheet): OwnThing {
  const pieces = level(piecesOf(thing, place))
  const piece = pieces[at]
  if (!piece || frame >= piece.frames.length) return thing
  const corner = cornerOf(piece.on)
  const sheets = piece.frames.map((art, i) => (i === frame ? change(sheetOf(art, piece), corner) : sheetOf(art, piece)))
  const lying = frame === LYING ? change(sheetOf(piece.lying ?? [], piece), corner) : piece.lying && sheetOf(piece.lying, piece)
  const fits = ({ frames: [art] }: OwnPiece) => art.length <= ROWS && (art[0]?.length ?? 0) <= COLS
  let next = pieceOf(piece, sheets, lying)
  // One that is half out of the canvas may not grow over the whole of it: what nobody sees there goes.
  const seen = (sheet: Sheet): Sheet => new Map([...sheet].filter(([at]) => inside([cellOf(at)[0] + corner[0], cellOf(at)[1] + corner[1]])))
  if (!fits(next)) next = pieceOf(piece, sheets.map(seen), lying && seen(lying))
  if (!fits(next)) return thing
  return withPieces(thing, place, replaced(pieces, at, next))
}

/** What the picture has in this cell of the canvas. */
export function letterAt(thing: OwnThing, place: Place, at: number, frame: FrameNo, [x, y]: Cell): Letter {
  const piece = piecesOf(thing, place)[at]
  if (!piece) return null
  const [left, top] = cornerOf(piece.on)
  const art = frame === LYING ? (piece.lying ?? []) : piece.frames[frame % piece.frames.length]
  const letter = art[y - top - piece.y]?.[x - left - piece.x]
  return letter && letter !== "." ? letter : null
}

/** The piece that has something in this cell: the one that is worked on, or else the topmost. */
export function pieceUnder(thing: OwnThing, place: Place, at: number, frame: FrameNo, cell: Cell): number | null {
  if (letterAt(thing, place, at, frame, cell)) return at
  const top = piecesOf(thing, place).findLastIndex((_, i) => letterAt(thing, place, i, frame, cell))
  return top < 0 ? null : top
}

/** The same cell on the other side of the face. */
export const mirrored = ([x, y]: Cell): Cell => [2 * (LEFT + 6) - x, y]
const inside = ([x, y]: Cell) => x >= 0 && x < COLS && y >= 0 && y < ROWS

/** Null wipes them out. */
export const paint = (thing: OwnThing, place: Place, at: number, frame: FrameNo, cells: readonly Cell[], letter: Letter) =>
  edit(thing, place, at, frame, (sheet, [left, top]) => {
    for (const [x, y] of cells.filter(inside)) {
      if (letter) sheet.set(key(x - left, y - top), letter)
      else sheet.delete(key(x - left, y - top))
    }
    return sheet
  })

/** All the cells of one colour, or empty ones, that touch each other and this one. */
export function area(thing: OwnThing, place: Place, at: number, frame: FrameNo, from: Cell): Cell[] {
  const is = letterAt(thing, place, at, frame, from)
  const seen = new Map([[key(...from), from]])
  for (const [x, y] of seen.values()) for (const next of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as Cell[])
    if (inside(next) && !seen.has(key(...next)) && letterAt(thing, place, at, frame, next) === is) seen.set(key(...next), next)
  return [...seen.values()]
}
export const fill = (thing: OwnThing, place: Place, at: number, frame: FrameNo, from: Cell, letter: Letter) => paint(thing, place, at, frame, area(thing, place, at, frame, from), letter)

/** Null moves all the pictures of the piece. */
export function shift(thing: OwnThing, place: Place, at: number, frame: FrameNo | null, dx: number, dy: number): OwnThing {
  const moved = (sheet: Sheet) => new Map([...sheet].map(([at, c]) => [key(cellOf(at)[0] + dx, cellOf(at)[1] + dy), c]))
  const next = frame === null
    ? withPieces(thing, place, piecesOf(thing, place).map((piece, i) => (i === at ? { ...piece, x: piece.x + dx, y: piece.y + dy } : piece)))
    : edit(thing, place, at, frame, moved)
  // Not out of the picture for ever.
  const piece = piecesOf(next, place)[at]
  const [left, top] = piece ? cornerOf(piece.on) : [0, 0]
  const [w, h] = [Math.max(0, ...(piece?.frames ?? []).map((art) => art[0]?.length ?? 0)), Math.max(0, ...(piece?.frames ?? []).map((art) => art.length))]
  return piece && left + piece.x + Math.max(1, w) > 0 && left + piece.x < COLS && top + piece.y + Math.max(1, h) > 0 && top + piece.y < ROWS && w <= COLS && h <= ROWS ? next : thing
}

/* Frames: all the pieces of a look have as many. */

export const framesOf = (pieces: readonly OwnPiece[]) => Math.max(1, ...pieces.map((piece) => piece.frames.length))
const level = (pieces: readonly OwnPiece[]): OwnPiece[] => {
  const count = framesOf(pieces)
  return pieces.map((piece) => (piece.frames.length === count ? piece : { ...piece, frames: Array.from({ length: count }, (_, i) => piece.frames[i % piece.frames.length]) }))
}
/** Another one after this, the same at first. */
export function addFrame(thing: OwnThing, place: Place, frame: number): OwnThing {
  const pieces = level(piecesOf(thing, place))
  if (!pieces.length || framesOf(pieces) >= MOST.frames) return thing
  return withPieces(thing, place, pieces.map((piece) => ({ ...piece, frames: [...piece.frames.slice(0, frame + 1), piece.frames[frame], ...piece.frames.slice(frame + 1)] })))
}
export function dropFrame(thing: OwnThing, place: Place, frame: number): OwnThing {
  const pieces = level(piecesOf(thing, place))
  return framesOf(pieces) < 2 ? thing : withPieces(thing, place, pieces.map((piece) => ({ ...piece, frames: without(piece.frames, frame) })))
}
export function moveFrame(thing: OwnThing, place: Place, from: number, to: number): OwnThing {
  const pieces = level(piecesOf(thing, place))
  if (to < 0 || to >= framesOf(pieces)) return thing
  return withPieces(thing, place, pieces.map((piece) => {
    const rest = without(piece.frames, from)
    return { ...piece, frames: [...rest.slice(0, to), piece.frames[from], ...rest.slice(to)] }
  }))
}

/* Pieces. */

export const PART: Record<Hook, Part> = { head: "top", face: "face", "ear-left": "ears", "ear-right": "ears", neck: "neck", "paw-left": "paws", "paw-right": "paws", side: "side" }
/** What hangs on the other side of the cat. */
const ACROSS: Partial<Record<Hook, Hook>> = { "ear-left": "ear-right", "ear-right": "ear-left", "paw-left": "paw-right", "paw-right": "paw-left" }
/** The piece that these cells go to on the side where `cell` is: of the two ears and of the two paws each has its own. */
export function pieceAt(thing: OwnThing, place: Place, at: number, [x]: Cell): number {
  const pieces = piecesOf(thing, place)
  const on = pieces[at]?.on
  const across = on && ACROSS[on]
  if (!across || x === LEFT + 6 || x < LEFT + 6 === on.endsWith("left")) return at
  const other = pieces.findIndex((piece) => piece.on === across)
  return other < 0 ? at : other
}
/** A thing takes the part that its piece hangs on; the user can say otherwise. */
const taking = (thing: OwnThing, on: Hook): OwnThing => (thing.parts.includes(PART[on]) ? thing : { ...thing, parts: [...thing.parts, PART[on]] })

export function addPiece(thing: OwnThing, place: Place, on: Hook): OwnThing {
  const pieces = level(piecesOf(thing, place))
  if (pieces.length >= MOST.pieces) return thing
  return taking(withPieces(thing, place, [...pieces, { on, x: 0, y: 0, frames: Array(framesOf(pieces)).fill([]) }]), on)
}
export const dropPiece = (thing: OwnThing, place: Place, at: number) => withPieces(thing, place, without(piecesOf(thing, place), at))
/** Hung on something else it stays where it is seen. */
export function hangPiece(thing: OwnThing, place: Place, at: number, on: Hook): OwnThing {
  const piece = piecesOf(thing, place)[at]
  const [[x0, y0], [x1, y1]] = [cornerOf(piece.on), cornerOf(on)]
  return taking(withPieces(thing, place, replaced(piecesOf(thing, place), at, { ...piece, on, x: piece.x + x0 - x1, y: piece.y + y0 - y1 })), on)
}
export const putBehind = (thing: OwnThing, place: Place, at: number, behind: boolean) => {
  const { behind: _, ...piece } = piecesOf(thing, place)[at]
  return withPieces(thing, place, replaced(piecesOf(thing, place), at, behind ? { ...piece, behind } : piece))
}
/** A picture of its own for the cat that lies, or none. */
export function setLying(thing: OwnThing, place: Place, at: number, on: boolean): OwnThing {
  const { lying: _, ...piece } = piecesOf(thing, place)[at]
  return withPieces(thing, place, replaced(piecesOf(thing, place), at, on ? { ...piece, lying: piece.frames[0] } : piece))
}

const allPieces = (thing: OwnThing) => [...thing.looks, ...thing.moves].flatMap(({ pieces }) => pieces)
/** The parts that its pieces take. */
const heldBy = (thing: OwnThing): ReadonlySet<Part> => new Set(allPieces(thing).map(({ on }) => PART[on]))
/** After a change: a part goes with the last piece that hung there, whoever took it. There is always one part. */
export function letGo(before: OwnThing, next: OwnThing): OwnThing {
  const [had, has] = [heldBy(before), heldBy(next)]
  const parts = next.parts.filter((part) => !had.has(part) || has.has(part))
  return parts.length && parts.length < next.parts.length ? { ...next, parts } : next
}

/* Looks and movements. */

/** Is there more to it than one still picture? */
export const usesMore = (thing: OwnThing) =>
  thing.looks.length > 1 || thing.moves.length > 0 || (!isFlat(thing) && thing.looks.some(({ by, pieces }) => by || pieces.length !== 1 || pieces.some(({ frames, lying, behind }) => frames.length > 1 || lying || behind)))

function freeId(taken: readonly { id: string }[], stem: string) {
  for (let n = taken.length + 1; ; n++) if (!taken.some(({ id }) => id === `${stem}-${n}`)) return `${stem}-${n}`
}
/** A copy of this one, to change. */
export function addLook(thing: OwnThing, from: number): OwnThing {
  if (thing.looks.length >= MOST.looks) return thing
  const id = freeId(thing.looks, "look")
  return { ...thing, looks: [...thing.looks, { ...thing.looks[from], id, name: t.editor.lookNo(id.slice(5)) }] }
}
/** With the movements to it and from it. The first one is the usual one, and there is always one. */
export function dropLook(thing: OwnThing, at: number): OwnThing {
  if (thing.looks.length < 2) return thing
  const { id } = thing.looks[at]
  return { ...thing, looks: without(thing.looks, at), moves: thing.moves.filter(({ from, to }) => from !== id && to !== id) }
}
/** Null if there cannot be such a name. */
export const named = (name: string) => (name.trim() && [...name.trim()].length <= MOST.name ? name.trim() : null)
export const renameLook = (thing: OwnThing, at: number, name: string): OwnThing => ({ ...thing, looks: replaced(thing.looks, at, { ...thing.looks[at], name: named(name) ?? thing.looks[at].name }) })
export function fillUp(thing: OwnThing, at: number, on: boolean): OwnThing {
  const { by: _, ...look } = thing.looks[at]
  return { ...thing, looks: replaced(thing.looks, at, on ? { ...look, by: "fill" } : look) }
}

/** Between two looks, or played by itself. It begins with the picture that is there before it. */
export function addMove(thing: OwnThing, between?: readonly [from: string, to: string]): OwnThing {
  if (thing.moves.length >= MOST.moves || (between && thing.moves.some(({ from, to }) => from === between[0] && to === between[1]))) return thing
  const before = thing.looks.find(({ id }) => id === between?.[0]) ?? thing.looks[0]
  const pieces = before.pieces.map((piece) => ({ ...piece, frames: [piece.frames[0]] }))
  return { ...thing, moves: [...thing.moves, { id: freeId(thing.moves, "move"), ...(between && { from: between[0], to: between[1] }), pieces }] }
}
export const dropMove = (thing: OwnThing, at: number): OwnThing => ({ ...thing, moves: without(thing.moves, at) })

/* Colours. */

const LETTERS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
/** The letter of the new one, too. */
export function addColor(thing: OwnThing, pair: readonly [string, string]): [OwnThing, string] | null {
  const letter = [...LETTERS].find((letter) => !(letter in thing.colors))
  return letter && Object.keys(thing.colors).length < MOST.colors ? [{ ...thing, colors: { ...thing.colors, [letter]: [...pair] } }, letter] : null
}
export const colorsAt = (thing: OwnThing, look: number | null): OwnColors => ({ ...thing.colors, ...(look === null ? {} : thing.looks[look]?.colors) })
/** With a `look` only that one has it. */
export function setColor(thing: OwnThing, letter: string, pair: readonly [string, string], look: number | null = null): OwnThing {
  if (look === null) return { ...thing, colors: { ...thing.colors, [letter]: [...pair] } }
  return { ...thing, looks: replaced(thing.looks, look, { ...thing.looks[look], colors: { ...thing.looks[look].colors, [letter]: [...pair] } }) }
}
/** Has this look a colour of its own there? */
export const hasOwnColor = (thing: OwnThing, letter: string, look: number) => letter in (thing.looks[look].colors ?? {})
/** The look has the colour of the thing again. */
export function shareColor(thing: OwnThing, letter: string, at: number): OwnThing {
  const { colors, ...look } = thing.looks[at]
  const rest = Object.fromEntries(Object.entries(colors ?? {}).filter(([other]) => other !== letter))
  return { ...thing, looks: replaced(thing.looks, at, Object.keys(rest).length ? { ...look, colors: rest } : look) }
}
/** How many cells are painted with it, in all the pictures. */
export const cellsOf = (thing: OwnThing, letter: string) => allPieces(thing).flatMap(({ frames, lying }) => [...frames.flat(), ...(lying ?? [])]).reduce((sum, line) => sum + line.split(letter).length - 1, 0)
/** What was painted with it is empty now. */
export function dropColor(thing: OwnThing, letter: string): OwnThing {
  const wiped = (art: string[]) => art.map((line) => line.replaceAll(letter, "."))
  const clean = <T extends { pieces: OwnPiece[] }>(part: T): T => ({ ...part, pieces: part.pieces.map((piece) => ({ ...piece, frames: piece.frames.map(wiped), ...(piece.lying && { lying: wiped(piece.lying) }) })) })
  const rest = (colors: OwnColors) => Object.fromEntries(Object.entries(colors).filter(([other]) => other !== letter))
  return { ...thing, colors: rest(thing.colors), looks: thing.looks.map((look) => ({ ...clean(look), ...(look.colors && { colors: rest(look.colors) }) })), moves: thing.moves.map(clean) }
}

export const hasDesk = (thing: OwnThing) => thing.parts.includes("desk")
/** A keyboard and nothing else: there is no picture. */
export const isFlat = (thing: OwnThing) => hasDesk(thing) && allPieces(thing).length === 0
/** The letters are those of desks.ts, the colours those of the usual keyboard. */
const PLAIN_DESK: OwnColors = Object.fromEntries(["o", "k", "K", "P"].map((letter) => [letter, inkOf(letter)]))
/** Whatever was painted with one letter is painted with another. */
function relettered(thing: OwnThing, from: string, to: string): OwnThing {
  const art = (art: string[]) => art.map((line) => line.replaceAll(from, to))
  const again = <T extends { pieces: OwnPiece[] }>(part: T): T => ({ ...part, pieces: part.pieces.map((piece) => ({ ...piece, frames: piece.frames.map(art), ...(piece.lying && { lying: art(piece.lying) }) })) })
  const colors = (colors: OwnColors) => Object.fromEntries(Object.entries(colors).map(([letter, pair]) => [letter === from ? to : letter, pair]))
  return { ...thing, colors: colors(thing.colors), looks: thing.looks.map((look) => ({ ...again(look), ...(look.colors && { colors: colors(look.colors) }) })), moves: thing.moves.map(again) }
}
/** Its keyboard has colours of its own: a picture that has the same letters gives them up. */
function withDesk(thing: OwnThing): OwnThing {
  let next = thing
  for (const letter of Object.keys(PLAIN_DESK)) {
    if (!(letter in next.colors)) continue
    const free = [...LETTERS].find((other) => !(other in next.colors) && !(other in PLAIN_DESK))!
    next = cellsOf(next, letter) ? relettered(next, letter, free) : dropColor(next, letter)
  }
  const colors = { ...next.colors, ...PLAIN_DESK }
  return Object.keys(colors).length <= MOST.colors ? { ...next, colors } : thing
}
const withoutDesk = (thing: OwnThing) => Object.keys(PLAIN_DESK).reduce((next, letter) => (cellsOf(next, letter) ? next : dropColor(next, letter)), thing)
/** Can the colour go? */
export const isDeskColor = (thing: OwnThing, letter: string) => hasDesk(thing) && letter in PLAIN_DESK

/** There is always one part, and a keyboard needs room for its colours. */
export const canToggle = (thing: OwnThing, part: Part) => togglePart(thing, part) !== thing
export const togglePart = (thing: OwnThing, part: Part): OwnThing => {
  const has = thing.parts.includes(part)
  const parts = has ? thing.parts.filter((other) => other !== part) : [...thing.parts, part]
  if (!parts.length) return thing
  if (part !== "desk") return { ...thing, parts }
  if (has) return { ...withoutDesk(thing), parts }
  const next = withDesk(thing)
  return next === thing ? thing : { ...next, parts }
}

/* What to begin with. */

/** This name, or with a number if there is such a thing already. */
export function freeName(name: string, taken: readonly string[]) {
  for (let n = 1; ; n++) {
    const next = n > 1 ? `${name} ${n}` : name
    if (!taken.includes(next)) return next
  }
}

/** Where a thing can go: everywhere but into the fire. */
export const TAKES = ["top", "ears", "face", "neck", "paws", "side", "desk"] as const satisfies readonly Part[]
export type Takes = (typeof TAKES)[number]
const HOOKS: Record<Exclude<Takes, "desk">, readonly Hook[]> = { top: ["head"], ears: ["ear-left", "ear-right"], face: ["face"], neck: ["neck"], paws: ["paw-left", "paw-right"], side: ["side"] }

export const blank = (part: Takes = "top"): OwnThing => (part === "desk" ? blankDesk() : {
  format: 1,
  name: t.editor.newThing,
  parts: [part],
  colors: { a: ["#f5d90a", "#f5d90a"], b: ["#da2f35", "#da2f35"], x: ["#000000", "#a1a1a1"], w: ["#ffffff", "#ffffff"] },
  looks: [{ id: "usual", name: t.editor.usual, pieces: HOOKS[part].map((on) => ({ on, x: 0, y: 0, frames: [[]] })) }],
  moves: [],
})
/** The letters are those of desks.ts. */
export const blankDesk = (): OwnThing => ({
  format: 1,
  name: t.editor.newDesk,
  parts: ["desk"],
  colors: { o: ["#171717", "#454545"], k: ["#454545", "#666666"], K: ["#8f8f8f", "#a1a1a1"], P: ["#ff990a", "#ff990a"] },
  looks: [{ id: "usual", name: t.editor.usual, pieces: [] }],
  moves: [],
})

/** The app's things that are pictures and nothing else: only these can be changed. What the app itself brings to life is not among them, and nor are the keyboards. */
export const SIMPLE = (Object.keys(THINGS) as ThingId[]).filter((id) => {
  const thing: Thing = THINGS[id]
  return thing instanceof OnHead || thing instanceof OnNeck
})
export const isSimple = (id: string): id is ThingId => (SIMPLE as readonly string[]).includes(id)
/** Is it one of the looks that the thing came with? */
export const isTheirs = (id: DrawnId, look: string) => isSimple(id) && (look === "usual" || look in (THINGS[id] as Thing).variants)
/** Another one, of the user's own. */
export const copyOf = (id: ThingId): OwnThing => ({ ...readyOf(id), name: t.editor.copy(t.things[id]) })
/** The looks of a thing of the app that are still locked are nobody's to change. They are drawn as they came, once they are open. */
export function withOpen(id: DrawnId, thing: OwnThing, opened: Opened): OwnThing {
  if (isOwn(id)) return thing
  const looks = thing.looks.filter((look, i) => i === 0 || opened(`${id}-${look.id}` as PrizeId))
  const has = (id?: string) => id === undefined || looks.some((look) => look.id === id)
  return looks.length === thing.looks.length ? thing : { ...thing, looks, moves: thing.moves.filter(({ from, to }) => has(from) && has(to)) }
}
/** One of the app's as it came, in the form of a file. All of them are in app-things.json, for cat-core. */
export function readyOf(id: ThingId): OwnThing {
  const thing: Thing = THINGS[id]
  const neck = thing instanceof OnNeck
  const styled = Object.keys(thing.variants).length > 0
  const drawn = (lies: boolean) => {
    let got: { art: Art; x: number; y: number } | null = null
    // Room enough for all of it.
    const pose: Pose = { left: 0, top: 0, desk: ROWS, lies }
    thing.draw((art, x, y) => (got = { art, x, y }), pose)
    return got as unknown as { art: Art; x: number; y: number }
  }
  const { art, x, y } = drawn(false)
  const piece: OwnPiece = { on: neck ? "neck" : "head", x, y: y - (neck ? NECK : 0), frames: [[...art]], ...(neck && { lying: [...drawn(true).art] }) }
  const letters = [...new Set([...art, ...(piece.lying ?? [])].join("").replaceAll(".", ""))]
  const inks = (dye: Dye) => Object.fromEntries(Object.entries(dye).filter(([letter]) => letters.includes(letter)).map(([letter, [dark, light]]) => [letter, [dark, light] as [string, string]]))
  return {
    format: 1,
    name: t.things[id],
    parts: [neck ? "neck" : "top"],
    colors: Object.fromEntries(letters.map((letter) => [letter, inkOf(letter)])),
    looks: [{ id: "usual", name: styled ? lookName(id as StyledId, "plain") : t.editor.usual, pieces: [piece] }, ...Object.entries(thing.variants).map(([style, { dye }]) => ({ id: style, name: lookName(id as StyledId, style), pieces: [piece], colors: inks(dye) }))],
    moves: [],
  }
}

/* What was done, to go back. */

export interface History {
  past: readonly OwnThing[]
  now: OwnThing
  future: readonly OwnThing[]
}
const REMEMBERS = 200
export const begin = (now: OwnThing): History => ({ past: [], now, future: [] })
/** `same`: it goes on with the last step, as a stroke does. */
export const did = ({ past, now }: History, next: OwnThing, same = false): History => ({ past: same && past.length ? past : [...past, now].slice(-REMEMBERS), now: next, future: [] })
export const undo = ({ past, now, future }: History): History => (past.length ? { past: past.slice(0, -1), now: past.at(-1)!, future: [now, ...future] } : { past, now, future })
export const redo = ({ past, now, future }: History): History => (future.length ? { past: [...past, now], now: future[0], future: future.slice(1) } : { past, now, future })
