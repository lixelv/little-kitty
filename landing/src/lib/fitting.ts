import type { Accessory } from "@app/cat/cat-art"
import { drawnAs, worn, type AccessoryId, type AccessoryRule, type EventId } from "@app/rules"

/** What a new config.json has, down to "none": below it nothing is worn (`Config::default` in cat-core). */
const RULES: AccessoryRule[] = [
  { id: "airpods", parts: ["ears"], when: ["airpods-connected"] },
  { id: "headphones", parts: ["ears", "top"], when: ["audio-playing"], style: "max" },
  { id: "santa-hat", parts: ["top"], when: ["new-year"] },
]
const NAMES: Partial<Record<AccessoryId, string>> = { airpods: "AirPods", headphones: "наушники", "santa-hat": "шапка" }

/** What the cat puts on when these events are on, by the rules of the app. */
export function fit(events: Iterable<EventId>): { wear: Accessory[]; names: string } {
  const ids = worn(RULES, new Set(events))
  return { wear: drawnAs(RULES, ids), names: ids.map((id) => NAMES[id]).join(" и ") || "ничего" }
}
