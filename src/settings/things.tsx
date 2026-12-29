import { invoke } from "@tauri-apps/api/core"
import { useEffect, useState } from "react"

import type { Skin } from "../cat/coats"
import { stillOf, type OwnThing, type OwnThings } from "../cat/own"
import { TRIAL_MS } from "../cat/poses"
import type { ThingId } from "../cat/things"
import { Editor } from "../editor/editor"
import { blank, blankDesk, copyOf, freeName, SIMPLE } from "../editor/model"
import type { Session } from "../editor/session"
import { Stage } from "../editor/stage"
import { isOwn, type AccessoryId, type AccessoryRule, type OwnId, type Trigger, type TriggerId } from "../rules"
import { t } from "../texts"
import { choose, homeOf, isAlways, toggleEvent, wornOn } from "./edit"
import { nameOf } from "./names"
import { Preview } from "./preview"
import { Instead } from "./wardrobe"

type Kept = Readonly<Partial<Record<OwnId, string>>>
/** What can be brought back, by its name, and again after each change. */
export function useKept(changed: unknown, which: "things" | "triggers" = "things"): Kept {
  const [kept, setKept] = useState<Kept>({})
  useEffect(() => {
    let there = true
    void invoke<[Kept, Kept] | null>("kept").then((kept) => there && setKept(kept?.[which === "things" ? 0 : 1] ?? {}), () => {})
    return () => void (there = false)
  }, [changed, which])
  return kept
}

interface ListProps {
  things: OwnThings
  /** What is wrong with the files that cannot be read. */
  broken: Readonly<Partial<Record<OwnId, string>>>
  rules: readonly AccessoryRule[]
  triggers: readonly Trigger[]
  skin: Skin
  onOpen: (id: OwnId) => void
  /** Another one is begun with this. */
  onNew: (thing: OwnThing) => void
  /** The text of a .kitty file. */
  onFile: (text: string) => void
  onError: (error: string) => void
}

/** The triggers of a thing in words. */
const whenOf = (rules: readonly AccessoryRule[], triggers: readonly Trigger[], id: OwnId) =>
  (rules.find((rule) => rule.id === id)?.when ?? []).map((when) => triggers.find((trigger) => trigger.id === when)?.name ?? when).join(", ")

export function Things({ things, broken, rules, triggers, skin, onOpen, onNew, onFile, onError }: ListProps) {
  const kept = useKept(things)
  const [ready, setReady] = useState(false)
  const start = (thing: OwnThing) => onNew({ ...thing, name: freeName(thing.name, Object.values(things).map(({ name }) => name)) })
  const ids = Object.keys(things).filter(isOwn)
  const bad = (Object.keys(broken) as OwnId[]).filter((id) => !(id in things))
  const gone = (Object.keys(kept) as OwnId[]).filter((id) => !(id in things) && !(id in broken))
  return (
    <>
      <p className="hint">{t.own.hint}</p>
      <div className="tabs">
        <button onClick={() => start(blank())}>{t.own.create}</button>
        <button onClick={() => start(blankDesk())}>{t.own.createDesk}</button>
        {ids.length > 0 && (
          <button aria-expanded={ready} onClick={() => setReady(!ready)}>
            {t.own.fromReady}
          </button>
        )}
        <label className="button">
          {t.own.openFile}
          <input
            type="file"
            accept=".kitty"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              // The same one can be chosen again.
              e.target.value = ""
              void file?.text().then(onFile, (e) => onError(String(e)))
            }}
          />
        </label>
      </div>
      {(ready || ids.length === 0) && (
        <section>
          <h2>{ids.length > 0 ? t.own.startWith : t.own.orStart}</h2>
          <div className="tiles">
            {SIMPLE.map((id: ThingId) => (
              <button key={id} className="tile pick" aria-label={nameOf(id)} title={nameOf(id)} onClick={() => start(copyOf(id))}>
                <Preview wear={[id]} {...skin} />
              </button>
            ))}
          </div>
        </section>
      )}
      {ids.length > 0 && (
        <ul className="apps triggers">
          {ids.map((id) => (
            <li key={id}>
              <Preview wear={[id]} {...skin} />
              <button className="what" onClick={() => onOpen(id)}>
                <span className="name">{things[id].name}</span>
                <span className="hint">{broken[id] ? `${t.own.oldWorks} ${broken[id]}` : whenOf(rules, triggers, id) || t.own.noTriggers}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {bad.length > 0 && (
        <section>
          <h2>{t.own.unreadable}</h2>
          <ul className="apps">
            {bad.map((id) => (
              <li key={id}>
                <span className="grow">
                  <code>{id}.json</code>
                  <span className="hint"> {broken[id]}</span>
                </span>
                <button onClick={() => void invoke("delete_thing", { id }).catch((e) => onError(String(e)))}>{t.remove}</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {gone.length > 0 && (
        <section>
          <h2>{t.removed}</h2>
          <ul className="apps">
            {gone.map((id) => (
              <li key={id}>
                <span>{kept[id]}</span>
                <button onClick={() => void invoke("restore_thing", { id }).catch((e) => onError(String(e)))}>{t.restore}</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

interface PageProps {
  session: Session
  things: OwnThings
  rules: readonly AccessoryRule[]
  /** What is on now, and the conditions that hold. */
  worn: readonly AccessoryId[]
  active: ReadonlySet<TriggerId>
  triggers: readonly Trigger[]
  system: boolean
  onRules: (rules: AccessoryRule[]) => void
  /** To the list where its triggers are picked. */
  onWhen: () => void
  /** The whole thing is another one: the work on it begins anew. */
  onRestored: (id: OwnId) => void
  onDeleted: () => void
  onError: (error: string) => void
}

export function ThingPage({ session, things, rules, worn, active, triggers, system, onRules, onWhen, onRestored, onDeleted, onError }: PageProps) {
  const { id } = session
  const kept = useKept(things)
  const [sure, setSure] = useState(false)
  const [file, setFile] = useState<string | null>(null)
  const [tried, setTried] = useState(session.tried)
  useEffect(() => {
    const timer = setTimeout(() => setTried(0), Math.max(0, tried - Date.now()))
    return () => clearTimeout(timer)
  }, [tried])
  // Before the app has told of it a new one is as it was begun, after that it can only be taken away.
  session.known ||= id !== null && id in things
  const thing = session.known ? things[id!] : session.opened
  if (!thing) return <p className="hint">{t.noThing}</p>
  /** Whoever takes the file takes what is on the canvas. */
  const saved = async (then: (id: OwnId) => Promise<unknown>) => {
    if (!(await session.flush()) || !session.id) return
    await then(session.id).catch((e) => onError(String(e)))
  }
  const rule = rules.find((rule) => rule.id === id)
  const always = isAlways(rules, id)
  /** The parts where something else is on, each thing once. */
  const instead = rule ? [...new Map(rule.parts.map((part) => [wornOn(rules, worn, part), part])).values()] : []
  const others = rule && id && whenOf([{ ...rule, when: rule.when.filter((event) => event !== "always") }], triggers, id)
  const buttons = (id: OwnId) => (
    <>
      <button onClick={() => void saved((id) => invoke<string>("export_thing", { id }).then(setFile))}>{t.own.saveFile}</button>
      {id in kept && (
        <button title={t.triggers.before} onClick={() => void saved((id) => invoke("restore_thing", { id }).then(() => onRestored(id)))}>
          {t.restoreBefore}
        </button>
      )}
      <button
        onClick={() => {
          if (!sure) return setSure(true)
          // The editor saves as it goes, and would bring it back.
          session.stopped = true
          void session.flush().then(() => invoke("delete_thing", { id })).then(onDeleted, (e) => {
            session.stopped = false
            onError(String(e))
          })
        }}
      >
        {sure ? t.sure : t.remove}
      </button>
      {file && (
        <p className="hint" role="status">
          {t.own.saved} <code>{file}</code>
        </p>
      )}
    </>
  )
  return (
    <Editor session={session} thing={thing} system={system} end={id && buttons(id)}>
      <section>
        <h2>{t.own.when}</h2>
        <label className="line">
          <input type="checkbox" disabled={!rule} checked={always} onChange={() => rule && onRules(always ? toggleEvent(rules, rule.id, "always") : choose(rules, homeOf(rule), rule.id))} />
          {t.own.always}
        </label>
        {always && instead.map((part) => <Instead key={part} part={part} chosen={id} rules={rules} worn={worn} active={active} triggers={triggers} />)}
        {!id ? (
          <p className="hint now">{t.own.firstEdit}</p>
        ) : (
          (others || !always) && <p className="hint now">{others ? t.own.triggers(others) : t.own.notWorn}</p>
        )}
        <div className="tabs below">
          <button
            disabled={!rule}
            title={t.own.tryOnHint}
            onClick={() => void saved((id) => invoke("try_on", { id, look: session.look }).then(() => setTried((session.tried = Date.now() + TRIAL_MS))))}
          >
            {tried > 0 ? t.own.trying : t.own.tryOn}
          </button>
          <button disabled={!rule} onClick={onWhen}>
            {t.own.pick}
          </button>
        </div>
      </section>
    </Editor>
  )
}

/** What look_at_kitty says of a file. */
export interface Offer {
  thing: OwnThing
  /** The names of the app's own triggers. */
  when: string[]
  triggers: { name: string; text: string; foreign: boolean }[]
}

/** A thing from a file. Nothing of it is kept or run until it is added. */
export function OfferPage({ offer, triggers, skin, onAdd }: { offer: Offer; triggers: readonly Trigger[]; skin: Skin; onAdd: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false)
  const { thing, when } = offer
  return (
    <>
      <section className="card">
        <Stage thing={thing} look={thing.looks[0].id} move={null} fill={1} pose="sits" {...skin} />
        <div className="far">
          <h2>{thing.name}</h2>
          <div className="tabs">
            {thing.looks.length > 1 && thing.looks.map((look) => <Preview key={look.id} wear={["my-new"]} own={{ "my-new": stillOf(thing, look.id) }} {...skin} />)}
          </div>
          {when.length > 0 && <p className="hint">{t.own.wornWhen(when.map((id) => triggers.find((trigger) => trigger.id === id)?.name ?? id).join(", "))}</p>}
        </div>
      </section>
      {offer.triggers.length > 0 && (
        <section>
          <h2>{t.own.triggersIn}</h2>
          <p className="hint">{t.own.notYet} {t.blind}</p>
          {offer.triggers.map(({ name, text, foreign }, i) => (
            <details key={i}>
              <summary>{name}</summary>
              {foreign && <p className="hint">{t.own.foreign}</p>}
              <textarea aria-label={t.own.codeOf(name)} className="code" readOnly value={text} />
            </details>
          ))}
        </section>
      )}
      <div className="line">
        <button
          disabled={busy}
          onClick={() => {
            setBusy(true)
            void onAdd().finally(() => setBusy(false))
          }}
        >
          {t.own.add}
        </button>
      </div>
    </>
  )
}
