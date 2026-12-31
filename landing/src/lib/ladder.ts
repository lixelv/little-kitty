import type { AccessoryId, OwnId, Rarity } from "@app/rules"

type Won = Exclude<AccessoryId, "none" | OwnId>

/** What typing opens and after how many minutes, as in `progress.rs`; the colours come between these. */
export const LADDER: { rarity: Rarity; things: { id: Won; at: number }[] }[] = [
  { rarity: "common", things: [{ id: "bow", at: 15 }, { id: "sprout", at: 30 }, { id: "bow-tie", at: 60 }, { id: "bell", at: 90 }, { id: "cactus", at: 120 }, { id: "desk-contrast", at: 180 }, { id: "desk-blue", at: 420 }] },
  { rarity: "rare", things: [{ id: "mouse", at: 240 }, { id: "sushi", at: 300 }, { id: "bunny-ears", at: 360 }, { id: "antlers", at: 480 }, { id: "ushanka", at: 540 }, { id: "desk-mint", at: 600 }, { id: "desk-retro", at: 780 }] },
  { rarity: "epic", things: [{ id: "parrot", at: 660 }, { id: "toaster", at: 720 }, { id: "halo", at: 840 }, { id: "desk-graphite", at: 900 }, { id: "kitten", at: 960 }, { id: "fire-storm", at: 1020 }, { id: "fire-blue", at: 1080 }, { id: "desk-backlit", at: 1140 }] },
  { rarity: "legendary", things: [{ id: "crown", at: 1200 }, { id: "fire-matrix", at: 1260 }, { id: "octopus", at: 1320 }, { id: "fire-disco", at: 1440 }, { id: "fire-fireworks", at: 1560 }, { id: "fire-ice", at: 1680 }] },
]
