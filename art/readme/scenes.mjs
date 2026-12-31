// The scenes of README.md, played by the app's own brain, motion, cinema, clipboard and rules; only what is around the cat is drawn here.
// Prints JSON: {name: {w, h, colors, frames: [{ms, cells, mouse: [[x, y]…]}]}}; `cells` has a letter for each cell, "." is transparent.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { load } from "../bundle.mjs"

const dir = mkdtempSync(path.join(tmpdir(), "cat-"))
const src = path.resolve(import.meta.dirname, "../../src")
writeFileSync(path.join(dir, "all.ts"), ["cat/cat-art", "cat/brain", "cat/motion", "cat/cinema", "cat/parcel", "cat/props", "cat/props/drive", "cat/offline", "cat/emotions", "cat/sticker", "rules"].map((name) => `export * from ${JSON.stringify(path.join(src, name))}`).join("\n"))
const { activeEvents, asToday, createBrain, createCinema, createDrive, createMotion, createOffline, createParcel, createProps, drawCat, drawnAs, EMOTIONS, stickerFrames, worn } = await load(path.join(dir, "all.ts"))
const RULES = JSON.parse(readFileSync(path.join(src, "accessories.json"), "utf8"))
let seed = 11
Math.random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647)

const FRAME = 40
/** The tail sways in this time: a scene that lasts a whole number of these has no seam. */
const SWAY = 4800
/** The cat has lived for so long when a scene begins: not in the middle of a blink. */
const BEFORE = 2 * SWAY + 1000
const DARK = "#26262b", LIGHT = "#e9e9ee"

const clamp = (v) => Math.max(0, Math.min(1, v))
const soft = (p) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2)
/** Where something is that goes from place to place: [[t, [x, y]]…]. */
function way(t, stops) {
  const next = stops.findIndex(([at]) => at > t)
  if (next === 0) return stops[0][1]
  if (next < 0) return stops.at(-1)[1]
  const [[t0, a], [t1, b]] = [stops[next - 1], stops[next]]
  return a.map((v, i) => v + (b[i] - v) * soft(clamp((t - t0) / (t1 - t0))))
}
const PLAIN = { repeat: false, meta: false, ctrl: false, alt: false }
/** Keys and when: [[t, code, held for, modifiers]…] as events. */
const typing = (keys) => keys.flatMap(([t, code, ms = 100, mods = {}]) => [{ t, e: { kind: "key-down", code, ...PLAIN, ...mods } }, { t: t + ms, e: { kind: "key-up", code } }])
const cmd = (t, code) => typing([[t, "MetaLeft", 260, { meta: true }], [t + 60, code, 120, { meta: true }]])
/** Words of random letters, the same every time. */
const words = (from, every, count, letters = "ASKDLJQPWOEI") => Array.from({ length: count }, (_, i) => [Math.round((from + i * every + ((i * 37) % 5) * 12) / 20) * 20, i % 6 === 5 ? "Space" : `Key${letters[(i * 7 + 3) % letters.length]}`])

/** Nothing has happened on the computer yet. */
const QUIET = { drive: { state: "none", pulled: 0 } }

/**
 * One cat for the whole scene: a list of {cells, x, y}, a frame every 40 ms.
 * mouse(t) is the pointer in cells from the cat's window, null when it is not there; `at` is where the window is.
 */
function live({ length, light = false, coat = null, events = [], wear = () => [], kind = null, rest = 1e9, mouse, look, due = null, paused, clip, news, dark, each = () => {}, age = BEFORE, at = () => [0, 0], outfit = (view) => view }) {
  const brain = createBrain(0, () => rest)
  const motion = createMotion()
  const cinema = createCinema(() => 0.12)
  const parcel = createParcel(true)
  const props = createProps([createDrive()])
  const offline = createOffline()
  let state = QUIET
  if (news) props.see(state, 0)
  const frames = []
  if (clip) parcel.clip({ kind: clip.kind, count: 0, from: "start" }, 0)
  let was = ""
  for (let t = -age; t <= length; t += 20) {
    // The cat's own clock. Before the scene everything is as at its end.
    const now = t + age
    const local = t < 0 ? 0 : t
    for (const { t: when, e } of events) if (when === t) brain.input(e, now), parcel.input(e, now), props.input(e, now)
    for (const [when, what] of news ?? []) if (when === t) props.see((state = { ...state, ...what }), now)
    clip?.copies.forEach((when, i) => when === t && parcel.clip({ kind: clip.kind, count: i + 1, from: "copy" }, now))
    each(brain, t, now)
    const [ox, oy] = at(local)
    if (t % 100 === 0) {
      const hand = mouse?.(local)
      if (hand && String(hand) !== was) {
        brain.pointer((hand[0] - ox) * 4 - 34.3, (hand[1] - oy) * 4 - 62, now)
        parcel.pointer(hand[0] - ox, hand[1] - oy, now)
        was = String(hand)
      }
      if (look && (t < 0 || local % 1200 === 600)) brain.pointer(...look[Math.floor((local + 600) / 1200) % look.length].map((v) => v * 300), now)
      brain.tick(now, !!paused, due && t >= due.from && t < due.from + 6000 ? due.prize : null)
    }
    const bare = { ...outfit(brain.view(now, wear(local), typeof light === "function" ? light(local) : light, kind), t), coat }
    const { view } = motion(cinema(clip ? parcel.view(bare, now) : news ? offline.view(props.view({ ...bare, wear: [...bare.wear, ...(dark?.(local) ? ["wifi-off"] : []), ...(state.drive.state !== "none" ? ["usb"] : [])] }, now), now) : bare, !!paused?.(local), now), now)
    if (t < 0 || t % FRAME) continue
    const cells = []
    drawCat({ fillStyle: "", clearRect() {}, fillRect(x, y) { cells.push([x, y, this.fillStyle]) } }, view)
    frames.push({ cells, x: Math.round(ox), y: Math.round(oy) })
  }
  const [first, last] = [frames[0], frames.pop()].map((f) => JSON.stringify(f))
  if (first !== last) console.error(`  a seam: ${JSON.parse(first).cells.filter((c) => !last.includes(JSON.stringify(c))).length} cells`)
  return frames
}

/** A picture w × h cells: `back` and `front` draw behind the cats and before them. The round begins at `from`: that is what is seen where nothing moves. */
function scene({ w, h, length, from = 0, cats, back = () => {}, front = () => {}, mice = () => [], round = true }) {
  const colors = {}
  const letter = (c) => (colors[c] ??= String.fromCharCode(48 + Object.keys(colors).length + 0x100))
  const frames = []
  for (let n = 0; n < length / FRAME; n++) {
    const t = (n * FRAME + from) % length
    const i = t / FRAME
    const grid = Array(w * h).fill(null)
    const put = (x, y, c) => c && x >= 0 && x < w && y >= 0 && y < h && (grid[y * w + x] = c)
    const box = (x, y, bw, bh, c) => { for (let r = y; r < y + bh; r++) for (let q = x; q < x + bw; q++) put(q, r, c) }
    const art = (lines, x, y, inks, k = 1) => lines.forEach((line, r) => [...line].forEach((c, q) => inks[c] && box(x + q * k, y + r * k, k, k, inks[c])))
    const pen = { put, box, art }
    back(pen, t)
    for (const { x, y, frames: own, clip = [0, w] } of cats) {
      const f = own[i]
      for (const [cx, cy, c] of f.cells) if (x + f.x + cx >= clip[0] && x + f.x + cx < clip[1]) put(x + f.x + cx, y + f.y + cy, c)
    }
    front(pen, t)
    // The corners are rounded a little.
    if (round) for (const [x, y] of [[0, 0], [1, 0], [0, 1]]) for (const X of [x, w - 1 - x]) for (const Y of [y, h - 1 - y]) grid[Y * w + X] = null
    const cells = grid.map((c) => (c ? letter(c) : ".")).join("")
    const mouse = mice(t).filter(Boolean).map((m) => m.map((v) => Math.round(v * 4) / 4))
    const now = JSON.stringify([cells, mouse])
    if (frames.length && frames.at(-1).now === now) frames.at(-1).ms += FRAME
    else frames.push({ ms: FRAME, cells, mouse, now })
  }
  return { w, h, colors: Object.fromEntries(Object.entries(colors).map(([c, l]) => [l, c])), frames: frames.map(({ now, ...f }) => f) }
}
/** A row of tiles, dark and light by turns, a cat in each. */
const tiled = (tiles, tw, shades) => ({ box }, t) => tiles.forEach((_, i) => box(i * tw, 0, tw, 99, shades(i, t)))

/* ---------- The first one: a window with the name in it, and the cat above the window ---------- */
const GLYPHS = {
  L: ["x...", "x...", "x...", "x...", "x...", "x...", "xxxx"], i: ["x", ".", "x", "x", "x", "x", "x"], t: [".x.", ".x.", "xxx", ".x.", ".x.", ".x.", ".xx"],
  l: ["x", "x", "x", "x", "x", "x", "x"], e: ["....", "....", ".xx.", "x..x", "xxxx", "x...", ".xxx"], K: ["x..x", "x..x", "x.x.", "xx..", "x.x.", "x..x", "x..x"],
  y: ["....", "....", "x..x", "x..x", "x..x", "x..x", ".xxx", "...x", "xxx."],
}
const NAME = "LittleKitty"
function hero(dark) {
  const length = 3 * SWAY
  const ink = dark ? { page: "#171717", bar: "#1f1f1f", line: "#454545", dot: "#454545", text: "#ededed", word: "#454545", pick: "#454545" } : { page: "#ffffff", bar: "#ededed", line: "#a1a1a1", dot: "#a1a1a1", text: "#171717", word: "#c9c9c9", pick: "#c9c9c9" }
  const ALL = 3300, NEW = 4100, WRITE = 7200
  const name = [...NAME].map((c, i) => [NEW + i * 220 + (i % 3) * 20, `Key${c.toUpperCase()}`])
  // Two lines of something, a word at a time; each key adds two cells.
  const rows = [[5, 3, 6, 4, 5], [4, 6, 3]]
  const strokes = rows.flatMap((row, r) => row.flatMap((n, k) => [...Array(n).fill(2), k < row.length - 1 ? 1 : r === 0 ? "enter" : null])).filter(Boolean)
  let at = WRITE
  const text = strokes.map((what, i) => {
    const key = [at, what === "enter" ? "Enter" : what === 1 ? "Space" : `Key${"ASKDLJEOTNRI"[(i * 5) % 12]}`]
    at += what === 1 ? 160 : 100 + ((i * 7) % 3) * 20
    return key
  })
  const rest = [24, 39]
  const mouse = (t) => way(t, [[300, rest], [1300, [56, 33]], [2100, [56, 33]], [2900, rest]])
  const click = [{ t: 1600, e: { kind: "buttons", held: 1 } }, { t: 1840, e: { kind: "buttons", held: 0 } }]
  const X = 70, Y = 21
  const cat = live({ length, light: dark, events: [...cmd(ALL, "KeyA"), ...typing([...name, ...text]), ...click], mouse, at: () => [X, Y] })
  return scene({
    w: 92, h: 52, length, round: false, mice: (t) => [mouse(t)],
    cats: [{ x: 0, y: 0, frames: cat }],
    back({ box, art }, t) {
      const [w, h] = [92, 47]
      box(1, 0, w - 2, h, ink.line); box(0, 1, w, h - 2, ink.line)
      box(1, 1, w - 2, h - 2, ink.page); box(1, 1, w - 2, 4, ink.bar); box(1, 5, w - 2, 1, ink.line)
      for (const x of [3, 6, 9]) box(x, 2, 2, 2, ink.dot)
      const picked = t >= ALL + 60 && t < NEW
      const shown = t < NEW ? NAME.length : name.filter(([when]) => when <= t).length
      let x = 4
      for (const c of NAME.slice(0, shown)) {
        if (picked) box(x - 1, 8, GLYPHS[c][0].length * 2 + 2, 19, ink.pick)
        art(GLYPHS[c], x, 9, { x: ink.text }, 2)
        x += GLYPHS[c][0].length * 2 + 2
      }
      let caret = [x, 9, 14]
      const done = t < NEW ? strokes.length : text.filter(([when]) => when <= t).length
      let [px, py] = [4, 31]
      if (done) {
        strokes.slice(0, done).forEach((what) => {
          if (what === "enter") return ([px, py] = [4, py + 6])
          if (picked) box(px, py - 1, what + 1, 4, ink.pick)
          if (what === 2) box(px, py, 2, 2, picked ? "#8f8f8f" : ink.word)
          px += what === 1 ? 2 : what
        })
        caret = [px + 1, py - 1, 4]
      }
      const typed = [...name, ...text].findLast(([when]) => when <= t)?.[0] ?? -1e9
      if (!picked && (t - typed < 500 || Math.floor(t / 600) % 2 === 0)) box(caret[0], caret[1], 1, caret[2], ink.text)
    },
  })
}

/* ---------- Eight tiles: seven cats, and one that goes with the theme ---------- */
function cats() {
  const length = 2 * SWAY, [tw, th] = [24, 25]
  const night = (t) => t >= 3000 && t < 7800
  const list = [
    { dark: false, light: false, look: [[0, 0], [-1, 0], [0, 0], [1, 0]], keys: words(500, 260, 9) },
    { dark: true, light: true, look: [[-1, 1], [-1, 1], [0, 0], [0, 0]], keys: words(2600, 240, 11, "QPWOIE") },
    { dark: false, coat: "ginger", look: [[0, 0], [1, -1], [1, 0], [0, 0]], keys: words(4300, 280, 8) },
    { dark: true, coat: "calico", look: [[0, 0], [0, 0], [-1, -1], [0, 1]], keys: words(1200, 250, 7, "ZMALQP") },
    { dark: true, coat: "siamese", look: [[1, 0], [0, 0], [0, 0], [-1, 0]], keys: words(5200, 230, 12) },
    { dark: false, coat: "ragdoll", look: [[0, 0], [0, -1], [0, 0], [1, 0]], keys: words(3300, 270, 8, "ALSKQP") },
    { dark: true, coat: "chinchilla", look: [[0, 1], [0, 0], [-1, 0], [0, 0]], keys: words(700, 250, 10, "PQOWLA") },
    { theme: true, look: [[0, 0], [0, 0], [1, 1], [0, 0]], keys: words(5000, 260, 6) },
  ]
  return scene({
    w: 4 * tw, h: 2 * th, length,
    cats: list.map(({ dark, theme, coat, look, keys, light }, i) => ({ x: (i % 4) * tw + 2, y: Math.floor(i / 4) * th - 8, frames: live({ length, coat, age: BEFORE + i * 900, light: theme ? (t) => !night(t) : (light ?? !dark), look, events: typing(keys) }) })),
    back({ box }, t) { list.forEach(({ dark, theme }, i) => box((i % 4) * tw, Math.floor(i / 4) * th, tw, th, (theme ? night(t) : dark) ? DARK : LIGHT)) },
  })
}

/* ---------- A film over the whole screen, with a pause ---------- */
const DIGITS = { 1: [".x.", "xx.", ".x.", ".x.", "xxx"], 2: ["xxx", "..x", "xxx", "x..", "xxx"], 3: ["xxx", "..x", "xxx", "..x", "xxx"], 4: ["x.x", "x.x", "xxx", "..x", "..x"], 5: ["xxx", "x..", "xxx", "..x", "xxx"], 6: ["xxx", "x..", "xxx", "x.x", "xxx"] }
function film() {
  const length = 3 * SWAY, [w, h] = [96, 44]
  const STOP = 7400, GO = 9800
  const paused = (t) => t >= STOP && t < GO
  const [cx, cy] = [36, 21]
  return scene({
    w, h, length,
    cats: [{ x: 71, y: 11, frames: live({ length, light: false, wear: () => ["popcorn"], paused: (t) => t >= STOP + 300 && t < GO + 300, look: [[-1, 0]] }) }],
    // A film leader: it counts, a second for a turn.
    back({ put, box, art }, t) {
      const played = t < STOP ? t : t < GO ? STOP : t - (GO - STOP)
      const turn = (Math.floor(played / 120) * 120 % 1000) / 1000
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const [dx, dy] = [x - cx + 0.5, y - cy + 0.5]
        const r = Math.hypot(dx, dy), angle = (Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1
        const swept = angle < turn
        const ring = (r >= 17 && r < 18) || (r >= 13.6 && r < 14.6)
        put(x, y, ring ? "#454545" : x === cx || y === cy ? "#8f8f8f" : swept ? "#a1a1a1" : "#c9c9c9")
      }
      const count = 6 - (Math.floor(played / 1000) % 6)
      if (paused(t)) { box(cx - 6, cy - 7, 5, 15, "#171717"); box(cx + 2, cy - 7, 5, 15, "#171717") }
      else art(DIGITS[count], cx - 4, cy - 7, { x: "#171717" }, 3)
    },
  })
}

/* ---------- Copied, hidden, asked for, pasted: a file, several files, text ---------- */
const CAPS = { cmd: [".x...x.", "x.x.x.x", ".xxxxx.", "..x.x..", ".xxxxx.", "x.x.x.x", ".x...x."], C: [".......", "..xxx..", ".x.....", ".x.....", ".x.....", "..xxx..", "......."], V: [".......", ".x...x.", ".x...x.", ".x...x.", "..x.x..", "...x...", "......."] }
function clipboard() {
  const length = 3 * SWAY, tw = 32
  const COPY = 800, PASTE = 11_600
  const kinds = ["file", "files", "text"]
  const mouse = (i) => (t) => (t < 6400 || t > 10_400 ? null : way(t, [[6400, [30, 8]], [7100, [13, 25]], [9000, [13, 25]], [9900, [30, 14]], [10_400, [36, 16]]]).map((v, k) => v + (k ? 0 : i * tw)))
  const events = [...cmd(COPY, "KeyC"), ...typing(words(5000, 220, 5)), ...cmd(PASTE, "KeyV")]
  const shades = (i) => (i % 2 ? DARK : LIGHT)
  return scene({
    w: 3 * tw, h: 38, length, from: 3000,
    cats: kinds.map((kind, i) => ({ x: i * tw + 6, y: 6, clip: [i * tw, (i + 1) * tw], frames: live({ length, light: i % 2 === 1, events, clip: { kind, copies: [COPY + 80] }, mouse: (t) => { const m = mouse(0)(t); return m ? [m[0] - 6, m[1] - 6] : [40, 20] } }) })),
    back: tiled(kinds, tw, shades),
    front({ box, art }, t) {
      kinds.forEach((_, i) => {
        for (const [at, key] of [[COPY, "C"], [PASTE, "V"]]) {
          if (t < at - 80 || t >= at + 1000) continue
          const down = t >= at && t < at + 260 ? 1 : 0
          const [ink, page] = i % 2 ? ["#ededed", "#171717"] : ["#171717", "#ffffff"]
          for (const [k, cap] of [[0, "cmd"], [1, key]]) {
            const [x, y] = [i * tw + 3 + k * 12, 2 + down]
            box(x + 1, y, 9, 11, ink); box(x, y + 1, 11, 9, ink); box(x + 1, y + 1, 9, 9, page)
            art(CAPS[cap], x + 2, y + 2, { x: ink })
          }
        }
      })
    },
    mice: (t) => kinds.map((_, i) => mouse(i)(t)).filter((m, i) => m && m[0] < (i + 1) * tw - 2),
  })
}

/* ---------- What it puts on by itself: the rules of the app on four days ---------- */
function wardrobe() {
  const length = 2 * SWAY, tw = 24
  const days = [[[], "2026-12-31"], [["audio-playing"], "2026-05-15"], [[], "2026-10-31"], [[], "2026-09-01"]]
  const sets = days.map(([system, date]) => {
    const active = activeEvents(system, new Date(`${date}T12:00:00`))
    const rules = asToday(RULES, active)
    return drawnAs(rules, worn(rules, active))
  })
  console.error("  worn:", JSON.stringify(sets))
  const looks = [[[0, 0], [1, 0], [0, 0], [-1, 0]], [[0, 0], [-1, -1], [0, 0], [0, 0]], [[1, 0], [0, 0], [0, 0], [-1, 1]], [[0, 0], [0, -1], [1, -1], [0, 0]]]
  return scene({
    w: 4 * tw, h: 35, length, back: tiled(sets, tw, (i) => (i % 2 ? DARK : LIGHT)),
    cats: sets.map((set, i) => ({ x: i * tw + 2, y: 2, frames: live({ length, light: i % 2 === 1, look: looks[i], events: typing(words(600 + i * 500, 240, 9)), wear: (t) => (t >= 5600 + i * 250 && t < 7000 + i * 250 ? [] : set) }) })),
  })
}

/* ---------- Something new in a box ---------- */
function box() {
  const length = 2 * SWAY, tw = 24
  const prizes = [["sprout", "common"], ["mouse", "rare"], ["parrot", "epic"], ["octopus", "legendary"]]
  return scene({
    w: 4 * tw, h: 35, length, from: 6000, back: tiled(prizes, tw, (i) => (i % 2 ? DARK : LIGHT)),
    cats: prizes.map(([id, rarity], i) => ({ x: i * tw + 2, y: 2, frames: live({ length, light: i % 2 === 1, look: [[0, 0]], due: { from: 300 + i * 200, prize: { id, rarity, at: 0 } }, outfit: (view, t) => (t > 8000 + i * 200 ? { ...view, wear: view.wear.filter((what) => what !== id) } : view) }) })),
  })
}

/* ---------- Typing fast ---------- */
function fire() {
  const length = 3 * SWAY, tw = 24
  const kinds = ["red", "snow", "blue", "ice", "storm", "matrix", "disco", "fireworks"], th = 33
  const keys = Array.from({ length: 26 }, (_, i) => [600 + i * 100, `Key${"ASKDLJQP"[(i * 3) % 8]}`, 60])
  return scene({
    w: 4 * tw, h: 2 * th, length, from: 5000,
    back: ({ box }) => kinds.forEach((_, i) => box((i % 4) * tw, Math.floor(i / 4) * th, tw, th, (i + Math.floor(i / 4)) % 2 ? DARK : LIGHT)),
    cats: kinds.map((kind, i) => ({ x: (i % 4) * tw + 2, y: Math.floor(i / 4) * th + 1, frames: live({ length, light: (i + Math.floor(i / 4)) % 2 === 0, kind, look: [[0, 0]], events: typing(keys) }) })),
  })
}

/* ---------- One of them alone, on both cats: for a closer look, not in the README ---------- */
function pair(what) {
  const length = 3 * SWAY, tw = 26
  const keys = typing(Array.from({ length: 62 }, (_, i) => [600 + i * 100, `Key${"ASKDLJQP"[(i * 3) % 8]}`, 60]))
  const own = what === "offline" ? { news: [], dark: (t) => t >= 5000 && t < 14_000, events: typing([8200, 8440, 8640, 8900, 9100].map((t, i) => [t, `Key${"AKSLD"[i]}`])) } : { kind: what, events: keys }
  return scene({
    w: 2 * tw, h: 35, length, from: what === "offline" ? 4400 : 0, back: tiled([0, 1], tw, (i) => (i % 2 ? DARK : LIGHT)),
    cats: [0, 1].map((i) => ({ x: i * tw + 2, y: 2, frames: live({ length, light: i % 2 === 1, look: [[0, 0]], ...own }) })),
  })
}

/* ---------- All the things, and the looks of those that have several ---------- */
function shelf(sets, columns) {
  const length = 2 * SWAY, tw = 24, th = 34
  const shade = (i) => (i + Math.floor(i / columns)) % 2
  const looks = [[[0, 0], [1, 0], [0, 0], [-1, 0]], [[0, 0], [0, 0], [-1, 1], [0, 0]], [[1, 0], [0, 0], [0, -1], [0, 0]]]
  return scene({
    w: columns * tw, h: Math.ceil(sets.length / columns) * th, length,
    back: ({ box }) => sets.forEach((_, i) => box((i % columns) * tw, Math.floor(i / columns) * th, tw, th, shade(i) ? DARK : LIGHT)),
    cats: sets.map((rule, i) => ({ x: (i % columns) * tw + 1, y: Math.floor(i / columns) * th + 2, clip: [(i % columns) * tw, (i % columns + 1) * tw], frames: live({ length, light: shade(i) === 1, wear: () => drawnAs([rule], [rule.id]), look: looks[i % 3], age: BEFORE + (i % 6) * 600, events: typing(words(500 + ((i * 7) % 12) * 500, 240, 7)) }) })),
  })
}
const things = () => shelf(RULES.filter(({ id }) => id !== "none" && !/^(fire|desk)-/.test(id)), 6)
const looks = () => shelf([["headphones", "mono max marshall retro gaming red pink blue"], ["octopus", " red orange yellow green blue ghost"], ["mittens", " red pink orange yellow green blue"], ["bow-tie", " black-white pink yellow green blue"], ["scarf", " black-white"]].flatMap(([id, styles]) => styles.split(" ").map((style) => ({ id, ...(style && { style }) }))), 6)

/* ---------- Another keyboard ---------- */
function desks() {
  const length = 2 * SWAY, tw = 24
  const ids = ["contrast", "retro", "graphite", "blue", "mint", "backlit"]
  return scene({
    w: 6 * tw, h: 33, length, back: tiled(ids, tw, (i) => (i % 2 ? DARK : LIGHT)),
    cats: ids.map((id, i) => ({ x: i * tw + 2, y: 1, frames: live({ length, light: i % 2 === 1, wear: () => [`desk-${id}`], look: [[0, 0]], events: typing(words(400 + i * 180, 230, 30)) }) })),
  })
}

/* ---------- Emotions, each a sticker of the app ---------- */
function emotions() {
  const tw = 24, th = 35, length = 2400
  const all = Object.keys(EMOTIONS)
  return scene({
    w: 5 * tw, h: 3 * th, length, from: 1400,
    back: ({ box }) => all.forEach((_, i) => box((i % 5) * tw, Math.floor(i / 5) * th, tw, th, (i + Math.floor(i / 5)) % 2 ? DARK : LIGHT)),
    cats: all.map((id, i) => {
      const round = stickerFrames({ wear: [], light: (i + Math.floor(i / 5)) % 2 === 1, coat: null, kind: null }, id).map((cells) => cells.flatMap((c, at) => (c ? [[at % 22, Math.floor(at / 22), c]] : [])))
      return { x: (i % 5) * tw + 1, y: Math.floor(i / 5) * th + 3, frames: Array.from({ length: length / FRAME }, (_, n) => ({ cells: round[Math.floor((n * FRAME) / 100)], x: 0, y: 0 })) }
    }),
  })
}

/* ---------- What happens on the computer: no network, a USB stick ---------- */
function notices() {
  const length = 4 * SWAY, tw = 26
  const hand = (t) => way(t, [[8200, [26, 8]], [9400, [19, 28]], [11_600, [19, 28]], [12_800, [27, 14]]])
  const tiles = [
    { news: [], dark: (t) => t >= 5000 && t < 17_000, events: typing(words(7000, 700, 9)) },
    { news: [[1500, { drive: { state: "in", pulled: 0 } }], [15_500, { drive: { state: "none", pulled: 0 } }]] },
  ]
  return scene({
    w: 2 * tw, h: 35, length, from: 2600, back: tiled(tiles, tw, (i) => (i % 2 ? DARK : LIGHT)),
    mice: (t) => { const [x, y] = hand(t); return t < 8200 || x + 2 >= tw - 1 ? [] : [[x + tw + 1, y + 3]] },
    cats: tiles.map((tile, i) => ({ x: i * tw + 1, y: 3, frames: live({ length, light: i % 2 === 1, look: [[0, 0]], ...tile }) })),
  })
}

/* ---------- Petted, asleep, carried ---------- */
function life() {
  const length = 3 * SWAY, tw = 32, X = 6, Y = 11
  const stroke = (t) => { const p = (t % 1400) / 1400; return p < 0.7 ? [3 + (11 * p) / 0.7, 10.3] : [14 - (11 * (p - 0.7)) / 0.3, 10.3 - 3 * Math.sin(((p - 0.7) / 0.3) * Math.PI)] }
  const out = [21, 3]
  const hand = (t) => (t < 1000 ? out : t < 1800 ? way(t, [[1000, out], [1800, [3, 10.3]]]) : t < 11_600 ? stroke(t - 1800) : way(t, [[11_600, stroke(9800)], [12_400, out]]))
  // By the scruff: up, to the sides and back to where it sat.
  const TAKE = 2400, LET = 10_600
  const place = (t) => way(t, [[TAKE + 200, [0, 0]], [TAKE + 900, [2, -7]], [TAKE + 2200, [5, -8]], [TAKE + 3200, [-4, -7]], [TAKE + 4600, [5, -8]], [TAKE + 5800, [-1, -8]], [TAKE + 7000, [0, -7]], [LET - 300, [0, 0]]])
  const hold = (t) => (t < TAKE ? way(t, [[1200, out], [TAKE - 300, [8, 10.2]]]) : t < LET ? [8 + place(t)[0], 10.2 + place(t)[1]] : way(t, [[LET + 300, [8, 10.2]], [LET + 1200, out]]))
  const mice = [hand, null, hold]
  const tiles = [
    { mouse: hand },
    { rest: 4500, look: null, events: typing([[-1200, "KeyK"], [12_300, "KeyA"], [13_200, "KeyK"]]) },
    { mouse: hold, at: (t) => place(t).map(Math.round), each(brain, t, now) {
      if (t === TAKE) brain.grab(now)
      if (t > TAKE && t < LET && t % 40 === 0) brain.carried(place(t)[0] * 4, now)
      if (t === LET) brain.carried(null, now)
    } },
  ]
  return scene({
    w: 3 * tw, h: 43, length, from: 8400, back: tiled(tiles, tw, (i) => (i % 2 ? DARK : LIGHT)),
    cats: tiles.map((tile, i) => ({ x: i * tw + X, y: Y, clip: [i * tw, (i + 1) * tw], frames: live({ length, light: i % 2 === 1, ...tile }) })),
    mice: (t) => mice.map((m, i) => { const at = m?.(t - (t % 80)); return at && [at[0] + i * tw + X, at[1] + Y] }),
  })
}

const SCENES = { "hero-dark": () => hero(true), "hero-light": () => hero(false), cats, film, clipboard, wardrobe, box, fire, desks, things, looks, emotions, notices, life }
const asked = process.argv.slice(2)
for (const what of ["storm", "matrix", "offline"]) if (asked.includes(what)) SCENES[what] = () => pair(what)
const out = {}
for (const [name, make] of Object.entries(SCENES)) if (!asked.length || asked.includes(name)) {
  console.error(name)
  out[name] = make()
}
process.stdout.write(JSON.stringify(out))
