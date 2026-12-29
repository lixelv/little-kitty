/*
 * The simple things the cat can wear: each is one picture that goes with its head. To add one:
 *  1. a line in THINGS here; `npm run entry -- file.kitty` makes it of a thing that was drawn in the app's editor;
 *  2. its name in AccessoryId of cat-core's config.rs;
 *  3. its parts and conditions in accessories.json, above "none";
 *  4. either a line in PRIZES of cat-core's progress.rs, and then in LADDER of landing/src/lib/ladder.ts and in the number
 *     of prizes in gift.test.ts, or its name in FROM_THE_START of things.test.ts;
 *  5. if it has more than one look: Style, StyledId and STYLED here, Style and styles() in config.rs, a prize for each look.
 *  6. the editor's copies of all things are in made.json, which cat-core tests: `npx vitest run --dir src src/editor -u`.
 * things.test.ts says what was forgotten, `cargo test -p cat-core` and the site's tests say the rest.
 * AirPods, headphones and mittens follow the ears and the paws: `cat-art.ts` draws them, names.ts names them.
 * The letters are the inks of `cat-art.ts`; x is an outline that does not burn.
 */
export type Art = readonly string[]

/** A colour on the black cat and on the white one. */
export type Ink = readonly [dark: string, light: string]
/** Colours for some letters of a picture, instead of their own. */
export type Dye = Readonly<Record<string, Ink>>
/** How a thing can look, if there is a choice. The same as `Style` in cat-core. */
export type Style = "mono" | "max" | "marshall" | "retro" | "gaming" | "black-white" | "red" | "pink" | "orange" | "yellow" | "green" | "blue" | "ghost"
/** One of its looks: what the settings call it, and its colours. */
export interface Variant {
  title: string
  dye: Dye
}
export type Variants = Partial<Record<Style, Variant>>

const same = (color: string): Ink => [color, color]
/** Bright on the black cat, deeper on the white one. */
export const RED: Ink = ["#ff6166", "#da2f35"]
export const PINK = same("#f75f8f")
export const ORANGE = same("#ff990a")
export const YELLOW = same("#f5d90a")
export const GREEN: Ink = ["#62c073", "#297c3b"]
export const BLUE: Ink = ["#3291ff", "#0070f3"]

/** How the cat sits right now, as far as a thing cares. */
export interface Pose {
  /** The head's upper left corner. */
  left: number
  top: number
  /** The row of the keyboard's upper edge. */
  desk: number
  /** It has laid its chin on the keyboard, or is about to. */
  lies: boolean
}

/** The row of the neck, from the top of the head. */
export const NECK = 8

export abstract class Thing {
  /** What the settings call it. */
  readonly title: string
  /** The colour of the nose of whoever wears it. */
  readonly nose: string | null = null
  /** The others leave the eyes and the cells around them alone. */
  readonly coversEyes: boolean = false
  /** What its first look is called, beside the others. */
  readonly plain: string | null
  readonly variants: Variants
  /** The picture's first column, from the head's. */
  protected readonly x: number
  protected readonly art: Art

  constructor(title: string, x: number, art: Art, plain: string | null = null, variants: Variants = {}) {
    this.title = title
    this.x = x
    this.art = art
    this.plain = plain
    this.variants = variants
  }

  /** What there is to see of it in this pose, and in which row, from the top of the head. */
  abstract fit(pose: Pose): { art: Art; y: number }

  /** `up` is how far above its place it is, while it is put on or taken off. */
  draw(stamp: (art: Art, x: number, y: number, dye?: Dye) => void, pose: Pose, up = 0) {
    const { art, y } = this.fit(pose)
    stamp(art, pose.left + this.x, pose.top + y - up)
  }
}

/** On the head. Its last row is in the row `last` of the head: 0 lies between the ears, above it a thing floats. */
export class OnHead extends Thing {
  private readonly last: number

  constructor(title: string, x: number, art: Art, last = 0, plain?: string, variants?: Variants) {
    super(title, x, art, plain, variants)
    this.last = last
  }

  fit() {
    return { art: this.art, y: this.last - this.art.length + 1 }
  }
}

/** Whoever has antlers has a red nose. */
class Antlers extends OnHead {
  override readonly nose = "h"
}

/** Hangs on the neck, but not over the edge of the keyboard. `folded` is how it looks under a chin. */
export class OnNeck extends Thing {
  private readonly folded: Art

  constructor(title: string, x: number, art: Art, folded: Art, plain?: string, variants?: Variants) {
    super(title, x, art, plain, variants)
    this.folded = folded
  }

  fit({ top, desk, lies }: Pose) {
    return { art: lies ? this.folded : this.art.slice(0, Math.max(0, desk - top - NECK)), y: NECK }
  }
}

/** Lies over the eyes, not they over it: when the cat looks down, nothing is cut out of it. */
class Scarf extends OnNeck {
  override readonly coversEyes = true
}

/** For the cinema. They come with a bucket of popcorn (`cat-art.ts`), and when the film is paused they go up on the forehead. */
class Glasses extends Thing {
  override readonly coversEyes = true

  fit() {
    return { art: this.art, y: 4 }
  }

  override draw(stamp: (art: Art, x: number, y: number, dye?: Dye) => void, pose: Pose, up = 0) {
    super.draw((art, x, y) => stamp(art, x, y, GLASSES), pose, up)
  }
}
/** Over the nose and the mouth. On a chin that lies on the keyboard only its top is seen. */
class Mask extends Thing {
  fit({ top, desk, lies }: Pose) {
    return { art: this.art.slice(0, lies ? desk - top - MASK_ROW : undefined), y: MASK_ROW }
  }

  override draw(stamp: (art: Art, x: number, y: number, dye?: Dye) => void, pose: Pose, up = 0) {
    super.draw((art, x, y) => stamp(art, x, y, MASK), pose, up)
  }
}
const MASK_ROW = 7
const MASK: Dye = { b: ["#99ceff", "#99ceff"], B: ["#52a8ff", "#52a8ff"], e: ["#ededed", "#8f8f8f"] }

const GLASSES: Dye = { u: ["#ededed", "#454545"], R: same("#ff6166"), b: BLUE }
export const BUCKET = { x: 4, art: ["xrwrwrwrx", "xrwrwrwrx", ".xwrwrwx.", ".xwrwrwx.", ".xxxxxxx."], dye: { x: ["#000000", "#8f8f8f"], r: same("#da2f35"), w: same("#ffffff") } satisfies Dye }
/** The corn over its edge, and one piece of it. */
export const CORN = { art: [".a.cb.bc.", "acbacbacb"], piece: ["ab"], dye: { a: same("#ffffff"), b: same("#f5d90a"), c: same("#ededed") } satisfies Dye }

export const THINGS = {
  popcorn: new Glasses("Попкорн и очки", 2, ["uuuuuuuuu", "uRRRubbbu", "uRRRubbbu", ".uuu.uuu."]),
  mask: new Mask("Медицинская маска", 1, ["e...bbb...e", ".ebbbbbbbe.", "..BBBBBBB..", "...bbbbb..."]),
  "santa-hat": new OnHead("Новогодняя шапка", 3, ["...xxx..", "..xhhxx.", ".xhhhhwx", ".wwwww.."]),
  "graduation-cap": new OnHead("Шапка выпускника", 1, [".....x.....", "...xxCxx...", ".xxCCCCCxx.", "xCCCCqCCCCx", ".xxCCCCCxqx", "...CCCCC.q.", "...CCCCC.qq"]),
  pumpkin: new OnHead("Тыква", 1, [".....EE....", "..xxxExxx..", ".xQQqQQqQx.", "xQQqQQQqQQx", "xQQqQQQqQQx", ".xQQqQqQQx.", "..QQQQQQQ.."]),
  ushanka: new OnHead("Ушанка", -1, ["....xxxxxxx....", "...xCCCCCCCx...", "..xgggghggggx..", ".xgggghhhggggx.", ".xgggghhhggggx.", ".xggxxxxxxxggx.", "xggx.......xggx", "xggx.......xggx", "xggx.......xggx", ".xx.........xx."], 5),
  antlers: new Antlers("Оленьи рога", 0, ["Q..Q.....Q..Q", "QQ.Q.....Q.QQ", ".QQQ.....QQQ.", "..QQ.....QQ..", "...QQ...QQ...", "...QQ...QQ..."]),
  // Of the cat's own fur.
  "bunny-ears": new OnHead("Заячьи ушки", 2, [".xx...xx.", "xffx.xffx", "xftx.xtfx", "xftx.xtfx", "xftx.xtfx", "xftx.xtfx", "xffx.xffx", ".ff...ff."]),
  bow: new OnHead("Бантик", 6, [".xx.xx.", "xttxttx", "xtthttx", "xttxttx", ".xx.xx."], 2),
  sprout: new OnHead("Росток", 3, ["EE...EE", "EEE.EEE", ".EExEE.", "...E...", "...E..."]),
  halo: new OnHead("Нимб", 3, [".qqqqq.", "q.....q", ".QQQQQ."], -2),
  // Of the other cat's fur.
  kitten: new OnHead("Мини-котик", 3, ["xx...xx", "xixxxix", "xiiiiix", "xqiiiqx", "xiitiix", ".xiiix.", "xiiiiix", "xixixix"]),
  mouse: new OnHead("Мышонок", 2, [".gg..gg...", "gttggttg..", ".gggggg...", ".gdggdg..t", ".gggtgg..t", "..gggggtt."]),
  parrot: new OnHead("Попугай", 3, ["..hhh..", ".hwdhh.", "QQhhhh.", ".hhhllh", ".hhllll", ".hhhllE", "..hh.EE"]),
  octopus: new OnHead("Осьминог", 1, ["...xxxxx...", "..xtttttx..", ".xttttwttx.", ".xtdtttdtx.", ".xttthtttx.", "xttxtttxttx", "xtx.xtx.xtx"], 1, "Розовый", {
    red: { title: "Красный", dye: { t: same("#da2f35"), h: YELLOW } },
    orange: { title: "Оранжевый", dye: { t: ORANGE, h: same("#da2f35") } },
    yellow: { title: "Жёлтый", dye: { t: YELLOW, h: ORANGE } },
    green: { title: "Зелёный", dye: { t: same("#62c073"), h: same("#297c3b") } },
    blue: { title: "Синий", dye: { t: same("#3291ff"), h: same("#0070f3") } },
    ghost: { title: "Призрак", dye: { t: ["#ededed", "#ffffff"], h: same("#a1a1a1") } },
  }),
  cactus: new OnHead("Кактус", 3, ["...t...", "..EJE..", "E.EJE..", "E.EJE.E", "EEEJE.E", "..EJEEE", "..EJE..", ".QQQQQ.", "..QQQ.."]),
  sushi: new OnHead("Суши", 1, ["..HHHJHHH..", ".HwHHJHHwH.", "HHwHHJHHwHH", "wwwwwJwwwww", ".wwwwJwwww."]),
  toaster: new OnHead("Тостер", 1, ["..xQQQQQx..", "..QqqqqqQ..", "..QqqqqqQ..", "..QqqqqqQ..", ".xxxxxxxxx.", "xgggggggggx", "xgwggggggCx", "xgwgggggggx", ".GGGGGGGGG."]),
  wreath: new OnHead("Венок", 0, [".....tw......", "..wtEqqEtw...", ".tqqtJJwqqwt.", ".EtwEEJEtwEJ.", "..J...E...J.."], 2),
  "straw-hat": new OnHead("Соломенная шляпа", -1, ["....xxxxxxx....", "...xqqqqqqqx...", "...xqQqQqQqx...", "...xhhhhhhhx...", ".xxqQqQqQqQqxx.", "xqqqqqqqqqqqqqx", ".xxxxxxxxxxxxx."], 2),
  "maple-leaf": new OnHead("Кленовый лист", 2, ["....Q....", ".Q.QQQ.Q.", "QQQQhQQQQ", ".QhQhQhQ.", "..QhhhQ..", ".QQQhQQQ.", "....h...."], 1),
  crown: new OnHead("Корона", 3, ["x.x.x.x", "xqxqxqx", "xqqqqqx", "xqqqqqx", "xQmlmQx", ".xxxxx."], 1),
  scarf: new Scarf("Шарф", 1, ["xhhhhhhhhhx", ".xhhhhhhhx.", "..xxxxhhhx.", ".....xwwwx.", ".....xhhhx.", ".....xwwwx."], ["xhhhhhhhhhx", ".xhhhhhwwx."], "Красный", {
    // Of the other cat's colour, with stripes of its own.
    "black-white": { title: "Чёрно-белый", dye: { h: ["#ededed", "#2e2e2e"], w: ["#000000", "#ffffff"] } },
  }),
  "bow-tie": new OnNeck("Бабочка", 2, [".xx...xx.", "xhhx.xhhx", "xhhhHhhhx", "xhhx.xhhx", ".xx...xx."], ["xhhx.xhhx", "xhhhHhhhx", "xhhx.xhhx"], "Красная", {
    "black-white": { title: "Чёрно-белая", dye: { h: ["#ededed", "#454545"], H: ["#a1a1a1", "#8f8f8f"] } },
    pink: { title: "Розовая", dye: { h: PINK, H: same("#da2f35") } },
    yellow: { title: "Жёлтая", dye: { h: YELLOW, H: ORANGE } },
    green: { title: "Зелёная", dye: { h: GREEN, H: ["#297c3b", "#62c073"] } },
    blue: { title: "Синяя", dye: { h: BLUE, H: ["#0070f3", "#3291ff"] } },
  }),
  bell: new OnNeck("Колокольчик", 2, ["xhhhhhhhx", ".xxxqxxx.", "..xqwqx..", "..xqqQx..", ".xqqqQQx.", ".xxxQxxx."], ["xhhxqxhhx", "..xqwqx..", ".xqqqQQx."]),
} satisfies Record<string, Thing>
export type ThingId = keyof typeof THINGS
export const isThing = (id: string): id is ThingId => id in THINGS

/** They go with the paws. In colour, the cuff stays as it is. */
export const MITTENS = {
  title: "Варежки",
  plain: "Чёрно-белые",
  variants: {
    red: { title: "Красные", dye: { v: RED } },
    pink: { title: "Розовые", dye: { v: PINK } },
    orange: { title: "Оранжевые", dye: { v: ORANGE } },
    yellow: { title: "Жёлтые", dye: { v: YELLOW } },
    green: { title: "Зелёные", dye: { v: GREEN } },
    blue: { title: "Синие", dye: { v: BLUE } },
  } satisfies Variants as Variants,
}

/*
 * Headphones. The band goes over the head behind the ears: it is drawn only where there is
 * nothing yet, from four rows above the head down to the cups. The cup is the left one.
 * B shell, D its shade, H its light, U the cushion, M metal, G a knob, g a lamp.
 */
export interface Phones extends Variant {
  band: Art
  cup: Art
  /** The microphone before the mouth. */
  mic?: Art
  /** A row lower than the first two, closer to the head. */
  low?: true
}
const LOW: Art = [
  ".................",
  ".....xxxxxxx.....",
  "...xxBBBBBBBxx...",
  "..xBBUUUUUUUBBx..",
  ".xBx.........xBx.",
  ".xBx.........xBx.",
]
const ROUND: Art = [".xx.", "xBBU", "xHBU", "xHBU", "xBBU", ".xx."]
export const HEADPHONES = {
  mono: { title: "Минимализм", band: LOW, cup: [".xx.", "xBBU", "xBBU", "xBBU", "xBBU", ".xx."], dye: { B: ["#ededed", "#454545"], U: ["#8f8f8f", "#8f8f8f"] } },
  // Its canopy lies on the crown of the head.
  max: {
    title: "AirPods Max",
    band: [
      ".................",
      ".................",
      "...xxxxxxxxxxx...",
      "..xMMUDUDUDUMMx..",
      ".xMxxxUDUDUxxxMx.",
      ".xMx.........xMx.",
    ],
    cup: [".xxx", "xBBU", "xBBU", "xBDU", "xBDU", "xDDU", ".xxx"],
    dye: { B: ["#ededed", "#ededed"], D: ["#a1a1a1", "#a1a1a1"], U: ["#666666", "#666666"], M: ["#c9c9c9", "#c9c9c9"] },
  },
  marshall: { title: "Marshall", low: true, band: LOW, cup: ["xxGx", "xBBU", "xGBU", "xBBU", "xBBU", "xxxx"], dye: { B: ["#454545", "#171717"], U: ["#666666", "#666666"], G: ORANGE } },
  retro: {
    title: "Ретро",
    low: true,
    band: [
      ".................",
      ".................",
      ".....MMMMMMM.....",
      "...MM.......MM...",
      "..M...........M..",
      "..M...........M..",
    ],
    cup: ["..M.", ".BB.", "BHBB", "BBBB", "BBBB", ".BB."],
    dye: { B: ORANGE, H: ["#ffffff", "#ffffff"], M: ["#c9c9c9", "#666666"] },
  },
  gaming: { title: "Игровые", low: true, band: LOW, cup: [".xx.", "xgBU", "gBBU", "gBBU", "xgBU", ".xx."], mic: ["M....", ".MMMg"], dye: { B: ["#454545", "#171717"], U: ["#666666", "#454545"], M: ["#8f8f8f", "#454545"], g: ["#62c073", "#62c073"] } },
  red: { title: "Красные", low: true, band: LOW, cup: ROUND, dye: { B: ["#da2f35", "#da2f35"], H: ["#ffffff", "#ffffff"], U: ["#454545", "#454545"] } },
  pink: { title: "Розовые", low: true, band: LOW, cup: ROUND, dye: { B: PINK, H: ["#ffffff", "#ffffff"], U: ["#ededed", "#e5e5e5"] } },
  blue: { title: "Синие", low: true, band: LOW, cup: [".xx.", "xBBU", "xBHU", "xBHU", "xBBU", ".xx."], dye: { B: BLUE, H: YELLOW, U: ["#ededed", "#454545"] } },
} satisfies Partial<Record<Style, Phones>>

/** The network's sign, lit and not, and the stick beside the keyboard. */
export type SignalId = "wifi" | "wifi-off" | "usb"

/** What comes in more than one look. */
export type StyledId = "headphones" | "mittens" | "scarf" | "octopus" | "bow-tie"
export type Styled = `${StyledId}-${Style}`
const STYLED: readonly StyledId[] = ["headphones", "mittens", "scarf", "octopus", "bow-tie"]
/** `octopus-blue` is an octopus, and blue. */
export function split<T extends string>(what: T): { id: Exclude<T, Styled> | StyledId; style?: Style } {
  const id = STYLED.find((id) => what.startsWith(`${id}-`))
  return id ? { id, style: what.slice(id.length + 1) as Style } : { id: what as Exclude<T, Styled> }
}
