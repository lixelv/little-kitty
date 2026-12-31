import type { Accessory } from "./cat/cat-art"
import type { Color } from "./cat/coats"
import type { DeskId } from "./cat/desks"
import type { OwnThings } from "./cat/own"
import { isLook, split, type Style, type Styled, type ThingId } from "./cat/things"
import type { Lang } from "./texts"

export type EventId = "always" | "new-year" | "spring" | "summer" | "autumn" | "winter" | "knowledge-day" | "halloween" | "audio-playing" | "video-playing" | "video-fullscreen" | "airpods-connected" | "focus" | "offline" | "drive" | "screenshot"
/** A trigger or a thing that the user has made: the name of its file. */
export type OwnId = `my-${string}`
export const isOwn = (id: string): id is OwnId => id.startsWith("my-")
export type TriggerId = EventId | OwnId
/** What is drawn by a file: a thing of the user's own, or a simple one of the app's that the user has changed. */
export type DrawnId = OwnId | ThingId
/** One of the triggers in the thing's own file is on. No other thing can wait for it. */
export type PrivateEvent = `own:${DrawnId}`
/** "fire" is what typing fast does to it, "desk" its keyboard, "side" what stands beside that. */
export type Part = "ears" | "top" | "face" | "paws" | "neck" | "fire" | "desk" | "side"
export type FireKind = "red" | "blue" | "snow" | "ice" | "storm" | "matrix" | "fireworks" | "disco"
export type FireId = `fire-${FireKind}`
export type AccessoryId = "airpods" | "headphones" | "mittens" | "wifi" | "usb" | "none" | ThingId | DeskId | FireId | OwnId

/** One line of the list in config.json. */
export interface AccessoryRule {
  id: AccessoryId
  parts: Part[]
  when: TriggerId[]
  /** Without it the thing looks as it did at first. */
  style?: Look
  /** How it looks while one of its conditions holds, if not as usual; null is as it did at first. */
  styles?: Partial<Record<TriggerId, Look | null>>
}

/** How a thing looks. The sign of the network has looks that only triggers give it, and the user's own things have any. */
export type Look = Style | "on" | "off" | "back" | (string & {})

/** They follow one another all year round: what is worn only for them gives way to what was chosen by hand. */
export const SEASONS: readonly EventId[] = ["spring", "summer", "autumn", "winter"]

/** A cell of the drawing is 3, 4 or 6 points. */
export type Size = "small" | "normal" | "large"

/** What the user has chosen. The same as `Language` in cat-core. */
export type Language = "system" | Lang

/** config.json, the same as `Config` in cat-core. */
export interface Config {
  language: Language
  color: Color
  clickThrough: boolean
  /** Start with the system. */
  autostart: boolean
  /** The cat holds what was copied. */
  clipboard: boolean
  size: Size
  /** Those who are shown the screen do not see the cat. */
  hidden: boolean
  audio: { ignore: string[] }
  accessories: AccessoryRule[]
  outfits: Outfit[]
  /** The user's own triggers that are switched off. */
  triggersOff?: OwnId[]
  /** Claude Code may draw things and write triggers. */
  mcp: boolean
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

/** A USB stick or a card: "busy" while something is written. `pulled` counts those that were pulled out without asking. */
export interface Drive {
  state: "none" | "in" | "busy"
  pulled: number
}

/** A trigger as it is now, the same as `TriggerView` in cat-core. */
export interface Trigger {
  id: TriggerId
  name: string
  on: boolean
  /** Not switched off. */
  enabled: boolean
  /** Why it does not run. */
  error: string | null
  /** The last lines that it printed. */
  said: string[]
}

/** The file with the triggers that only one thing has, the same as `PrivateView` in cat-core. */
export interface PrivateTriggers {
  triggers: { name: string; on: boolean }[]
  error: string | null
  said: string[]
}

/** The forms for triggers, the same as `Template` in cat-core. */
export type Template =
  /** Any of them. */
  | { kind: "app-open" | "app-front"; apps: App[] }
  /** Minutes since midnight, and days from Monday, 1. */
  | { kind: "time"; from: number; to: number; days: number[] }
  /** Both ends are in. */
  | { kind: "dates"; from: Moment; to: Moment }
  /** Percent, both ends are in; null is charging or not. */
  | { kind: "battery"; from: number; to: number; charging: boolean | null }
  /** Links switch it, from the Shortcuts app above all; the key stays when the name changes. */
  | { kind: "shortcut"; key: string }
export interface App {
  id: string
  name: string
}
export interface Moment {
  /** Without one it is every year. */
  year?: number
  month: number
  day: number
  /** Minutes since midnight. */
  time: number
}

/** What triggers have told a thing, the same as `Orders` in cat-core. */
export interface Orders {
  look: string | null
  /** 0 to 1. */
  fill: number | null
  /** A movement, and a number that is another one every time. */
  play: [name: string, count: number] | null
}
export type AllOrders = Readonly<Record<string, Orders>>

export type Rarity = "common" | "rare" | "epic" | "legendary"
/** What typing opens: an accessory or its style. */
export type PrizeId = Exclude<AccessoryId, "none" | OwnId> | Styled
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
  /** The user would rather have everything at once: nothing is locked. */
  all: boolean
  /** Earned, but the cat has not shown it yet. */
  due: PrizeId | null
}

/** What the app tells its pages. */
export interface AppState {
  /** What the app speaks now. */
  lang: Lang
  /** The language of the system. */
  systemLang: Lang
  config: Config
  /** What is wrong with the file; `config` is then the last good one. */
  configError: string | null
  /** The triggers that are on. */
  events: TriggerId[]
  triggers: Trigger[]
  /** Those that belong to one thing only. */
  privates: Partial<Record<DrawnId, PrivateTriggers>>
  orders: AllOrders
  /** The user's own, and those of the app that the user has changed. */
  things: OwnThings
  /** What is wrong with their files; `things` has then the last good one, if there was any. */
  brokenThings: Partial<Record<DrawnId, string>>
  media: Media
  clip: Clip
  /** The system saves a screenshot only after a few seconds, for it shows it in the corner. */
  shotsWait: boolean
  /** macOS does not let the app into the folder where they are saved. */
  shotsDenied: boolean
  drive: Drive
  buds: Buds
  bluetooth: Bluetooth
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

/** The site has no triggers, and goes by this. The app's own say the same: one table of dates tests both. */
export function activeEvents(system: readonly EventId[], date: Date): Set<EventId> {
  const active = new Set<EventId>(["always", ...system])
  if (newYear(date)) active.add("new-year")
  active.add(seasonOf(date))
  if (date.getMonth() === 8 && date.getDate() === 1) active.add("knowledge-day")
  if (date.getMonth() === 9 && date.getDate() >= 29) active.add("halloween")
  return active
}

/** All that holds now. */
export const activeOf = ({ events, privates }: Pick<AppState, "events" | "privates">): Set<TriggerId | PrivateEvent> =>
  new Set([...events, ...(Object.keys(privates) as DrawnId[]).filter((id) => privates[id]!.triggers.some(({ on }) => on)).map((id) => `own:${id}` as const)])
export type Active = ReadonlySet<TriggerId | PrivateEvent>

/** Does the thing want to be worn? */
export const isWanted = ({ id, when }: Pick<AccessoryRule, "id" | "when">, active: Active) => when.some((event) => active.has(event)) || active.has(`own:${id as DrawnId}`)

/** Is it open? What is no prize always was. */
export type Opened = (id: PrizeId | AccessoryId) => boolean
const everything: Opened = () => true

/** One of the user's own is open while there is something to wear. */
export function openedBy({ all, open }: Pick<Progress, "all" | "open">, prizes: readonly Prize[], things: OwnThings = {}): Opened {
  const locked = new Set<string>(all ? [] : prizes.map((prize) => prize.id).filter((id) => !open.includes(id)))
  return (id) => (isOwn(id) ? id in things : !locked.has(id))
}

/** Down the list: an accessory is worn when one of its conditions holds and all its parts are still free. `none` ends the list, what is locked is not there. */
export function worn(rules: readonly AccessoryRule[], active: Active, opened = everything): AccessoryId[] {
  const taken = new Set<Part>()
  const on: AccessoryId[] = []
  for (const rule of rules) {
    const { id, parts } = rule
    if (id === "none") break
    if (!opened(id) || !isWanted(rule, active) || parts.some((part) => taken.has(part))) continue
    for (const part of parts) taken.add(part)
    on.push(id)
  }
  return on
}

/** The fewer days an event has, the more its look counts. */
const RAREST: readonly EventId[] = ["knowledge-day", "halloween", "new-year", "screenshot", "airpods-connected", "offline", "drive", "video-fullscreen", "video-playing", "focus", "audio-playing", ...SEASONS]

/** The conditions of a thing that may have a look of their own, the one that counts first: the user's own go before the app's. */
export const ownDays = ({ when }: AccessoryRule): TriggerId[] => [...when.filter(isOwn), ...RAREST.filter((event) => when.includes(event))]

/** How a thing looks on such a day, or as a rule. Without a style it is as it came, and a locked one is as usual. */
export function lookOn({ id, style, styles }: AccessoryRule, day?: TriggerId, opened = everything): Look | undefined {
  const own = day && styles?.[day]
  return own === undefined || (own && !isOwn(id) && !opened(`${id}-${own}` as PrizeId)) ? style : (own ?? undefined)
}

/** The rules with the look that each thing has now: what a holiday brings may be another one than usual, and what a trigger has ordered goes before both. */
export const asToday = (rules: readonly AccessoryRule[], active: Active, opened = everything, orders: AllOrders = {}): AccessoryRule[] =>
  rules.map((rule) => {
    const ordered = orders[rule.id]?.look
    const may = (look?: Look) => look && (isOwn(rule.id) || opened(`${rule.id}-${look}` as PrizeId))
    const style = may(ordered ?? undefined) ? ordered! : lookOn(rule, ownDays(rule).find((event) => active.has(event)), opened)
    return { ...rule, style: may(style) ? style : undefined }
  })
/** How each thing looks. */
export const stylesOf = (rules: readonly AccessoryRule[]): Partial<Record<AccessoryId, Look>> => Object.fromEntries(rules.map(({ id, style }) => [id, style]))

/** The site has nobody to order the sign of the network about. */
export const SIGN_OUT: AllOrders = { wifi: { look: "off", fill: null, play: null } }

/** Something new is on the cat, or in a box on its head: without the rules for what is in its way. */
export function roomFor(rules: readonly AccessoryRule[], { id, boxed }: { id: PrizeId; boxed: boolean }): AccessoryRule[] {
  const parts: Part[] = [...(boxed ? (["top"] as const) : []), ...(rules.find((rule) => rule.id === split(id).id)?.parts ?? [])]
  return rules.filter((rule) => rule.id === "none" || !rule.parts.some((part) => parts.includes(part)))
}

/**
 * The accessories as the drawing knows them, a locked style as the plain one. A bud is on the same side as the user's own, as in a
 * mirror. What is in `things` has its look in its file (`own.ts`).
 */
export function drawnAs(rules: readonly AccessoryRule[], ids: readonly AccessoryId[], buds: Buds = "both", opened = everything, things: OwnThings = {}): Accessory[] {
  return ids.flatMap((id): Accessory[] => {
    if (id === "none" || isFire(id)) return []
    if (isOwn(id)) return [id]
    if (id in things) return [id as ThingId]
    if (id === "airpods") return buds === "both" ? ["airpod-left", "airpod-right"] : [`airpod-${buds}`]
    const style = rules.find((r) => r.id === id)?.style
    if (id === "wifi") return [style === "off" ? "wifi-off" : id]
    const styled = `${id}-${style}` as Styled
    // A look that only a changed file had is gone with it.
    if (style && opened(styled) && isLook(id, style)) return [styled]
    return [id === "headphones" ? "headphones-mono" : id]
  })
}

const isFire = (id: AccessoryId | PrizeId): id is FireId => id.startsWith("fire-")
/** The kind of fire, if it is one. */
export const fireIn = (id: AccessoryId | PrizeId) => (isFire(id) ? (id.slice(5) as FireKind) : null)

/** How the cat burns, of what is on: null is not at all. */
export const fireOf = (on: readonly AccessoryId[]): FireKind | null => on.map(fireIn).find(Boolean) ?? null
