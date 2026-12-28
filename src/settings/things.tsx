import { invoke } from "@tauri-apps/api/core"
import { useEffect, useRef, useState } from "react"

import type { Skin } from "../cat/coats"
import { stillOf, type OwnThing, type OwnThings } from "../cat/own"
import { THINGS, type ThingId } from "../cat/things"
import { Editor } from "../editor/editor"
import { blank, blankDesk, copyOf, freeName, SIMPLE } from "../editor/model"
import { Stage } from "../editor/stage"
import { isOwn, type AccessoryId, type AccessoryRule, type OwnId, type Trigger, type TriggerId } from "../rules"
import { choose, chosen, homeOf, toggleEvent, wornOn } from "./edit"
import { Preview } from "./preview"
import { Instead } from "./wardrobe"

/** What can be brought back, and again after each change. */
export function useKept(changed: unknown, which: "things" | "triggers" = "things"): readonly OwnId[] {
  const [kept, setKept] = useState<readonly OwnId[]>([])
  useEffect(() => {
    let there = true
    void invoke<[OwnId[], OwnId[]] | null>("kept").then((kept) => there && setKept(kept?.[which === "things" ? 0 : 1] ?? []), () => {})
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
  const gone = kept.filter((id) => !(id in things) && !(id in broken))
  return (
    <>
      <p className="hint">Нарисуй вещь сам: котик будет носить её всегда или когда сработает выбранный триггер. Готовую можно сохранить в файл .kitty и отдать другому.</p>
      <div className="tabs">
        <button onClick={() => start(blank())}>Новая вещь</button>
        <button onClick={() => start(blankDesk())}>Новая клавиатура</button>
        {ids.length > 0 && (
          <button aria-expanded={ready} onClick={() => setReady(!ready)}>
            Из готовой
          </button>
        )}
        <label className="button">
          Открыть файл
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
          <h2>{ids.length > 0 ? "С какой начать" : "Или начни с готовой"}</h2>
          <div className="tiles">
            {SIMPLE.map((id: ThingId) => (
              <button key={id} className="tile pick" aria-label={THINGS[id].title} title={THINGS[id].title} onClick={() => start(copyOf(id))}>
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
                <span className="hint">{broken[id] ? `В файле ошибка, работает прежняя версия. ${broken[id]}` : whenOf(rules, triggers, id) || "Триггеров пока нет"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {bad.length > 0 && (
        <section>
          <h2>Не читаются</h2>
          <ul className="apps">
            {bad.map((id) => (
              <li key={id}>
                <span className="grow">
                  <code>{id}.json</code>
                  <span className="hint"> {broken[id]}</span>
                </span>
                <button onClick={() => void invoke("delete_thing", { id }).catch((e) => onError(String(e)))}>Удалить</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {gone.length > 0 && (
        <section>
          <h2>Удалённые</h2>
          <ul className="apps">
            {gone.map((id) => (
              <li key={id}>
                <code>{id}</code>
                <button onClick={() => void invoke("restore_thing", { id }).catch((e) => onError(String(e)))}>Вернуть</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

interface PageProps {
  /** Null until there is something to keep. */
  id: OwnId | null
  /** What a new one begins with. */
  fresh: OwnThing | null
  things: OwnThings
  rules: readonly AccessoryRule[]
  /** What is on now, and the conditions that hold. */
  worn: readonly AccessoryId[]
  active: ReadonlySet<TriggerId>
  triggers: readonly Trigger[]
  system: boolean
  /** The new one is kept, under this name. */
  onMade: (id: OwnId) => void
  onRules: (rules: AccessoryRule[]) => void
  /** To the list where its triggers are picked. */
  onWhen: () => void
  onDeleted: () => void
  onError: (error: string) => void
}

export function ThingPage({ id, fresh, things, rules, worn, active, triggers, system, onMade, onRules, onWhen, onDeleted, onError }: PageProps) {
  const kept = useKept(things)
  const [sure, setSure] = useState(false)
  const [file, setFile] = useState<string | null>(null)
  /** Goes up when the whole thing is another one: the editor begins anew. */
  const [round, setRound] = useState(0)
  /** The editor saves as it goes, and would bring back what was just deleted. */
  const deleted = useRef(false)
  /** A new one is made only once, however fast it changes. */
  const making = useRef<Promise<OwnId> | null>(null)
  const here = useRef(false)
  useEffect(() => {
    here.current = true
    return () => void (here.current = false)
  }, [])
  /** The app has told of it. Before that a new one is as it was begun, after that it can only be taken away. */
  const known = useRef(false)
  known.current ||= id !== null && id in things
  const thing = known.current ? things[id!] : fresh
  if (!thing) return <p className="hint">Такой вещи нет.</p>
  const failed = (e: unknown) => onError(String(e))
  const save = async (thing: OwnThing) => {
    if (deleted.current) return
    const keep = (id: OwnId) => invoke("save_thing", { id, thing })
    if (id) return keep(id).catch(failed)
    if (making.current) return making.current.then(keep).catch(failed)
    making.current = invoke<OwnId>("save_thing", { id: null, thing })
    return making.current.then(
      (id) => here.current && onMade(id),
      (e) => {
        making.current = null
        failed(e)
      },
    )
  }
  const rule = rules.find((rule) => rule.id === id)
  const always = !!rule && chosen(rules, homeOf(rule)) === id
  /** The parts where something else is on, each thing once. */
  const instead = rule ? [...new Map(rule.parts.map((part) => [wornOn(rules, worn, part), part])).values()] : []
  const others = rule && id && whenOf([{ ...rule, when: rule.when.filter((event) => event !== "always") }], triggers, id)
  const buttons = (id: OwnId) => (
    <>
      <button onClick={() => void invoke<string>("export_thing", { id }).then(setFile, failed)}>Сохранить файл</button>
      {kept.includes(id) && (
        <button
          title="Какой она была до последней правки из Claude Code"
          onClick={() =>
            void invoke("restore_thing", { id }).then(() => setRound(round + 1), failed)
          }
        >
          Вернуть прежнюю версию
        </button>
      )}
      <button
        onClick={() => {
          if (!sure) return setSure(true)
          deleted.current = true
          void invoke("delete_thing", { id }).then(onDeleted, (e) => {
            deleted.current = false
            failed(e)
          })
        }}
      >
        {sure ? "Точно удалить?" : "Удалить"}
      </button>
      {file && (
        <p className="hint" role="status">
          Сохранено: <code>{file}</code>
        </p>
      )}
    </>
  )
  return (
    <Editor key={round} thing={thing} fresh={id === null} system={system} onSave={save} end={id && buttons(id)}>
      <section>
        <h2>Когда надевать</h2>
        <label className="line">
          <input type="checkbox" disabled={!rule} checked={always} onChange={() => rule && onRules(always ? toggleEvent(rules, rule.id, "always") : choose(rules, homeOf(rule), rule.id))} />
          Носить всегда
        </label>
        {always && instead.map((part) => <Instead key={part} part={part} chosen={id} rules={rules} worn={worn} active={active} triggers={triggers} />)}
        {!id ? (
          <p className="hint now">После первой правки вещь сохранится сама, и её можно будет надеть.</p>
        ) : (
          (others || !always) && <p className="hint now">{others ? `Триггеры: ${others}` : "Триггеров пока нет, поэтому котик её не надевает."}</p>
        )}
        <button className="below" disabled={!rule} onClick={onWhen}>
          Выбрать триггеры
        </button>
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
          {when.length > 0 && <p className="hint">Надевается: {when.map((id) => triggers.find((trigger) => trigger.id === id)?.name ?? id).join(", ")}</p>}
        </div>
      </section>
      {offer.triggers.length > 0 && (
        <section>
          <h2>Триггеры из файла</h2>
          <p className="hint">Они начнут работать, только если добавить вещь. Файлов, сети, клавиш и буфера обмена скрипт не видит.</p>
          {offer.triggers.map(({ name, text, foreign }, i) => (
            <details key={i}>
              <summary>{name}</summary>
              {foreign && <p className="hint">Он ждёт приложение с другой системы. Когда добавишь, выбери приложение заново на странице «Триггеры».</p>}
              <textarea aria-label={`Код: ${name}`} className="code" readOnly value={text} />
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
          Добавить
        </button>
      </div>
    </>
  )
}
