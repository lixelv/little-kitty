import type { Accessory } from "@app/cat/cat-art"
import type { Pose } from "@app/cat/poses"
import type { AllOrders } from "@app/rules"

import type { Example } from "./examples"

/** What a visitor can change around the cat. */
export interface World {
  /** Since midnight. */
  minutes: number
  /** 1 is Monday. */
  weekday: number
  front: string
  playback: "none" | "playing" | "paused"
  level: number
  charging: boolean
  online: boolean
  /** Has a USB stick just been plugged in? */
  fresh: boolean
  look: string | null
  /** How many times the movement was asked for. */
  plays: number
  pose: Pose
  /** The white cat. Until somebody chooses, it is as the theme of the page. */
  light: boolean | null
}
export const WORLD: World = { minutes: 12 * 60, weekday: 5, front: "com.microsoft.VSCode", playback: "playing", level: 0.6, charging: false, online: true, fresh: false, look: null, plays: 0, pose: "sits", light: null }

export type Control = "hour" | "time" | "weekday" | "front" | "playback" | "battery" | "charging" | "network" | "stick" | "lamp" | "bandana" | "pose" | "coat"

interface Demo {
  files: readonly Example[]
  wear: Accessory | ((world: World) => Accessory)
  /** It is worn whatever the script answers. */
  always?: boolean
  controls: readonly Control[]
  start?: Partial<World>
  /** What the script answers. Without it there is no script, and the thing is always on. */
  returns?: (world: World) => boolean
  orders?: (world: World) => AllOrders
}

const EDITORS = ["com.microsoft.VSCode", "com.apple.dt.Xcode", "dev.zed.Zed"]
const nothing = { look: null, fill: null, play: null }
const blink = (plays: number): [string, number] | null => (plays ? ["blink", plays] : null)

/**
 * The scripts do not run on the site: each `returns` and `orders` does what the first of the `files` does in the app.
 * `crates/cat-core/tests/docs.rs` runs the files themselves.
 */
export const DEMOS = {
  hello: { files: ["hello.lua", "party.json"], wear: "my-party", controls: [], returns: () => true },
  coding: { files: ["coding.lua", "cap.json"], wear: "my-cap", controls: ["front"], returns: ({ front }) => front === EDITORS[0] },
  editors: { files: ["editors.lua", "cap.json"], wear: "my-cap", controls: ["front"], returns: ({ front }) => EDITORS.includes(front) },
  late: { files: ["late.lua"], wear: "halo", controls: ["hour", "playback"], start: { minutes: 23 * 60 }, returns: ({ minutes, playback }) => minutes >= 23 * 60 && playback === "playing" },
  lunch: { files: ["lunch.lua"], wear: "sushi", controls: ["time", "weekday"], start: { minutes: 13 * 60 }, returns: ({ minutes, weekday }) => weekday <= 5 && minutes >= 13 * 60 && minutes < 13 * 60 + 45 },
  friday: { files: ["friday.lua"], wear: "crown", controls: ["weekday", "hour"], start: { minutes: 18 * 60 }, returns: ({ minutes, weekday }) => (weekday === 5 && minutes >= 18 * 60) || weekday > 5 },
  paused: { files: ["paused.lua", "mug.json"], wear: "my-mug", controls: ["playback"], start: { playback: "paused" }, returns: ({ playback }) => playback === "paused" },
  coffee: { files: ["coffee.lua", "mug.json"], wear: "my-mug", controls: ["hour", "playback"], start: { minutes: 8 * 60, playback: "none" }, returns: ({ minutes, playback }) => (minutes >= 6 * 60 && minutes < 10 * 60) || playback === "playing" },
  "low-battery": { files: ["low-battery.lua"], wear: "cactus", controls: ["battery", "charging"], start: { level: 0.15 }, returns: ({ level, charging }) => level <= 0.2 && !charging },
  battery: {
    files: ["battery.lua", "battery.json"],
    wear: "my-battery",
    controls: ["battery", "charging"],
    returns: ({ charging }) => !charging,
    orders: ({ level }) => ({ "my-battery": { ...nothing, fill: level } }),
  },
  lamp: {
    files: ["lamp.lua", "lamp.json"],
    wear: "my-lamp",
    controls: ["network"],
    returns: () => true,
    orders: ({ online, plays }) => ({ "my-lamp": { ...nothing, look: online ? null : "off", play: blink(plays) } }),
  },
  stick: { files: ["stick.lua"], wear: "mouse", controls: ["stick"], returns: ({ fresh }) => fresh },
  thing: { files: ["lamp.json"], wear: "my-lamp", controls: ["lamp"], orders: ({ look, plays }) => ({ "my-lamp": { ...nothing, look, play: blink(plays) } }) },
  evening: {
    files: ["evening.lua"],
    wear: ({ minutes }) => (minutes >= 20 * 60 ? "headphones-pink" : "headphones-mono"),
    always: true,
    controls: ["hour"],
    start: { minutes: 20 * 60 },
    returns: () => false,
  },
  cap: { files: ["cap.json"], wear: "my-cap", controls: ["coat"] },
  party: { files: ["party.json"], wear: "my-party", controls: ["coat"] },
  mug: { files: ["mug.json"], wear: "my-mug", controls: ["pose"] },
  balloon: { files: ["balloon.json"], wear: "my-balloon", controls: ["pose"] },
  bandana: { files: ["bandana.json"], wear: "my-bandana", controls: ["bandana", "pose"], orders: ({ look }) => ({ "my-bandana": { ...nothing, look } }) },
  desk: { files: ["desk.json"], wear: "my-night", controls: ["coat"] },
} satisfies Record<string, Demo>
export type DemoId = keyof typeof DEMOS
export const demoOf = (id: DemoId): Demo => DEMOS[id]
