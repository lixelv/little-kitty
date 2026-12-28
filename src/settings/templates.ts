import type { Template } from "../rules"

/* The forms for triggers; what they mean in Lua is in template.rs. */

/** What can be chosen, in this order. The media are one kind there and three here. */
export const FORMS = {
  "app-open": "Приложение открыто",
  "app-closed": "Приложение закрыто",
  "app-front": "Приложение на переднем плане",
  time: "Время и дни недели",
  dates: "Даты каждый год",
  battery: "Заряд батареи",
  locked: "Экран заблокирован",
  offline: "Долго нет сети",
  music: "Играет музыка",
  video: "Идёт видео",
  film: "Видео на весь экран",
  drive: "Вставлена флешка",
} as const
export type Form = keyof typeof FORMS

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

export const DAYS = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"]
export const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"]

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
      return `Открыт ${template.title}`.trim()
    case "app-closed":
      return `Закрыт ${template.title}`.trim()
    case "app-front":
      return `Впереди ${template.title}`.trim()
    case "time": {
      const { days } = template
      const which = days.length === 7 ? "" : days.join() === "1,2,3,4,5" ? ", будни" : days.join() === "6,7" ? ", выходные" : `, ${days.map((day) => DAYS[day - 1]).join(" ")}`
      return `С ${clock(template.from)} до ${clock(template.to)}${which}`
    }
    case "dates": {
      const [from, to] = [template.from, template.to].map(({ day, month }) => `${day} ${MONTHS[month - 1]}`)
      return from === to ? from[0].toUpperCase() + from.slice(1) : `С ${from} по ${to}`
    }
    case "battery":
      return `Заряд до ${template.below} %${template.charging === null ? "" : template.charging ? ", заряжается" : ", не заряжается"}`
    default:
      return FORMS[formOf(template)]
  }
}

/** What code of one's own begins with. */
export const STARTER = `trigger("Мой триггер", function()
  return system.clock.hour >= 22
end)
`
