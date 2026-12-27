// Drafts for the user to choose from: a yellower storm, a matrix that touches only the eyes, and four other ways to say that there is no network.
// The cat is the app's own; the app's files are not changed, the two effects are patched in a copy. Prints JSON for render.py of ../readme.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { load } from "../bundle.mjs"

const dir = mkdtempSync(path.join(tmpdir(), "cat-"))
cpSync(path.resolve(import.meta.dirname, "../../src"), dir, { recursive: true })
const patch = (file, ...edits) => {
  let text = readFileSync(path.join(dir, file), "utf8")
  for (const [from, to] of edits) {
    if (text.split(from).length !== 2) throw new Error(`${file}: ${from}`)
    text = text.replace(from, to)
  }
  writeFileSync(path.join(dir, file), text)
}
patch("cat/storm.ts",
  ['bolt: ["#ffffff", "#f5d90a", "#ff990a"], eyes: ["#ffffff", "#f5d90a"]', 'bolt: ["#fff000", "#ffe100", "#c9b200"], eyes: ["#fff000", "#ffe100"]'],
  ['bolt: ["#f5d90a", "#ff990a", "#ee5a1c"], eyes: ["#f5d90a", "#ff990a"]', 'bolt: ["#ffee00", "#f5d90a", "#c9b200"], eyes: ["#ffe100", "#f5d90a"]'])
// Neither the outline nor the fur: only the eyes.
const code = readFileSync(path.join(dir, "cat/matrix.ts"), "utf8")
const [a, b] = [code.indexOf('        if (c === "o" && y < desk) {'), code.indexOf('((c === "2" || c === "4") && power > 0.4)')]
writeFileSync(path.join(dir, "cat/matrix.ts"), `${code.slice(0, a)}        if ${code.slice(b)}`)
patch("cat/matrix.ts", ['eyes: ["#c2ecca", "#62c073"]', 'eyes: ["#7be38f", "#3fbf57"]'], ['eyes: ["#1d5c2e", "#297c3b"]', 'eyes: ["#2fa84a", "#1f8a38"]'])

writeFileSync(path.join(dir, "all.ts"), ["cat/cat-art", "cat/brain", "cat/motion"].map((name) => `export * from "./${name}"`).join("\n"))
const { createBrain, createMotion, drawCat } = await load(path.join(dir, "all.ts"))
let seed = 11
Math.random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647)

const FRAME = 40, SWAY = 4800, BEFORE = 2 * SWAY + 1000
const DARK = "#26262b", LIGHT = "#e9e9ee"
const clamp = (v) => Math.max(0, Math.min(1, v))
const phase = (t, a, b) => clamp((t - a) / (b - a))
const out = (p) => 1 - (1 - p) ** 2
const during = (t, a, b) => t >= a && t < b
const grain = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x) }
const typing = (keys) => keys.flatMap(([t, code, ms = 100]) => [{ t, e: { kind: "key-down", code, repeat: false, meta: false, ctrl: false, alt: false } }, { t: t + ms, e: { kind: "key-up", code } }])

/** One cat. `pose` changes what it does, `behind` and `before` draw in its window, 22 × 31 cells and no further. */
function live({ length, light, kind = null, events = [], pose = (v) => v, pieces = () => null, behind = () => {}, before = () => {} }) {
  const brain = createBrain(0, () => 1e9), motion = createMotion(), frames = []
  for (let t = -BEFORE; t <= length; t += 20) {
    const now = t + BEFORE
    for (const { t: when, e } of events) if (when === t) brain.input(e, now)
    if (t % 100 === 0) brain.tick(now)
    const { view } = motion(pose(brain.view(now, [], light, kind), Math.max(0, t)), now)
    if (t < 0 || t % FRAME || t === length) continue
    const held = pieces(t, view, light)
    const cat = new Map(), cells = new Map()
    drawCat({ fillStyle: "", clearRect() {}, fillRect(x, y) { cat.set(`${x},${y}`, this.fillStyle) } }, held ? { ...view, parcel: { pieces: held, flash: false, moving: true } } : view)
    const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (c && x >= 0 && x < 22 && y >= 0 && y < 31) cells.set(`${x},${y}`, c) }
    const pen = { put, wipe: (x, y) => cells.delete(`${x},${y}`), light, view, cat: (x, y) => cat.get(`${x},${y}`), at: (x, y) => cells.get(`${x},${y}`), stamp: (art, x, y, dye) => art.forEach((row, r) => [...row].forEach((c, i) => put(x + i, y + r, dye[c]))) }
    behind(pen, t)
    for (const [k, c] of cat) cells.set(k, c)
    before(pen, t)
    frames.push([...cells].map(([k, c]) => [...k.split(",").map(Number), c]))
  }
  return frames
}
function scene(length, cats) {
  const tw = 26, h = 35, w = cats.length * tw, colors = {}, frames = []
  const letter = (c) => (colors[c] ??= String.fromCharCode(0x130 + Object.keys(colors).length))
  for (let i = 0; i < length / FRAME; i++) {
    const grid = Array.from({ length: w * h }, (_, at) => (cats[Math.floor((at % w) / tw)].light ? DARK : LIGHT))
    cats.forEach(({ frames: own }, n) => own[i].forEach(([x, y, c]) => (grid[(y + 2) * w + x + 2 + n * tw] = c)))
    const cells = grid.map(letter).join("")
    if (frames.at(-1)?.cells === cells) frames.at(-1).ms += FRAME
    else frames.push({ ms: FRAME, cells, mouse: [] })
  }
  return { w, h, colors: Object.fromEntries(Object.entries(colors).map(([c, l]) => [l, c])), frames }
}
const pair = (length, how) => scene(length, [false, true].map((light) => ({ light, frames: live({ length, light, ...how }) })))

/* ---------- The two effects ---------- */
const fast = typing(Array.from({ length: 62 }, (_, i) => [600 + i * 100, `Key${"ASKDLJQP"[(i * 3) % 8]}`, 60]))
const effect = (kind) => () => pair(3 * SWAY, { kind, events: fast })

/* ---------- No network ---------- */
const LENGTH = 2 * SWAY, LOST = 900, BACK = 7700
const KEYS = [4700, 4940, 5140, 5400, 5600, 5860]
const events = typing(KEYS.map((t, i) => [t, `Key${"AKSLDJ"[i]}`]))
const hit = (t) => KEYS.some((k) => during(t, k, k + 110))
const GREEN = "#62c073", RED = "#da2f35"

/** 1. The cable is torn, and the cat puts the two ends together. */
function cable() {
  const JOINS = [2700, 4100, 6500]
  const near = (t) => JOINS.some((j) => during(t, j - 260, j + 60)) || t >= BACK - 300
  const busy = (t) => t > KEYS[0] - 200 && t < KEYS.at(-1) + 350
  const shows = (t) => during(t, LOST, BACK + 1100)
  const low = (t) => Math.round(9 * (1 - out(phase(t, LOST, LOST + 300)) + phase(t, BACK + 850, BACK + 1100) ** 2))
  return pair(LENGTH, {
    events,
    pose: (view, t) => (!shows(t) || busy(t) || low(t) > 3 ? view : { ...view, look: [0, 1], hands: near(t) ? [[5, 23], [10, 23]] : [[3, 23], [12, 23]] }),
    before({ put, light, view, stamp }, t) {
      if (!shows(t)) return
      const [skin, shade] = ["#3291ff", "#0070f3"]
      const down = low(t), shut = t >= BACK
      // While someone types the ends hang over the keyboard's edge.
      const [l, r] = busy(t) ? [2, 14] : [Math.round(view.paws[0][0]) + 1, Math.round(view.paws[1][0])]
      const y = (busy(t) ? 22 : 21) + down
      const lines = []
      for (let x = l; x >= 0; x--) lines.push([x, y + Math.round(((l - x) / 3) ** 2 * 0.7)])
      for (let x = r; x < 22; x++) lines.push([x, y + Math.round(((x - r) / 4.2) ** 2 * 1.5)])
      if (shut) for (let x = l; x <= r; x++) lines.push([x, y])
      const max = new Map()
      for (const [x, v] of lines) max.set(x, v)
      for (const [x, v] of max) {
        const prev = max.get(x - 1) ?? v, next = max.get(x + 1) ?? v
        const deep = Math.max(1, (x < l ? prev : next) - v)
        for (let k = 0; k < deep; k++) put(x, v + k, skin)
        put(x, v + deep, shade)
      }
      if (!shut) {
        const wires = [["#ff990a", -1, 2], ["#f5d90a", 0, 1], [GREEN, 1, 2]]
        for (const [c, dy, n] of wires) for (let k = 1; k <= n; k++) put(l + k, y + dy, c), put(r - k, y + dy, c)
      } else {
        stamp([".www.", "wgwgw", "gwgwg", ".ggg."], Math.round((l + r) / 2) - 2, y - 1, { w: "#ededed", g: "#a1a1a1" })
        // It runs again.
        const at = phase(t, BACK + 150, BACK + 750) * 26 - 2
        for (let k = 0; k < 3; k++) { const x = 21 - Math.round(at) + k; if (max.has(x)) put(x, max.get(x), GREEN) }
      }
      for (const j of [...JOINS, BACK - 60]) {
        const k = Math.floor((t - j) / 60)
        if (k < 0 || k > 5) continue
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 2 * Math.PI + grain(i + j), v = 0.8 + grain(i + j + 3)
          const high = 20.5 + Math.sin(a) * v * (k + 0.6) * 0.8 + 0.08 * k * k
          if (high >= 19) put(7.5 + Math.cos(a) * v * (k + 0.6), high, k < 1 ? "#ffffff" : k < 4 ? "#ffd500" : "#ff990a")
        }
      }
      if (!busy(t) && down <= 3) for (const [x, v] of view.paws) stamp([".xx.", "xffx", "xvvx"], x - 1, v - 2, { x: light ? "#a1a1a1" : "#000000", f: light ? "#ffffff" : "#2e2e2e", v: light ? "#e5e5e5" : "#1f1f1f" })
    },
  })
}

/** 2. A neon Wi-Fi sign goes out, falls on the head askew and flickers now and then. */
function neon() {
  const FALL = LOST + 1500
  const SIGN = ["...3333333...", ".33.......33.", "3...........3", "....22222....", "..22.....22..", ".....111.....", "....1...1....", ".............", ".....000....."]
  return pair(LENGTH, {
    events,
    pose: (view, t) => (during(t, LOST, FALL + 500) || during(t, BACK, BACK + 900) ? { ...view, look: [0, -1] } : view),
    behind({ put, light }, t) {
      const gone = phase(t, BACK + 1200, BACK + 1500) ** 2
      if (t < LOST - 100 || gone === 1) return
      const come = 1 - out(phase(t, LOST - 100, LOST + 200))
      const fall = phase(t, FALL, FALL + 180) ** 2, rise = out(phase(t, BACK, BACK + 300))
      const jolt = hit(t) ? 0.05 : during(t, FALL + 180, FALL + 300) ? -0.12 : 0
      const tilt = 0.3 * fall * (1 - rise) + jolt * 2 * (1 - rise)
      const [cx, cy] = [8 + Math.round(fall * (1 - rise)), 8 + Math.round(fall * (1 - rise)) - Math.round(12 * (come + gone))]
      const tone = light ? { on: "#3291ff", glow: "#0c3a75", off: "#666666", dot: RED } : { on: "#0070f3", glow: "#a9d2ff", off: "#a1a1a1", dot: RED }
      const lit = [0, 1, 2, 3].map((n) => {
        if (t >= BACK) return t > BACK + 250 + n * 150 ? "back" : "off"
        // From the largest one down, each with a flicker.
        const dies = LOST + 1300 - n * 280
        if (t < dies - 200) return "on"
        if (t < dies) return Math.floor(t / 40) % 3 ? "on" : "off"
        const tries = [3400, 6700].some((k) => during(t, k, k + 60) || during(t, k + 140, k + 180) || during(t, k + 260, k + 400)) || hit(t)
        return n === 0 ? "dead" : n === 1 && tries ? "on" : "off"
      })
      SIGN.forEach((row, r) => [...row].forEach((ch, i) => {
        if (ch === ".") return
        const n = +ch
        put(cx - 6 + i, cy - 8 + r + Math.round((i - 6) * tilt), { on: tone.on, off: tone.off, dead: Math.floor(t / 700) % 2 ? tone.dot : "#7d1a1e", back: GREEN }[lit[n]])
      }))
      // It sparks where it goes out.
      for (let n = 1; n < 4; n++) { const k = Math.floor((t - (LOST + 1300 - n * 280)) / 60); if (k >= 0 && k < 5) for (const s of [-1, 1]) put(cx + s * (n * 2 + 0.7 + k * 0.7), cy - n * 1.6 + 0.2 * k * k, k < 2 ? "#ffd500" : "#ff990a") }
    },
  })
}

/** 3. There is no net, and a spider makes one: ring after ring behind the cat. */
function spider() {
  const [cx, cy] = [9, 10]
  const angles = Array.from({ length: 6 }, (_, i) => Math.PI + (i / 5) * Math.PI)
  const RINGS = [4.2, 6.6, 9]
  const line = (x0, y0, x1, y1) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); return Array.from({ length: n + 1 }, (_, i) => [Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n)]) }
  const p = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
  // Its way: the spokes first, then the rings from the inside, only over the top, for the cat is before the rest.
  const thread = []
  for (const angle of angles) thread.push(...line(...p(angle, 2), ...p(angle, 9.4)).map((q) => [...q, 0]))
  RINGS.forEach((r, n) => { const list = n % 2 ? [0, 1, 2, 3, 4, 5] : [5, 4, 3, 2, 1, 0]; for (let i = 0; i + 1 < list.length; i++) thread.push(...line(...p(angles[list[i]], r), ...p(angles[list[i + 1]], r)).map((q) => [...q, 1])) })
  const FROM = LOST + 600, TILL = 4500
  const SPIDER = ["x.x.x", ".xxx.", "xewex", ".xxx.", "x.x.x"]
  const place = (t) => {
    if (t < FROM) return [thread[0][0], -6 + (thread[0][1] + 6) * out(phase(t, LOST, FROM))]
    if (t < TILL) return thread[Math.min(thread.length - 1, Math.floor(phase(t, FROM, TILL) * thread.length))]
    // Done: it lets itself down before the picture, and goes the same way up.
    const sway = Math.sin(((t - TILL) / 1200) * Math.PI) * 0.7
    const last = thread.at(-1), k = out(phase(t, TILL, TILL + 500))
    const home = [19 + sway, 13 + (hit(t) ? 1 : 0)]
    if (t < BACK) return [last[0] + (home[0] - last[0]) * k, last[1] + (home[1] - last[1]) * k]
    return [19, 13 - 20 * phase(t, BACK + 150, BACK + 800) ** 2]
  }
  return pair(LENGTH, {
    events,
    pose: (view, t) => {
      if (!during(t, LOST, BACK + 700)) return view
      const [x, y] = place(t)
      return { ...view, look: [x < 5 ? -1 : x > 12 ? 1 : 0, y < 13 ? -1 : 0] }
    },
    behind({ put, light }, t) {
      if (t < LOST) return
      const [spoke, ring] = light ? ["#8f8f8f", "#c9c9c9"] : ["#8f8f8f", "#a1a1a1"]
      const n = t < FROM ? 0 : Math.ceil(phase(t, FROM, TILL) * thread.length)
      const shake = hit(t) ? (Math.floor(t / 40) % 2 ? 1 : 0) : 0
      thread.slice(0, n).forEach(([x, y, which], i) => {
        // The net is there again: this one tears and falls.
        const k = Math.max(0, t - BACK - grain(i) * 350) / 1000
        if (k < 0.55) put(x + (which ? shake : 0), y + 34 * k * k, t >= BACK && t < BACK + 250 ? GREEN : which ? ring : spoke)
      })
    },
    before({ put, light, stamp }, t) {
      if (!during(t, LOST, BACK + 900)) return
      const [x, y] = place(t).map(Math.round)
      if (t < FROM || t >= TILL) for (let v = 0; v < y - 1; v++) put(x, v, light ? "#c9c9c9" : "#666666")
      stamp(SPIDER, x - 2, y - 2, { x: light ? "#a1a1a1" : "#171717", e: RED, w: light ? "#a1a1a1" : "#171717" })
    },
  })
}

/** 4. An old television has fallen over its head, and there is nothing on. */
function television() {
  const TOP = 8, BOTTOM = 22
  return pair(LENGTH, {
    events,
    before({ put, light, cat, wipe }, t) {
      if (!during(t, LOST, BACK + 1200)) return
      const lift = Math.round(-26 * (1 - phase(t, LOST, LOST + 260) ** 2 + phase(t, BACK + 800, BACK + 1200) ** 2)) + (during(t, LOST + 260, LOST + 340) ? 1 : 0)
      const c = light ? { x: "#a1a1a1", b: "#454545", d: "#2e2e2e", h: "#666666" } : { x: "#000000", b: "#c9c9c9", d: "#8f8f8f", h: "#ffffff" }
      const tick = Math.floor(t / 120), on = LOST + 700, back = t >= BACK
      const inside = (x, y) => x >= 1 && x <= 15 && y > TOP && y < BOTTOM
      const corner = (x, y) => (x === 1 || x === 15) && (y === TOP + 1 || y === BOTTOM - 1)
      const picture = new Map()
      const BARS = ["#ffffff", "#f5d90a", "#52a8ff", GREEN, "#f75f8f", RED, "#0070f3"]
      const band = ((t - on) % 2600) / 90 + TOP - 6
      for (let y = TOP + 1; y < BOTTOM; y++) for (let x = 1; x <= 15; x++) {
        const mine = Math.abs(y - band) < 1.6 || (hit(t) && grain(y + tick) > 0.6)
        const shift = !back && t > on && mine ? (Math.floor(tick / 2 + y) % 2 ? 2 : -2) : 0
        const from = inside(x + shift, y) ? cat(x + shift, y) : null
        let color = from
        if (t < on) color = from ?? "#171717"
        else if (!from) {
          const n = grain(x * 7.3 + y * 31.7 + (tick % 97) * 13.1)
          color = back ? BARS[Math.min(6, Math.floor((x - 1) / 2.15))] : ["#171717", "#454545", "#8f8f8f", "#ededed"][Math.floor(n * 4)]
        }
        // Switched on: a bright line that opens.
        const open = during(t, on - 160, on) ? (t - on + 160) / 160 * 7 : -1
        if (open >= 0 && Math.abs(y - (TOP + BOTTOM) / 2) <= open) color = "#ffffff"
        picture.set(`${x},${y}`, color)
      }
      if (lift > -3) for (let y = 0; y < BOTTOM + 2; y++) for (let x = 20; x < 22; x++) wipe(x, y)
      // The case, with a side that has two knobs, and the aerial; a key makes it tremble.
      for (let y = TOP - 1; y <= BOTTOM + 1; y++) for (let x = 0; x <= 19; x++) {
        const edge = y === TOP - 1 || y === BOTTOM + 1 || x === 19
        if (edge && (x === 0 || x === 19) && (y === TOP - 1 || y === BOTTOM + 1)) continue
        const color = inside(x, y) && !corner(x, y) ? picture.get(`${x},${y}`) : edge || x === 0 ? c.x : y === TOP ? c.h : y === BOTTOM || x === 18 ? c.d : c.b
        put(x, y + lift, color)
      }
      put(17, 11 + lift, back ? GREEN : RED)
      put(17, 14 + lift, c.x), put(17, 16 + lift, c.x), put(17, 18 + lift, c.x)
      const bend = hit(t) ? 1 : 0
      for (let k = 0; k < 6; k++) put(8 - Math.round(k * 0.8) - (k > 3 ? bend : 0), TOP - 2 - k + lift, light ? "#a1a1a1" : "#454545"), put(9 + Math.round(k * 0.8) + (k > 3 ? bend : 0), TOP - 2 - k + lift, light ? "#a1a1a1" : "#454545")
    },
  })
}

const all = { storm: effect("storm"), matrix: effect("matrix"), "no-network-1-cable": cable, "no-network-2-neon": neon, "no-network-3-spider": spider, "no-network-4-tv": television }
const wanted = process.argv.slice(2)
console.log(JSON.stringify(Object.fromEntries(Object.entries(all).filter(([name]) => !wanted.length || wanted.some((w) => name.includes(w))).map(([name, make]) => [name, make()]))))
