import type { AccessoryId, OwnId, Rarity } from "@app/rules"

type Won = Exclude<AccessoryId, "none" | OwnId>

/** What typing opens and after how many minutes, as in `progress.rs`; the colours come between these. */
export const LADDER: { rarity: Rarity; name: string; one: string; things: { id: Won; at: number }[] }[] = [
  { rarity: "common", name: "Обычные", one: "Обычная вещь", things: [{ id: "bow", at: 15 }, { id: "sprout", at: 30 }, { id: "bow-tie", at: 60 }, { id: "bell", at: 90 }, { id: "cactus", at: 120 }, { id: "desk-contrast", at: 180 }, { id: "desk-blue", at: 540 }] },
  { rarity: "rare", name: "Редкие", one: "Редкая вещь", things: [{ id: "mouse", at: 240 }, { id: "sushi", at: 360 }, { id: "bunny-ears", at: 480 }, { id: "antlers", at: 660 }, { id: "ushanka", at: 840 }, { id: "desk-mint", at: 1020 }, { id: "desk-retro", at: 1740 }] },
  { rarity: "epic", name: "Эпические", one: "Эпическая вещь", things: [{ id: "parrot", at: 1200 }, { id: "toaster", at: 1620 }, { id: "halo", at: 2100 }, { id: "desk-graphite", at: 2580 }, { id: "kitten", at: 2700 }, { id: "fire-storm", at: 3000 }, { id: "fire-blue", at: 3300 }, { id: "desk-backlit", at: 3900 }] },
  { rarity: "legendary", name: "Легендарные", one: "Легендарная вещь", things: [{ id: "crown", at: 4200 }, { id: "fire-matrix", at: 4500 }, { id: "octopus", at: 4800 }, { id: "airpods", at: 5400 }, { id: "fire-ice", at: 6000 }] },
]

const HOURS = { one: "час", few: "часа", many: "часов", other: "часа", zero: "часов", two: "часа" }
const plural = new Intl.PluralRules("ru")

/** «15 минут», «1,5 часа», «55 часов». */
export function lasting(minutes: number): string {
  if (minutes < 60) return `${minutes} минут`
  const hours = minutes / 60
  return `${hours.toLocaleString("ru")} ${HOURS[plural.select(hours)]}`
}
