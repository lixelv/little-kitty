import type { Template } from "../rules"
import { t } from "../texts"

/* The forms for triggers; what they mean in Lua is in template.rs. */

/** What can be chosen, in this order. The media are one kind there and three here. */
export const FORMS = ["app-open", "app-closed", "app-front", "time", "dates", "battery", "locked", "offline", "music", "video", "film", "drive"] as const
export type Form = (typeof FORMS)[number]

export const formOf = (template: Template): Form => (template.kind !== "media" ? template.kind : !template.video ? "music" : template.fullscreen ? "film" : "video")

/** What a form begins with. */
export function blank(form: Form): Template {
  switch (form) {
    case "app-open":
    case "app-closed":
    case "app-front":
      return { kind: form, app: "", title: "" }
    case "time":
      return { kind: form, from: 9 * 60, to: 18 * 60, days: [1, 2, 3, 4, 5] }
    case "dates":
      return { kind: form, from: { month: 1, day: 1 }, to: { month: 1, day: 31 } }
    case "battery":
      return { kind: form, below: 20, charging: false }
    case "offline":
      return { kind: form, seconds: 60 }
    case "music":
      return { kind: "media", video: false, fullscreen: false }
    case "video":
    case "film":
      return { kind: "media", video: true, fullscreen: form === "film" }
    default:
      return { kind: form }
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
  switch (template.kind) {
    case "app-open":
      return t.naming.open(template.title)
    case "app-closed":
      return t.naming.closed(template.title)
    case "app-front":
      return t.naming.front(template.title)
    case "time":
      return t.naming.time(clock(template.from), clock(template.to), template.days)
    case "dates":
      return t.naming.dates(template.from, template.to)
    case "battery":
      return t.naming.battery(template.below, template.charging)
    default:
      return t.forms.kinds[formOf(template)]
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
