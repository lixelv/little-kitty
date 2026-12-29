// What the user chose on 2026-12-27, as three whole stories. The cat is calm: it looks straight ahead, its eyes are open, nothing but the paws, the head's weight and the tail moves.
import { clamp, DESK, during, fall, heldAt, holding, onKeys, phase, REST, rise, way } from "./engine.mjs"
import { cinema, duck, follow, fromKeys, grown, idleTyping, lift, one, page, pane, paws, piece, place, shift, spot, typed } from "./scenes.mjs"
import { flat, grid, picked, twoOf } from "./sprites.mjs"

export * from "./engine.mjs"
/** The contrast sheet, the folder, the sticker, the red bucket with 3D glasses. */
export const PICK = { file: 1, stack: 3, note: 0, corn: 0, glasses: 0 }
const calm = { eyes: "open", look: [0, 0], exact: true }
const KINDS = ["file", "stack", "note"]
const TITLES = ["File", "Several files", "Text"]
const story = (id, title, stage, length, events, play, titles = TITLES) => ({ id, title, stage, length, events, kinds: KINDS, variants: titles.map((title) => ({ title, play })) })

/* ---------- The cinema: the glasses and the bucket are one thing, with no headphones ---------- */
const PAUSE = 8000, GOES = 11000, END = 14300
const BITES = [2000, 3500, 6300, 12500]
const film = story("film", "Films: popcorn and glasses, no headphones", [0, 0, 21, 30], 15600, [[0, "A full-screen video: puts them on"], [1500, "Eats now and then, not evenly"], [PAUSE, "Pause: glasses on the forehead"], [GOES, "Goes on"], [END, "The film is over: takes them off"]], (s) => {
  const { t } = s
  const at = BITES.findLast((b) => t >= b) ?? -9999
  // Up to the mouth, under the glasses.
  const hand = way(t, [[at, [0, 0]], [at + 250, [-2, -2]], [at + 350, [-2, -2]], [at + 550, [-3, -3]], [at + 750, [-3, -3]], [at + 1000, [0, 0]]])
  const glasses = way(t, [[PAUSE, [0]], [PAUSE + 250, [-4]], [GOES, [-4]], [GOES + 200, [0], fall]])[0]
  // It leaves the way it came.
  s.t = t > END ? 550 - (t - END) : t
  if (s.t > 0) cinema(s, { together: true, view: { ...calm, wear: [], tail: undefined }, glasses, hands: [[0, 0], hand], after: () => {
    if (during(t, at + 550, at + 800)) s.put(8, 18, "#da2f35")
    if (during(t, at + 300, at + 700)) piece(s, 11 + hand[0], 21 + hand[1])
  } })
  else { s.cat(calm); s.paws(REST) }
  s.t = t
}, ["Popcorn"])

/* ---------- Copied, hidden, shown, pasted ---------- */
const COPY = 600, HIDE = 4300, HOVER = 7000, AWAY = HOVER + 3500, PASTES = [11900, 13400, 14000, 14600]
/** How it comes into the paws, and where these are. */
const comes = {
  file(s) {
    const { t, item } = s, end = heldAt(item)
    if (t >= COPY + 150) s.stamp(item, way(t, [[COPY + 150, [end[0], DESK]], [COPY + 400, shift(end, 0, -2), rise], [COPY + 600, end, fall]]), { clip: true })
    return fromKeys(t, COPY, [[COPY + 400, lift(holding(item), -1)], [COPY + 600, holding(item)]])
  },
  stack(s) {
    const { t } = s, pops = [780, 1250, 1720]
    const n = pops.filter((h) => t >= h + 220).length, rising = pops.findLastIndex((h) => during(t, h, h + 220))
    const up = rising > 0 ? -1 : 0
    if (n) s.stamp(grown(s, n), shift(heldAt(grown(s, n)), 0, up), { clip: true })
    if (rising >= 0) s.stamp(one(s), way(t, [[pops[rising], [5, DESK]], [pops[rising] + 220, [5, 18], rise]]), { clip: true })
    return n ? holding(grown(s, n), up) : fromKeys(t, COPY, [[1000, holding(one(s))]])
  },
  note(s) {
    const { t, item } = s, from = COPY + 250, torn = from + item.length * 190
    const shown = Math.min(item.length, Math.floor((t - from) / 190) + 1)
    if (t >= from) s.stamp(item, [heldAt(item)[0], DESK + 1 - shown + (during(t, torn, torn + 150) ? -2 : 0)], { clip: true })
    return t < torn - 200 ? fromKeys(t, COPY, [[from + 200, [[3, 25], [12, 25]]]]) : paws(t, [[torn - 200, [[3, 25], [12, 25]]], [torn, holding(item)], [torn + 60, holding(item, -2)], [torn + 200, holding(item)]])
  },
}
/** Between the paws and its place behind the side, p from 0 to 1. The window ends there, so on the way round a few columns of it stay in sight. */
function carried(_, pic, p) {
  const a = heldAt(pic), turn = [4 - pic[0].length, 18], b = [0, 15]
  const mix = (from, to, q) => from.map((v, i) => Math.round(v + (to[i] - v) * q))
  return p < 0.6 ? { at: mix(a, turn, p / 0.6), front: true } : { at: mix(turn, b, (p - 0.6) / 0.4), front: false }
}
/** From behind its side to the front and down into the keyboard, k ms after the keys were pressed. */
const OUT = 50, UP = 320, DOWN = 360, IN = 440
function slams(s, k) {
  const { item } = s, raised = shift(heldAt(item), 0, -2)
  if (k < OUT || k >= IN) return
  if (k < UP) { const { at, front } = carried(0, item, 1 - phase(k, OUT, UP)); return { front, at: shift(at, 0, front ? -Math.round(2 * phase(k, OUT + 80, UP)) : 0) } }
  return { front: true, at: way(k, [[DOWN, raised], [IN, [raised[0], DESK + 1], fall]]) }
}
const clipboard = story("clipboard", "Cmd+C, behind the back, the pointer, Cmd+V", [0, 0, 23, 30], 16000, [
  [0, "Selected"], [COPY, "Cmd+C"], [2700, "Holds it in the paws"], [HIDE, "In a few seconds hides it behind the back"], [5200, "You type as usual"],
  [HOVER, "You point: takes it out"], [AWAY, "The pointer is gone: hides it"], [PASTES[0], "Cmd+V: takes it out at the side and stamps it in"], [13000, "The next one is already there"], [PASTES[1], "Cmd+V Cmd+V Cmd+V"], [15300, ""],
], (s) => {
  const { t, item } = s
  if (t < HIDE) {
    s.cat({ ...calm, ...typed(t, COPY) })
    return s.paws(comes[s.kind](s))
  }
  if (t < PASTES[0]) {
    const p = t < HOVER ? phase(t, HIDE, HIDE + 650) : t < AWAY ? 1 - phase(t, HOVER + 1000, HOVER + 1550) : phase(t, AWAY, AWAY + 600)
    const { at, front } = carried(0, item, p), key = idleTyping(t, 5200, 6800)
    if (!front) s.stamp(item, at, { clip: true })
    s.cat({ ...calm, ...place(key) })
    if (front) s.stamp(item, at, { clip: true })
    s.paws(key ? onKeys(key) : p === 0 ? holding(item) : t > PASTES[0] - 100 ? paws(t, [[PASTES[0] - 100, REST], [PASTES[0], onKeys("AltLeft", "KeyV")]]) : follow(0, item, p))
    if (during(t, HOVER + 150, AWAY + 600)) s.cursor(spot(t - HOVER))
    return
  }
  const began = PASTES.filter((p) => t >= p), k = t - began.at(-1), next = PASTES.find((p) => p > t) ?? 1e9
  const behind = carried(0, item, 1).at
  // The next one is behind it as soon as this one is gone.
  if (k < OUT || k >= IN) s.stamp(item, k < OUT ? behind : way(k, [[IN + 50, shift(behind, 5, 0)], [IN + 250, behind]]), { clip: true })
  const now = slams(s, k)
  if (now && !now.front) s.stamp(item, now.at, { clip: true })
  s.cat({ ...calm, ...(during(k, 0, 120) ? typed(COPY, COPY, "paste") : {}), ...(during(k, IN - 40, IN + 120) ? { state: "rest", since: 3, tail: "still" } : {}) })
  if (now?.front) s.stamp(item, now.at, { clip: true })
  const keys = onKeys("AltLeft", "KeyV"), high = lift(holding(item), -2)
  s.paws(next - t <= 50 ? keys : paws(k, [[0, keys], [40, keys], [100, [[2, 22], [6, 25]]], [160, [[2, 23], [7, 24]]], [UP, high], [DOWN, high], [IN, [[4, 26], [11, 26]]], [IN + 80, [[4, 26], [11, 26]]], [IN + 220, REST]]))
  if (during(k, IN - 20, IN + 130)) for (let x = 1; x < 16; x += 2) s.put(x, DESK + 1, s.ink("#3291ff", "#0070f3"))
})

/* ---------- Dropped on it and taken out of its paws ---------- */
const DROP = 1700, LANDS = DROP + 300, TAKE = 4100, LET = 5500, AGAIN = 6500
const mouse = (t) => way(t, [[0, [50, 18]], [1200, [12, 8]], [DROP + 200, [12, 8]], [2700, [24, 20]], [3300, [24, 20]], [3900, [10, 21]], [TAKE + 100, [10, 21]], [LET - 100, [35, 13]], [LET + 250, [35, 13]], [LET + 1000, [43, 26]]])
const drags = story("drag", "Dropped on the cat and taken back", [0, 0, 45, 30], 8000, [[0, "You drag onto the cat"], [DROP, "You let go: copied"], [3300, "You take it from the paws"], [TAKE, "You drag it where you need it"], [LET, "You let go"], [AGAIN, "The clipboard is not emptied: the edge is behind the back again"]], (s) => {
  const { t, item, light, kind } = s, m = mouse(t), end = heldAt(item)
  const brought = kind === "note" ? picked(light) : kind === "stack" ? twoOf(s.pick.file, light) : item
  if (kind === "note") { s.t = t - LET + 2500; page(s, Math.round(32 * phase(t, LET, LET + 350))); s.t = t } else {
    pane(s, 25, 3, 20, 20)
    s.stamp(grid(["bbb....", "BBBBBBB", "BBBBBBB", "BBBBBBB", "BBBBBBB"], light), [27, 8])
    if (t >= LET) s.stamp(kind === "stack" ? twoOf(s.pick.file, light) : item, [32, 13])
  }
  if (t >= AGAIN) { const behind = carried(0, item, 1).at; s.stamp(item, way(t, [[AGAIN, shift(behind, 5, 0)], [AGAIN + 250, behind]]), { clip: true }) }
  s.cat({ ...calm, ...duck(t, LANDS), exact: true })
  const from = [12 - brought[0].length + 1, 8 - brought.length + 1], wide = holding(brought), held = holding(item)
  const FOLD = LANDS + (kind === "stack" ? 500 : 250), DONE = FOLD + 350
  if (t < DROP) s.stamp(brought, shift(m, 1 - brought[0].length, 1 - brought.length))
  else if (kind === "note" && t < DONE) {
    // The piece of text is pressed from the sides and opens as a note.
    const p = phase(t, FOLD, DONE), pic = p < 0.5 ? brought : item
    const w = 2 * Math.round((p < 0.5 ? 11 - 16 * p : 3 + 8 * (p - 0.5)) / 2) - 1
    const now = p > 0 ? flat(pic, w, pic.length) : pic
    s.stamp(now, t < LANDS ? way(t, [[DROP, from], [LANDS, shift(heldAt(brought), 0, 1), fall]]) : heldAt(now))
  } else if (kind === "stack" && during(t, LANDS, DONE)) {
    // The folder comes up over the sheets.
    s.stamp(brought, way(t, [[LANDS, shift(heldAt(brought), 0, 1)], [LANDS + 200, heldAt(brought)]]))
    const n = Math.round(phase(t, FOLD, DONE) * (item.length - 1))
    if (n) s.stamp(item.slice(item.length - n), [end[0], DESK + 1 - n])
  } else if (t < TAKE + 100) s.stamp(t < LANDS ? brought : item, t < LANDS ? way(t, [[DROP, from], [LANDS, shift(heldAt(brought), 0, 1), fall]]) : way(t, [[LANDS, shift(end, 0, kind === "note" ? 0 : 1)], [LANDS + 200, end]]))
  else if (t < LET) s.stamp(item, [m[0] - 6, m[1] - 3])
  s.paws(t < TAKE ? paws(t, [[900, REST], [1200, [[3, 23], [12, 23]]], [DROP + 50, [[3, 23], [12, 23]]], [DROP + 170, [[2, 20], [13, 20]]], [LANDS, lift(kind === "note" ? wide : held, 1)], [LANDS + 100, lift(kind === "note" ? wide : held, 1)], [LANDS + 250, kind === "note" ? wide : held], [kind === "note" ? DONE : LANDS + 260, held]]) : paws(t, [[TAKE + 100, held], [TAKE + 250, [[2, 23], [13, 23]]], [TAKE + 600, REST]]))
  if (t < LET + 950) s.cursor(m, during(t, TAKE - 100, TAKE + 50))
})
void clamp

export const stories = [film, clipboard, drags]
