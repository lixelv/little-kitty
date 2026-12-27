// Coats over the app's own cat: the same cells, other colours. Prints frames for render.py.
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { bundle } from "../bundle.mjs"

/** The app's drawing with letters left in place of colours, and letters of their own for the keyboard's edge, the paws and the tail. */
async function letters() {
  let code = await bundle(path.resolve(import.meta.dirname, "../clipboard/app.ts"))
  const change = (from, to) => { if (!from.test(code)) throw new Error(`No ${from}`); code = code.replace(from, to) }
  change(/const BLACK = \{[^}]*\}/, "const BLACK = {}")
  change(/const BOARD = \[[^\]]*\]/, (m) => m.replace(/"[^"]+"/g, (row) => row.replaceAll("o", "B")))
  change(/const PAW = \[[^\]]*\]/, 'const PAW = [".11.", "1331", "1551"]')
  change(/const TAILS = \{[\s\S]*?\n\};/, (m) => m.replace(/"[.ofs]+"/g, (row) => row.replaceAll("f", "6").replaceAll("s", "7")))
  const file = path.join(mkdtempSync(path.join(tmpdir(), "skins-")), "cat.mjs")
  writeFileSync(file, code)
  return import(file)
}
const { createMotion, drawCat, keyPlace } = await letters()

const LEFT = 2, TOP = 10, LIES = 16
const none = "............."
/*
 * o outline, y whiskers, f fur, s shade, e the two eyes, n nose, c closed eyes; p, q a paw's fur and shade, t, u the tail's.
 * `head` is for both poses, eight rows; `body` for the one that sits, from the ninth row; `back` for the one that lies, its columns from the twelfth. Any other letter there is a colour of `more`.
 */
const SKINS = [
  { title: "Рыжий", o: "#7a3b0c", y: "#a1a1a1", f: "#f59b3a", s: "#dd7f22", e: ["#2f8f46", "#2f8f46"], n: "#f75f8f", c: "#7a3b0c", p: "#fff1dc", q: "#f0d5b0", more: { d: "#cf6a14", w: "#fff1dc" },
    head: [none, none, ".....d.d.....", "....d.d.d....", "......d......", "..d.......d..", ".............", "..d..www..d.."],
    body: [".....www.....", "....wwwww....", "..d.wwwww.d..", ".dd.wwwww.dd.", ".....www.....", ".dd.......dd.", ".............", "..d.......d..", none],
    back: ["", "", "", ".d.d", ".d.d.", "..d.d", "..d.d", "", "", "..d..d.", ""], tail: (y) => (y % 3 === 0 ? "d" : null) },
  { title: "Трёхцветный", o: "#6b5a4e", y: "#a1a1a1", f: "#ffffff", s: "#ece4dc", e: ["#d98a00", "#d98a00"], n: "#f75f8f", c: "#2e2e2e", more: { b: "#0f0f0f", r: "#f08c2e" },
    head: [none, "..bb.....rr..", "..bbb...rrr..", "..bbb....rr..", "..bb......r..", "..b.......r..", none, none],
    body: [none, none, ".........rr..", "........rrrr.", "........rrrr.", ".bb......rrr.", ".bbb......r..", "..bb.........", none],
    back: ["", "", "", "rr..", "rrr..", "rr.bb", "..bbb", "...bb", "", "bbbrrr.", ""], tail: (y) => (y < 21 ? "b" : y < 24 ? "r" : null) },
  { title: "Сиамский", o: "#3d2c22", y: "#8f8f8f", f: "#f4e8d4", s: "#e2cfb0", e: ["#3291ff", "#3291ff"], n: "#241812", c: "#241812", p: "#5a4131", q: "#4a3527", t: "#5a4131", u: "#4a3527", more: { m: "#5a4131", h: "#80604a", l: "#b89c80" },
    head: [none, "..mm.....mm..", "..m.......m..", none, ".....lll.....", "...lhhhhhl...", "...lhhhhhl...", "....hhhhh...."],
    body: [".....lll.....", none, none, none, none, none, none, none, none],
    back: ["", "", "", "", "", "", "", "", "", "mmmmmmm", ""], tail: () => null },
  { title: "Смокинг", o: "#000000", y: "#a1a1a1", f: "#2e2e2e", s: "#1f1f1f", e: ["#62c073", "#62c073"], n: "#f75f8f", c: "#a1a1a1", p: "#ffffff", q: "#d4d4d4", more: { w: "#ffffff", v: "#e5e5e5" },
    head: [none, none, none, none, none, none, "......w......", ".....www....."],
    body: ["....wwwww....", "....wwwww....", "....wwwww....", "....vwwwv....", ".....www.....", ".....vwv.....", "......v......", none, none],
    back: ["", "", "", "", "", "", "", "", "", "ww", ""], tail: (y) => (y < 21 ? "w" : null) },
  { title: "Серый британец", o: "#39424f", y: "#a1a1a1", f: "#8794a6", s: "#6f7c8e", e: ["#ff990a", "#ff990a"], n: "#4c5665", c: "#39424f", more: { l: "#97a4b5" },
    head: [none, none, none, none, none, none, "...ll...ll...", "...lll.lll..."],
    body: [none, ".....lll.....", "....lllll....", "....lllll....", ".....lll.....", none, none, none, none], back: [], tail: () => null },
  { title: "Сфинкс", o: "#8f5d50", y: null, f: "#f3c7b8", s: "#e3a996", e: ["#2a9d8f", "#2a9d8f"], n: "#d9776a", c: "#8f5d50", more: { k: "#e2ab99", i: "#f29a94" },
    head: [none, "..ii.....ii..", "..i.......i..", "....kk.kk....", none, none, none, none],
    body: [none, "....kkkkk....", none, none, "..kk.....kk..", "...k.....k...", none, none, none],
    back: ["", "", "", "", "k...", ".k...", "..k..", "", "", "", ""], tail: () => null },
  { title: "Полосатый", o: "#000000", y: "#a1a1a1", f: "#a8a8a8", s: "#8f8f8f", e: ["#62c073", "#62c073"], n: "#f75f8f", c: "#171717", p: "#ededed", q: "#c9c9c9", more: { d: "#454545", w: "#ededed" },
    head: [none, none, "....d...d....", "....dd.dd....", "....d.d.d....", "..d.......d..", ".............", "..d..www..d.."],
    body: [".....www.....", "....wwwww....", "..d.wwwww.d..", ".dd.wwwww.dd.", ".....www.....", ".dd.......dd.", ".............", "..d.......d..", none],
    back: ["", "", "", ".d.d", ".d.d.", "..d.d", "..d.d", "", "", "..d..d.", ""], tail: (y) => (y % 3 === 0 ? "d" : null) },
  { title: "Призрак", ghost: true, o: ["#dfe9ff", "#8fa3c7"], y: null, f: ["#dbe6ff", "#ffffff"], s: ["#b4c6f0", "#c9d6f2"], e: ["#171717", "#171717"], n: null, c: "#171717", clear: { o: 0.95, f: 0.78, s: 0.78 }, more: {}, head: [], body: [], back: [], tail: () => null },
  { title: "Скелет", o: "#000000", y: null, f: "#1f1f1f", s: "#171717", e: ["#000000", "#000000"], n: "#000000", c: "#8f8f8f", p: "#ededed", q: "#1f1f1f", more: { w: "#ededed", g: "#a1a1a1" },
    head: [none, none, "....wwwww....", "...wwwwwww...", "...wwwwwww...", "...wwwwwww...", "...wwwwwww...", "....wwwww...."],
    body: [".....g.g.....", "......w......", "...wwwwwww...", "......w......", "...wwwwwww...", "......w......", "....wwwww....", none, none],
    back: ["", "", "", "w.w.", "w.w.w", ".w.w.", ".w.w.", "", "", "w.w.w.", ""], tail: (y) => (y % 2 ? "w" : null) },
  { title: "Космос", o: "#0b0820", y: "#7f6fd6", f: "#1d1647", s: "#150f36", e: ["#ffffff", "#ffffff"], n: "#b69cff", c: "#b69cff", stars: true, more: { v: "#3a2a86", m: "#6b3fa8" },
    head: [none, none, ".......vv....", ".....vvvv....", "...vvv.......", "..vv.........", none, none],
    body: [none, "........vv...", "......vvmv...", "....vvmmv....", "...vmmvv.....", "..vvvv.......", ".vvv.........", ".............", none],
    back: ["", "", "", "..vv", ".vmv.", "vmv..", "vv...", "", "", "vv....", ""], tail: (y) => (y < 22 ? "v" : null) },
  // From the user's photos. Almost white, dark ears and tail, a grey smudge from the nose up between the eyes, white paws.
  { title: "Регдолл", o: "#6f6660", y: "#a1a1a1", f: "#faf6f1", s: "#e6ddd4", e: ["#3f6fd1", "#3f6fd1"], n: "#2b2625", c: "#4a423e", p: "#ffffff", q: "#ebe5df", t: "#6b5f59", u: "#574c47", more: { m: "#4a423e", h: "#8d8682", l: "#cfc8c2", w: "#ffffff", r: "#efe8e0" },
    head: [none, "..mm.....mm..", "..m.......m..", none, "......l......", ".....lhl.....", ".....lhl.....", ".....hhh....."],
    body: [none, "....wwwww....", "....wwwww....", "....wwwww....", ".....www.....", none, none, none, none],
    back: ["", "", "", "", "...r.", "..rrr", "...rr", "", "", "mhhhhhh", ""], tail: () => null },
  // Golden: apricot fur, pale stripes on the forehead, a white muzzle, cheeks and chest, sea green eyes, a brick nose.
  { title: "Британская шиншилла", o: "#8a6238", y: "#a1a1a1", f: "#e8b978", s: "#d49d58", e: ["#1f9c8a", "#1f9c8a"], n: "#c4694f", c: "#6b4526", p: "#f3dcb8", q: "#e2c194", more: { d: "#bf8743", i: "#f3dccb", w: "#fffaf2", l: "#f3dcb8" },
    head: [none, "..ii.....ii..", "..i..d.d..i..", "....d.d.d....", ".............", ".............", "..l..lwl..l..", "..llwwwwwll.."],
    body: ["....wwwww....", "...lwwwwwl...", "....wwwww....", "....lwwwl....", ".....lwl.....", "......l......", none, none, none],
    back: ["", "", "", ".d..", "..d..", ".....", "...d.", "", "", "d......", ""], tail: (y) => (y < 20 ? "d" : null) },
]
const only = process.argv.slice(2).map(Number)
const PAGES = ["#26262b", "#e9e9ee"]
const KEYS = [{ B: "#000000", k: "#1a1a1a", K: "#454545", P: "#3291ff", z: "#8f8f8f", c: "#454545" }, { B: "#a1a1a1", k: "#e5e5e5", K: "#ffffff", P: "#0070f3", z: "#8f8f8f", c: "#c9c9c9" }]
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const over = (c, page, a) => "#" + rgb(c).map((v, i) => Math.round(v * a + rgb(page)[i] * (1 - a)).toString(16).padStart(2, "0")).join("")
/** The stars: where, how far apart in time, of what colour. */
const STARS = [[3, 3, 0, "#ffffff"], [8, 1, 9, "#52a8ff"], [10, 4, 20, "#ffffff"], [2, 11, 5, "#ffffff"], [9, 12, 26, "#f5d90a"], [5, 9, 14, "#ffffff"], [3, 14, 30, "#52a8ff"], [10, 14, 38, "#ffffff"], [6, 12, 42, "#ffffff"]]
const LYING_STARS = [[3, 3, 0, "#ffffff"], [9, 2, 9, "#52a8ff"], [12, 4, 20, "#ffffff"], [15, 5, 5, "#ffffff"], [14, 3, 26, "#f5d90a"], [16, 7, 14, "#ffffff"], [12, 9, 30, "#ffffff"]]

function colours(skin, cells, light, lying, tick) {
  const l = light ? 1 : 0, two = (v) => (Array.isArray(v) ? v[l] : v)
  const top = lying ? LIES : TOP, out = []
  /** A dark rim over an eye is seen only while it is open. */
  const shut = cells.some(([, , c]) => c === "-")
  const paint = (letter) => { const c = two(skin[letter]); return c && over(c, PAGES[l], skin.clear?.[letter] ?? 1) }
  for (const [x, y, c] of cells) {
    const col = x - LEFT, row = y - top
    let colour
    const mark = row < 8 && col < 12 + (row > 1 ? 0 : 1) ? skin.head[row]?.[col] : lying ? (col >= 11 || row === 9 ? skin.back[row]?.[row === 9 ? col - 10 : col - 12] : null) : skin.body[row - 8]?.[col]
    const spot = shut && mark === "k" ? null : mark
    if (c === "1") colour = paint("o")
    else if (c === "3") colour = paint(skin.p ? "p" : "f")
    else if (c === "5") colour = paint(skin.q ? "q" : "s")
    else if (c === "6" || c === "7") colour = skin.more[skin.tail(y)] ?? paint(c === "6" ? (skin.t ? "t" : "f") : skin.u ? "u" : "s")
    else if (c === "f" || c === "s") colour = (spot && skin.more[spot]) ?? paint(c)
    else if (c === "2" || c === "4") colour = skin.e[c === "2" ? 0 : 1]
    else if (c === "-") colour = skin.c
    else if ("oyn".includes(c)) colour = paint(c)
    else colour = KEYS[l][c]
    if (c === "n" && !colour) colour = paint("f")
    if (skin.stars && (c === "f" || c === "s")) { const star = (lying ? LYING_STARS : STARS).find(([a, b]) => a === col && b === row); if (star && lying) colour = star[2] % 2 ? "#8f86c9" : star[3]; else if (star && (tick + star[2]) % 24 < 15) colour = (tick + star[2]) % 24 < 3 || (tick + star[2]) % 24 >= 12 ? "#8f86c9" : star[3] }
    // No legs: a ghost ends in waves, above the keyboard.
    if (skin.ghost && !lying && row >= 14 && row <= 16 && col >= 0 && col < 13) {
      const hem = ["offfofffofffo", ".ooo.ooo.ooo."][row - 14]
      colour = hem ? (hem[col] === "." ? null : paint(hem[col])) : x < 17 ? KEYS[l].B : colour
    }
    if (colour) out.push([x, y, colour])
  }
  return out
}

/* It types for a while: one round of the tail. */
const ROUND = 4800, STEP = 50
const TYPED = "FJDKSLAJFIEKDJ"
const keyAt = (t) => { const k = Math.floor((t - 1000) / 190); return t >= 1000 && k < TYPED.length && (t - 1000) % 190 < 120 ? keyPlace("Key" + TYPED[k]) : null }
const base = (light) => ({ state: "idle", tick: 8, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light, fire: null })
const draw = (view) => { const cells = new Map(); drawCat({ fillStyle: "", clearRect: () => cells.clear(), fillRect(x, y) { cells.set(y * 100 + x, [x, y, this.fillStyle]) } }, view); return [...cells.values()] }
function sits(skin, light) {
  const motion = createMotion(), frames = []
  // Twice, for the second round to begin as the first one ended.
  for (let t = -ROUND; t < ROUND; t += STEP) {
    const at = (t + ROUND) % ROUND, tick = Math.floor(at / 100)
    const { view } = motion({ ...base(false), tick, press: keyAt(at) }, t + ROUND)
    const blink = at >= 4200 && at < 4350
    const cells = draw({ ...view, eyes: blink ? "blink" : "open", ...(skin.ghost ? { paws: [[-9, -9], [-9, -9]] } : {}) })
    if (t >= 0) frames.push(colours(skin, cells, light, false, tick))
  }
  return frames
}
const lies = (skin, light) => Array.from({ length: ROUND / STEP }, (_, i) => colours(skin, draw({ ...base(false), state: "rest", tick: Math.floor(i / 2) + 88, since: 300 }), light, true, Math.floor(i / 2)))
console.log(JSON.stringify({ step: STEP, skins: SKINS.map((skin, i) => ({ skin, i })).filter(({ i }) => !only.length || only.includes(i + 1)).map(({ skin }) => ({ title: skin.title, sits: [sits(skin, false), sits(skin, true)], lies: [lies(skin, false), lies(skin, true)] })) }))
