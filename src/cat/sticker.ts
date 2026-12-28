import type { FireKind } from "../rules"
import { CatFire, frameOf, type Accessory, type CatView } from "./cat-art"
import type { Coat } from "./coats"
import { EMOTION_TICKS, feeling, type EmotionId } from "./emotions"
import type { Cells } from "./grid"
import type { OwnFrames } from "./own"

/* The cat with an emotion, as a picture that can be sent. */

/** All a sticker takes from the cat, as it is at one moment. */
export interface Appearance {
  wear: readonly Accessory[]
  own?: OwnFrames
  light: boolean
  coat: Coat | null
  /** It burns, and with what. */
  kind: FireKind | null
}

export const appearanceOf = ({ wear, own, light, coat = null, state, fire, kind = "red" }: CatView): Appearance => ({ wear, own, light, coat, kind: fire && state === "flow" ? kind : null })

/** So many ticks until it burns as it should. */
const LIT = 45

/** One round of it, a frame every tick. */
export function stickerFrames({ wear, own, light, coat, kind }: Appearance, id: EmotionId): Cells[] {
  const fire = kind && new CatFire()
  const frame = (tick: number) =>
    frameOf(feeling({ state: fire ? "flow" : "idle", tick, since: 100, look: [0, 0], press: null, ears: [false, false], wear, own, light, coat, kind: kind ?? undefined, fire }, id, tick))
  // A whole number of rounds, so that the fire meets the face where the round begins.
  const before = fire ? Math.ceil(LIT / EMOTION_TICKS) * EMOTION_TICKS : 0
  for (let tick = 0; tick < before; tick++) frame(tick)
  return Array.from({ length: EMOTION_TICKS }, (_, t) => frame(before + t))
}
