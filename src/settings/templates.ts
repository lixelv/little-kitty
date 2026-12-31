import type { App, Moment, Template } from "../rules"
import { t } from "../texts"

/* The forms for triggers; what they mean in Lua is in template.rs. */

/** What can be chosen, in this order. Hours and dates are two kinds there and one here. */
export const FORMS = ["app-open", "app-front", "date", "battery", "shortcut"] as const
export type Form = (typeof FORMS)[number]

/** Only macOS has the Shortcuts app. One that came in a file is seen everywhere. */
export const offered = (now: Form, mac = navigator.userAgent.includes("Mac")) => FORMS.filter((form) => mac || form !== "shortcut" || form === now)

export const formOf = ({ kind }: Template): Form => (kind === "time" || kind === "dates" ? "date" : kind)

/** What the form for the date and time can say. */
export const SPANS = ["daily", "weekly", "dates"] as const
export type Span = (typeof SPANS)[number]
export const spanOf = (template: Template): Span => (template.kind !== "time" ? "dates" : template.days.length === 7 ? "daily" : "weekly")

export const spanned = (span: Span): Template =>
  span === "dates"
    ? { kind: "dates", from: { month: 12, day: 31, time: 18 * 60 }, to: { month: 1, day: 1, time: 23 * 60 + 59 } }
    : { kind: "time", from: 9 * 60, to: 18 * 60, days: span === "daily" ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5] }

const SPARE = "shortcut-key"
let spare: string | null = null
/** The key of the next trigger with links. Until one is saved it stays the same, whatever forms are left meanwhile and even when the window is
 * closed: a link may have been copied from them already, and would lead nowhere. */
function spareKey(): string {
  spare ??= globalThis.localStorage?.getItem(SPARE) ?? crypto.randomUUID().slice(0, 8)
  globalThis.localStorage?.setItem(SPARE, spare)
  return spare
}
/** A form was saved: the next one with links gets a key of its own. */
export function took(template: Template) {
  if (template.kind !== "shortcut" || template.key !== spare) return
  spare = null
  globalThis.localStorage?.removeItem(SPARE)
}

/** What a form begins with. */
export function blank(form: Form): Template {
  switch (form) {
    case "app-open":
    case "app-front":
      return { kind: form, apps: [] }
    case "date":
      return spanned("daily")
    case "battery":
      return { kind: form, from: 0, to: 20, charging: null }
    case "shortcut":
      return { kind: form, key: spareKey() }
  }
}

/** "09:05", as the field for time has it. */
export const clock = (minutes: number) => [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, "0")).join(":")
export const minutesOf = (clock: string) => {
  const [hours, minutes] = clock.split(":").map(Number)
  return hours * 60 + minutes
}

/** How it is called if the user gives it no name. */
export function nameFor(template: Template): string {
  const list = (apps: readonly App[]) => apps.map(({ name }) => name).join(", ")
  const end = ({ time, ...day }: Moment) => ({ ...day, clock: clock(time) })
  switch (template.kind) {
    case "app-open":
      return t.naming.open(list(template.apps))
    case "app-front":
      return t.naming.front(list(template.apps))
    case "time":
      return t.naming.time(clock(template.from), clock(template.to), template.days)
    case "dates":
      return t.naming.dates(end(template.from), end(template.to))
    case "battery":
      return t.naming.battery(template.from, template.to, template.charging)
    case "shortcut":
      return t.forms.kinds.shortcut
  }
}

/** What code of one's own begins with. */
export const starter = () => `trigger("${t.triggers.starter}", function()
  return system.clock.hour >= 22
end)
`

/** What a form has written, without the words at the top: they are how the form knows its own file again. */
export const bodyOf = (code: string) => code.replace(/^(--.*\n){2}\s*/, "")

/** A copy of one of the app's own is called as the page calls it: its file has an English name. */
export const copied = (code: string, name: string) => code.replace(/\btrigger\("[^"\n]*"/, () => `trigger(${JSON.stringify(name)}`)
