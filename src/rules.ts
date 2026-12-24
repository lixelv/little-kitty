import type { Accessory } from "./cat/cat-art"

export type EventId = "always" | "new-year" | "audio-playing" | "airpods-connected"
export type Part = "ears" | "top"
export type AccessoryId = "airpods" | "headphones" | "santa-hat" | "none" | "crown"
export type HeadphoneStyle = "max" | "mono"

/** One line of the list in config.json. */
export interface AccessoryRule {
  id: AccessoryId
  parts: Part[]
  when: EventId[]
  style?: HeadphoneStyle
}

/** config.json, the same as `Config` in cat-core. */
export interface Config {
  color: "system" | "black" | "white"
  clickThrough: boolean
  /** Start with the system. */
  autostart: boolean
  audio: { ignore: string[] }
  accessories: AccessoryRule[]
}

/** What the app tells its pages. */
export interface AppState {
  config: Config
  /** What is wrong with the file; `config` is then the last good one. */
  configError: string | null
  /** The system's events that are on: "always" and "new-year" are ours. */
  events: EventId[]
  /** The events this system can notice. */
  supported: EventId[]
  inputAllowed: boolean
  /** Bundle ids of the apps that play now. */
  playingApps: string[]
}

/** December and the first ten days of January. */
const newYear = (date: Date) => date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 10)

export function activeEvents(system: readonly EventId[], date: Date): Set<EventId> {
  const active = new Set<EventId>(["always", ...system])
  if (newYear(date)) active.add("new-year")
  return active
}

/** Down the list: an accessory is worn when one of its conditions holds and all its parts are still free. `none` ends the list. */
export function worn(rules: readonly AccessoryRule[], active: ReadonlySet<EventId>): AccessoryId[] {
  const taken = new Set<Part>()
  const on: AccessoryId[] = []
  for (const { id, parts, when } of rules) {
    if (id === "none") break
    if (!when.some((event) => active.has(event)) || parts.some((part) => taken.has(part))) continue
    for (const part of parts) taken.add(part)
    on.push(id)
  }
  return on
}

/** The accessories as the drawing knows them. */
export function drawnAs(rules: readonly AccessoryRule[], ids: readonly AccessoryId[]): Accessory[] {
  return ids.flatMap((id): Accessory[] => {
    if (id === "none") return []
    if (id !== "headphones") return [id]
    return [`headphones-${rules.find((r) => r.id === id)?.style ?? "max"}`]
  })
}
