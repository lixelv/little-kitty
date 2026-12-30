import type { AllOrders, DrawnId, Part } from "../rules"
import type { CatView } from "./cat-art"
import type { Art, Dye } from "./things"

/*
 * Things of the user's own, and the app's own that the user has changed: only data, checked by `OwnThing` in cat-core before it
 * comes here. This picks the picture for the moment, `cat-art.ts` hangs it on the cat.
 */

/** What a piece hangs on, and follows in every pose. On the face it lies over the eyes, too, as glasses do. */
export type Hook = "head" | "face" | "ear-left" | "ear-right" | "neck" | "paw-left" | "paw-right" | "side"
/** `x` and `y` are from the corner of what it hangs on. */
export interface OwnPiece {
  on: Hook
  x: number
  y: number
  frames: string[][]
  /** Instead of them all when the cat has its chin on the keyboard. */
  lying?: string[]
  behind?: boolean
}
export type OwnColors = Record<string, [dark: string, light: string]>
export interface OwnLook {
  id: string
  name: string
  pieces: OwnPiece[]
  /** What chooses the frame, if not the time. */
  by?: "fill"
  /** Instead of the thing's own ones, for some letters. */
  colors?: OwnColors
}
/** Goes from one look to another, or, without them, is played when a trigger says so. */
export interface OwnMove {
  id: string
  from?: string
  to?: string
  pieces: OwnPiece[]
}
/** The same as `OwnThing` in cat-core. */
export interface OwnThing {
  format: 1
  name: string
  parts: Part[]
  colors: OwnColors
  looks: OwnLook[]
  moves: OwnMove[]
}
export type OwnThings = Readonly<Partial<Record<DrawnId, OwnThing>>>

/** One thing at one moment. */
export interface OwnFrame {
  pieces: readonly { on: Hook; x: number; y: number; art: Art; lying?: Art; behind?: boolean }[]
  dye: Dye
  /** It is a keyboard, too: that has only colours. */
  desk?: boolean
}
export type OwnFrames = Readonly<Partial<Record<DrawnId, OwnFrame>>>

export const OWN_FRAME_MS = 100
/** One that was taken off is still seen for a while. */
const GONE_MS = 1000

const lookOf = (thing: OwnThing, id?: string | null) => thing.looks.find((look) => look.id === id) ?? thing.looks[0]
const longest = (pieces: readonly OwnPiece[]) => Math.max(1, ...pieces.map((piece) => piece.frames.length))

/** `frame` chooses a frame of so many. */
function pictureOf(thing: OwnThing, look: OwnLook, pieces: readonly OwnPiece[], frame: (count: number) => number): OwnFrame {
  return {
    pieces: pieces.map(({ frames, ...piece }) => ({ ...piece, art: frames[frame(frames.length)] })),
    dye: { ...thing.colors, ...look.colors },
    ...(thing.parts.includes("desk") && { desk: true }),
  }
}
const lookAt = (thing: OwnThing, look: OwnLook, frame: number, fill: number) =>
  pictureOf(thing, look, look.pieces, (count) => (look.by === "fill" ? Math.round(Math.max(0, Math.min(1, fill)) * (count - 1)) : frame % count))

/** Where nothing moves: the first picture, or all that there is of one that fills up. */
export function stillOf(thing: OwnThing, look?: string | null): OwnFrame {
  return lookAt(thing, lookOf(thing, look), 0, 1)
}
/** One picture of a movement; a piece with fewer of them stays at its last. */
export function moveAt(thing: OwnThing, move: OwnMove, frame: number, look?: string | null): OwnFrame {
  return pictureOf(thing, lookOf(thing, move.to ?? look), move.pieces, (count) => Math.min(frame, count - 1))
}

interface Playing {
  look: string
  since: number
  move: { move: OwnMove; since: number } | null
  /** When it was last on the cat, by the clock on the wall. */
  seen: number
}

/** Brings them to life: each is as it was ordered, and gets there by its own movements. */
export function createOwn() {
  const playing = new Map<DrawnId, Playing>()
  /** The last movement that was ordered from each. Whatever was before the page is not played. */
  let heard: Map<string, number> | null = null
  let last: number | null = null
  /** It stands still while the cat sleeps. */
  let clock = 0

  /** `looks` says how each is to look; without a word it is as at first. */
  return (view: CatView, things: OwnThings, looks: Readonly<Partial<Record<string, string>>>, orders: AllOrders, now: number): CatView => {
    const asleep = view.state === "rest" && !view.act
    if (!asleep) clock += now - (last ?? now)
    last = now
    const news = new Map(Object.entries(orders).flatMap(([id, { play }]) => (play ? [[id, play[1]] as const] : [])))
    const before = heard ?? news
    heard = new Map([...before, ...news])

    const own: Partial<Record<DrawnId, OwnFrame>> = {}
    for (const id of Object.keys(things) as DrawnId[]) {
      const thing = things[id]!
      const on = view.wear.includes(id)
      let it = playing.get(id)
      if (!on && (!it || now - it.seen > GONE_MS)) {
        playing.delete(id)
        continue
      }
      const look = on ? lookOf(thing, looks[id]) : lookOf(thing, it!.look)
      if (!it) playing.set(id, (it = { look: look.id, since: clock, move: null, seen: now }))
      if (on) it.seen = now
      if (it.look !== look.id) {
        // Whatever it was in the middle of is cut short.
        const move = thing.moves.find(({ from, to }) => from === it.look && to === look.id)
        Object.assign(it, { look: look.id, since: clock, move: move ? { move, since: clock } : null })
      }
      const play = orders[id]?.play
      if (on && play && before.get(id) !== play[1]) {
        const move = thing.moves.find((move) => move.id === play[0] && move.from === undefined)
        if (move) it.move = { move, since: clock }
      }
      if (it.move) {
        const frame = Math.floor((clock - it.move.since) / OWN_FRAME_MS)
        const { move } = it.move
        if (!asleep && move.pieces.length && frame < longest(move.pieces)) {
          own[id] = moveAt(thing, move, frame, look.id)
          continue
        }
        it.move = null
        it.since = clock
      }
      own[id] = lookAt(thing, look, Math.floor((clock - it.since) / OWN_FRAME_MS), orders[id]?.fill ?? 0)
    }
    return { ...view, own }
  }
}
