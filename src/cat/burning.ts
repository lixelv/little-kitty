import type { FireKind } from "../rules"
import { createCrystals } from "./crystals"
import { createFlame } from "./flame"
import { createMatrix } from "./matrix"
import { createStorm } from "./storm"
import type { Cells } from "./grid"
import { createSnow } from "./snow"

/*
 * What happens to a cat that types fast: it burns red or blue, or snow falls on it, or it turns to ice, or there is a storm, or code.
 * Each way is an effect of its own, in a file of its own, and finds everything it needs in the cat's picture.
 */

export interface Scene {
  /** The cat without the effect: one letter a cell, as in `cat-art.ts`; whatever is dyed is an x. */
  raw: Cells
  /** The same in colours. */
  colors: Cells
  /** The row of the top of the head. */
  crown: number
  /** 100 ms ticks since the start. */
  tick: number
  /** A tick has passed since the last frame. There may be frames in between: the cat has moved, the effect has not. */
  step: boolean
  burning: boolean
  /** It is about to burn. */
  warm: boolean
  /** It goes out this many times faster. */
  haste: number
}

export interface Effect {
  /** The picture with the effect. Between two ticks nothing in it changes by itself, and the same scene gives the same picture. */
  frame(scene: Scene): Cells
  /** Nothing is left of it. */
  readonly out: boolean
}

function begin(kind: FireKind, light: boolean): Effect {
  switch (kind) {
    case "snow":
      return createSnow(light)
    case "ice":
      return createCrystals(light)
    case "storm":
      return createStorm(light)
    case "matrix":
      return createMatrix(light)
    default:
      return createFlame(kind, light)
  }
}

/** Embers, smoke and eyes of fire, dark to bright; only the flames have them. On white fur the brightest is the deepest. */
const RED = ["#da2f35", "#ee5a1c", "#ff990a", "#f5d90a"]
const BLUE = { dark: ["#0070f3", "#3291ff", "#52a8ff", "#ffffff"], light: ["#99ceff", "#52a8ff", "#3291ff", "#0070f3"] }
export const embersOf = (kind: FireKind, light: boolean): readonly string[] | null => (kind === "red" ? RED : kind === "blue" ? BLUE[light ? "light" : "dark"] : null)

/** So many times faster one kind goes out when another waits. */
const GIVES_WAY = 4

const same = (a: Scene, b: Scene) =>
  a.crown === b.crown && a.burning === b.burning && a.warm === b.warm && a.haste === b.haste && a.raw.every((c, at) => c === b.raw[at]) && a.colors.every((c, at) => c === b.colors[at])

/** The cat burns, from the first spark to the last one, whatever kind of fire it is. */
export class CatFire {
  private effect: Effect | null = null
  private of = ""
  private ticked = -1
  /** What was drawn last, and over what. */
  private last: { scene: Scene; picture: Cells } | null = null
  burning = true
  warm = false
  haste = 1

  /** Nothing is left of it. */
  get out() {
    return !this.burning && !this.warm && (this.effect?.out ?? true)
  }

  over(cat: Pick<Scene, "raw" | "colors" | "crown" | "tick">, kind: FireKind, light: boolean): Cells {
    // Another kind has been chosen, or the theme has changed: the old one goes out, then the new one begins.
    const wanted = `${kind} ${light}`
    if (!this.effect || (this.of !== wanted && this.effect.out)) {
      this.effect = begin(kind, light)
      this.of = wanted
      this.last = null
    }
    const step = cat.tick !== this.ticked
    this.ticked = cat.tick
    const { burning, warm, haste } = this
    const rule = this.of === wanted ? { burning, warm, haste } : { burning: false, warm: false, haste: burning || warm ? GIVES_WAY : haste }
    const scene = { ...cat, step, ...rule }
    if (step || !this.last || !same(scene, this.last.scene)) this.last = { scene, picture: this.effect.frame(scene) }
    // A copy: more is drawn over it.
    return [...this.last.picture]
  }
}
