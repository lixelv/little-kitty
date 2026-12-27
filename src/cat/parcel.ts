import type { Clip } from "../rules"
import type { InputEvent } from "./brain"
import type { CatView, Place } from "./cat-art"
import { DESK } from "./grid"
import { FOLDER, NOTE, PHOTO, PICKED, PICTURES, SHEET, squeezed, TWO, type ParcelKind } from "./parcel-art"
import type { Art, Dye } from "./things"

/*
 * What the user copied, in the cat's paws. It comes out of the keyboard, or is dropped on the cat; a few seconds later it
 * goes behind the cat's back, out of sight. The pointer on the paws brings it back to be taken, and pasting drives it into the keyboard.
 */

/** A picture on the stage: behind the cat or before it. */
export interface Piece {
  art: Art
  x: number
  y: number
  front: boolean
  /** Its own colours. */
  dye?: Dye
  /** It stands beside the keyboard. The others stand on its upper edge, and what is lower is in it. */
  beside?: boolean
  /** Pressed on, it opens. */
  opens?: boolean
}
export interface ParcelView {
  pieces: Piece[]
  /** The keys flash: it has just gone in. */
  flash: boolean
  moving: boolean
}

/** Copied, it is held so long. */
const HOLD_MS = 3600
/** From the paws round the side, and from there behind the back. */
const HIDE_MS = 600
const TUCK_MS = 200
/** The same two ways back, when the pointer asks for it: nobody wants to wait. */
const FETCH_MS = 100
const UNTUCK_MS = 30
/** Pasted: it is taken out, stays above the keyboard for a moment and goes in; then the cat is itself again. */
const OUT = 20
const UP = 150
const DOWN = 170
const IN = 230
const PASTED = 390
/** The files come one after the other, and each takes so long. */
const POPS = [0, 470, 940]
const POP_MS = 220
/** A picture comes in this time: nobody waits for it. */
const PHOTO_MS = 200
/** A line of the note is written in this time. */
const LINE_MS = 190
/** Dropped, it falls into the paws; then text folds into a note, and files go into a folder. */
const FALL_MS = 300
const FOLD_MS = 350
/** What is no longer held goes into the keyboard a row in so many ms. */
const SINK_MS = 12
/** The pointer has to stay on the paws a little, and may leave it for a little. */
const STAY_MS = 50
const LEAVE_MS = 400
/** Taken away by the user, it is behind the cat again after this. */
const BACK_MS = 1000
/** An app may write the same into the clipboard twice at once. */
const TWICE_MS = 500
/** The cat may be busy for so long and still take what was copied. */
const LATE_MS = 1500
const WRITES = /^(Key\w|Digit\d|Numpad\w+|Space|Enter|Backspace|Tab|Minus|Equal|Bracket\w+|Backslash|IntlBackslash|Semicolon|Quote|Comma|Period|Slash|Backquote)$/

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const phase = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
const soft = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2)
const rise = (p: number) => 1 - (1 - p) ** 2
const mix = (a: Place, b: Place, p: number): Place => [Math.round(a[0] + (b[0] - a[0]) * p), Math.round(a[1] + (b[1] - a[1]) * p)]
type Pair = readonly [Place, Place]
const both = (a: Pair, b: Pair, p: number): Pair => [mix(a[0], b[0], p), mix(a[1], b[1], p)]
const lower = ([a, b]: Pair, by: number): Pair => [[a[0], a[1] + by], [b[0], b[1] + by]]

/** It stands on the keyboard's upper edge, before the middle of the chest. */
const heldAt = (art: Art): Place => [8 - (art[0].length >> 1), DESK + 1 - art.length]
const holding = (art: Art): Pair => {
  const half = art[0].length >> 1
  return [[Math.max(2, 6 - half), DESK - 1], [Math.min(13, 9 + half - (art[0].length % 2 ? 0 : 1)), DESK - 1]]
}
/** On the paws, where it is or is going to be. */
const onPaws = (x: number, y: number) => x >= 2 && x < 14 && y >= DESK - 8 && y <= DESK + 1
const ASIDE: Pair = [[1, 23], [6, 25]]
const READY: Pair = [[3, 23], [12, 23]]
const REACH: Pair = [[2, 20], [13, 20]]
const WRITING: Pair = [[3, 25], [12, 25]]

/** Where it is on the way: 0 is in the paws, 1 half round the side, 2 out of sight behind the back. The window ends beside the cat, so on the way round a few columns of it are seen. */
function placed(art: Art, p: number): { at: Place; front: boolean } {
  const turn: Place = [4 - art[0].length, 18]
  const edge: Place = [0, 15]
  if (p < 0.6) return { at: mix(heldAt(art), turn, p / 0.6), front: true }
  if (p <= 1) return { at: mix(turn, edge, (p - 0.6) / 0.4), front: false }
  return { at: mix(edge, [art[0].length > 7 ? 4 : 5, 15], p - 1), front: false }
}

type Doing =
  | { kind: "pop"; at: number }
  /** Dropped by the pointer there. */
  | { kind: "catch"; at: number; from: Place }
  /** From where in the paws it goes in, if it was not there yet. */
  | { kind: "slam"; at: number; p: number; y?: number; art?: Art; again: boolean }

/** `mac`: pasting is Cmd+V there and Ctrl+V elsewhere. */
export function createParcel(mac: boolean) {
  let kind: ParcelKind | null = null
  let count: number | null = null
  /** What it holds is a screenshot, and this is in the clipboard. */
  let beneath: ParcelKind | null = null
  let shot = false
  let p = 2
  let doing: Doing | null = null
  /** What makes room for the next one: it goes into the keyboard from the paws, or behind the cat. */
  let old: { art: Art; p: number; x: number; y: number; at: number } | null = null
  /** Copied while the cat was busy. */
  let late: { at: number; doing: "pop" | "catch" } | null = null
  /** Pasted while the cat was busy: when. */
  let pasted = -Infinity
  /** Copied while the one before is still being pasted. */
  let next: Clip | null = null
  /** The paws are not free: the cat is carried, asleep or has a box. */
  let away = false
  /** The cat itself is in the user's hand or under a box. */
  let held = false
  /** It is held until then, and stays out of sight until then. */
  let until = -Infinity
  let hidden = -Infinity
  let typed = -Infinity
  let last = 0
  /** The user has it: since when. */
  let taken: number | null = null
  /** There is a stick, and since it came nothing was copied, brought or taken: the pointer is on its way to that. */
  let stick = false
  let guarded = false
  /** Something is being dragged over the cat. */
  let over = false
  /** What is before the cat now, on its way or in the paws. */
  let shown: Piece | null = null
  const mouse = { x: -99, y: -99, moved: -Infinity, near: false, since: -Infinity, left: -Infinity }

  const art = () => PICTURES[kind ?? "file"]
  const carrying = (p: number): Pair => both(holding(art()), ASIDE, p / 0.5)
  /** How many files have come, and the picture of so many. */
  const popped = (t: number) => POPS.filter((from) => t >= from + POP_MS).length
  /** What falls into its paws. */
  const dropped = () => ({ text: PICKED, files: TWO, image: PHOTO, file: SHEET })[kind ?? "file"]
  const pile = (n: number) => (n < 2 ? SHEET : n === 2 ? TWO : FOLDER)
  const popLasts = () => (kind === "image" ? PHOTO_MS : kind === "file" ? 450 : kind === "files" ? POPS[2] + POP_MS + 100 : 100 + NOTE.length * LINE_MS + 200)
  const foldAt = () => FALL_MS + (kind === "files" ? 500 : 250)
  const catchLasts = () => (kind === "file" || kind === "image" ? FALL_MS + 200 : foldAt() + FOLD_MS)

  /** What there is of it while it comes, and where the paws are. */
  function coming(now: number): { pieces: Piece[]; hands: Pair | null } {
    const t = now - doing!.at
    const front = (art: Art, [x, y]: Place): Piece => ({ art, x, y, front: true })
    if (doing!.kind === "catch") {
      const brought = dropped()
      const [x, y] = heldAt(brought)
      const hands = t < 170 ? both(READY, REACH, phase(t, 50, 170)) : both(REACH, holding(t < foldAt() ? brought : art()), soft(phase(t, 170, FALL_MS + 100)))
      if (t < FALL_MS) return { pieces: [front(brought, mix(doing!.from, [x, y + 1], phase(t, 0, FALL_MS) ** 2))], hands }
      const fold = phase(t, foldAt(), foldAt() + FOLD_MS)
      if (kind === "text" && fold > 0) {
        // The piece of text is pressed from its sides and opens as a note.
        const wide = 2 * Math.round((fold < 0.5 ? 11 - 16 * fold : 3 + 8 * (fold - 0.5)) / 2) - 1
        const now = fold < 1 ? squeezed(fold < 0.5 ? PICKED : NOTE, wide) : NOTE
        return { pieces: [front(now, heldAt(now))], hands: holding(NOTE) }
      }
      const pieces = [front(brought, [x, y + (t < FALL_MS + 100 ? 1 : 0)])]
      // The folder comes up over the sheets.
      const rows = Math.round(fold * FOLDER.length)
      if (kind === "files" && rows > 0) pieces.push(front(FOLDER, [heldAt(FOLDER)[0], DESK + 1 - rows]))
      return { pieces, hands }
    }
    if (kind === "image") {
      const [x, y] = heldAt(PHOTO)
      return { pieces: [front(PHOTO, [x, y + Math.round(PHOTO.length * (1 - rise(t / PHOTO_MS)))])], hands: t < 60 ? null : holding(PHOTO) }
    }
    if (kind === "file") {
      const [x, y] = heldAt(SHEET)
      const up = t < 250 ? Math.round((SHEET.length + 2) * rise(t / 250)) : Math.round(SHEET.length + 2 - 2 * phase(t, 250, 450) ** 2)
      return { pieces: [front(SHEET, [x, y + SHEET.length - up])], hands: t < 100 ? null : lower(holding(SHEET), t >= 180 && t < 380 ? -1 : 0) }
    }
    if (kind === "files") {
      const n = popped(t)
      const rising = POPS.findIndex((from) => t >= from && t < from + POP_MS)
      const up = rising > 0 ? -1 : 0
      const pieces: Piece[] = []
      if (n) pieces.push(front(pile(n), [heldAt(pile(n))[0], heldAt(pile(n))[1] + up]))
      if (rising >= 0) pieces.push(front(SHEET, [5, Math.round(DESK - 8 * rise((t - POPS[rising]) / POP_MS))]))
      return { pieces, hands: n ? lower(holding(pile(n)), up) : null }
    }
    const lines = Math.max(0, Math.min(NOTE.length, Math.floor((t - 100) / LINE_MS) + 1))
    const torn = 100 + NOTE.length * LINE_MS
    const up = t >= torn && t < torn + 130 ? -2 : 0
    return { pieces: lines ? [front(NOTE, [heldAt(NOTE)[0], DESK + 1 - lines + up])] : [], hands: t < 50 ? null : t < torn - 200 ? WRITING : lower(holding(NOTE), up) }
  }

  /** What was on its way into the paws goes back into the keyboard. */
  const drop = (now: number) => {
    const piece = doing && doing.kind !== "slam" ? coming(now).pieces[0] : null
    if (piece) old = { art: piece.art, p: 0, x: piece.x, y: piece.y, at: now }
    doing = null
    p = 2
    hidden = now + 300
  }
  const makeRoom = (now: number) => {
    if (doing) return drop(now)
    if (p < 2 && kind && taken === null) {
      // From where it is.
      const { at: [x, y], front } = placed(art(), p)
      old = { art: art(), p: front ? 0 : p, x, y, at: now }
    }
    p = 2
  }
  const begin = (what: "pop" | "catch", now: number) => {
    // Under the pointer, as far as the window goes.
    const brought = dropped()
    const from: Place = [Math.max(0, Math.min(21, Math.round(mouse.x) + 1 - brought[0].length + 4)), Math.max(0, Math.round(mouse.y) - 4)]
    doing = what === "pop" ? { kind: "pop", at: now } : { kind: "catch", at: now, from }
    p = 0
    until = now + HOLD_MS
    hidden = -Infinity
    late = null
  }

  const clip = (copied: Clip, now: number) => {
    const { kind: what, count: number, from } = copied
    if (number === count && what === (kind ?? "none")) return
    if (doing?.kind === "slam") {
      // Clipboard managers paste at once: what is on its way into the keyboard goes there first.
      next = copied
      return
    }
    next = null
    const first = count === null
    count = number
    if (!first) guarded = false
    if (what === kind && doing?.kind === "pop" && now - doing.at < TWICE_MS) return
    makeRoom(now)
    if (from === "shot") beneath = shot ? beneath : kind
    shot = from === "shot"
    kind = what === "none" ? null : what
    late = null
    over = false
    if (kind && !first && from !== "start") late = { at: now, doing: from === "drop" ? "catch" : "pop" }
  }

  /** A screenshot makes way for what is in the clipboard, and comes back. */
  const paste = (now: number) => {
    if (!beneath || away || taken !== null) return
    if (doing?.kind === "slam") doing.again = now - doing.at > OUT
    else {
      const from = late ? 2 : p
      late = doing = null
      if (from < 2) {
        const { at: [x, y] } = placed(art(), from)
        old = { art: art(), p: Math.max(from, 0.01), x, y, at: now }
      }
      doing = { kind: "slam", at: now, p: 2, art: PICTURES[beneath], again: false }
      p = 2
    }
    until = now + IN + HOLD_MS
  }

  return {
    /** What the app says is in the clipboard. */
    clip,
    input(e: InputEvent, now: number) {
      if (e.kind !== "key-down" || e.repeat) return
      const command = mac ? e.meta : e.ctrl
      if (e.code === "KeyV" && command && !e.alt && !(mac && e.ctrl)) {
        if (shot) return paste(now)
        if (!kind || late || taken !== null) return
        if (away) {
          pasted = now
          return
        }
        if (doing?.kind === "slam") doing.again = now - doing.at > OUT
        else if (doing) {
          // Not even in the paws yet: from where it is it goes back in.
          const piece = coming(now).pieces.at(-1)
          doing = { kind: "slam", at: now - DOWN, p: 0, y: piece?.y ?? DESK + 1, art: piece?.art, again: false }
        } else doing = { kind: "slam", at: now, p, again: false }
        until = -Infinity
      } else if (!e.meta && !e.ctrl && !e.alt && WRITES.test(e.code)) {
        // The paws are needed.
        typed = now
        until = -Infinity
        late = null
        if (doing && doing.kind !== "slam") drop(now)
      }
    },
    /** Where the pointer is, in cells from the window's corner; `idle` when nothing can be taken by it. */
    pointer(x: number, y: number, now: number, idle = false) {
      const out = p < 1 && kind !== null
      const near = !idle && !guarded && (out ? x >= -1 && x <= 14 && y >= 14 && y <= DESK + 1 : onPaws(x, y))
      if (near && !mouse.near) mouse.since = now
      if (!near && mouse.near) mouse.left = now
      Object.assign(mouse, { x, y, near, moved: now })
    },
    /** A stick is there, or no longer: whoever goes to press on it does not want what was copied. */
    stick(there: boolean, now: number) {
      if (there === stick) return
      stick = guarded = there
      if (there && mouse.near) Object.assign(mouse, { near: false, left: now })
    },
    /** Something is dragged over the cat, or no longer. */
    over(on: boolean) {
      over = on
    },
    /** What can be taken at this place, with its picture. Nobody has to wait for it: on the paws it is taken whatever the cat is doing with it, seen or not. */
    at(x: number, y: number) {
      const what = next ? next.kind : (kind ?? "none")
      if (what === "none" || held || taken !== null) return null
      const picture = PICTURES[what]
      if (onPaws(x, y)) return { art: picture, x: heldAt(picture)[0], y: heldAt(picture)[1] }
      // Not in the paws yet, but it is seen here.
      const here = shown && x >= shown.x && x < shown.x + shown.art[0].length && y >= shown.y && y < Math.min(shown.y + shown.art.length, DESK + 1)
      return here ? { art: picture, x: shown!.x, y: shown!.y } : null
    },
    take(now: number) {
      doing = null
      guarded = false
      pasted = -Infinity
      if (next) {
        clip(next, now)
        old = null
      }
      late = null
      taken = now
    },
    /** The user let it go: somebody took it, or it flew back to the paws. */
    given(away: boolean, now: number) {
      if (taken === null) return
      taken = null
      over = false
      p = away ? 2 : 0
      hidden = away ? now + BACK_MS : -Infinity
      until = away ? -Infinity : now + 800
    },
    /** The cat with it. */
    view(view: CatView, now: number): CatView {
      const passed = Math.min(100, now - last)
      last = now
      away = view.act?.kind === "carry" || view.act?.kind === "land" || view.act?.kind === "startle" || view.state === "rest" || !!view.gift
      held = view.act?.kind === "carry" || !!view.gift
      if (away && doing) drop(now)
      if (late && now - late.at > LATE_MS) late = null
      if (next && doing?.kind !== "slam") clip(next, now)
      if (late && !away) begin(late.doing, now)
      if (!away && pasted > -Infinity) {
        if (kind && !doing && taken === null && now - pasted < LATE_MS) doing = { kind: "slam", at: now, p, again: false }
        pasted = -Infinity
      }
      if (doing?.kind === "pop" && now - doing.at >= popLasts()) doing = null
      if (doing?.kind === "catch" && now - doing.at >= catchLasts()) doing = null
      if (doing?.kind === "slam") {
        const t = now - doing.at
        if (t >= IN && doing.again) {
          p = 2
          // Past a screenshot it is the clipboard this time, too.
          doing = { kind: "slam", at: now, p, art: shot ? doing.art : undefined, again: false }
        }
        else if (t >= PASTED) doing = null
        else if (t >= IN && doing.p !== 2) {
          // The next one is behind the cat as soon as this one is gone.
          doing.p = p = 2
          hidden = now + 50
        }
      }
      const near = mouse.near ? now - mouse.since >= STAY_MS && mouse.moved > typed : p < 1 && now - mouse.left < LEAVE_MS && mouse.moved > typed
      const shows = view.act?.kind !== "pet" && !over && (near || now < until)
      const goal = !kind || away || now < hidden || taken !== null || late || !shows ? 2 : 0
      const slams = doing?.kind === "slam" && now - doing.at < IN
      if (!doing || (doing.kind === "slam" && !slams)) {
        const behind = p > 1 || (p === 1 && goal === 2)
        const step = passed / (goal === 0 ? (behind ? UNTUCK_MS : FETCH_MS) : behind || away ? TUCK_MS : HIDE_MS)
        // The side is on the way: there the pace changes.
        const stop = p < 1 ? Math.min(goal, 1) : p > 1 ? Math.max(goal, 1) : goal
        p = stop > p ? Math.min(stop, p + step) : Math.max(stop, p - step)
      }

      const pieces: Piece[] = []
      let hands: Pair | null = null
      let flash = false
      /** The cat gives a little as it presses. */
      let ducks: CatView["act"] = null
      if (old) {
        if (old.p === 0) {
          const y = old.y + Math.floor((now - old.at) / SINK_MS)
          if (y > DESK) old = null
          else pieces.push({ art: old.art, x: old.x, y, front: true })
        } else {
          const at = old.p + (now - old.at) / TUCK_MS
          if (at >= 2) old = null
          else {
            const { at: [x, y], front } = placed(old.art, at)
            pieces.push({ art: old.art, x, y, front })
          }
        }
      }
      const leaving = pieces.length
      const show = (at: number, up = 0, what = art()) => {
        const { at: [x, y], front } = placed(what, at)
        pieces.push({ art: what, x, y: y - (front ? up : 0), front })
      }
      if (doing?.kind === "slam") {
        const t = now - doing.at
        const high = lower(holding(art()), -2)
        const pressed: Pair = [[4, DESK], [11, DESK]]
        if (t < UP && doing.y === undefined) {
          const at = doing.p * (1 - phase(t, OUT, UP))
          show(at, Math.round(2 * phase(t, (OUT + UP) / 2, UP)), doing.art)
          // Those that hold it already only rise with it.
          hands = doing.p < 0.5 ? both(carrying(doing.p), high, soft(phase(t, OUT, UP))) : t < OUT ? null : at > 0.5 ? ASIDE : both(ASIDE, high, soft(phase(t, (OUT + UP) / 2, UP)))
        } else if (t < IN) {
          const picture = doing.art ?? art()
          const [x, y] = heldAt(picture)
          const from = doing.y ?? y - 2
          pieces.push({ art: picture, x, y: Math.round(from + (DESK + 1 - from) * phase(t, DOWN, IN) ** 2), front: true })
          hands = both(high, pressed, phase(t, DOWN, IN))
        } else {
          if (p < 2) show(p)
          hands = t < IN + 80 ? pressed : null
        }
        flash = t >= IN - 20 && t < IN + 130
        if (t >= IN - 40 && t < IN + 120) ducks = { kind: "land", t: 4 }
      } else if (doing) {
        const now_ = coming(now)
        pieces.push(...now_.pieces)
        hands = now_.hands
        const t = now - doing.at - FALL_MS
        if (doing.kind === "catch" && t >= 0 && t < 380) ducks = { kind: "land", t: 1 + t / 100 }
      } else if (kind && p < 2 && taken === null) {
        show(p)
        hands = p < 0.5 ? carrying(p) : null
      }
      if (taken !== null && now - taken < 250) hands = [[2, 23], [13, 23]]
      if (over && !away && !doing && p > 0.6) hands = READY
      // Whoever types on after pasting gets the paws, the item finds its way without them.
      if (doing?.kind === "slam" && typed > doing.at) hands = ducks = null
      const busy = doing !== null && hands !== null
      shown = pieces.slice(leaving).findLast((piece) => piece.front) ?? null
      const moving = doing !== null || (mouse.near && now - mouse.since < STAY_MS) || old !== null || p !== goal || (taken !== null && now - taken < 400)
      return {
        ...view,
        // The user's fingers are still on Cmd+C, the cat has more to do.
        ...(busy && { press: null, second: null }),
        ...(ducks && !view.act && { act: ducks, eyes: "open" as const }),
        hands: away ? null : hands,
        parcel: { pieces, flash, moving },
      }
    },
  }
}
