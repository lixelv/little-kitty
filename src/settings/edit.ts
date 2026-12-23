import type { AccessoryId, AccessoryRule, Config, EventId, HeadphoneStyle } from "../rules"

/* What the settings do to config.json. Each gives a new copy. */

export function move(rules: readonly AccessoryRule[], from: number, to: number): AccessoryRule[] {
  if (to < 0 || to >= rules.length) return [...rules]
  const rest = rules.filter((_, i) => i !== from)
  return [...rest.slice(0, to), rules[from], ...rest.slice(to)]
}

export function toggleEvent(rules: readonly AccessoryRule[], id: AccessoryId, event: EventId): AccessoryRule[] {
  return rules.map((r) => {
    if (r.id !== id || id === "none") return r
    return { ...r, when: r.when.includes(event) ? r.when.filter((e) => e !== event) : [...r.when, event] }
  })
}

export const setStyle = (rules: readonly AccessoryRule[], style: HeadphoneStyle): AccessoryRule[] => rules.map((r) => (r.id === "headphones" ? { ...r, style } : r))

export function setIgnored(config: Config, bundleId: string, on: boolean): Config {
  const others = config.audio.ignore.filter((id) => id !== bundleId)
  return { ...config, audio: { ...config.audio, ignore: on ? [...others, bundleId] : others } }
}
