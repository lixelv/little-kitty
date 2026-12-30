import { HEADPHONES, isThing, MITTENS, split, THINGS, type Styled, type StyledId, type Thing } from "../cat/things"
import { isOwn, type AccessoryId, type Part, type Prize, type PrizeId, type Trigger, type TriggerId } from "../rules"
import { inside, lookName, t } from "../texts"
import { ownThing } from "./own-things"

export const nameOf = (id: AccessoryId) => (isOwn(id) ? (ownThing(id)?.name ?? id) : t.things[id])
/** Inside a sentence. */
export const named = (id: AccessoryId) => (isOwn(id) ? nameOf(id) : inside(nameOf(id)))
/** The app's own triggers are called by their ids here: what their files say is in English. */
export const triggerName = (id: TriggerId, own: readonly Pick<Trigger, "id" | "name">[]) => (isOwn(id) ? own.find((trigger) => trigger.id === id)?.name : t.events[id]) ?? id
/** What a part has when nothing is chosen for it. */
export const bareOf = (part: Part) => (part === "desk" ? t.plainDesk : t.things.none)

export interface Look {
  /** Without it the thing is as it came. */
  style?: string
  title: string
}
/** The looks a thing can have, the one it comes with first. */
export function looksOf(id: AccessoryId): Look[] {
  const drawn = ownThing(id)
  if (isOwn(id) || drawn) {
    const looks = drawn?.looks ?? []
    return looks.length > 1 ? looks.map((look, i) => ({ style: i ? look.id : undefined, title: look.name })) : []
  }
  const named = (styles: object) => Object.keys(styles).map((style) => ({ style, title: lookName(id as StyledId, style) }))
  if (id === "headphones") return named(HEADPHONES)
  const variants = id === "mittens" ? MITTENS.variants : isThing(id) ? (THINGS[id] as Thing).variants : {}
  const others = named(variants)
  return others.length > 0 ? [{ title: lookName(id as StyledId, "plain") }, ...others] : []
}

/** What a prize is called: a style with its thing. */
export function titleOf(prize: PrizeId): string {
  const { id, style } = split(prize as AccessoryId | Styled)
  const name = named(id)
  // One that the user has taken out of a changed thing has its name still.
  const look = style && (looksOf(id).find((look) => look.style === style)?.title ?? lookName(id as StyledId, style))
  return look ? t.prizes.styled(name, look) : name
}

/** So many minutes of typing in words. */
export function long(minutes: number): string {
  const whole = Math.max(1, Math.ceil(minutes))
  const [h, m] = [Math.floor(whole / 60), whole % 60]
  // Far off, nobody counts minutes.
  return [h && t.prizes.hours(h), m && h < 10 && t.prizes.minutes(m)].filter(Boolean).join(" ")
}
/** When a prize comes; `brief` is for narrow places. */
export const comes = ({ at, rarity }: Prize, minutes: number, brief = false) =>
  brief ? (at > minutes ? t.prizes.in(long(at - minutes)) : t.prizes.soon) : `${t.rarities[rarity]}, ${at > minutes ? t.prizes.opensIn(long(at - minutes)) : t.prizes.opensSoon}`
