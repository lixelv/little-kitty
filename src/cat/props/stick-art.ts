import type { Art, Dye } from "../things"

/** A USB stick as the cat holds it, and as it stands beside the keyboard. */
export const STICK: Art = ["....xxxxxxx", "ggggxbbbbbx", "gdggxbbbbLx", "gdggxbbbbbx", "ggggxbbbbbx", "....xxxxxxx"]
export const STANDS: Art = [".ggg.", ".gdg.", "xxxxx", "xbbbx", "xbLbx", "xbbbx", "xxxxx"]
/** The column where it stands. */
export const BESIDE = 17
export const stickDye = (lit: boolean): Dye => ({ x: ["#000000", "#8f8f8f"], b: ["#3291ff", "#0070f3"], g: ["#a1a1a1", "#c9c9c9"], d: ["#454545", "#666666"], L: lit ? ["#62c073", "#62c073"] : ["#0070f3", "#99ceff"] })
