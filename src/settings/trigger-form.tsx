import { invoke } from "@tauri-apps/api/core"
import { useEffect, useState } from "react"

import type { Template } from "../rules"
import { Combo } from "./combo"
import { t } from "../texts"
import { clock, minutesOf } from "./templates"

interface App {
  id: string
  name: string
}

/** The fields of a form; what has nothing to choose has none. */
export function TriggerForm({ form, onChange }: { form: Template; onChange: (form: Template) => void }) {
  switch (form.kind) {
    case "app-open":
    case "app-closed":
    case "app-front":
      return <AppField app={form.app} title={form.title} onPick={(app, title) => onChange({ ...form, app, title })} />
    case "time": {
      const time = (end: "from" | "to") => <input type="time" aria-label={end === "from" ? t.forms.start : t.forms.end} value={clock(form[end])} onChange={(e) => e.target.value && onChange({ ...form, [end]: minutesOf(e.target.value) })} />
      return (
        <>
          <div className="line fields">
            {t.forms.from} {time("from")} {t.forms.to} {time("to")}
          </div>
          <div className="events">
            {t.forms.days.map((name, i) => (
              <label key={name}>
                <input
                  type="checkbox"
                  checked={form.days.includes(i + 1)}
                  onChange={() => onChange({ ...form, days: form.days.includes(i + 1) ? form.days.filter((day) => day !== i + 1) : [...form.days, i + 1].sort() })}
                />
                {name}
              </label>
            ))}
          </div>
          {form.to <= form.from && <p className="hint">{t.forms.nextDay}</p>}
        </>
      )
    }
    case "dates": {
      const day = (end: "from" | "to") => (
        <>
          <Whole label={end === "from" ? t.forms.startDay : t.forms.endDay} value={form[end].day} most={31} onChange={(day) => onChange({ ...form, [end]: { ...form[end], day } })} />
          <select aria-label={end === "from" ? t.forms.startMonth : t.forms.endMonth} value={form[end].month} onChange={(e) => onChange({ ...form, [end]: { ...form[end], month: Number(e.target.value) } })}>
            {t.forms.months.map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
        </>
      )
      return (
        <div className="line fields">
          {t.forms.from} {day("from")} {t.forms.until} {day("to")}
        </div>
      )
    }
    case "battery":
      return (
        <div className="line fields">
          {t.forms.atMost} <Whole label={t.forms.percent} value={form.below} most={100} onChange={(below) => onChange({ ...form, below })} /> %
          <select aria-label={t.forms.charging} value={String(form.charging)} onChange={(e) => onChange({ ...form, charging: e.target.value === "null" ? null : e.target.value === "true" })}>
            <option value="false">{t.forms.notCharging}</option>
            <option value="true">{t.forms.isCharging}</option>
            <option value="null">{t.forms.eitherWay}</option>
          </select>
        </div>
      )
    case "offline":
      return (
        <div className="line fields">
          {t.forms.longerThan} <Whole label={t.forms.seconds} value={form.seconds} most={86_400} onChange={(seconds) => onChange({ ...form, seconds })} /> {t.forms.secondsAfter}
        </div>
      )
    default:
      return null
  }
}

/** Only what makes sense goes further; while it is typed, it may be anything. */
function Whole({ label, value, most, onChange }: { label: string; value: number; most: number; onChange: (value: number) => void }) {
  const [typed, setTyped] = useState(String(value))
  useEffect(() => setTyped(String(value)), [value])
  return (
    <input
      type="number"
      aria-label={label}
      min={1}
      max={most}
      value={typed}
      onChange={(e) => {
        setTyped(e.target.value)
        const n = Number(e.target.value)
        if (Number.isInteger(n) && n >= 1 && n <= most) onChange(n)
      }}
      onBlur={() => setTyped(String(value))}
    />
  )
}

function AppField({ app, title, onPick }: { app: string; title: string; onPick: (app: string, title: string) => void }) {
  const [apps, setApps] = useState<App[]>([])
  useEffect(() => {
    let there = true
    void invoke<App[]>("known_apps").then((apps) => there && setApps(apps))
    return () => void (there = false)
  }, [])
  return (
    <Combo
      label={t.forms.app}
      placeholder={t.forms.findApp}
      single
      choices={apps}
      picked={app ? [{ id: app, name: title || app }] : []}
      onToggle={(id) => (id === app ? onPick("", "") : onPick(id, apps.find((other) => other.id === id)?.name ?? id))}
      // One that is not open now, by the name the system has for it.
      more={{ title: t.forms.unlisted, onPick: (typed) => typed && onPick(typed, typed) }}
    />
  )
}
