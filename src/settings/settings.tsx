import { invoke } from "@tauri-apps/api/core"
import { listen } from "@tauri-apps/api/event"
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react"

import { COLORS, skinOf, type Color } from "../cat/coats"
import type { OwnThing } from "../cat/own"
import { createSession, type Session } from "../editor/session"
import { asToday, drawnAs, openedBy, stylesOf, worn, type AccessoryId, type AccessoryRule, type Check, type Config, type OwnId, type PrizeId, type Size, type TriggerId } from "../rules"
import { AccessoryList } from "./accessory-list"
import { Advanced, ClaudeCode } from "./advanced"
import { setIgnored, settle, toggleEvent } from "./edit"
import { comes } from "./names"
import { know, ownThing } from "./own-things"
import { Preview } from "./preview"
import { Outfits } from "./outfits"
import { ProgressCard } from "./progress-card"
import { OfferPage, ThingPage, Things, type Offer } from "./things"
import { Tiles } from "./tiles"
import { TriggerPage, Triggers } from "./triggers"
import { useAppState } from "./use-app-state"
import { useLight } from "./use-light"
import { Wardrobe } from "./wardrobe"

const CHECKS: Record<Check, string> = { idle: "", checking: "Проверяю…", latest: "Это последняя версия.", failed: "GitHub не ответил, попробую ещё раз сам." }

const SIZES: Record<Size, string> = { small: "маленький", normal: "обычный", large: "большой" }

type Page = "main" | "when" | "triggers" | "trigger" | "things" | "thing" | "offer" | "more"

/** The trigger whose page it is: null is a new one. */
interface AtTrigger {
  id: TriggerId | null
  /** Its code to begin with. */
  start?: string
  from: "when" | "triggers"
  /** The thing that gets the new one. */
  wearer?: AccessoryId
}

/** A line that leads to another page. */
const Link = ({ title, onGo, children }: { title: string; onGo: () => void; children: ReactNode }) => (
  <button className="link" onClick={onGo}>
    <span className="name">{title}</span>
    <span className="hint">{children}</span>
  </button>
)

export function Settings() {
  const state = useAppState()
  const system = useLight()
  const [page, setPage] = useState<Page>("main")
  const [at, setAt] = useState<AtTrigger>({ id: null, from: "triggers" })
  /** Something there is not saved; "asked": and the user has been told so. */
  const [draft, setDraft] = useState<boolean | "asked">(false)
  /** The work on the thing whose page it is; the list of conditions may lie over it. */
  const [session, setSession] = useState<Session | null>(null)
  const [, redraw] = useReducer((count: number) => count + 1, 0)
  /** Where the list of conditions was opened from. */
  const [whenFrom, setWhenFrom] = useState<"main" | "thing">("main")
  /** What came in a file. */
  const [offer, setOffer] = useState<(Offer & { text: string }) | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  /** Why the picture is not saved. Only a save that succeeds puts an end to it. */
  const [unsaved, setUnsaved] = useState<string | null>(null)
  /** What was just chosen: shown at once, until the app has it. */
  const [ahead, setAhead] = useState<Config | null>(null)
  // The file was put right: what was said about it is over.
  useEffect(() => setFailure(null), [state?.configError])

  /** What is so when a thing has been saved, not when that began. */
  const latest = useRef<{ rules: readonly AccessoryRule[]; save: (change: Partial<Config>) => void }>({ rules: [], save: () => {} })

  /** The main page is found where it was left, the others begin at the top. */
  const left = useRef(0)
  useLayoutEffect(() => {
    // In braces: newer browsers give a promise, and React would take it for a clean-up.
    void scrollTo(0, page === "main" ? left.current : 0)
  }, [page])
  const go = (to: Page) => {
    if (page === "main") left.current = scrollY
    setPage(to)
    setDraft(false)
    if (to === "thing" || to === "when" || to === "trigger") return
    setSession(null)
    setUnsaved(null)
  }
  /** Before the thing's page is left for good. False if the picture is not saved; then it stays. */
  const finish = async (session: Session | null) => {
    if (!session) return true
    if (!(await session.end())) return false
    const { rules, save } = latest.current
    const settled = session.id ? settle(rules, session.id, session.opened.parts, session.now.parts) : rules
    if (settled !== rules) save({ accessories: [...settled] })
    return true
  }
  /** Without an id it is a new one, that begins with this. */
  const goThing = (id: OwnId | null, thing: OwnThing) => {
    setSession(
      createSession(id, thing, {
        save: (id, thing) => invoke<OwnId>("save_thing", { id, thing }),
        drop: (id, only) => invoke("delete_thing", { id, only }),
        isWorn: (id) => !!latest.current.rules.find((rule) => rule.id === id)?.when.length,
        onMade: redraw,
        onFailed: (error) => {
          setUnsaved(error)
          if (error === null) setDraft(false)
        },
      }),
    )
    setPage("thing")
  }
  const goWhen = (from: "main" | "thing") => {
    setWhenFrom(from)
    go("when")
  }
  const goTrigger = (to: AtTrigger) => {
    setAt(to)
    go("trigger")
  }

  const look = async (coming: Promise<string | null>) => {
    try {
      const text = await coming
      if (text === null) return
      const offer = await invoke<Offer>("look_at_kitty", { text })
      // Another page would lose what is written on this one.
      if (writing.current) throw "Сначала сохрани триггер или выйди из него, потом открой файл ещё раз."
      if (!(await finish(working.current))) throw "Сначала сохрани рисунок или выйди из него, потом открой файл ещё раз."
      setOffer({ ...offer, text })
      go("offer")
      setFailure(null)
    } catch (e) {
      setFailure(String(e))
    }
  }
  const writing = useRef(false)
  writing.current = page === "trigger" && draft !== false
  const working = useRef(session)
  working.current = session
  const looking = useRef(look)
  looking.current = look
  // A file that was opened with the app, and one that is dropped here.
  useEffect(() => {
    const opened = () => void looking.current(invoke<string | null>("opened_kitty"))
    const heard = [
      listen("kitty", opened),
      listen<{ paths: string[] }>("tauri://drag-drop", ({ payload: { paths } }) => paths.length > 0 && void looking.current(invoke<string>("read_kitty", { file: paths[0] }))),
    ]
    void heard[0].then(opened)
    return () => heard.forEach((listening) => void listening.then((stop) => stop()))
  }, [])

  const prizes = state?.prizes
  const progress = state?.progress
  const things = state?.things
  const opened = useMemo(() => openedBy(progress ?? { all: true, open: [] }, prizes ?? [], things), [progress, prizes, things])
  if (!state || !prizes || !progress) return null
  know(state.things)

  const { configError, events, buds, bluetooth, inputAllowed, playingApps, update, check } = state
  const config = ahead ?? state.config
  const run = (command: string, args?: Record<string, unknown>) =>
    invoke(command, args).then(
      () => setFailure(null),
      (e) => setFailure(String(e)),
    )
  const save = (change: Partial<Config>) => {
    const next = { ...config, ...change }
    setAhead(next)
    // Something may have been chosen after it.
    void run("save_config", { config: next }).then(() => setAhead((now) => (now === next ? null : now)))
  }
  latest.current = { rules: config.accessories, save }
  const playing = playingApps.filter((id) => !config.audio.ignore.includes(id))
  const error = configError ?? failure
  const skin = skinOf(config.color, system)
  const active = new Set(events)
  const on = worn(config.accessories, active, opened)
  const today = asToday(config.accessories, active, opened, state.orders)
  const inWords = (id: PrizeId, brief?: boolean) => {
    const prize = prizes.find((prize) => prize.id === id)
    return prize ? comes(prize, progress.minutes, brief) : ""
  }

  const notices = (
    <>
      {update && (
        <section className="notice">
          <div>
            <p>{update.installing ? `Ставлю версию ${update.version}. Котик сам перезапустится.` : `Вышла версия ${update.version}.`}</p>
            {update.error && <p className="hint">Не получилось обновить. {update.error}</p>}
          </div>
          <div className="arrows">
            {update.error && <button onClick={() => void run("open_releases")}>Скачать самому</button>}
            <button disabled={update.installing} onClick={() => void run("install_update")}>
              {update.error ? "Ещё раз" : "Обновить"}
            </button>
          </div>
        </section>
      )}
      {!inputAllowed && (
        <section className="notice">
          <p>Котик не видит клавиши: нужно разрешение «Мониторинг ввода».</p>
          <button onClick={() => void run("request_input")}>Разрешить</button>
        </section>
      )}
      {error && (
        <section className="notice error" role="alert">
          <p>{configError ? "Ошибка в config.json. Котик одет по прежним настройкам, а менять их здесь можно будет, когда файл исправлен." : "Не получилось."}</p>
          <code>{error}</code>
        </section>
      )}
      {unsaved !== null && (
        <section className="notice error" role="alert">
          <p>Рисунок пока не сохранён.</p>
          <code>{unsaved}</code>
        </section>
      )}
    </>
  )
  const back = (title: string, to: Page = "main", leave = () => (draft === true ? setDraft("asked") : go(to))) => (
    <header>
      <button onClick={leave}>‹ Назад</button>
      <h1>{title}</h1>
    </header>
  )
  const asked = (leave: () => void) =>
    draft === "asked" && (
      <section className="notice" role="alert">
        <p>Изменения не сохранены.</p>
        <button onClick={leave}>Выйти без них</button>
      </section>
    )

  if (page === "triggers")
    return (
      <main key={page} className="page">
        {back("Триггеры")}
        {notices}
        <fieldset disabled={configError !== null}>
          <Triggers triggers={state.triggers} config={config} onChange={save} onOpen={(id) => goTrigger({ id, from: "triggers" })} />
        </fieldset>
      </main>
    )

  if (page === "trigger") {
    const { id, start, from, wearer } = at
    const saved = (own: OwnId) => {
      if (!wearer) return setAt({ id: own, from })
      save({ accessories: toggleEvent(config.accessories, wearer, own) })
      go("when")
    }
    return (
      <main key={`${id} ${start}`} className="page">
        {back(state.triggers.find((trigger) => trigger.id === id)?.name ?? "Новый триггер", from)}
        {asked(() => go(from))}
        {notices}
        <TriggerPage
          id={id}
          start={start}
          triggers={state.triggers}
          rules={config.accessories}
          onSaved={saved}
          onDeleted={(own) => {
            if (config.triggersOff?.includes(own)) save({ triggersOff: config.triggersOff.filter((other) => other !== own) })
            go(from)
          }}
          onCopy={(start) => setAt({ id: null, start, from })}
          onDraft={setDraft}
        />
      </main>
    )
  }

  if (page === "when")
    return (
      <main key={page} className="page">
        {back("Когда что надевать", whenFrom)}
        {notices}
        <fieldset disabled={configError !== null}>
          <section>
            <p className="hint">Чем выше в списке, тем важнее. Надевается то, у чего выполнено хотя бы одно условие и чьё место не занято. Нажми на вещь, чтобы выбрать триггеры и вид.</p>
            <AccessoryList
              rules={config.accessories}
              triggers={state.triggers}
              first={at.wearer ?? null}
              worn={on}
              active={active}
              buds={buds}
              bluetooth={bluetooth}
              opened={opened}
              comes={inWords}
              skin={skin}
              disabled={configError !== null}
              onChange={(accessories) => save({ accessories })}
              onNew={(wearer) => goTrigger({ id: null, from: "when", wearer })}
              onBluetooth={() => void run("request_bluetooth")}
            />
          </section>
        </fieldset>
      </main>
    )

  if (page === "things")
    return (
      <main key={page} className="page">
        {back("Мои вещи")}
        {notices}
        <fieldset disabled={configError !== null}>
          <Things things={state.things} broken={state.brokenThings} rules={config.accessories} triggers={state.triggers} skin={skin} onOpen={(id) => goThing(id, state.things[id])} onNew={(thing) => goThing(null, thing)} onFile={(text) => void look(Promise.resolve(text))} onError={setFailure} />
        </fieldset>
      </main>
    )

  if (page === "thing" && session)
    return (
      <main key={page} className="page">
        {back((session.id && state.things[session.id]?.name) ?? session.now.name, "things", () => void finish(session).then((over) => (over ? go("things") : setDraft("asked"))))}
        {asked(() => {
          session.stopped = true
          go("things")
        })}
        {notices}
        <fieldset disabled={configError !== null}>
          <ThingPage
            key={session.serial}
            session={session}
            things={state.things}
            rules={config.accessories}
            worn={on}
            active={active}
            triggers={state.triggers}
            system={system}
            onRules={(accessories) => save({ accessories })}
            onWhen={() => {
              if (session.id) setAt({ id: null, from: "when", wearer: session.id })
              goWhen("thing")
            }}
            onRestored={(id) => goThing(id, ownThing(id) ?? session.now)}
            onDeleted={() => go("things")}
            onError={setFailure}
          />
        </fieldset>
      </main>
    )

  if (page === "offer" && offer)
    return (
      <main key={page} className="page">
        {back("Вещь из файла", "things")}
        {notices}
        <fieldset disabled={configError !== null}>
          <OfferPage
            offer={offer}
            triggers={state.triggers}
            skin={skin}
            onAdd={() =>
              invoke<OwnId>("add_kitty", { text: offer.text }).then(
                (id) => {
                  setFailure(null)
                  go("things")
                  goThing(id, offer.thing)
                },
                (e) => setFailure(String(e)),
              )
            }
          />
        </fieldset>
      </main>
    )

  if (page === "more")
    return (
      <main key={page} className="page">
        {back("Дополнительно")}
        {notices}
        <fieldset disabled={configError !== null}>
          <section>
            <h2>Звук</h2>
            <p className="hint">Программа, которая держит звук открытым в тишине, выглядит играющей. Её можно не считать музыкой.</p>
            <ul className="apps">
              {playing.map((id) => (
                <li key={id}>
                  <code>{id}</code>
                  <button onClick={() => save(setIgnored(config, id, true))}>Не считать музыкой</button>
                </li>
              ))}
              {config.audio.ignore.map((id) => (
                <li key={id} className="off">
                  <code>{id}</code>
                  <button onClick={() => save(setIgnored(config, id, false))}>Считать музыкой</button>
                </li>
              ))}
              {playing.length === 0 && <li className="hint">Сейчас ничего не играет.</li>}
            </ul>
          </section>
        </fieldset>
        <fieldset disabled={configError !== null}>
          <ClaudeCode on={config.mcp} onChange={(mcp) => save({ mcp })} />
        </fieldset>
        <Advanced all={progress.all} onOpen={(secret) => invoke<boolean>("open_all", { secret }).catch((e) => (setFailure(String(e)), false))} />
      </main>
    )

  return (
    <main key={page} className={left.current ? "page home" : "home"}>
      {notices}
      <ProgressCard progress={progress} prizes={prizes} dressed={{ wear: drawnAs(today, on, buds, opened), things: state.things, looks: stylesOf(today), orders: state.orders }} skin={skin} />
      <fieldset disabled={configError !== null}>
        <Wardrobe rules={config.accessories} worn={on} active={active} triggers={state.triggers} prizes={prizes} opened={opened} comes={inWords} skin={skin} onChange={(accessories) => save({ accessories })} />
        <Outfits config={config} active={active} opened={opened} skinOf={(color) => skinOf(color, system)} onChange={save} />
        <Link title="Когда что надевать" onGo={() => goWhen("main")}>
          Праздники, времена года, музыка, порядок и цвета вещей
        </Link>
        <Link title="Триггеры" onGo={() => go("triggers")}>
          Открыто приложение, пришло время, села батарея: свои условия для вещей
        </Link>
        <Link title="Мои вещи" onGo={() => go("things")}>
          Нарисовать свою, взять из файла .kitty или отдать другому
        </Link>
        <section>
          <Tiles<Color>
            label="Котик"
            name="color"
            value={config.color}
            tiles={(Object.keys(COLORS) as Color[]).map((id) => ({ id, title: COLORS[id], picture: <Preview {...skinOf(id, system)} /> }))}
            onPick={(color) => save({ color })}
          />
          <div className="line choice" role="radiogroup" aria-label="Размер">
            Размер
            {(Object.keys(SIZES) as Size[]).map((size) => (
              <label key={size}>
                <input type="radio" name="size" checked={config.size === size} onChange={() => save({ size })} />
                {SIZES[size]}
              </label>
            ))}
          </div>
          <label className="line">
            <input type="checkbox" checked={config.clickThrough} onChange={() => save({ clickThrough: !config.clickThrough })} />
            Пропускать клики
          </label>
          <p className="hint under">Мышь его не замечает, и перетащить его нельзя.</p>
          <label className="line">
            <input type="checkbox" checked={config.autostart} onChange={() => save({ autostart: !config.autostart })} />
            Запускать вместе с системой
          </label>
          <label className="line">
            <input type="checkbox" checked={config.clipboard} onChange={() => save({ clipboard: !config.clipboard })} />
            Показывать буфер обмена
          </label>
          <p className="hint under">Котик держит то, что ты скопировал, а потом прячет за спину. Наведи курсор на его лапки, и он достанет: файл или текст можно вытащить из лапок. И наоборот, перетащить на котика новое. Пароли из менеджеров он не показывает.</p>
          {config.clipboard && state.shotsDenied && (
            <div className="line choice">
              Снимки экрана котик не видит: macOS не пускает его в папку, где они лежат.
              <button onClick={() => void run("request_shots")}>Разрешить</button>
            </div>
          )}
          {config.clipboard && !state.shotsDenied && state.shotsWait && (
            <div className="line choice">
              Снимок экрана приходит к котику через пять секунд: столько macOS держит его в углу.
              <button onClick={() => void run("instant_shots")}>Снимки без ожидания</button>
            </div>
          )}
          <label className="line">
            <input type="checkbox" checked={config.purr} onChange={() => save({ purr: !config.purr })} />
            Мурлыкать вслух
          </label>
          <p className="hint under">Тихо, пока его гладят. Когда играет музыка или видео и когда включён микрофон, молчит.</p>
          <label className="line">
            <input type="checkbox" checked={config.hidden} onChange={() => save({ hidden: !config.hidden })} />
            Не показывать котика другим
          </label>
          <p className="hint under">Котика видишь только ты: на снимках экрана, в записи и когда показываешь экран на звонке, его нет.</p>
        </section>
      </fieldset>
      <Link title="Дополнительно" onGo={() => go("more")}>
        Звук, Claude Code и секрет
      </Link>
      <footer className="hint">
        <p role="status">
          LittleKitty {__VERSION__}. {update ? `Вышла версия ${update.version}.` : CHECKS[check]}
        </p>
        {update ? (
          <button
            disabled={update.installing}
            onClick={() => {
              void run("install_update")
              // How it goes is told at the top.
              scrollTo({ top: 0, behavior: "smooth" })
            }}
          >
            Обновить
          </button>
        ) : (
          <button disabled={check === "checking"} onClick={() => void run("check_update")}>
            Проверить обновления
          </button>
        )}
      </footer>
    </main>
  )
}
