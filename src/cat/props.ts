import type { AppState } from "../rules"
import type { InputEvent } from "./brain"
import type { Act, CatView, Place } from "./cat-art"
import type { Piece } from "./parcel"

/*
 * What the cat takes into its paws for a moment, because something has happened on the computer: one thing at a time,
 * and never in the way of whoever types.
 */

export type Pair = readonly [Place, Place]

export interface Prop {
  /** Goes before what was copied, too. */
  readonly urgent?: boolean
  see(state: AppState, now: number): void
  /** Null: nothing to show. */
  view(view: CatView, now: number): PropView | null
  /** What stands beside the keyboard meanwhile, whatever is in the paws. There is room for one. */
  beside?(view: CatView, now: number): Pick<PropView, "pieces" | "moving"> | null
}
export interface PropView {
  pieces: Piece[]
  hands: Pair | null
  moving: boolean
  /** What it does about it. */
  act?: Act
}

/** The paws come back to a thing so long after the last key. */
const TYPED_MS = 700

export const clamp = (v: number) => Math.max(0, Math.min(1, v))
/** How far it is from `a` to `b`, from 0 to 1. */
export const phase = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
export const soft = (p: number) => 1 - (1 - p) ** 2

/** Nobody holds anything in its sleep, in the air or under a box. */
export const isAway = ({ act, state, gift }: CatView) => state === "rest" || !!gift || act?.kind === "carry" || act?.kind === "land" || act?.kind === "startle"

/** The first in `order` that has something to show is seen. */
export function createProps(order: readonly Prop[]) {
  let typed = -Infinity
  /** Where the stick is that can be opened. */
  let stick: Piece | undefined
  return {
    see(state: AppState, now: number) {
      for (const prop of order) prop.see(state, now)
    },
    input(e: InputEvent, now: number) {
      if (e.kind === "key-down") typed = now
    },
    /** Is there a stick to open at this place? */
    opens: (x: number, y: number) => !!stick && x >= stick.x && x < stick.x + stick.art[0].length && y >= stick.y && y < stick.y + stick.art.length,
    /** The cat with it; `view` comes with what was copied. */
    view(view: CatView, now: number): CatView {
      const { parcel } = view
      const busy = !!view.hands || !!parcel?.pieces.some(({ front }) => front)
      let shown: PropView | null = null
      let urgent = false
      if (!isAway(view)) for (const prop of order) {
        if (busy && !prop.urgent) continue
        shown = prop.view(view, now)
        urgent = !!prop.urgent
        if (shown) break
      }
      let beside: ReturnType<NonNullable<Prop["beside"]>> = null
      for (const prop of order) if ((beside ??= prop.beside?.(view, now) ?? null)) break
      stick = [...(shown?.pieces ?? []), ...(beside?.pieces ?? [])].find(({ opens }) => opens)
      // From here on the stick is one of the pieces.
      const wear = view.wear.includes("usb") ? view.wear.filter((what) => what !== "usb") : view.wear
      if (!shown && !beside) return wear === view.wear ? view : { ...view, wear }
      const typing = view.press !== null || now - typed < TYPED_MS
      return {
        ...view,
        wear,
        ...(shown && { hands: typing ? null : shown.hands }),
        ...(shown?.act && !view.act && { act: shown.act, eyes: "open" as const }),
        parcel: {
          pieces: [...(shown && urgent ? [] : (parcel?.pieces ?? [])), ...(beside?.pieces ?? []), ...(shown?.pieces ?? [])],
          flash: parcel?.flash ?? false,
          moving: !!parcel?.moving || !!shown?.moving || !!beside?.moving,
        },
      }
    },
  }
}
