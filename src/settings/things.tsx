import { invoke } from "@tauri-apps/api/core"
import { useEffect, useState } from "react"

import type { Skin } from "../cat/coats"
import { stillOf, type OwnThing, type OwnThings } from "../cat/own"
import { TRIAL_MS } from "../cat/poses"
import type { ThingId } from "../cat/things"
import { Editor } from "../editor/editor"
import { blank, copyOf, freeName, SIMPLE, TAKES } from "../editor/model"
import type { Session } from "../editor/session"
import { Stage } from "../editor/stage"
import { isOwn, type AccessoryId, type AccessoryRule, type Active, type DrawnId, type Opened, type OwnId, type PrizeId, type Trigger, type TriggerId } from "../rules"
import { t } from "../texts"
import { Combo } from "./combo"
import { choose, homeOf, isAlways, isAsCame, toggleEvent, wornOn } from "./edit"
import { nameOf } from "./names"
import { drawnThing, privateOf } from "./own-things"
import { Preview } from "./preview"
import { PrivateSection } from "./private-triggers"
import { Instead } from "./wardrobe"

interface Kept {
  things: Readonly<Partial<Record<DrawnId, string>>>
  triggers: Readonly<Partial<Record<OwnId, string>>>
  /** The triggers that only these things have. */
  privates: Readonly<Partial<Record<DrawnId, string>>>
}
/** What can be brought back, by its name, and again after each change. */
export function useKept(...changed: unknown[]): Kept {
  const [kept, setKept] = useState<Kept>({ things: {}, triggers: {}, privates: {} })
  useEffect(() => {
    let there = true
    void invoke<Kept | null>("kept").then((kept) => there && kept && setKept(kept), () => {})
    return () => void (there = false)
  }, changed)
  return kept
}

interface ListProps {
  things: OwnThings
  /** What is wrong with the files that cannot be read. */
  broken: Readonly<Partial<Record<DrawnId, string>>>
  rules: readonly AccessoryRule[]
  triggers: readonly Trigger[]
  skin: Skin
  opened: Opened
  /** When a prize comes, in words. */
  comes: (id: PrizeId, brief?: boolean) => string
  onOpen: (id: DrawnId) => void
  /** Another one is begun with this. */
  onNew: (thing: OwnThing) => void
  /** The text of a .kitty file. */
  onFile: (text: string) => void
  onError: (error: string) => void
}

/** The triggers of a thing in words. */
const whenOf = (rules: readonly AccessoryRule[], triggers: readonly Trigger[], id: DrawnId) =>
  [...(rules.find((rule) => rule.id === id)?.when ?? []).map((when) => triggers.find((trigger) => trigger.id === when)?.name ?? when), ...(privateOf(id)?.triggers ?? []).map(({ name }) => name)].join(", ")

export function Things({ things, broken, rules, triggers, skin, opened, comes, onOpen, onNew, onFile, onError }: ListProps) {
  const kept = useKept(things).things
  /** What is under the buttons: where a new thing goes, or the ready ones to begin with. */
  const [asks, setAsks] = useState<"where" | "ready" | null>(null)
  const start = (thing: OwnThing) => onNew({ ...thing, name: freeName(thing.name, Object.values(things).map((thing) => thing!.name)) })
  const ids = Object.keys(things).filter(isOwn)
  const bad = (Object.keys(broken) as DrawnId[]).filter((id) => !(id in things))
  const gone = Object.keys(kept).filter(isOwn).filter((id) => !(id in things) && !(id in broken))
  return (
    <>
      <p className="hint">{t.own.hint}</p>
      <div className="tabs">
        <button aria-expanded={asks === "where"} onClick={() => setAsks(asks === "where" ? null : "where")}>
          {t.own.create}
        </button>
        <button aria-expanded={asks === "ready"} onClick={() => setAsks(asks === "ready" ? null : "ready")}>
          {t.own.fromReady}
        </button>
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
      {asks === "where" && (
        <section>
          <h2>{t.own.where}</h2>
          <div className="tabs">
            {TAKES.map((part) => (
              <button key={part} onClick={() => start(blank(part))}>
                {t.parts[part]}
              </button>
            ))}
          </div>
          <p className="hint below">{t.own.whereHint}</p>
        </section>
      )}
      {asks === "ready" && (
        <section>
          <h2>{t.own.startWith}</h2>
          <div className="tiles">
            {SIMPLE.filter((id) => opened(id)).map((id: ThingId) => (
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
                <span className="name">{nameOf(id)}</span>
                <span className="hint">{broken[id] ? `${t.own.oldWorks} ${broken[id]}` : whenOf(rules, triggers, id) || t.own.noTriggers}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <section>
        <h2>{t.own.theirs}</h2>
        <p className="hint">{t.own.theirsHint}</p>
        <div className="tiles">
          {SIMPLE.map((id) => {
            const locked = !opened(id)
            const title = [nameOf(id), locked ? comes(id, true) : (id in things || privateOf(id)) && t.own.changed].filter(Boolean).join(": ")
            return (
              <button key={id} className={["tile pick", locked && "locked", !locked && (id in things || privateOf(id)) && "changed"].filter(Boolean).join(" ")} aria-label={title} title={title} aria-disabled={locked} onClick={() => !locked && onOpen(id)}>
                <Preview wear={[id]} {...skin} locked={locked} />
              </button>
            )
          })}
        </div>
      </section>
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
  active: Active
  triggers: readonly Trigger[]
  system: boolean
  opened: Opened
  onRules: (rules: AccessoryRule[]) => void
  /** Makes a new trigger for it, that others can have, too. */
  onTrigger: () => void
  /** The whole thing is another one: the work on it begins anew. */
  onRestored: (id: DrawnId) => void
  onDeleted: (id: DrawnId) => void
  onError: (error: string) => void
}

export function ThingPage({ session, things, rules, worn, active, triggers, system, opened, onRules, onTrigger, onRestored, onDeleted, onError }: PageProps) {
  const { id } = session
  const own = id === null || isOwn(id)
  const privates = id ? privateOf(id) : undefined
  const kept = useKept(things, privates)
  const [sure, setSure] = useState(false)
  const [file, setFile] = useState<string | null>(null)
  const [tried, setTried] = useState(session.tried)
  useEffect(() => {
    const timer = setTimeout(() => setTried(0), Math.max(0, tried - Date.now()))
    return () => clearTimeout(timer)
  }, [tried])
  // Before the app has told of it a new one is as it was begun, after that it can only be taken away.
  session.known ||= id !== null && (!own || id in things)
  const thing = session.known ? drawnThing(id!, opened) : session.opened
  if (!thing) return <p className="hint">{t.noThing}</p>
  /** Whoever takes the file takes what is on the canvas. */
  const saved = async (then: (id: DrawnId) => Promise<unknown>) => {
    if (!(await session.flush()) || !(await session.script()) || !session.id) return
    await then(session.id).catch((e) => onError(String(e)))
  }
  const rule = rules.find((rule) => rule.id === id)
  const always = isAlways(rules, id)
  /** The parts where something else is on, each thing once. */
  const instead = rule ? [...new Map(rule.parts.map((part) => [wornOn(rules, worn, part), part])).values()] : []
  const known = (id: TriggerId) => triggers.find((trigger) => trigger.id === id)
  const never = !rule?.when.length && !privates?.triggers.length
  const drop = () => {
    if (!id) return
    if (!sure) return setSure(true)
    // The editor saves as it goes, and would bring it back.
    session.stopped = true
    void session.flush().then(() => invoke("delete_thing", { id })).then(() => onDeleted(id), (e) => {
      session.stopped = false
      onError(String(e))
    })
  }
  const buttons = (id: DrawnId) => (
    <>
      <button onClick={() => void saved((id) => invoke<string>("export_thing", { id, named: own ? null : session.now }).then(setFile))}>{t.own.saveFile}</button>
      {id in kept.things && (
        <button title={t.triggers.before} onClick={() => void saved((id) => invoke("restore_thing", { id }).then(() => onRestored(id)))}>
          {t.restoreBefore}
        </button>
      )}
      {own ? (
        <button onClick={drop}>{sure ? t.sure : t.remove}</button>
      ) : (
        <button title={t.own.resetHint} disabled={!(id in things) && !privates && (!rule || isAsCame(rule))} onClick={drop}>
          {sure ? t.own.resetSure : t.own.reset}
        </button>
      )}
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
        {rule && (
          <Combo
            label={t.list.when(nameOf(rule.id))}
            placeholder={t.list.add}
            choices={[...triggers].filter(({ id }) => id !== "always").sort((a, b) => Number(isOwn(b.id)) - Number(isOwn(a.id))).map(({ id, name }) => ({ id, name, mark: isOwn(id) ? t.list.mine : undefined }))}
            picked={rule.when.filter((id) => id !== "always" && (isOwn(id) || known(id))).map((id) => ({ id, name: known(id)?.name ?? t.list.gone(id), gone: !known(id) }))}
            onToggle={(event) => onRules(toggleEvent(rules, rule.id, event))}
            more={{ title: `+ ${t.newTrigger}`, onPick: () => void saved(async () => onTrigger()) }}
          />
        )}
        {(!id || never) && <p className="hint now">{id ? t.own.notWorn : t.own.firstEdit}</p>}
        <div className="tabs below">
          <button
            disabled={!id}
            title={t.own.tryOnHint}
            onClick={() => void saved((id) => invoke("try_on", { id, look: session.look }).then(() => setTried((session.tried = Date.now() + TRIAL_MS))))}
          >
            {tried > 0 ? t.own.trying : t.own.tryOn}
          </button>
        </div>
      </section>
      {id && <PrivateSection key={id} id={id} session={session} now={privates} kept={id in kept.privates} onError={onError} />}
    </Editor>
  )
}

interface Offered {
  name: string
  text: string
  /** It waits for an app of another system. */
  foreign: boolean
}
/** What look_at_kitty says of a file. */
export interface Offer {
  thing: OwnThing
  /** The names of the app's own triggers. */
  when: string[]
  triggers: Offered[]
  /** The file with those that only this thing has. */
  private: Offered | null
}

/** A thing from a file. Nothing of it is kept or run until it is added. */
export function OfferPage({ offer, triggers, skin, onAdd }: { offer: Offer; triggers: readonly Trigger[]; skin: Skin; onAdd: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false)
  const { thing, when } = offer
  const codes = [...offer.triggers, ...(offer.private ? [{ ...offer.private, name: t.own.private }] : [])]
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
      {codes.length > 0 && (
        <section>
          <h2>{t.own.triggersIn}</h2>
          <p className="hint">{t.own.notYet} {t.blind}</p>
          {codes.map(({ name, text, foreign }, i) => (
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
