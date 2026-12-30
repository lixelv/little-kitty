import ACCESSORIES from "../accessories.json"
import { isThing } from "../cat/things"
import { SEASONS, type AccessoryId, type AccessoryRule, type Config, type Look, type Outfit, type Part, type TriggerId } from "../rules"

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
  if (!rule.when.includes(event) && event === "always") return wearAlways(rules, rule)
  return rules.map((r) => (r !== rule ? r : r.when.includes(event) ? never(r, event) : { ...r, when: [...r.when, event] }))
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

/** From now on it always wears this there, or nothing. */
export function choose(rules: readonly AccessoryRule[], part: Part, id: AccessoryId | null): AccessoryRule[] {
  if (id === null) return rules.map((r) => (r.id !== "none" && r.parts.includes(part) ? never(r, "always") : r))
  const picked = wearAlways(rules, rules.find((r) => r.id === id)!)
  const at = picked.findIndex((r) => r.id === id)
  // Under `none` nothing is worn: it comes up, over what only a season brings, but not over the holidays and music.
  const seasonal = (r: AccessoryRule) => shares(picked[at], r) && r.when.length > 0 && r.when.every((event) => (SEASONS as readonly TriggerId[]).includes(event))
  const to = picked.findIndex((r) => r.id === "none" || seasonal(r))
  return to >= 0 && at > to ? move(picked, at, to) : picked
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
