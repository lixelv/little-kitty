import type { DrawnId, FireKind, Part } from "../rules"
import { CatFire, COLS, drawCat, ROWS, type Accessory, type CatView } from "./cat-art"
import type { Coat } from "./coats"
import { isDesk } from "./desks"
import type { OwnFrame, OwnFrames } from "./own"
import { isThing, OnNeck, split, THINGS } from "./things"

/* A still picture of the cat in one thing, to choose it by. */

/** The head with room for a hat, higher up, below the eyes, the keyboard, or what stands beside that. */
export type View = "head" | "above" | "body" | "desk" | "side"
/** Where to look at a part of the cat that has nothing on. */
export const viewOf = (part: Part): View => (part === "neck" || part === "paws" ? "body" : part === "desk" || part === "side" ? part : "head")

export interface Portrait {
  wear?: readonly Accessory[]
  /** The pictures of those among them that have a file. */
  own?: OwnFrames
  light: boolean
  coat?: Coat | null
  /** It burns so. */
  kind?: FireKind | null
  /** The whole cat, not only the part with the thing. */
  whole?: boolean
  /** Where to look. By itself it looks at what the cat wears. */
  at?: View
  /** Only the shape of the thing. */
  locked?: boolean
}

/** The part that is shown, in cells, and its corner. */
const SIZE = 17
const CORNER: Record<View, readonly [x: number, y: number]> = { head: [0, 2], above: [0, 0], body: [0, 11], desk: [0, ROWS - SIZE], side: [COLS - SIZE, ROWS - SIZE] }
const SHADE = "#8f8f8f"
/** So many ticks until it burns as it should. */
const LIT = 45

export const portraitSize = (whole = false) => (whole ? { width: COLS, height: ROWS } : { width: SIZE, height: SIZE })

function cells(view: Partial<CatView>) {
  const drawn: [x: number, y: number, color: string][] = []
  const ctx = { fillStyle: "", clearRect() {}, fillRect(x: number, y: number) { drawn.push([x, y, this.fillStyle]) } }
  drawCat(ctx as unknown as CanvasRenderingContext2D, { state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light: false, fire: null, ...view })
  return drawn
}

function ablaze(kind: FireKind, light: boolean, coat: Coat | null) {
  const fire = new CatFire()
  for (let tick = 0; tick < LIT; tick++) cells({ light, coat, kind, fire, tick, state: "flow" })
  return cells({ light, coat, kind, fire, tick: LIT, state: "flow" })
}

/** Where most of an own thing is. */
function ownAt({ desk, pieces }: OwnFrame): View {
  if (desk && !pieces.some(({ art }) => art.length)) return "desk"
  const [first] = pieces
  if (first?.on === "side") return "side"
  if (!first || first.on === "head" || first.on === "face" || first.on.startsWith("ear")) return pieces.some(({ on, y }) => on === "head" && y < -8) ? "above" : "head"
  return "body"
}

function seenAt(one: Accessory, own: OwnFrames): View {
  const theirs = own[one as DrawnId]
  if (theirs) return ownAt(theirs)
  const { id } = split(one)
  if (id === "wifi" || id === "wifi-off") return "above"
  if (id === "usb") return "side"
  if (isDesk(id)) return "desk"
  return id === "mittens" || (isThing(id) && THINGS[id] instanceof OnNeck) ? "body" : "head"
}

export function paintPortrait(ctx: CanvasRenderingContext2D, { wear = [], own = {}, light, coat = null, kind = null, whole = false, at = wear.map((one) => seenAt(one, own)).find((view) => view !== "head") ?? "head", locked = false }: Portrait) {
  const { width, height } = portraitSize(whole)
  const [left, up] = whole ? [0, 0] : CORNER[at]
  ctx.clearRect(0, 0, width, height)
  const paint = (drawn: ReturnType<typeof cells>, colorOf = (cell: (typeof drawn)[number]) => cell[2]) => {
    for (const cell of drawn) {
      ctx.fillStyle = colorOf(cell)
      ctx.fillRect(cell[0] - left, cell[1] - up, 1, 1)
    }
  }
  if (kind) {
    paint(ablaze(kind, light, coat), locked ? () => SHADE : undefined)
    if (locked) paint(cells({ light, coat, tick: LIT }))
    return
  }
  const bare = new Set(locked ? cells({ light, coat }).map(String) : [])
  paint(cells({ light, coat, wear, own }), (cell) => (locked && !bare.has(String(cell)) ? SHADE : cell[2]))
}
