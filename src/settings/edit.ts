import ACCESSORIES from "../accessories.json"
import { isThing } from "../cat/things"
import { type AccessoryId, type AccessoryRule, type Config, type Look, type Outfit, type Part, type TriggerId } from "../rules"

/** Those of the app's things that come by themselves: with a holiday, a season, music and so on. */
const COMES = new Set((ACCESSORIES as AccessoryRule[]).slice(0, ACCESSORIES.findIndex(({ id }) => id === "none")).flatMap(({ id, when }) => (when.length > 0 ? [id] : [])))

/* What the settings do to config.json. Each gives a new copy. */

export function move(rules: readonly AccessoryRule[], from: number, to: number): AccessoryRule[] {
  if (to < 0 || to >= rules.length) return [...rules]
  const rest = rules.filter((_, i) => i !== from)
  return [...rest.slice(0, to), rules[from], ...rest.slice(to)]
}

const shares = (a: AccessoryRule, b: AccessoryRule) => a.id !== b.id && b.id !== "none" && a.parts.some((part) => b.parts.includes(part))
const never = (rule: AccessoryRule, event: TriggerId): AccessoryRule => ({ ...rule, when: rule.when.filter((e) => e !== event) })

/** Only one thing can be on a part of the body always: whatever was there gives way. */
const wearAlways = (rules: readonly AccessoryRule[], rule: AccessoryRule): AccessoryRule[] =>
  rules.map((r) => (r === rule ? { ...r, when: [...never(r, "always").when, "always"] } : shares(rule, r) ? never(r, "always") : r))

export function toggleEvent(rules: readonly AccessoryRule[], id: AccessoryId, event: TriggerId): AccessoryRule[] {
  const rule = rules.find((r) => r.id === id)
  if (!rule || id === "none") return [...rules]
  if (rule.when.includes(event)) return rules.map((r) => (r === rule ? never(r, event) : r))
  if (event === "always") return choose(rules, homeOf(rule), id)
  const next = rules.map((r) => (r === rule ? { ...r, when: [...r.when, event] } : r))
  // Under `none` it would never be worn: whoever wants it on such a day wants it over that.
  const [at, end] = [rules.indexOf(rule), rules.findIndex((r) => r.id === "none")]
  return end >= 0 && at > end ? move(next, at, end) : next
}

/** Where a thing is chosen, if it takes more than one part: a hat with ears is a hat, headphones are for the ears. */
export const homeOf = ({ id, parts }: AccessoryRule): Part => (isThing(id) && parts.includes("top") ? "top" : parts[0])

/** Those that can be worn: `none` ends the list. */
const above = (rules: readonly AccessoryRule[]) => {
  const end = rules.findIndex((r) => r.id === "none")
  return rules.slice(0, end < 0 ? undefined : end)
}

/** What the cat always has on this part of the body, unless something above it in the list takes its place. */
export function chosen(rules: readonly AccessoryRule[], part: Part): AccessoryId | null {
  return above(rules).find((r) => r.parts.includes(part) && r.when.includes("always"))?.id ?? null
}

/** What it wears there now. */
export const wornOn = (rules: readonly AccessoryRule[], worn: readonly AccessoryId[], part: Part) => worn.find((id) => rules.find((r) => r.id === id)?.parts.includes(part))

/** What is worn on one of its parts instead of this one, the first in the list. */
export function winner(rules: readonly AccessoryRule[], worn: readonly AccessoryId[], id: AccessoryId): AccessoryId | undefined {
  const rule = rules.find((r) => r.id === id)
  if (!rule || worn.includes(id)) return undefined
  return above(rules).find((r) => worn.includes(r.id) && shares(rule, r))?.id
}

/** From now on it always wears this there, or nothing. */
export function choose(rules: readonly AccessoryRule[], part: Part, id: AccessoryId | null): AccessoryRule[] {
  if (id === null) return rules.map((r) => (r.id !== "none" && r.parts.includes(part) ? never(r, "always") : r))
  const picked = wearAlways(rules, rules.find((r) => r.id === id)!)
  const at = picked.findIndex((r) => r.id === id)
  const end = picked.findIndex((r) => r.id === "none")
  // What is chosen is over what comes by itself. One of those that do comes up when it is chosen, and so does one under `none`,
  // where nothing is worn. What the user has put higher themselves stays there.
  if (end < 0 || (at < end && !COMES.has(id))) return picked
  const last = picked.findLastIndex((r, i) => i < end && r.id !== id && !COMES.has(r.id))
  const to = picked.findIndex((r, i) => i > last && (i === end || shares(picked[at], r)))
  return at > to ? move(picked, at, to) : picked
}

/** Does the cat wear it whatever happens? What lies under `none` it does not. */
export const isAlways = (rules: readonly AccessoryRule[], id: AccessoryId | null) => !!above(rules).find((r) => r.id === id)?.when.includes("always")

/** One that is worn always, has taken more parts than it had `before`: what was there gives way. The same rules if nothing changes. */
export function settle(rules: readonly AccessoryRule[], id: AccessoryId, before: readonly Part[], parts: Part[]): readonly AccessoryRule[] {
  const rule = rules.find((r) => r.id === id)
  if (!rule || !isAlways(rules, id) || parts.every((part) => before.includes(part))) return rules
  const grown = { ...rule, parts }
  return rules.some((r) => shares(grown, r) && r.when.includes("always")) ? wearAlways(rules.map((r) => (r === rule ? grown : r)), grown) : rules
}

/** How a thing looks on such a day, or as a rule. The same look as usual is no look of its own. */
export function setStyle(rules: readonly AccessoryRule[], id: AccessoryId, look?: Look, day?: TriggerId): AccessoryRule[] {
  return rules.map((rule) => {
    if (rule.id !== id) return rule
    const { style, styles, ...rest } = rule
    const usual = day ? style : look
    const own = { ...styles }
    if (day) {
      delete own[day]
      if (look !== style) own[day] = look ?? null
    }
    return { ...rest, ...(usual && { style: usual }), ...(Object.keys(own).length > 0 && { styles: own }) }
  })
}

/** Its place in the list that the app comes with; the user's own things are before them all. */
export const cameAt = (id: AccessoryId) => ACCESSORIES.findIndex((rule) => rule.id === id)

/** Is its line as it came? Its place in the list does not matter. */
export function isAsCame(rule: AccessoryRule): boolean {
  const said = ({ parts, when, style, styles }: AccessoryRule) => JSON.stringify([[...parts].sort(), [...when].sort(), style ?? null, Object.entries(styles ?? {}).sort()])
  const first = (ACCESSORIES as AccessoryRule[]).find(({ id }) => id === rule.id)
  return !first || said(first) === said(rule)
}

export function setIgnored(config: Config, bundleId: string, on: boolean): Config {
  const others = config.audio.ignore.filter((id) => id !== bundleId)
  return { ...config, audio: { ...config.audio, ignore: on ? [...others, bundleId] : others } }
}

/** As in config.rs. */
export const MOST_OUTFITS = 12
export const NAME_LENGTH = 40

/** What is on now, under this name; one that has it already is replaced. Null if that cannot be. */
export function saveOutfit(config: Config, as: string): Config | null {
  const name = as.trim()
  const { color, accessories, outfits } = config
  const known = outfits.some((outfit) => outfit.name === name)
  if (!name || [...name].length > NAME_LENGTH || (!known && outfits.length >= MOST_OUTFITS)) return null
  const outfit: Outfit = { name, color, accessories }
  return { ...config, outfits: known ? outfits.map((other) => (other.name === name ? outfit : other)) : [...outfits, outfit] }
}

export function wearOutfit(config: Config, name: string): Config {
  const outfit = config.outfits.find((outfit) => outfit.name === name)
  return outfit ? { ...config, color: outfit.color, accessories: outfit.accessories } : config
}

export const dropOutfit = (config: Config, name: string): Config => ({ ...config, outfits: config.outfits.filter((outfit) => outfit.name !== name) })

/** Is exactly this worn now? Both lists are as the app writes them. */
export const isOn = (config: Config, { color, accessories }: Outfit) => config.color === color && JSON.stringify(config.accessories) === JSON.stringify(accessories)
