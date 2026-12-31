import { invoke } from "@tauri-apps/api/core"
import { useEffect, useRef, useState, type RefObject } from "react"

import { isOwn, type AccessoryRule, type Config, type OwnId, type Template, type Trigger, type TriggerId } from "../rules"
import { t } from "../texts"
import { Danger } from "./danger"
import { nameOf } from "./names"
import { search } from "./search"
import { blank, copied, starter, took } from "./templates"
import { useKept } from "./things"
import { filled, nameOfForm, TriggerForm, type Filled } from "./trigger-form"

/** What wears them, in words. */
export const wornFor = (rules: readonly AccessoryRule[], id: TriggerId) => rules.filter((rule) => rule.id !== "none" && rule.when.includes(id)).map((rule) => nameOf(rule.id))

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
                      {on && !asleep && <span className="worn">{t.now}</span>}
                      {asleep && <span className="worn asleep">{t.triggers.off}</span>}
                      {error && !asleep && <span className="worn bad">!</span>}
                    </span>
                    <span className="hint">{error ? `${t.triggers.broken} ${error}` : things.length > 0 ? things.join(", ") : t.triggers.wearsNothing}</span>
                  </button>
                  {isOwn(id) && (
                    <label>
                      <input type="checkbox" checked={!asleep} onChange={() => onChange({ triggersOff: asleep ? off.filter((other) => other !== id) : [...off, id] })} />
                      {t.triggers.enabled}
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
  const kept = useKept(own.map(({ id }) => id).join()).triggers
  const gone = (Object.keys(kept) as OwnId[]).filter((id) => !own.some((trigger) => trigger.id === id))
  return (
    <>
      <p className="hint">{t.triggers.hint}</p>
      <div className="line fields">
        <input type="search" className="grow" aria-label={t.triggers.find} placeholder={t.triggers.search} value={typed} onChange={(e) => setTyped(e.target.value)} />
        <button className="primary" onClick={() => onOpen(null)}>
          {t.newTrigger}
        </button>
      </div>
      {list(t.triggers.own, own)}
      {own.length === 0 && !typed && <p className="hint">{t.triggers.noOwn}</p>}
      {gone.length > 0 && !typed && (
        <section>
          <h2>{t.removed}</h2>
          <ul className="apps">
            {gone.map((id) => (
              <li key={id}>
                <span>{kept[id]}</span>
                <button onClick={() => void invoke("restore_trigger", { id }).then(() => setFailure(null), (e) => setFailure(String(e)))}>{t.restore}</button>
              </li>
            ))}
          </ul>
          {failure && <p role="alert">{failure}</p>}
        </section>
      )}
      {list(t.triggers.builtIn, triggers.filter(({ id }) => !isOwn(id)))}
    </>
  )
}

type Draft = Filled | { code: string }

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
  /** Its name, if some letters of it were typed already. */
  name?: string
  /** It is one of the user's own that is turned off, and how to turn it on. */
  off: boolean
  onOff: (off: boolean) => void
  /** Whoever leaves can save it from there. False if that did not work. */
  keeper: RefObject<() => Promise<boolean>>
  /** Something is written that is not saved. */
  onDraft: (unsaved: boolean) => void
}

/** One trigger: its form or its code. Those of the app can be read and copied. */
export function TriggerPage({ id, triggers, rules, onSaved, onDeleted, onCopy, start, name = "", off, onOff, keeper, onDraft }: Props) {
  const [draft, setDraft] = useState<Draft | null>(id ? null : start !== undefined ? { code: start } : { name, form: blank("app-open") })
  const [failure, setFailure] = useState<string | null>(null)
  const [changed, setChanged] = useState(start !== undefined)
  const now = triggers.find((trigger) => trigger.id === id)
  const mine = id === null || isOwn(id)

  useEffect(() => onDraft(changed), [changed, onDraft])
  useEffect(() => {
    if (!id) return
    let there = true
    invoke<{ text: string; form: [string, Template] | null }>("read_trigger", { id }).then(
      ({ text, form }) => there && setDraft(form ? filled(form) : { code: text }),
      (e) => there && setFailure(String(e)),
    )
    return () => void (there = false)
  }, [id])

  const edit = (next: Draft) => {
    setDraft(next)
    setChanged(true)
    setFailure(null)
  }
  const textOf = (draft: Draft) => ("code" in draft ? Promise.resolve(draft.code) : invoke<string>("write_template", { name: nameOfForm(draft), template: draft.form }))
  const save = async (): Promise<boolean> => {
    if (!draft) return false
    try {
      const saved = await invoke<OwnId>("save_trigger", { id, text: await textOf(draft) })
      if ("form" in draft) took(draft.form)
      setChanged(false)
      setFailure(null)
      onSaved(saved)
      return true
    } catch (e) {
      setFailure(String(e))
      return false
    }
  }
  const latest = useRef(save)
  latest.current = save
  useEffect(() => void (keeper.current = () => latest.current()), [keeper])
  const drop = async () => {
    if (!id || !isOwn(id)) return
    await invoke("delete_trigger", { id }).then(
      () => onDeleted(id),
      (e) => setFailure(String(e)),
    )
  }
  const things = id ? wornFor(rules, id) : []
  const kept = useKept(id).triggers
  /** The version before the last edit of Claude Code. */
  const restore = async () => {
    try {
      await invoke("restore_trigger", { id })
      const { text, form } = await invoke<{ text: string; form: [string, Template] | null }>("read_trigger", { id })
      setDraft(form ? filled(form) : { code: text })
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
          <p>{t.triggers.broken}</p>
          <code>{now.error}</code>
        </section>
      )}
      {id && isOwn(id) && (
        <label className="line">
          <input type="checkbox" checked={!off} onChange={() => onOff(!off)} />
          {t.triggers.enabled}
        </label>
      )}
      {draft && "form" in draft && (
        <section className="column">
          <TriggerForm value={draft} onChange={edit} />
        </section>
      )}
      {draft && "code" in draft && (
        <section className="column">
          <textarea aria-label={t.triggers.code} className="code" spellCheck={false} autoCapitalize="off" autoCorrect="off" readOnly={!mine} value={draft.code} onChange={(e) => edit({ code: e.target.value })} />
          {now && now.said.length > 0 && (
            <pre className="said" aria-label={t.triggers.said}>
              {now.said.join("\n")}
            </pre>
          )}
        </section>
      )}
      {draft && (
        <div className="line choice wrap">
          {mine ? (
            <>
              <button className="primary" disabled={!changed && id !== null} onClick={() => void save()}>
                {t.triggers.save}
              </button>
              {"form" in draft && (
                <button onClick={() => void textOf(id || draft.name || !("apps" in draft.form) || draft.form.apps.length > 0 ? draft : { code: starter() }).then((code) => edit({ code }), (e) => setFailure(String(e)))}>{t.triggers.write}</button>
              )}
              {id && isOwn(id) && id in kept && (
                <button title={t.triggers.before} onClick={() => void restore()}>
                  {t.restoreBefore}
                </button>
              )}
              {id && (
                <Danger sure={t.sure} onGo={() => void drop()}>
                  {t.remove}
                </Danger>
              )}
            </>
          ) : (
            <button className="primary" onClick={() => "code" in draft && onCopy(now ? copied(draft.code, now.name) : draft.code)}>{t.triggers.copy}</button>
          )}
        </div>
      )}
      {draft && "code" in draft && <Library />}
      {!mine && <p className="hint">{t.triggers.readOnly}</p>}
      {things.length > 0 && <p className="hint">{t.triggers.wears(things.join(", "))}</p>}
      {id && isOwn(id) && things.length === 0 && <p className="hint">{t.triggers.unused}</p>}
    </>
  )
}

/** What a script can read and do. */
export const Library = () => (
  <details>
    <summary>{t.triggers.library}</summary>
    <dl className="library">
      {t.triggers.calls.map(([code, what]) => (
        <div key={code}>
          <dt>
            <code>{code}</code>
          </dt>
          <dd className="hint">{what}</dd>
        </div>
      ))}
    </dl>
    <p className="hint">{t.triggers.limits}</p>
  </details>
)
