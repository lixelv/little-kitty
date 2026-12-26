import { fireIn, type PrizeId } from "../rules"
import { leapAct, leapAt, type Accessory, type CatView } from "./cat-art"
import { CAUGHT, DROP, hangs, HIT, LEAP, POP, rises, shaking, type Gift } from "./gift-art"

/** When the cat is itself again. */
const DONE = 6000
/** The land of `cat-art.ts` begins with the fall: this is the part after it. */
const DUCK = 380
const JUMP = 580
/** A new fire burns this long, then goes out. */
const BURNS = 3600

/** What it is on the cat. */
export const asWorn = (id: PrizeId): Accessory[] => (fireIn(id) ? [] : id === "airpods" ? ["airpod-left", "airpod-right"] : [id as Accessory])
/** How long it all takes, in ms. */
export const lasting = (id: PrizeId) => (fireIn(id) ? CAUGHT + BURNS + 1500 : DONE)
/** The cat burns with it. */
export const ablaze = ({ id, t }: Pick<Gift, "id" | "t">) => fireIn(id) !== null && t >= CAUGHT && t < CAUGHT + BURNS

/** What the cat does with the box; `view` is the cat without one. */
export function unwrap(view: CatView, gift: Gift): CatView {
  const { id, t } = gift
  const things = asWorn(id)
  const high = hangs(id)
  const base: CatView = { ...view, gift, heart: null, act: null }
  // Buds and mittens hang there as pictures: on the cat they are at once.
  const wear = t >= (high ? POP : CAUGHT) ? [...view.wear, ...things] : view.wear
  /** It stays where it hangs, and the cat leaps up to it. */
  const up = t < LEAP ? rises(t, high) : t < CAUGHT ? Math.max(0, high + leapAt((t - LEAP) / 100)) : 0
  const dressed: CatView = { ...base, wear, lift: t >= POP ? Object.fromEntries(things.map((thing) => [thing, up])) : undefined }
  if (t < DROP || t >= lasting(id) - 700) return { ...dressed, act: null }
  if (t >= HIT && t < HIT + DUCK) return { ...dressed, act: { kind: "land", t: 1 + (t - HIT) / 100 } }
  if (t < LEAP) {
    // It looks up at the box, and after whatever is shut in there.
    const side = shaking(t) ? (Math.floor(t / 160) % 2 ? 1 : -1) : 0
    return { ...dressed, look: [side, -1], eyes: "open", tail: t >= POP ? "up" : undefined }
  }
  if (t < LEAP + JUMP) return { ...dressed, act: leapAct((t - LEAP) / 100), eyes: "open", look: [0, -1] }
  if (fireIn(id)) return dressed
  return { ...dressed, eyes: "happy", tail: Math.floor(t / 100) % 6 < 3 ? "up" : "curl" }
}
