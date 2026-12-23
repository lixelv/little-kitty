/*
 * The reel's only clock: Grieg's "In the Hall of the Mountain King" (public domain), the scenes
 * and every key the cat hits. `node score.mjs out.json`; the sound and the picture both read it.
 */
import { writeFileSync } from "node:fs"

const A = [[0, 0], [1, 2], [2, 3], [3, 5], [4, 7], [5, 3], [6, 7, 2], [8, 6], [9, 2], [10, 6, 2], [12, 5], [13, 1], [14, 5, 2], [16, 0], [17, 2], [18, 3], [19, 5], [20, 7], [21, 3], [22, 7], [23, 12], [24, 10], [25, 7], [26, 3], [27, 7], [28, 10, 2]]
const B = [[0, 7], [1, 9], [2, 11], [3, 12], [4, 14], [5, 11], [6, 14, 2], [8, 15], [9, 11], [10, 15, 2], [12, 14], [13, 11], [14, 14, 2], [16, 7], [17, 9], [18, 11], [19, 12], [20, 14], [21, 11], [22, 14, 2], [24, 15], [25, 11], [26, 15, 2], [28, 14, 3]]
const LOGIC = "/Library/Application Support/Logic/Sampler Instruments/09 Orchestral/"
const GS = "/System/Library/Components/CoreAudio.component/Contents/Resources/gs_instruments.dls"
/** `late`: how long the sample takes to speak, so it starts that much earlier. */
const BAND = {
  bassoon: { file: LOGIC + "01 Woodwinds/Bassoon Solo Staccato.exs", late: 0.008 },
  clarinet: { file: LOGIC + "01 Woodwinds/Clarinet Solo Staccato.exs", late: 0.028 },
  flute: { file: LOGIC + "01 Woodwinds/Flute Solo Staccato.exs", late: 0.035 },
  brass: { file: LOGIC + "02 Brass/Full Brass Staccato.exs", late: 0.025 },
  tuba: { file: LOGIC + "02 Brass/Tuba Solo Staccato.exs", late: 0.03 },
  strings: { file: LOGIC + "09 Strings/String Ensemble.exs", late: 0.02 },
  harp: { file: LOGIC + "06 Harp/Harp.exs", late: 0 },
  glock: { file: LOGIC + "04 Tuned Percussion/Glockenspiel.exs", late: 0 },
  kit: { file: LOGIC + "03 Percussion/Orchestral Kit.exs", late: 0 },
  pizz: { file: GS, program: 45, late: 0.004 },
  timpani: { file: GS, program: 47, late: 0.004 },
}
const notes = Object.fromEntries(Object.keys(BAND).map((k) => [k, []]))
const play = (who, t, d, n, v) => notes[who].push({ t: Math.max(0, +(t - BAND[who].late).toFixed(4)), d: +d.toFixed(4), n, v: Math.round(Math.max(1, Math.min(127, v))) })

/** The moment of every eighth, the tempo going evenly from one to the other. */
function clock(start, eighths, from, to) {
  const at = [start]
  for (let i = 0; i < eighths; i++) at.push(at[i] + 30 / (from + ((to - from) * i) / eighths))
  return (e) => at[Math.floor(e)] + (e % 1) * ((at[Math.floor(e) + 1] ?? at.at(-1)) - at[Math.floor(e)])
}
const keys = []
const hit = (t, gap, extra) => keys.push({ t: +t.toFixed(4), d: +Math.min(0.12, gap * 0.62).toFixed(4), ...extra })

/** The tune in some voices: [who, semitones up from B1, velocity]. */
function tune(theme, at, voices, { grow = 0, from = 0, to = 32, type = true } = {}) {
  for (const [e, n, len = 1] of theme) {
    if (e < from || e >= to) continue
    const t = at(e), d = at(e + len) - t
    const accent = e % 8 === 0 ? 10 : e % 4 === 0 ? 5 : 0
    for (const [who, up, v] of voices) play(who, t, who === "strings" ? Math.min(d * 0.8, 0.22) : d * 0.7, 35 + n + up, v + accent + (grow * (e - from)) / (to - from))
    // Low notes are on the left, like on a piano.
    if (type) hit(t, d, { place: n / 15, loud: 0.5 })
  }
}
const chord = (who, t, d, list, v) => list.forEach((n) => play(who, t, d, n, v))
/** The pedal: the root and the fifth on the beats, a chord after each. */
function pedal(theme, at, { bass = [], off = [], v = 60, grow = 0, from = 0, to = 32 }) {
  for (let e = from; e < to; e += 2) {
    const bar = Math.floor(e / 8)
    const root = theme === B ? 42 : bar === 3 ? 38 : 35
    const low = e % 4 === 0 ? root : root - 5 < 33 ? root + 7 : root - 5
    const louder = v + (grow * (e - from)) / (to - from)
    for (const [who, up] of bass) play(who, at(e), 0.16, low + up, louder + (e % 8 === 0 ? 8 : 0))
    const triad = theme === B ? [54, 58, 61] : bar === 3 ? [54, 57, 62] : bar === 1 ? (e % 8 < 4 ? [53, 56, 61] : [52, 55, 60]) : [54, 59, 62]
    for (const [who, up, dv = 0] of off) chord(who, at(e + 1), 0.1, triad.map((n) => n + up), louder - 14 + dv)
  }
}
const stab = (t, v = 122, d = 0.16) => {
  chord("brass", t, d, [47, 54, 59, 62, 66, 71], v)
  chord("strings", t, d + 0.1, [35, 47, 59, 66, 71, 78, 83], v)
  chord("flute", t, d, [83, 86], v)
  play("tuba", t, d, 35, v)
  play("timpani", t, 0.5, 35, v)
  play("timpani", t, 0.5, 47, v)
  play("kit", t, 1.2, 36, v)
  play("kit", t, 1.6, 69, v - 10)
}
/** Everybody at once. */
function tutti(at, from, to) {
  tune(A, at, [["strings", 24, 118], ["strings", 36, 122], ["strings", 48, 118], ["brass", 24, 112], ["brass", 36, 118], ["flute", 48, 118], ["clarinet", 36, 110], ["glock", 48, 88], ["pizz", 36, 110], ["bassoon", 12, 110]], { from, to })
  pedal(A, at, { bass: [["tuba", 0], ["strings", 0], ["timpani", 0], ["pizz", 0]], off: [["brass", 0, -8], ["strings", 12]], v: 116, from, to })
  for (let e = from; e < to; e += 2) play("kit", at(e), 0.5, 36, e % 8 === 0 ? 118 : 88)
  for (let e = from; e < to; e += 8) play("kit", at(e), 1.5, e % 16 ? 71 : 69, 104)
}

const marks = {}
/** The run-up to the fire: everybody louder and louder, the timpani roll. */
function runUp(at, from, to, v, grow) {
  tune(B, at, [["strings", 24, v], ["strings", 36, v - 6], ["clarinet", 24, v], ["pizz", 24, v + 8], ["brass", 12, v - 18]], { from, to, grow })
  pedal(B, at, { bass: [["tuba", 0], ["strings", 0], ["timpani", 0], ["pizz", 0]], off: [["strings", 0], ["brass", 0, -22]], v: v - 14, grow: grow + 4, from, to })
  for (let i = 0; i < 32; i++) play("timpani", at(24) + (i * (at(32) - at(24))) / 32, 0.09, 42, 44 + i * 2)
}
// The hook: the run-up is cut off a moment before the fire. What comes next is seen only at the end.
const h = clock(0.02 - 16 * 0.1, 32, 300, 300)
stab(h(16), 120, 0.2)
runUp(h, 16, 32, 104, 22)
tune(B, h, [["flute", 36, 104], ["strings", 48, 100], ["brass", 24, 92]], { from: 16, grow: 22, type: false })
for (let e = 16; e < 32; e += 2) play("kit", h(e), 0.4, 36, 80 + e)
for (const e of [29, 30, 31]) hit(h(e), 0.1, { place: [0.1, 0.9, 0.4][e - 29], loud: 0.5 })
marks.cut = h(32)
// It stares, blinks, and only then says it once more.
marks.seriously = marks.cut + 0.66
marks.sleep = 3.05

// Silence, one key, it wakes up.
marks.wake = 3.8
hit(marks.wake, 0.3, { place: "space", loud: 1.2, solo: true })

// The caption is typed by the tune: 26 notes, 26 letters, and the full stop on the rest.
marks.type = 5.2
const p1 = clock(marks.type, 32, 168, 184)
tune(A, p1, [["bassoon", 12, 92], ["pizz", 24, 88]], { type: false })
pedal(A, p1, { bass: [["pizz", 0], ["harp", 0]], off: [["pizz", 0, -14]], v: 66 })
const CAPTION = "Он печатает вместе с тобой."
const LAYOUT = Object.fromEntries([..."йцукенгшщзхъфывапролджэячсмитьбю."].map((c, i) => [c, ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY", "KeyU", "KeyI", "KeyO", "KeyP", "BracketLeft", "BracketRight", "KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon", "Quote", "KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM", "Comma", "Period", "Slash"][i]]))
const typed = [...A.map(([e, , len = 1]) => [p1(e), p1(e + len) - p1(e)]), [p1(30), p1(31) - p1(30)]]
typed.forEach(([t, gap], i) => hit(t, gap, { code: CAPTION[i] === " " ? "Space" : LAYOUT[CAPTION[i].toLowerCase()], char: CAPTION[i], loud: 0.9 }))
play("pizz", p1(30), 0.2, 71, 92)
play("harp", p1(30), 0.3, 59, 70)

// The pointer: two bars; then the headphones.
marks.pointer = p1(32)
const p2 = clock(marks.pointer, 32, 188, 212)
marks.steps = [0, 2, 4, 6, 8, 10, 12, 14].map((e) => +p2(e).toFixed(4))
marks.clicks = [[8, 0], [10, 0], [12, 1], [14, 1]].map(([e, side]) => ({ t: +p2(e).toFixed(4), d: 0.13, side }))
tune(B, p2, [["clarinet", 24, 84], ["pizz", 24, 92], ["bassoon", 12, 78]], { to: 16, type: false })
pedal(B, p2, { bass: [["pizz", 0], ["harp", 0]], off: [["pizz", 0, -12]], v: 70, to: 16 })
marks.headphones = p2(16)
tune(B, p2, [["clarinet", 24, 96], ["strings", 24, 96], ["pizz", 24, 100], ["bassoon", 12, 92], ["harp", 24, 84]], { from: 16 })
pedal(B, p2, { bass: [["pizz", 0], ["strings", 0], ["harp", 0], ["tuba", 0]], off: [["pizz", 0], ["strings", 0, -10]], v: 88, from: 16 })
play("kit", marks.headphones, 1, 36, 84)

// The light side: AirPods, then the hat.
marks.light = p2(32)
const p3 = clock(marks.light, 32, 216, 248)
marks.airpods = p3(4)
marks.hat = p3(16)
tune(A, p3, [["flute", 36, 98], ["clarinet", 24, 84], ["pizz", 36, 104], ["glock", 48, 70]], { grow: 10 })
pedal(A, p3, { bass: [["pizz", 12], ["bassoon", 12], ["harp", 0]], off: [["pizz", 12, -6], ["strings", 12, -16]], v: 80, grow: 10 })

// Faster.
marks.fast = p3(32)
const p4 = clock(marks.fast, 32, 252, 304)
marks.faster = p4(16)
runUp(p4, 0, 32, 92, 30)

marks.fire = p4(32)
const p5 = clock(marks.fire, 44, 304, 304)
tutti(p5, 0, 32)
play("kit", marks.fire, 2, 69, 122)
// Things go wrong: a window, another one, and then one on every blow.
marks.alerts = [14, 20, 26].map((e) => +p5(e).toFixed(4))
// The end: pairs of blows, a roll and the last one.
marks.stabs = [32, 34, 36, 37, 38].map((e) => +p5(e).toFixed(4))
for (const t of marks.stabs) {
  stab(t, 124, 0.12)
  hit(t, 0.2, { place: "space", loud: 0.6 })
}
marks.last = p5(42)
for (let i = 0; i < 14; i++) play("timpani", p5(39) + (i * (marks.last - p5(39))) / 14, 0.07, 42, 60 + i * 4)
stab(marks.last, 127, 0.4)
hit(marks.last, 0.4, { place: "space", loud: 0.7 })
marks.home = marks.last + 0.75
// The last chord of all, in the major: the harp runs up to it.
marks.free = marks.home + 2.6
;[47, 54, 59, 63, 66, 71, 75, 78].forEach((n, i) => play("harp", marks.free - 0.36 + i * 0.045, 1.2, n, 70 + i * 5))
chord("strings", marks.free, 1.1, [47, 54, 59, 63, 66, 71, 75], 96)
chord("pizz", marks.free, 0.6, [47, 59, 66, 71, 75, 83], 112)
chord("brass", marks.free, 0.22, [47, 59, 63, 66], 84)
chord("glock", marks.free, 1.5, [83, 87], 96)
chord("harp", marks.free, 1.6, [35, 47, 83], 104)
play("timpani", marks.free, 0.6, 35, 88)
marks.end = Math.round((marks.free + 2.1) * 60) / 60

keys.sort((a, b) => a.t - b.t)
for (const list of Object.values(notes)) {
  list.sort((a, b) => a.t - b.t)
  // The same pitch again: the first must end before the second begins.
  const last = {}
  for (const n of list) {
    const before = last[n.n]
    if (before && before.t + before.d > n.t - 0.004) before.d = Math.max(0.01, n.t - before.t - 0.004)
    last[n.n] = n
  }
}
const tracks = Object.entries(BAND).map(([name, { file, program }]) => ({ name, file, program, notes: notes[name] }))
writeFileSync(process.argv[2], JSON.stringify({ length: marks.end + 0.5, caption: CAPTION, marks, keys, tracks }))
console.log(marks)
