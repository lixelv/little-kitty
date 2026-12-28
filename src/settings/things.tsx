import { invoke } from "@tauri-apps/api/core"
import { useEffect, useRef, useState } from "react"

import type { Skin } from "../cat/coats"
import { stillOf, type OwnThing, type OwnThings } from "../cat/own"
import { THINGS, type ThingId } from "../cat/things"
import { Editor } from "../editor/editor"
import { blank, blankDesk, copyOf, SIMPLE } from "../editor/model"
import { Stage } from "../editor/stage"
import { isOwn, type AccessoryRule, type OwnId, type Trigger } from "../rules"
import { Preview } from "./preview"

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
  /** The text of a .kitty file. */
  onFile: (text: string) => void
  onError: (error: string) => void
}

/** The triggers of a thing in words. */
const whenOf = (rules: readonly AccessoryRule[], triggers: readonly Trigger[], id: OwnId) =>
  (rules.find((rule) => rule.id === id)?.when ?? []).map((when) => triggers.find((trigger) => trigger.id === when)?.name ?? when).join(", ")

export function Things({ things, broken, rules, triggers, skin, onOpen, onFile, onError }: ListProps) {
  const kept = useKept(things)
  const [ready, setReady] = useState(false)
  const start = (thing: OwnThing) => void invoke<OwnId>("save_thing", { id: null, thing }).then(onOpen, (e) => onError(String(e)))
  const ids = Object.keys(things).filter(isOwn)
  const bad = (Object.keys(broken) as OwnId[]).filter((id) => !(id in things))
  const gone = kept.filter((id) => !(id in things) && !(id in broken))
  return (
    <>
      <p className="hint">Нарисуй вещь сам: котик наденет её, когда сработает выбранный триггер. Готовую можно сохранить в файл .kitty и отдать другому.</p>
      <div className="tabs">
        <button onClick={() => start(blank())}>Новая вещь</button>
        <button onClick={() => start(blankDesk())}>Новая клавиатура</button>
        <button aria-expanded={ready} onClick={() => setReady(!ready)}>
          Из готовой
        </button>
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
      {ready && (
        <section>
          <h2>С какой начать</h2>
          <div className="tiles">
            {SIMPLE.map((id: ThingId) => (
              <button key={id} className="tile pick" aria-label={THINGS[id].title} title={THINGS[id].title} onClick={() => start(copyOf(id))}>
                <Preview wear={[id]} {...skin} />
              </button>
            ))}
          </div>
        </section>
      )}
      {ids.length > 0 ? (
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
      ) : (
        <p className="hint">Своих вещей пока нет.</p>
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
  id: OwnId
  things: OwnThings
  rules: readonly AccessoryRule[]
  triggers: readonly Trigger[]
  system: boolean
  /** To the list where its triggers are picked. */
  onWhen: () => void
  onDeleted: () => void
  onError: (error: string) => void
}

export function ThingPage({ id, things, rules, triggers, system, onWhen, onDeleted, onError }: PageProps) {
  const thing = things[id]
  const kept = useKept(things)
  const [sure, setSure] = useState(false)
  const [file, setFile] = useState<string | null>(null)
  /** Goes up when the whole thing is another one: the editor begins anew. */
  const [round, setRound] = useState(0)
  /** The editor saves as it goes, and would bring back what was just deleted. */
  const deleted = useRef(false)
  // It is on its way from the app, or was taken away by somebody else.
  if (!thing) return <p className="hint">Такой вещи нет.</p>
  const failed = (e: unknown) => onError(String(e))
  return (
    <>
      <Editor key={round} thing={thing} system={system} onSave={async (thing) => deleted.current || (await invoke("save_thing", { id, thing }).catch(failed))} />
      <section>
        <h2>Когда надевать</h2>
        <p className="hint">{whenOf(rules, triggers, id) || "Триггеров пока нет, поэтому котик её не надевает."}</p>
        <button className="below" onClick={onWhen}>
          Выбрать триггеры
        </button>
      </section>
      <div className="tabs">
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
      </div>
      {file && (
        <p className="hint" role="status">
          Сохранено: <code>{file}</code>
        </p>
      )}
    </>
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
