import type { Art } from "./things"

/*
 * Coats besides the black and the white one. A coat has colours of its own and marks: which cells of the fur have another colour.
 * The marks are laid on each part of the cat as it is drawn, so they go with the head, the body and the tail in every pose.
 */
export type Coat = "ginger" | "calico" | "siamese" | "ragdoll" | "chinchilla"

export interface Fur {
  title: string
  /** The outline, the fur and its shade, the nose, the lids of shut eyes. */
  o: string
  f: string
  s: string
  n: string
  lid: string
  eye: string
  /** The fur and the shade of the paws and of the tail, if they are of another colour. */
  paw: readonly [string, string]
  brush?: readonly [string, string]
  /** What the letters of the marks mean. */
  marks: Readonly<Record<string, string>>
  /** The head from the tips of the ears, the body of a cat that sits, from the neck. */
  head: Art
  body: Art
  /** Lying: what is right of the head. */
  back: Art
  /** The tail from its tip to its root, a letter a row. */
  tail: string
}

const none = "............."

export const COATS: Record<Coat, Fur> = {
  ginger: {
    title: "Рыжий",
    o: "#7a3b0c", f: "#f59b3a", s: "#dd7f22", n: "#f75f8f", lid: "#7a3b0c", eye: "#2f8f46",
    paw: ["#fff1dc", "#f0d5b0"],
    marks: { d: "#cf6a14", w: "#fff1dc" },
    head: [none, none, ".....d.d.....", "....d.d.d....", "......d......", "..d.......d..", none, "..d..www..d.."],
    body: [".....www.....", "....wwwww....", "..d.wwwww.d..", ".dd.wwwww.dd.", ".....www.....", ".dd.......dd.", none, "..d.......d.."],
    back: ["", "", "", ".d.d", ".d.d.", "..d.d", "..d.d", "", "", "..d..d."],
    tail: "d..d..d..",
  },
  calico: {
    title: "Трёхцветный",
    o: "#6b5a4e", f: "#ffffff", s: "#ece4dc", n: "#f75f8f", lid: "#2e2e2e", eye: "#d98a00",
    paw: ["#ffffff", "#ece4dc"],
    marks: { b: "#0f0f0f", r: "#f08c2e" },
    head: [none, "..bb.....rr..", "..bbb...rrr..", "..bbb....rr..", "..bb......r..", "..b.......r.."],
    body: [none, none, ".........rr..", "........rrrr.", "........rrrr.", ".bb......rrr.", ".bbb......r..", "..bb........."],
    back: ["", "", "", "rr..", "rrr..", "rr.bb", "..bbb", "...bb", "", "bbbrrr."],
    tail: "bbbrrr...",
  },
  siamese: {
    title: "Сиамский",
    o: "#3d2c22", f: "#f4e8d4", s: "#e2cfb0", n: "#241812", lid: "#241812", eye: "#3291ff",
    paw: ["#5a4131", "#4a3527"],
    brush: ["#5a4131", "#4a3527"],
    marks: { m: "#5a4131", h: "#80604a", l: "#b89c80" },
    head: [none, "..mm.....mm..", "..m.......m..", none, ".....lll.....", "...lhhhhhl...", "...lhhhhhl...", "....hhhhh...."],
    body: [".....lll....."],
    back: ["", "", "", "", "", "", "", "", "", "mmmmmmm"],
    tail: "",
  },
  // Almost white, with a grey smudge from the nose up between the eyes.
  ragdoll: {
    title: "Регдолл",
    o: "#6f6660", f: "#faf6f1", s: "#e6ddd4", n: "#2b2625", lid: "#4a423e", eye: "#3f6fd1",
    paw: ["#ffffff", "#ebe5df"],
    brush: ["#6b5f59", "#574c47"],
    marks: { m: "#4a423e", h: "#8d8682", l: "#cfc8c2", w: "#ffffff", r: "#efe8e0" },
    head: [none, "..mm.....mm..", "..m.......m..", none, "......l......", ".....lhl.....", ".....lhl.....", ".....hhh....."],
    body: [none, "....wwwww....", "....wwwww....", "....wwwww....", ".....www....."],
    back: ["", "", "", "", "...r.", "..rrr", "...rr", "", "", "mhhhhhh"],
    tail: "",
  },
  // The golden one.
  chinchilla: {
    title: "Британская шиншилла",
    o: "#8a6238", f: "#e8b978", s: "#d49d58", n: "#c4694f", lid: "#6b4526", eye: "#1f9c8a",
    paw: ["#f3dcb8", "#e2c194"],
    marks: { d: "#bf8743", i: "#f3dccb", w: "#fffaf2", l: "#f3dcb8" },
    head: [none, "..ii.....ii..", "..i..d.d..i..", "....d.d.d....", none, none, "..l..lwl..l..", "..llwwwwwll.."],
    body: ["....wwwww....", "...lwwwwwl...", "....wwwww....", "....lwwwl....", ".....lwl.....", "......l......"],
    back: ["", "", "", ".d..", "..d..", "", "...d.", "", "", "d......"],
    tail: "dd.......",
  },
}

/** The marks of a cat that lies, line by line as it is drawn: its head, and behind it the back; in the last rows the tail. */
export const lyingMarks = ({ head, back }: Fur): Art =>
  Array.from({ length: 11 }, (_, r) => {
    const from = r === 9 ? 10 : 12
    return (head[r] ?? "").slice(0, r > 1 ? from : 13).padEnd(from, ".") + (back[r] ?? "")
  })

/** Those of one that hangs: the chest between the front legs, and p and q where the hind feet are. */
export const hangingMarks = ({ body }: Fur): Art => [
  ...Array.from({ length: 7 }, (_, r) => (r < 3 ? (body[r] ?? none) : `....${(body[r] ?? none).slice(4, 9)}....`)),
  none, none, none, "...pp...pp...", "...qq...qq...",
]

/** How the cat looks: a colour of its own, or by the theme. */
export interface Skin {
  /** The white cat; for the others the light theme: the keyboard, and whatever is made to be seen on it, go by it. */
  light: boolean
  coat: Coat | null
}
export type Color = "system" | "black" | "white" | Coat

const isCoat = (color: Color): color is Coat => color in COATS
export const skinOf = (color: Color, lightTheme: boolean): Skin =>
  isCoat(color) ? { light: lightTheme, coat: color } : { light: color === "system" ? lightTheme : color === "white", coat: null }

/** What the settings call them, in their order. */
export const COLORS: Record<Color, string> = {
  system: "Как в системе",
  black: "Чёрный",
  white: "Белый",
  ...(Object.fromEntries(Object.entries(COATS).map(([coat, { title }]) => [coat, title])) as Record<Coat, string>),
}
