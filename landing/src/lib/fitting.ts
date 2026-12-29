import defaults from "@app/accessories.json"
import type { Accessory } from "@app/cat/cat-art"
import { asToday, drawnAs, fireOf, SIGN_OUT, worn, type AccessoryId, type AccessoryRule, type EventId, type FireKind, type Look, type Part } from "@app/rules"
import { named } from "@app/settings/names"

import { t } from "@/texts"

/** What a new config.json has: the app reads the same file. */
export const RULES = defaults as AccessoryRule[]
const ruleOf = (id: AccessoryId) => RULES.find((rule) => rule.id === id)!
const share = (a: readonly Part[], b: readonly Part[]) => a.some((part) => b.includes(part))

/** What a visitor has tried on. The last thing they did wins, unlike in the app, where the order of the list does. */
export interface Fitting {
  /** The one turned on last comes last. */
  events: readonly EventId[]
  picked: readonly AccessoryId[]
  /** These parts were told to have nothing. */
  bare: readonly Part[]
  /** Looks chosen by hand; undefined is the first one. */
  looks: Partial<Record<AccessoryId, { style?: Look }>>
}
export const fittingOf = (events: Iterable<EventId>): Fitting => ({ events: [...events], picked: [], bare: [], looks: {} })

/** Nothing chosen before is in the way on these parts. */
const free = ({ picked, bare, ...rest }: Fitting, parts: readonly Part[]): Fitting => ({
  ...rest,
  picked: picked.filter((id) => !share(ruleOf(id).parts, parts)),
  bare: bare.filter((part) => !parts.includes(part)),
})

export function pick(fitting: Fitting, part: Part, id: AccessoryId | null): Fitting {
  const next = free(fitting, id ? ruleOf(id).parts : [part])
  return id ? { ...next, picked: [...next.picked, id] } : { ...next, bare: [...next.bare, part] }
}

/** An event puts on what it has in the app. */
export function turn(fitting: Fitting, event: EventId, on: boolean): Fitting {
  const events = fitting.events.filter((e) => e !== event)
  if (!on) return { ...fitting, events }
  const now = { ...fitting, events: [...events, event] }
  // With AirPods in, music brings nothing, and takes nothing off.
  const { on: brought } = outfit({ ...now, picked: [], bare: [], looks: {} })
  const brings = RULES.filter(({ id, when }) => when.includes(event) && brought.includes(id))
  const looks = Object.fromEntries(Object.entries(now.looks).filter(([id]) => !brings.some((rule) => rule.id === id)))
  return { ...free(now, brings.flatMap(({ parts }) => parts)), looks }
}

export const setLook = (fitting: Fitting, id: AccessoryId, style?: Look): Fitting => ({ ...fitting, looks: { ...fitting.looks, [id]: { style } } })

export interface Outfit {
  /** What is on, as the rules call it, and how each thing looks now. */
  on: AccessoryId[]
  styles: Partial<Record<AccessoryId, Look>>
  wear: Accessory[]
  /** How it burns. */
  kind: FireKind | null
  /** What it wears, in words. */
  names: string
}

const END = RULES.findIndex(({ id }) => id === "none")
/** The later its event was turned on, the higher a thing is; but AirPods are always over the headphones, as in the app. */
const turnedOn = ({ id, when }: AccessoryRule, events: readonly EventId[]) => (id === "airpods" ? Infinity : Math.max(...when.map((event) => (event === "always" ? -1 : (events as readonly string[]).indexOf(event))), -1))

export function outfit({ events, picked, bare, looks }: Fitting): Outfit {
  const active = new Set<EventId>(["always", ...events])
  const own = RULES.slice(0, END)
    .filter(({ id, parts }) => !picked.includes(id) && !share(parts, bare))
    .sort((a, b) => turnedOn(b, events) - turnedOn(a, events) || 0)
  const list = [...picked.map((id): AccessoryRule => ({ ...ruleOf(id), when: ["always", ...ruleOf(id).when] })), ...own]
  const rules = asToday(list, active, undefined, active.has("offline") ? SIGN_OUT : undefined).map((rule) => {
    const look = looks[rule.id]
    return look ? { ...rule, style: look.style } : rule
  })
  // Named and drawn in the order of the list.
  const on = worn(rules, active).sort((a, b) => RULES.indexOf(ruleOf(a)) - RULES.indexOf(ruleOf(b)))
  const names = on.filter((id) => !id.startsWith("fire-")).map(named)
  return {
    on,
    styles: Object.fromEntries(rules.map(({ id, style }) => [id, style])),
    wear: drawnAs(rules, on, "both", undefined),
    kind: fireOf(on),
    names: names.length ? t.fitting.list(names) : t.fitting.nothing,
  }
}
