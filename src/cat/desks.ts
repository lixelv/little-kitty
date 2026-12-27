import type { Dye } from "./things"

/* The keyboards. All are the same one in other colours: o its outline, k the gaps, K the keys, P the key that is down. */

export type DeskKind = "contrast" | "retro" | "graphite" | "blue" | "mint" | "backlit"
export type DeskId = `desk-${DeskKind}`

const both = (color: string) => [color, color] as const
export const DESKS: Record<DeskKind, Dye> = {
  // What the other cat has.
  contrast: { o: ["#a1a1a1", "#000000"], k: ["#e5e5e5", "#1a1a1a"], K: ["#ffffff", "#454545"], P: ["#0070f3", "#3291ff"] },
  retro: { o: both("#6b5f4a"), k: both("#b8aa8c"), K: both("#efe6cf"), P: both("#da2f35") },
  graphite: { o: ["#171717", "#454545"], k: ["#454545", "#666666"], K: ["#8f8f8f", "#a1a1a1"], P: both("#ff990a") },
  blue: { o: ["#002a66", "#0059c2"], k: ["#0059c2", "#3291ff"], K: ["#3291ff", "#99ceff"], P: ["#ffffff", "#f5d90a"] },
  mint: { o: ["#1d5c47", "#4c9c81"], k: ["#4c9c81", "#8fd3bb"], K: ["#b4ead7", "#e2f8f0"], P: both("#f75f8f") },
  backlit: { o: ["#000000", "#171717"], k: ["#0d0d0d", "#2e2e2e"], P: both("#ffffff") },
}
/** The light under the keys, from left to right. It stands still: nothing moves while nobody types. */
const LIGHTS = ["#ff6166", "#ff990a", "#f5d90a", "#62c073", "#52d6c6", "#3291ff", "#8e6cf0", "#f75f8f"]

/** The colour of a cell of the keyboard in its column. */
export const deskInk = (kind: DeskKind, letter: string, column: number, light: boolean): string | null =>
  kind === "backlit" && letter === "K" ? LIGHTS[Math.min(column >> 1, LIGHTS.length - 1)] : (DESKS[kind][letter]?.[light ? 1 : 0] ?? null)

export const isDesk = (id: string): id is DeskId => id.startsWith("desk-")
export const deskIn = (id: DeskId) => id.slice(5) as DeskKind
