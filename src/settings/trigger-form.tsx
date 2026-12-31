import { invoke } from "@tauri-apps/api/core"
import { useEffect, useState } from "react"

import type { App, Moment, Template } from "../rules"
import { t } from "../texts"
import { Combo } from "./combo"
import { blank, clock, formOf, minutesOf, nameFor, offered, spanned, spanOf, SPANS, type Form } from "./templates"

export const NAME_LENGTH = 60

export interface Filled {
  /** Empty is the name that the form makes. */
  name: string
  form: Template
}
export const nameOfForm = ({ name, form }: Filled) => name.trim() || nameFor(form).slice(0, NAME_LENGTH)
/** A name that the form has made changes with the form. */
export const filled = ([name, form]: readonly [string, Template]): Filled => ({ name: name === nameOfForm({ name: "", form }) ? "" : name, form })

/** A trigger for those who write no code. */
export function TriggerForm({ value: { name, form }, onChange }: { value: Filled; onChange: (value: Filled) => void }) {
  return (
    <>
      <div className="kinds" role="group" aria-label={t.triggers.when}>
        {offered(formOf(form)).map((kind) => (
          <button key={kind} aria-pressed={formOf(form) === kind} onClick={() => formOf(form) !== kind && onChange({ name, form: blank(kind as Form) })}>
            {t.forms.kinds[kind]}
          </button>
        ))}
      </div>
      <Fields form={form} onChange={(form) => onChange({ name, form })} />
      <label className="column">
        {t.triggers.name}
        <input type="text" maxLength={NAME_LENGTH} placeholder={nameOfForm({ name: "", form })} value={name} onChange={(e) => onChange({ name: e.target.value, form })} />
      </label>
    </>
  )
}

function Fields({ form, onChange }: { form: Template; onChange: (form: Template) => void }) {
  switch (form.kind) {
    case "app-open":
    case "app-front":
      return <AppField apps={form.apps} onChange={(apps) => onChange({ ...form, apps })} />
    case "time":
    case "dates":
      return (
        <>
          <div className="tabs" role="group" aria-label={t.forms.kinds.date}>
            {SPANS.map((span) => (
              <button key={span} aria-pressed={spanOf(form) === span} onClick={() => spanOf(form) !== span && onChange(form.kind === "time" && span !== "dates" ? { ...form, days: (spanned(span) as typeof form).days } : spanned(span))}>
                {t.forms.spans[span]}
              </button>
            ))}
          </div>
          {form.kind === "time" ? <Hours form={form} onChange={onChange} /> : <Dates form={form} onChange={onChange} />}
        </>
      )
    case "battery":
      return (
        <div className="line fields">
          {t.forms.from} <Whole label={t.forms.least} value={form.from} least={0} most={form.to} onChange={(from) => onChange({ ...form, from })} /> {t.forms.to} <Whole label={t.forms.most} value={form.to} least={form.from} most={100} onChange={(to) => onChange({ ...form, to })} /> %
          <select aria-label={t.forms.charging} value={String(form.charging)} onChange={(e) => onChange({ ...form, charging: e.target.value === "null" ? null : e.target.value === "true" })}>
            <option value="null">{t.forms.eitherWay}</option>
            <option value="false">{t.forms.notCharging}</option>
            <option value="true">{t.forms.isCharging}</option>
          </select>
        </div>
      )
    case "shortcut":
      return <Links key={form.key} of={form.key} />
  }
}

const WAYS = ["on", "off", "toggle"] as const

function Links({ of }: { of: string }) {
  const [copied, setCopied] = useState<string>()
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(undefined), 2000)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <>
      <p className="hint">{t.forms.shortcutHint}</p>
      <div className="line fields" role="group" aria-label={t.forms.copyLink}>
        {t.forms.copyLink}
        {WAYS.map((way) => (
          <button key={way} onClick={() => void invoke("copy_link", { way, key: of }).then(() => setCopied(way), () => {})}>
            {copied === way ? t.forms.linkCopied : t.forms.links[way]}
          </button>
        ))}
      </div>
      <div className="line">
        <button onClick={() => void invoke("open_shortcuts")}>{t.forms.openShortcuts}</button>
      </div>
    </>
  )
}

const Time = ({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) => <input type="time" aria-label={label} value={clock(value)} onChange={(e) => e.target.value && onChange(minutesOf(e.target.value))} />

function Hours({ form, onChange }: { form: Extract<Template, { kind: "time" }>; onChange: (form: Template) => void }) {
  return (
    <>
      {spanOf(form) === "weekly" && (
        <div className="tabs days" role="group" aria-label={t.forms.spans.weekly}>
          {t.forms.days.map((name, i) => (
            <button
              key={name}
              aria-pressed={form.days.includes(i + 1)}
              // Without a day it would never go off, and with all of them it is every day.
              disabled={form.days.includes(i + 1) ? form.days.length === 1 : form.days.length === 6}
              onClick={() => onChange({ ...form, days: form.days.includes(i + 1) ? form.days.filter((day) => day !== i + 1) : [...form.days, i + 1].sort() })}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <div className="line fields">
        {t.forms.from} <Time label={t.forms.start} value={form.from} onChange={(from) => onChange({ ...form, from })} /> {t.forms.to} <Time label={t.forms.end} value={form.to} onChange={(to) => onChange({ ...form, to })} />
      </div>
      {form.to <= form.from && <p className="hint">{form.to === form.from ? t.forms.wholeDay : t.forms.nextDay}</p>}
    </>
  )
}

const daysIn = ({ year = 2000, month }: Moment) => new Date(year, month, 0).getDate()

function Dates({ form, onChange }: { form: Extract<Template, { kind: "dates" }>; onChange: (form: Template) => void }) {
  const yearly = form.from.year === undefined
  const end = (which: "from" | "to") => {
    const at = form[which]
    // From the 31st to a shorter month: its last day.
    const set = (change: Partial<Moment>) => {
      const next = { ...at, ...change }
      onChange({ ...form, [which]: { ...next, day: Math.min(next.day, daysIn(next)) } })
    }
    return (
      <div className="line fields">
        <span className="which">{which === "from" ? t.forms.start : t.forms.end}</span>
        <Whole label={which === "from" ? t.forms.startDay : t.forms.endDay} value={at.day} least={1} most={daysIn(at)} onChange={(day) => set({ day })} />
        <select aria-label={which === "from" ? t.forms.startMonth : t.forms.endMonth} value={at.month} onChange={(e) => set({ month: Number(e.target.value) })}>
          {t.forms.months.map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </select>
        {!yearly && <Whole label={t.forms.year} value={at.year!} least={2000} most={9999} onChange={(year) => set({ year })} />}
        <Time label={which === "from" ? t.forms.start : t.forms.end} value={at.time} onChange={(time) => set({ time })} />
      </div>
    )
  }
  const every = (on: boolean) => {
    const { from, to } = form
    if (on) return onChange({ ...form, from: { ...from, year: undefined }, to: { ...to, year: undefined } })
    // The next time that it comes.
    const year = new Date().getFullYear()
    const order = (at: Moment) => (at.month * 100 + at.day) * 10_000 + at.time
    onChange({ ...form, from: { ...from, year }, to: { ...to, year: order(from) > order(to) ? year + 1 : year } })
  }
  return (
    <>
      {end("from")}
      {end("to")}
      <label className="line">
        <input type="checkbox" checked={yearly} onChange={() => every(!yearly)} />
        {t.forms.yearly}
      </label>
    </>
  )
}

/** Only what makes sense goes further; while it is typed, it may be anything. */
function Whole({ label, value, least, most, onChange }: { label: string; value: number; least: number; most: number; onChange: (value: number) => void }) {
  const [typed, setTyped] = useState(String(value))
  useEffect(() => setTyped(String(value)), [value])
  return (
    <input
      type="number"
      aria-label={label}
      min={least}
      max={most}
      value={typed}
      onChange={(e) => {
        setTyped(e.target.value)
        const n = Number(e.target.value)
        if (e.target.value !== "" && Number.isInteger(n) && n >= least && n <= most) onChange(n)
      }}
      onBlur={() => setTyped(String(value))}
    />
  )
}

function AppField({ apps, onChange }: { apps: App[]; onChange: (apps: App[]) => void }) {
  const [known, setKnown] = useState<App[]>([])
  useEffect(() => {
    let there = true
    void invoke<App[]>("known_apps").then((apps) => there && setKnown(apps))
    return () => void (there = false)
  }, [])
  const toggle = (id: string) => onChange(apps.some((app) => app.id === id) ? apps.filter((app) => app.id !== id) : [...apps, known.find((app) => app.id === id)!])
  return (
    <>
      <Combo label={t.forms.app} placeholder={apps.length > 0 ? t.forms.anotherApp : t.forms.findApp} choices={known} picked={apps} onToggle={toggle} />
      <p className="hint">{t.forms.anyApp}</p>
    </>
  )
}
