import type { AccessoryId, OwnId, Rarity } from "@app/rules"

type Won = Exclude<AccessoryId, "none" | OwnId>

/** What typing opens and after how many minutes, as in `progress.rs`; the colours come between these. */
export const LADDER: { rarity: Rarity; things: { id: Won; at: number }[] }[] = [
  { rarity: "common", things: [{ id: "bow", at: 15 }, { id: "sprout", at: 30 }, { id: "bow-tie", at: 60 }, { id: "bell", at: 90 }, { id: "cactus", at: 120 }, { id: "desk-contrast", at: 180 }, { id: "desk-blue", at: 540 }] },
  { rarity: "rare", things: [{ id: "mouse", at: 240 }, { id: "sushi", at: 360 }, { id: "bunny-ears", at: 480 }, { id: "antlers", at: 660 }, { id: "ushanka", at: 840 }, { id: "desk-mint", at: 1020 }, { id: "desk-retro", at: 1740 }] },
  { rarity: "epic", things: [{ id: "parrot", at: 1200 }, { id: "toaster", at: 1620 }, { id: "halo", at: 2100 }, { id: "desk-graphite", at: 2580 }, { id: "kitten", at: 2700 }, { id: "fire-storm", at: 3000 }, { id: "fire-blue", at: 3300 }, { id: "desk-backlit", at: 3900 }] },
  { rarity: "legendary", things: [{ id: "crown", at: 4200 }, { id: "fire-matrix", at: 4500 }, { id: "octopus", at: 4800 }, { id: "airpods", at: 5400 }, { id: "fire-ice", at: 6000 }] },
]
