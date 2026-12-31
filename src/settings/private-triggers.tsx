import { invoke } from "@tauri-apps/api/core"
import { useEffect, useRef, useState } from "react"

import type { Session } from "../editor/session"
import type { DrawnId, PrivateTriggers } from "../rules"
import { t } from "../texts"
import { Danger } from "./danger"
import { blank, bodyOf, starter, took } from "./templates"
import { nameOfForm, TriggerForm, type Filled } from "./trigger-form"
import { Library } from "./triggers"

const FIRST: Filled = { name: "", form: blank("app-open") }
/** The rest of a word may still come. */
const SAVE_MS = 700

interface Props {
  /** Null: a new thing that is not saved yet. It is, with its first trigger. */
  id: DrawnId | null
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
  const [text, setText] = useState<string | null>(id ? null : "")
  const [form, setForm] = useState<Filled | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const written = useRef(text)
  const saved = useRef(text)

  const read = () => {
    if (!id) return
    const before = written.current
    void invoke<string>("read_private", { id }).then(
      (text) => {
        // Something was typed meanwhile: that is kept.
        if (written.current !== before || written.current !== saved.current) return
        written.current = saved.current = text
        setText(text)
        setFailure(null)
      },
      (e) => setFailure(String(e)),
    )
  }
  // Also when somebody else has changed it, as Claude Code does.
  useEffect(read, [id, now])

  /** One at a time: an older text must not come after a newer one. */
  const going = useRef<Promise<boolean> | null>(null)
  const save = (): Promise<boolean> => (going.current ??= keep().finally(() => (going.current = null)))
  const keep = async (): Promise<boolean> => {
    const text = written.current
    if (text === null || text === saved.current || session.stopped) return true
    // What is wrong with the thing itself is told beside it.
    if (!session.id && !(await session.make())) return false
    try {
      await invoke("save_private", { id: session.id, text })
      saved.current = text
      session.scripted = text.trim() !== ""
      setFailure(null)
      // Something may have been typed meanwhile.
      return keep()
    } catch (e) {
      setFailure(String(e))
      return false
    }
  }
  useEffect(() => {
    session.script = save
    const last = () => void save()
    addEventListener("pagehide", last)
    return () => {
      removeEventListener("pagehide", last)
      last()
    }
  }, [session, id])
  useEffect(() => {
    if (text === null || text === saved.current) return
    const timer = setTimeout(() => void save(), SAVE_MS)
    return () => clearTimeout(timer)
  }, [text])

  const write = (next: string) => {
    written.current = next
    setText(next)
  }
  const add = async (form: Filled): Promise<boolean> => {
    try {
      const one = bodyOf(await invoke<string>("write_template", { name: nameOfForm(form), template: form.form }))
      const before = (written.current ?? "").trimEnd()
      write(before ? `${before}\n\n${one}` : one)
      setForm(null)
      setFailure(null)
      took(form.form)
      return save()
    } catch (e) {
      setFailure(String(e))
      return false
    }
  }
  useEffect(() => {
    session.adding = form && form !== FIRST ? () => add(form) : null
    return () => void (session.adding = null)
  }, [session, form])
  const drop = async () => {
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
          <TriggerForm value={form} onChange={setForm} />
        </div>
      )}
      <div className="tabs">
        {form ? (
          <>
            <button className="primary" onClick={() => void add(form)}>{t.own.add}</button>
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
            <button onClick={() => setForm(FIRST)}>{t.own.privateForm}</button>
                        {kept && (
              <button title={t.triggers.before} onClick={() => void save().then(async (ok) => void (ok && (await invoke("restore_private", { id }).then(read, (e) => onError(String(e))))))}>
                {t.restoreBefore}
              </button>
            )}
            {has && (
              <Danger sure={t.sure} onGo={() => void drop()}>
                {t.own.privateDrop}
              </Danger>
            )}
          </>
        )}
      </div>
      {has && <Library />}
    </section>
  )
}
