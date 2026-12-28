import { HEADPHONES, isThing, MITTENS, split, THINGS, type Styled, type Thing, type ThingId, type Variants } from "../cat/things"
import { isOwn, type AccessoryId, type EventId, type OwnId, type Part, type Prize, type PrizeId, type Rarity } from "../rules"
import { ownThing } from "./own-things"

/** Those that are not simple things. */
const NAMES: Record<Exclude<AccessoryId, ThingId | OwnId>, string> = { airpods: "AirPods", headphones: "Наушники", mittens: MITTENS.title, wifi: "Значок Wi‑Fi", usb: "Флешка", none: "Ничего", "fire-red": "Красное пламя", "fire-blue": "Синее пламя", "fire-snow": "Снег", "fire-ice": "Лёд", "fire-storm": "Гроза", "fire-matrix": "Матрица", "desk-contrast": "Контрастная клавиатура", "desk-retro": "Ретро-клавиатура", "desk-graphite": "Графитовая клавиатура", "desk-blue": "Синяя клавиатура", "desk-mint": "Мятная клавиатура", "desk-backlit": "Клавиатура с подсветкой" }
export const nameOf = (id: AccessoryId) => (isOwn(id) ? (ownThing(id)?.name ?? id) : isThing(id) ? THINGS[id].title : NAMES[id])
/** Inside a sentence. */
export const named = (id: AccessoryId) => (id === "airpods" || isOwn(id) ? nameOf(id) : nameOf(id)[0].toLowerCase() + nameOf(id).slice(1))
export const EVENTS: Record<EventId, string> = { always: "Всегда", "new-year": "Новый год", spring: "Весна", summer: "Лето", autumn: "Осень", winter: "Зима", "knowledge-day": "1 сентября", halloween: "Хэллоуин", "audio-playing": "Играет музыка", "video-playing": "Любое видео", "video-fullscreen": "Видео на весь экран", "airpods-connected": "AirPods подключены", focus: "Включено «Не беспокоить»", offline: "Нет сети", drive: "Вставлена флешка", screenshot: "Сделан снимок экрана" }
/** Why something is on now, after "потому что". */
export const BECAUSE: Record<Exclude<EventId, "always">, string> = { "new-year": "Новый год", spring: "весна", summer: "лето", autumn: "осень", winter: "зима", "knowledge-day": "1 сентября", halloween: "Хэллоуин", "audio-playing": "играет музыка", "video-playing": "идёт видео", "video-fullscreen": "видео на весь экран", "airpods-connected": "AirPods подключены", focus: "включено «Не беспокоить»", offline: "нет сети", drive: "вставлена флешка", screenshot: "сделан снимок экрана" }
/** From the head down. */
export const PARTS: Record<Part, string> = { top: "Голова", ears: "Уши", face: "Мордочка", neck: "Шея", paws: "Лапки", desk: "Клавиатура", side: "Рядом с клавиатурой", fire: "От быстрой печати" }
/** What a part has when nothing is chosen for it. */
export const bareOf = (part: Part) => (part === "desk" ? "Обычная" : nameOf("none"))
export const RARITIES: Record<Rarity, string> = { common: "обычная", rare: "редкая", epic: "эпическая", legendary: "легендарная" }

export interface Look {
  /** Without it the thing is as it came. */
  style?: string
  title: string
}
/** The looks a thing can have, the one it comes with first. */
export function looksOf(id: AccessoryId): Look[] {
  const named = (variants: Variants): Look[] => Object.entries(variants).map(([style, { title }]) => ({ style, title }))
  if (isOwn(id)) {
    const looks = ownThing(id)?.looks ?? []
    return looks.length > 1 ? looks.map((look, i) => ({ style: i ? look.id : undefined, title: look.name })) : []
  }
  if (id === "headphones") return named(HEADPHONES)
  const { plain, variants } = id === "mittens" ? MITTENS : isThing(id) ? (THINGS[id] as Thing) : { plain: null, variants: {} }
  return plain === null ? [] : [{ title: plain }, ...named(variants)]
}

/** What a prize is called: a style with its thing. */
export function titleOf(prize: PrizeId): string {
  const { id, style } = split(prize as AccessoryId | Styled)
  const name = named(id)
  const look = style && looksOf(id).find((look) => look.style === style)?.title
  return look ? `${name} «${look}»` : name
}

/** So many minutes of typing in words. */
export function long(minutes: number): string {
  const whole = Math.max(1, Math.ceil(minutes))
  const [h, m] = [Math.floor(whole / 60), whole % 60]
  // Far off, nobody counts minutes.
  return [h && `${h} ч`, m && h < 10 && `${m} мин`].filter(Boolean).join(" ")
}
/** When a prize comes; `brief` is for narrow places. */
export const comes = ({ at, rarity }: Prize, minutes: number, brief = false) =>
  brief ? (at > minutes ? `через ${long(at - minutes)}` : "вот-вот") : `${RARITIES[rarity]}, ${at > minutes ? `откроется через ${long(at - minutes)}` : "котик вот-вот откроет"}`
