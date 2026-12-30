import { invoke } from "@tauri-apps/api/core"
import { useEffect, useRef, useState } from "react"

import type { Session } from "../editor/session"
import type { DrawnId, PrivateTriggers, Template } from "../rules"
import { t } from "../texts"
import { blank, bodyOf, FORMS, formOf, nameFor, starter, type Form } from "./templates"
import { TriggerForm } from "./trigger-form"
import { Library, NAME_LENGTH } from "./triggers"

/** The rest of a word may still come. */
const SAVE_MS = 700

interface Props {
  id: DrawnId
  session: Session
  /** How they are now, once the app has read them. */
  now?: PrivateTriggers
  /** There is one that can be brought back. */
  kept: boolean
  onError: (error: string) => void
}

/** The file with the triggers that only this thing has. It keeps itself, as the picture does. */
export function PrivateSection({ id, session, now, kept, onError }: Props) {
  /** Null until it is read. */
  const [text, setText] = useState<string | null>(null)
  const [form, setForm] = useState<{ name: string; form: Template } | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [sure, setSure] = useState(false)
  const written = useRef<string | null>(null)
  const saved = useRef<string | null>(null)

  const read = () =>
    invoke<string>("read_private", { id }).then(
      (text) => {
        written.current = saved.current = text
        setText(text)
        setFailure(null)
      },
      (e) => setFailure(String(e)),
    )
  useEffect(() => void read(), [id])

  const save = async (): Promise<boolean> => {
    const text = written.current
    if (text === null || text === saved.current || session.stopped) return true
    try {
      await invoke("save_private", { id, text })
      saved.current = text
      setFailure(null)
      // Something may have been typed meanwhile.
      return save()
    } catch (e) {
      setFailure(String(e))
      return false
    }
  }
  useEffect(() => {
    session.script = save
    return () => void save()
  }, [session, id])
  useEffect(() => {
    if (text === null || text === saved.current) return
    const timer = setTimeout(() => void save(), SAVE_MS)
    return () => clearTimeout(timer)
  }, [text])

  const write = (next: string) => {
    written.current = next
    setText(next)
    setSure(false)
  }
  const add = async ({ name, form }: { name: string; form: Template }) => {
    try {
      const one = bodyOf(await invoke<string>("write_template", { name: name.trim() || nameFor(form).slice(0, NAME_LENGTH), template: form }))
      const before = (written.current ?? "").trimEnd()
      write(before ? `${before}\n\n${one}` : one)
      setForm(null)
      setFailure(null)
      await save()
    } catch (e) {
      setFailure(String(e))
    }
  }
  const drop = async () => {
    if (!sure) return setSure(true)
    write("")
    await save()
  }

  if (text === null) return failure && <p role="alert">{failure}</p>
  const has = text.trim() !== ""
  return (
    <section className="column">
      <h2>{t.own.private}</h2>
      <p className="hint">{t.own.privateHint}</p>
      {has && now && !now.error && (
        <p className="hint now">
          {now.triggers.length === 0 && t.own.privateOrders}
          {now.triggers.map(({ name, on }, i) => (
            <span key={i} className="private">
              {name}
              {on && <span className="worn">{t.now}</span>}
            </span>
          ))}
        </p>
      )}
      {has && now?.error && (
        <div className="notice error" role="alert">
          <p>{t.triggers.broken}</p>
          <code>{now.error}</code>
        </div>
      )}
      {failure && (
        <div className="notice error" role="alert">
          <code>{failure}</code>
        </div>
      )}
      {has && <textarea aria-label={t.own.privateCode} className="code" spellCheck={false} autoCapitalize="off" autoCorrect="off" value={text} onChange={(e) => write(e.target.value)} onBlur={() => void save()} />}
      {has && now && now.said.length > 0 && (
        <pre className="said" aria-label={t.triggers.said}>
          {now.said.join("\n")}
        </pre>
      )}
      {form && (
        <div className="column">
          <label className="column">
            {t.triggers.when}
            <select value={formOf(form.form)} onChange={(e) => setForm({ ...form, form: blank(e.target.value as Form) })}>
              {FORMS.map((id) => (
                <option key={id} value={id}>
                  {t.forms.kinds[id]}
                </option>
              ))}
            </select>
          </label>
          <TriggerForm key={form.form.kind} form={form.form} onChange={(next) => setForm({ ...form, form: next })} />
          <label className="column">
            {t.triggers.name}
            <input type="text" maxLength={NAME_LENGTH} placeholder={nameFor(form.form)} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
        </div>
      )}
      <div className="tabs">
        {form ? (
          <>
            <button onClick={() => void add(form)}>{t.own.add}</button>
            <button onClick={() => setForm(null)}>{t.own.cancel}</button>
          </>
        ) : (
          <>
            {!has && (
              <button
                onClick={() => {
                  write(starter())
                  void save()
                }}
              >
                {t.own.privateFile}
              </button>
            )}
            <button onClick={() => setForm({ name: "", form: blank("app-open") })}>{t.own.privateForm}</button>
            {has && <button onClick={() => void drop()}>{sure ? t.sure : t.own.privateDrop}</button>}
            {kept && (
              <button title={t.triggers.before} onClick={() => void save().then(async (ok) => void (ok && (await invoke("restore_private", { id }).then(read, (e) => onError(String(e))))))}>
                {t.restoreBefore}
              </button>
            )}
          </>
        )}
      </div>
      {has && <Library />}
    </section>
  )
}
