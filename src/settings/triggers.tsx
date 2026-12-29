import { invoke } from "@tauri-apps/api/core"
import { useEffect, useState } from "react"

import { isOwn, type AccessoryRule, type Config, type OwnId, type Template, type Trigger, type TriggerId } from "../rules"
import { nameOf } from "./names"
import { search } from "./search"
import { blank, FORMS, formOf, nameFor, STARTER, type Form } from "./templates"
import { useKept } from "./things"
import { TriggerForm } from "./trigger-form"

const NAME_LENGTH = 60

/** What wears them, in words. */
const wornFor = (rules: readonly AccessoryRule[], id: TriggerId) => rules.filter((rule) => rule.id !== "none" && rule.when.includes(id)).map((rule) => nameOf(rule.id))

/** All there are, and how each is now. */
export function Triggers({ triggers, config, onChange, onOpen }: { triggers: readonly Trigger[]; config: Config; onChange: (change: Partial<Config>) => void; onOpen: (id: TriggerId | null) => void }) {
  const [typed, setTyped] = useState("")
  const [failure, setFailure] = useState<string | null>(null)
  const off = config.triggersOff ?? []
  const list = (title: string, all: readonly Trigger[]) => {
    const found = search(all, typed)
    return (
      found.length > 0 && (
        <section>
          <h2>{title}</h2>
          <ul className="apps triggers">
            {found.map(({ id, name, on, error }) => {
              const things = wornFor(config.accessories, id)
              const asleep = isOwn(id) && off.includes(id)
              return (
                <li key={id} className={asleep ? "off" : ""}>
                  <button className="what" onClick={() => onOpen(id)}>
                    <span className="name">
                      {name}
                      {on && <span className="worn">сейчас</span>}
                    </span>
                    <span className="hint">{asleep ? "Выключен" : error ? `Не работает. ${error}` : things.length > 0 ? things.join(", ") : "Ничего не надевает"}</span>
                  </button>
                  {isOwn(id) && (
                    <label>
                      <input type="checkbox" checked={!asleep} onChange={() => onChange({ triggersOff: asleep ? off.filter((other) => other !== id) : [...off, id] })} />
                      Включён
                    </label>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )
    )
  }
  const own = triggers.filter(({ id }) => isOwn(id))
  const kept = useKept(own.map(({ id }) => id).join(), "triggers")
  const gone = (Object.keys(kept) as OwnId[]).filter((id) => !own.some((trigger) => trigger.id === id))
  return (
    <>
      <p className="hint">Триггер говорит, когда надевать вещь: когда открыто приложение, в какие часы, по праздникам. Вещь надета, пока включён хотя бы один из её триггеров.</p>
      <div className="line fields">
        <input type="search" className="grow" aria-label="Найти триггер" placeholder="Найти" value={typed} onChange={(e) => setTyped(e.target.value)} />
        <button onClick={() => onOpen(null)}>Новый триггер</button>
      </div>
      {list("Свои", own)}
      {own.length === 0 && !typed && <p className="hint">Своих пока нет.</p>}
      {gone.length > 0 && !typed && (
        <section>
          <h2>Удалённые</h2>
          <ul className="apps">
            {gone.map((id) => (
              <li key={id}>
                <span>{kept[id]}</span>
                <button onClick={() => void invoke("restore_trigger", { id }).then(() => setFailure(null), (e) => setFailure(String(e)))}>Вернуть</button>
              </li>
            ))}
          </ul>
          {failure && <p role="alert">{failure}</p>}
        </section>
      )}
      {list("Встроенные", triggers.filter(({ id }) => !isOwn(id)))}
    </>
  )
}

type Draft = { name: string; form: Template } | { code: string }

interface Props {
  /** Null is a new one. */
  id: TriggerId | null
  triggers: readonly Trigger[]
  rules: readonly AccessoryRule[]
  onSaved: (id: OwnId) => void
  onDeleted: (id: OwnId) => void
  /** Another one's code to begin with. */
  onCopy: (code: string) => void
  start?: string
  /** Something is written that is not saved. */
  onDraft: (unsaved: boolean) => void
}

/** One trigger: its form or its code. Those of the app can be read and copied. */
export function TriggerPage({ id, triggers, rules, onSaved, onDeleted, onCopy, start, onDraft }: Props) {
  const [draft, setDraft] = useState<Draft | null>(id ? null : start !== undefined ? { code: start } : { name: "", form: blank("app-open") })
  const [failure, setFailure] = useState<string | null>(null)
  const [changed, setChanged] = useState(start !== undefined)
  const [sure, setSure] = useState(false)
  const now = triggers.find((trigger) => trigger.id === id)
  const mine = id === null || isOwn(id)

  useEffect(() => onDraft(changed), [changed, onDraft])
  useEffect(() => {
    if (!id) return
    let there = true
    invoke<{ text: string; form: [string, Template] | null }>("read_trigger", { id }).then(
      ({ text, form }) => there && setDraft(form ? { name: form[0], form: form[1] } : { code: text }),
      (e) => there && setFailure(String(e)),
    )
    return () => void (there = false)
  }, [id])

  const edit = (next: Draft) => {
    setDraft(next)
    setChanged(true)
    setFailure(null)
  }
  const textOf = (draft: Draft) => ("code" in draft ? Promise.resolve(draft.code) : invoke<string>("write_template", { name: draft.name.trim() || nameFor(draft.form).slice(0, NAME_LENGTH), template: draft.form }))
  const save = async () => {
    if (!draft) return
    try {
      const saved = await invoke<OwnId>("save_trigger", { id, text: await textOf(draft) })
      setChanged(false)
      setFailure(null)
      onSaved(saved)
    } catch (e) {
      setFailure(String(e))
    }
  }
  const drop = async () => {
    if (!id || !isOwn(id)) return
    if (!sure) return setSure(true)
    await invoke("delete_trigger", { id }).then(
      () => onDeleted(id),
      (e) => setFailure(String(e)),
    )
  }
  const things = id ? wornFor(rules, id) : []
  const kept = useKept(id, "triggers")
  /** The version before the last edit of Claude Code. */
  const restore = async () => {
    try {
      await invoke("restore_trigger", { id })
      const { text, form } = await invoke<{ text: string; form: [string, Template] | null }>("read_trigger", { id })
      setDraft(form ? { name: form[0], form: form[1] } : { code: text })
      setChanged(false)
      setFailure(null)
    } catch (e) {
      setFailure(String(e))
    }
  }

  return (
    <>
      {failure && (
        <section className="notice error" role="alert">
          <p>{failure}</p>
        </section>
      )}
      {now?.error && !changed && (
        <section className="notice error" role="alert">
          <p>Не работает.</p>
          <code>{now.error}</code>
        </section>
      )}
      {draft && "form" in draft && (
        <section className="column">
          <label className="column">
            Когда
            <select value={formOf(draft.form)} onChange={(e) => edit({ ...draft, form: blank(e.target.value as Form) })}>
              {(Object.keys(FORMS) as Form[]).map((form) => (
                <option key={form} value={form}>
                  {FORMS[form]}
                </option>
              ))}
            </select>
          </label>
          <TriggerForm key={draft.form.kind} form={draft.form} onChange={(form) => edit({ ...draft, form })} />
          <label className="column">
            Название
            <input type="text" maxLength={NAME_LENGTH} placeholder={nameFor(draft.form)} value={draft.name} onChange={(e) => edit({ ...draft, name: e.target.value })} />
          </label>
        </section>
      )}
      {draft && "code" in draft && (
        <section className="column">
          <textarea aria-label="Код на Lua" className="code" spellCheck={false} autoCapitalize="off" autoCorrect="off" readOnly={!mine} value={draft.code} onChange={(e) => edit({ code: e.target.value })} />
          {now && now.said.length > 0 && (
            <pre className="said" aria-label="Что напечатал скрипт">
              {now.said.join("\n")}
            </pre>
          )}
        </section>
      )}
      {draft && (
        <div className="line choice wrap">
          {mine ? (
            <>
              <button disabled={!changed && id !== null} onClick={() => void save()}>
                Сохранить
              </button>
              {"form" in draft && (
                <button onClick={() => void textOf(id || draft.name || !("app" in draft.form) || draft.form.app ? draft : { code: STARTER }).then((code) => edit({ code }), (e) => setFailure(String(e)))}>Писать код</button>
              )}
              {id && isOwn(id) && id in kept && (
                <button title="Какой он был до последней правки из Claude Code" onClick={() => void restore()}>
                  Вернуть прежнюю версию
                </button>
              )}
              {id && <button onClick={() => void drop()}>{sure ? "Точно удалить?" : "Удалить"}</button>}
            </>
          ) : (
            <button onClick={() => "code" in draft && onCopy(draft.code)}>Сделать копию</button>
          )}
        </div>
      )}
      {draft && "code" in draft && <Library />}
      {!mine && <p className="hint">Встроенный триггер обновляется вместе с приложением, поэтому менять его нельзя. Копию можно.</p>}
      {things.length > 0 && <p className="hint">Надевает: {things.join(", ")}.</p>}
      {id && isOwn(id) && things.length === 0 && <p className="hint">Пока ничего не надевает: выбери его у вещи на странице «Когда что надевать».</p>}
    </>
  )
}

/** What a script can read and do. */
const LIBRARY: readonly (readonly [code: string, what: string])[] = [
  ["trigger(название, функция)", "один раз в файле; функция раз в секунду отвечает true или false"],
  ["system.clock", "year, month, day, hour, minute, second, weekday (1 это понедельник), uptime"],
  ["system.network.online", "есть ли сеть"],
  ["system.media", "playback: \"none\", \"playing\" или \"paused\"; medium: \"sound\" или \"video\"; fullscreen"],
  ["system.apps.running(id), system.apps.front", "открыто ли приложение и какое впереди"],
  ["system.battery", "level от 0 до 1 и charging; без батареи nil"],
  ["system.screen.locked, system.drive.present, system.airpods.connected, system.focus, system.screenshot", "true, false или nil, если неизвестно"],
  ["on(событие, функция)", "app.opened, app.closed, network.lost, network.back, drive.in, drive.out, screen.locked, screen.unlocked"],
  ["after(секунды, функция)", "один раз, позже"],
  ["cat.thing(id):look(вид)", "меняет вид вещи; look(nil) возвращает обычный"],
  ["cat.thing(id):play(движение), :fill(от 0 до 1), :worn()", "движение один раз, наполнение, надета ли вещь"],
  ["print(…)", "видно здесь, под кодом"],
]
const Library = () => (
  <details>
    <summary>Что умеет скрипт</summary>
    <dl className="library">
      {LIBRARY.map(([code, what]) => (
        <div key={code}>
          <dt>
            <code>{code}</code>
          </dt>
          <dd className="hint">{what}</dd>
        </div>
      ))}
    </dl>
    <p className="hint">Файлов, сети, клавиш и буфера обмена скрипт не видит. На один раз у него 50 мс и 4 МБ памяти.</p>
  </details>
)
