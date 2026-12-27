import type { Accessory } from "./cat/cat-art"
import type { Color } from "./cat/coats"
import type { DeskId } from "./cat/desks"
import { split, type Style, type Styled, type ThingId } from "./cat/things"

export type EventId = "always" | "new-year" | "spring" | "summer" | "autumn" | "winter" | "knowledge-day" | "halloween" | "audio-playing" | "video-playing" | "video-fullscreen" | "airpods-connected" | "focus" | "offline" | "drive"
/** "fire" is what typing fast does to it, "desk" its keyboard, "side" what stands beside that. */
export type Part = "ears" | "top" | "face" | "paws" | "neck" | "fire" | "desk" | "side"
export type FireKind = "red" | "blue" | "snow" | "ice" | "storm" | "matrix"
export type FireId = `fire-${FireKind}`
export type AccessoryId = "airpods" | "headphones" | "mittens" | "wifi" | "usb" | "none" | ThingId | DeskId | FireId

/** One line of the list in config.json. */
export interface AccessoryRule {
  id: AccessoryId
  parts: Part[]
  when: EventId[]
  /** Without it the thing looks as it did at first. */
  style?: Style
  /** How it looks while one of its conditions holds, if not as usual; null is as it did at first. */
  styles?: Partial<Record<EventId, Style | null>>
}

/** They follow one another all year round: what is worn only for them gives way to what was chosen by hand. */
export const SEASONS: readonly EventId[] = ["spring", "summer", "autumn", "winter"]

/** A cell of the drawing is 3, 4 or 6 points. */
export type Size = "small" | "normal" | "large"

/** config.json, the same as `Config` in cat-core. */
export interface Config {
  color: Color
  clickThrough: boolean
  /** Start with the system. */
  autostart: boolean
  /** The cat holds what was copied. */
  clipboard: boolean
  size: Size
  /** Those who are shown the screen do not see the cat. */
  hidden: boolean
  /** It purrs aloud when it is petted. */
  purr: boolean
  audio: { ignore: string[] }
  accessories: AccessoryRule[]
  outfits: Outfit[]
}

/** What is worn and the cat's colour, under a name. */
export interface Outfit {
  name: string
  color: Color
  accessories: AccessoryRule[]
}

/** A newer version of the app. */
export interface Update {
  version: string
  installing: boolean
  /** Why the last try failed. */
  error: string | null
}

/** How the last question about a newer version went. "idle": not asked yet, or there is an `Update`. */
export type Check = "idle" | "checking" | "latest" | "failed"

/** Which AirPods are in the ears; "both" also when nobody knows. */
export type Buds = "both" | "left" | "right"
/** May the app listen to Bluetooth? Without it nobody knows which bud is in an ear. "unasked": the user has not been asked yet. */
export type Bluetooth = "unasked" | "denied" | "allowed"

/**
 * What plays on the computer, the same as `Media` in cat-core. All of it changes together, about once a second.
 * - The events are made of it: "audio-playing" is sound that plays, "video-playing" a video, "video-fullscreen" a film;
 *   the last two hold while it is paused, too.
 * - "paused" is what played and may go on; for how long nobody knows, so what waits for it must look right for minutes.
 *   `medium` is then still what it was. When it is closed, or has been paused for long, it is "none".
 * - With "none" the rest is "sound" and false.
 * A film: `medium === "video" && fullscreen`, playing or paused. A video in a window is not `fullscreen`.
 */
export interface Media {
  playback: "none" | "playing" | "paused"
  /** "sound" also when nobody knows. */
  medium: "sound" | "video"
  /** The app that plays has a window over a whole screen. */
  fullscreen: boolean
}

/** What is in the clipboard, the same as `Clip` in cat-core. The contents the pages are never told. */
export interface Clip {
  /** "none" also for passwords and for what the cat has no picture for. */
  kind: "none" | "file" | "files" | "text" | "image"
  /** Another number is another copy, even of the same. */
  count: number
  /** "start": it was there before the cat looked; "drop": it was dropped on the cat; "shot": a screenshot, and that is not in the clipboard. */
  from: "start" | "copy" | "drop" | "shot"
}

/** The language that is typed, the same as `Layout` in cat-core: its code, and what it calls itself. Another `count` is another change, 0 is how it was at the start. */
export interface Layout {
  language: string
  name: string
  count: number
}
/** How loud the sound is, `level` from 0 to 1; null in the state when it cannot be changed. `count` as above. */
export interface Volume {
  level: number
  muted: boolean
  count: number
}
/** A USB stick or a card: "busy" while something is written. `pulled` counts those that were pulled out without asking. */
export interface Drive {
  state: "none" | "in" | "busy"
  pulled: number
}

/** The only timer, the same as `TimerView` in cat-core: it changes once a minute. `left` is in minutes, a begun one is whole; `share` of the
 *  sand is still above; `rang`: the time is up, and nobody has pressed on the cat yet. */
export interface Timer {
  left: number
  share: number
  text: string | null
  rang: boolean
}

export type Rarity = "common" | "rare" | "epic" | "legendary"
/** What typing opens: an accessory or its style. */
export type PrizeId = Exclude<AccessoryId, "none"> | Styled
/** `at` is after how many minutes of typing it comes. */
export interface Prize {
  id: PrizeId
  rarity: Rarity
  at: number
}

/** What typing has opened. */
export interface Progress {
  minutes: number
  open: PrizeId[]
  /** The secret was entered: nothing is locked. */
  all: boolean
  /** Earned, but the cat has not shown it yet. */
  due: PrizeId | null
}

/** What the app tells its pages. */
export interface AppState {
  config: Config
  /** What is wrong with the file; `config` is then the last good one. */
  configError: string | null
  /** The system's events that are on: "always" and those of the calendar are ours. */
  events: EventId[]
  media: Media
  clip: Clip
  /** The system saves a screenshot only after a few seconds, for it shows it in the corner. */
  shotsWait: boolean
  layout: Layout | null
  volume: Volume | null
  drive: Drive
  timer: Timer | null
  buds: Buds
  bluetooth: Bluetooth
  /** The events this system can notice. */
  supported: EventId[]
  inputAllowed: boolean
  /** Bundle ids of the apps that play now. */
  playingApps: string[]
  update: Update | null
  check: Check
  progress: Progress
  /** All there is to open, in the order in which it comes. */
  prizes: Prize[]
}

/** December and the first ten days of January. */
const newYear = (date: Date) => date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 10)

/** By whole months, the winter from December. */
const seasonOf = (date: Date): EventId => (["winter", "spring", "summer", "autumn"] as const)[Math.floor(((date.getMonth() + 1) % 12) / 3)]

export function activeEvents(system: readonly EventId[], date: Date): Set<EventId> {
  const active = new Set<EventId>(["always", ...system])
  if (newYear(date)) active.add("new-year")
  active.add(seasonOf(date))
  if (date.getMonth() === 8 && date.getDate() === 1) active.add("knowledge-day")
  if (date.getMonth() === 9 && date.getDate() >= 29) active.add("halloween")
  return active
}

/** Is it open? What is no prize always was. */
export type Opened = (id: PrizeId) => boolean
const everything: Opened = () => true

export function openedBy({ all, open }: Pick<Progress, "all" | "open">, prizes: readonly Prize[]): Opened {
  const locked = new Set(all ? [] : prizes.map((prize) => prize.id).filter((id) => !open.includes(id)))
  return (id) => !locked.has(id)
}

/** Down the list: an accessory is worn when one of its conditions holds and all its parts are still free. `none` ends the list, what is locked is not there. */
export function worn(rules: readonly AccessoryRule[], active: ReadonlySet<EventId>, opened = everything): AccessoryId[] {
  const taken = new Set<Part>()
  const on: AccessoryId[] = []
  for (const { id, parts, when } of rules) {
    if (id === "none") break
    if (!opened(id) || !when.some((event) => active.has(event)) || parts.some((part) => taken.has(part))) continue
    for (const part of parts) taken.add(part)
    on.push(id)
  }
  return on
}

/** The fewer days an event has, the more its look counts. */
const RAREST: readonly EventId[] = ["knowledge-day", "halloween", "new-year", "airpods-connected", "offline", "drive", "video-fullscreen", "video-playing", "focus", "audio-playing", ...SEASONS]

/** The conditions of a thing that may have a look of their own, the one that counts first. */
export const ownDays = ({ when }: AccessoryRule): EventId[] => RAREST.filter((event) => when.includes(event))

/** How a thing looks on such a day, or as a rule. Without a style it is as it came, and a locked one is as usual. */
export function lookOn({ id, style, styles }: AccessoryRule, day?: EventId, opened = everything): Style | undefined {
  const own = day && styles?.[day]
  return own === undefined || (own && !opened(`${id}-${own}` as PrizeId)) ? style : (own ?? undefined)
}

/** The rules with the look that each thing has now: what a holiday brings may be another one than usual. */
export const asToday = (rules: readonly AccessoryRule[], active: ReadonlySet<EventId>, opened = everything): AccessoryRule[] =>
  rules.map((rule) => ({ ...rule, style: lookOn(rule, ownDays(rule).find((event) => active.has(event)), opened) }))

/** Something new is on the cat, or in a box on its head: without the rules for what is in its way. */
export function roomFor(rules: readonly AccessoryRule[], { id, boxed }: { id: PrizeId; boxed: boolean }): AccessoryRule[] {
  const parts: Part[] = [...(boxed ? (["top"] as const) : []), ...(rules.find((rule) => rule.id === split(id).id)?.parts ?? [])]
  return rules.filter((rule) => rule.id === "none" || !rule.parts.some((part) => parts.includes(part)))
}

/** The accessories as the drawing knows them, a locked style as the plain one. A bud is on the same side as the user's own, as in a mirror; without a network its sign is out. */
export function drawnAs(rules: readonly AccessoryRule[], ids: readonly AccessoryId[], buds: Buds = "both", opened = everything, offline = false): Accessory[] {
  return ids.flatMap((id): Accessory[] => {
    if (id === "none" || isFire(id)) return []
    if (id === "airpods") return buds === "both" ? ["airpod-left", "airpod-right"] : [`airpod-${buds}`]
    if (id === "wifi") return [offline ? "wifi-off" : id]
    const style = rules.find((r) => r.id === id)?.style
    const styled = `${id}-${style}` as Styled
    if (style && opened(styled)) return [styled]
    return [id === "headphones" ? "headphones-mono" : id]
  })
}

const isFire = (id: AccessoryId | PrizeId): id is FireId => id.startsWith("fire-")
/** The kind of fire, if it is one. */
export const fireIn = (id: AccessoryId | PrizeId) => (isFire(id) ? (id.slice(5) as FireKind) : null)

/** How the cat burns, of what is on: null is not at all. */
export const fireOf = (on: readonly AccessoryId[]): FireKind | null => on.map(fireIn).find(Boolean) ?? null
