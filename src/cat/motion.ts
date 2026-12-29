import { BUCKET_UP, eyesOf, GLASSES_UP, hangsAfter, hasBucket, lowOf, PAW_COLS, pawPlaces, standing, tailOf, type Accessory, type Act, type CatView, type Eyes, type Hit, type Look, type Place, type Tail } from "./cat-art"

/*
 * Between two poses. The brain says where things belong at once; here they get there: a paw
 * goes over to its key, the lids meet halfway, the tail and the eyes pass what lies between.
 */

/** How often to draw while something is on its way. Otherwise the brain's ticks are enough. */
export const FRAME_MS = 33
/** When to draw again, in ms: the next frame while something moves, or sooner if something is over before it (`due`). Null: the ticks are enough. */
export function nextDraw(moving: boolean, due: number, now: number): number | null {
  const wait = Math.min(moving ? FRAME_MS : Infinity, Math.max(1, Math.ceil(due - now)))
  return wait === Infinity ? null : wait
}
/** A paw is on its key by the second frame, and takes its time coming back. */
const HIT_MS = 45
const BACK_MS = 110
/** Off a key it stays at least so long, or the next press of the same one would not be seen. A little less than a frame: a timer may be early. */
const LIFT_MS = 25
/** Each step of the lids, the eyes and the tail. */
const LID_MS = 60
const LOOK_MS = 45
const TAIL_MS = 70
/** The bucket of popcorn goes up and down by a cell, and the glasses to the forehead and back. */
const BUCKET_MS = 30
const GLASSES_MS = 60
/** The head goes a row in each frame, whatever moves it. */
const LOW_MS = 30
/** What it wears comes from this many cells above, and goes up there. */
const HIGH = 12
const ON_MS = 280
const OFF_MS = 200

const NEAR: Record<Tail, readonly Tail[]> = { still: ["right", "left", "up"], left: ["still"], right: ["still", "curl"], up: ["still", "curl"], curl: ["up", "right"] }
const toward = (from: Tail, to: Tail): Tail => (NEAR[from].includes(to) ? to : (NEAR[from].find((next) => NEAR[next].includes(to)) ?? "still"))
const closed = (eyes: Eyes) => eyes !== "open" && eyes !== "half"
const same = (a: Place, b: Place) => a[0] === b[0] && a[1] === b[1]

/** Takes the brain's view and gives the one to draw now; `moving` while the next frame will differ. */
export function createMotion() {
  let first = true
  let eyes: Eyes = "open"
  let look: Look = [0, 0]
  let tail: Tail = "still"
  let low = 0
  /** In a hand: how low the head was when it was taken, and if it hangs already. */
  let taken: number | null = null
  let hung = true
  /** When the last key was pressed. */
  let struck = -Infinity
  /** The keys that are down, with their paws. */
  let down: (Hit & { since?: number })[] = []
  const changed = { eyes: 0, look: 0, tail: 0, low: 0, bucket: 0, glasses: 0 }
  const rest = pawPlaces(null).places
  const paws = rest.map((at) => ({ from: at, at, to: at, began: 0, ms: 0, free: 0 }))
  /** `up` is how high each is drawn. */
  const worn = new Map<Accessory, { since: number; leaving: boolean; up: number }>()
  let hot = -Infinity
  let bucket = 0
  let glasses = 0

  /** One step at a time, and no sooner than after `ms`. */
  const step = (what: keyof typeof changed, ms: number, now: number, move: () => void) => {
    if (now - changed[what] < ms) return
    changed[what] = now
    move()
  }

  return (given: CatView, now: number): { view: CatView; moving: boolean } => {
    let view = given
    if (view.act?.kind === "carry") {
      taken ??= low
      view = { ...view, act: { ...view.act, low: taken } }
      hung = view.act!.t >= hangsAfter(view.act as Extract<Act, { kind: "carry" }>)
    } else {
      taken = null
      // Let go before it hangs, it has nowhere to fall from.
      if (view.act?.kind !== "land") hung = true
      else if (!hung) view = { ...view, act: null }
    }
    const { act, state } = view
    let moving = act?.kind === "startle" || act?.kind === "land" || act?.kind === "carry" || !!view.gift || !!view.parcel?.moving

    const lids = view.eyes ?? eyesOf(view)
    const swish = view.tail ?? tailOf(view)
    const lower = lowOf(view)
    const bucketGoes = hasBucket(view) ? BUCKET_UP : 0
    const glassesGo = view.film?.paused ? GLASSES_UP : 0
    if (first) {
      bucket = bucketGoes
      glasses = glassesGo
      eyes = lids
      tail = swish
      look = view.look
      low = lower
      for (const what of view.wear) worn.set(what, { since: -Infinity, leaving: false, up: 0 })
      first = false
    }
    if (eyes !== lids) step("eyes", LID_MS, now, () => (eyes = eyes !== "half" && lids !== "half" && closed(eyes) !== closed(lids) ? "half" : lids))
    if (tail !== swish) step("tail", TAIL_MS, now, () => (tail = toward(tail, swish)))
    if (!same(look, view.look)) step("look", LOOK_MS, now, () => (look = [look[0] + Math.sign(view.look[0] - look[0]), look[1] + Math.sign(view.look[1] - look[1])]))
    // Only the first fall is faster.
    if (act?.kind === "land" && act.high) low = lower
    if (low !== lower) step("low", LOW_MS, now, () => (low += Math.sign(lower - low)))
    // With the keyboard gone it cannot stay.
    if (bucket !== bucketGoes) step("bucket", act?.kind === "carry" ? BUCKET_MS / 3 : BUCKET_MS, now, () => (bucket += Math.sign(bucketGoes - bucket)))
    if (glasses !== glassesGo) step("glasses", GLASSES_MS, now, () => (glasses += Math.sign(glassesGo - glasses)))
    moving ||= bucket !== bucketGoes || glasses !== glassesGo || (view.film?.bite ?? null) !== null
    moving ||= low !== lower || eyes !== lids || tail !== swish || !same(look, view.look)

    const stand = standing(view, bucketGoes > 0 && bucket === BUCKET_UP)
    // A key that is held keeps its paw until another one is pressed: then they may have to change, not to cross.
    const since = view.struck?.[0] ?? -Infinity
    const again = since > struck
    const kept = (!again && view.press !== null && (view.second ?? null) === null && down.find((it) => it.since === since && it.key === view.press)) || null
    const { places, keys } = pawPlaces(view.press, view.second, stand, kept)
    struck = Math.max(struck, since)
    down = keys.map((it) => ({ ...it, n: 0, since: view.struck?.[it.n] }))
    places.forEach((to, i) => {
      const paw = paws[i]
      const key = keys.find((it) => it.paw === i)
      // Struck again where it is, or it comes off a key.
      if (same(paw.to, to) ? again && key?.n === 0 && same(paw.at, to) : paw.at[1] > to[1]) paw.free = now + LIFT_MS
      // One cell up or down takes no time.
      if (!same(paw.to, to) && paw.at[0] === to[0] && Math.abs(paw.at[1] - to[1]) === 1) Object.assign(paw, { to, ms: 0 })
      else if (!same(paw.to, to)) Object.assign(paw, { from: paw.at, to, began: now, ms: !key && !view.film?.bite && !view.hands ? BACK_MS : HIT_MS })
      // The first frame already shows it on its way.
      const p = paw.ms ? Math.min(1, (now - paw.began + FRAME_MS / 2) / paw.ms) : 1
      const eased = 1 - (1 - p) ** 2
      const [x, y] = [0, 1].map((axis) => Math.round(paw.from[axis] + (paw.to[axis] - paw.from[axis]) * eased))
      // From key to key it is lifted, not dragged.
      const lifted = Math.min(paw.from[1], paw.to[1]) >= rest[i][1]
      paw.at = p === 1 ? paw.to : [x, !lifted || paw.from[0] === paw.to[0] ? y : Math.max(rest[i][1], Math.min(y, paw.to[1] - 1))]
      moving ||= p < 1
      if (p === 1 && now < paw.free && key) {
        paw.at = [to[0], to[1] - 1]
        moving = true
      }
    })
    // Two that set out at different moments could meet: the one on its way keeps clear of the other.
    const [a, b] = paws
    if (b.at[0] - a.at[0] < PAW_COLS) {
      if (b.at === b.to) a.at = [b.at[0] - PAW_COLS, a.at[1]]
      else b.at = [a.at[0] + PAW_COLS, b.at[1]]
    }

    const lift: Partial<Record<Accessory, number>> = {}
    // Whatever comes out of a box is where the view says.
    for (const what of view.wear) if (view.lift?.[what] !== undefined) worn.set(what, { since: -Infinity, leaving: false, up: view.lift[what] })
    for (const [what, it] of worn) {
      // Whichever way it turns, it goes on from where it is.
      const share = Math.min(1, it.up / HIGH)
      if (!it.leaving && !view.wear.includes(what)) Object.assign(it, { leaving: true, since: now - OFF_MS * Math.sqrt(share) })
      else if (it.leaving && view.wear.includes(what)) Object.assign(it, { leaving: false, since: now - ON_MS * Math.sqrt(1 - share) })
      if (it.leaving && now - it.since >= OFF_MS) worn.delete(what)
    }
    // One thing makes room before another comes.
    if (![...worn.values()].some((it) => it.leaving)) for (const what of view.wear) if (!worn.has(what)) worn.set(what, { since: now, leaving: false, up: HIGH })
    for (const [what, it] of worn) {
      const p = Math.min(1, (now - it.since) / (it.leaving ? OFF_MS : ON_MS))
      it.up = view.lift?.[what] ?? Math.round(HIGH * (it.leaving ? p * p : 1 - p * p))
      if (it.up) lift[what] = it.up
      moving ||= it.leaving || p < 1
    }

    if (state === "warm" || state === "flow") hot = now
    return { view: { ...view, eyes, tail, look, low, kept, paws: [paws[0].at, paws[1].at], wear: [...worn.keys()], lift, film: { paused: false, bite: null, ...view.film, bucket, up: glasses }, cooled: (now - hot) / 100 }, moving }
  }
}
