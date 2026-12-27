import type { FireKind } from "../rules"
import { CatFire, COLS, drawCat, ROWS, type Accessory, type CatView } from "./cat-art"
import type { Coat } from "./coats"
import { isDesk } from "./desks"
import { isThing, OnNeck, split, THINGS } from "./things"

/* A still picture of the cat in one thing, to choose it by. */

export interface Portrait {
  wear?: readonly Accessory[]
  light: boolean
  coat?: Coat | null
  /** It burns so. */
  kind?: FireKind | null
  /** The whole cat, not only the part with the thing. */
  whole?: boolean
  /** Look below the eyes. By itself it looks at what the cat wears. */
  low?: boolean | "desk"
  /** Only the shape of the thing. */
  locked?: boolean
}

/** The part that is shown, in cells: the head with room for a hat, or what is below the eyes. */
const SIZE = 17
const HEAD = 2
const BODY = 11
/** All of the keyboard. */
const BOARD = ROWS - SIZE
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

const isLow = (one: Accessory) => {
  const { id } = split(one)
  return id === "mittens" || (isThing(id) && THINGS[id] instanceof OnNeck)
}

export function paintPortrait(ctx: CanvasRenderingContext2D, { wear = [], light, coat = null, kind = null, whole = false, low = wear.some(isDesk) ? "desk" : wear.some(isLow), locked = false }: Portrait) {
  const { width, height } = portraitSize(whole)
  const up = whole ? 0 : low === "desk" ? BOARD : low ? BODY : HEAD
  ctx.clearRect(0, 0, width, height)
  const paint = (drawn: ReturnType<typeof cells>, colorOf = (cell: (typeof drawn)[number]) => cell[2]) => {
    for (const cell of drawn) {
      ctx.fillStyle = colorOf(cell)
      ctx.fillRect(cell[0], cell[1] - up, 1, 1)
    }
  }
  if (kind) {
    paint(ablaze(kind, light, coat), locked ? () => SHADE : undefined)
    if (locked) paint(cells({ light, coat, tick: LIT }))
    return
  }
  const bare = new Set(locked ? cells({ light, coat }).map(String) : [])
  paint(cells({ light, coat, wear }), (cell) => (locked && !bare.has(String(cell)) ? SHADE : cell[2]))
}
