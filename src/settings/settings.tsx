import { invoke } from "@tauri-apps/api/core"
import { listen } from "@tauri-apps/api/event"
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react"

import { COLORS, skinOf, type Color } from "../cat/coats"
import type { OwnThing } from "../cat/own"
import type { ThingId } from "../cat/things"
import { readyOf, withOpen } from "../editor/model"
import { createSession, type Session } from "../editor/session"
import { activeOf, asToday, drawnAs, isOwn, openedBy, stylesOf, worn, type AccessoryId, type AccessoryRule, type Config, type DrawnId, type OwnId, type PrizeId, type Size, type TriggerId } from "../rules"
import { AccessoryList } from "./accessory-list"
import { ClaudeCode, Everything } from "./advanced"
import { setIgnored, settle, toggleEvent } from "./edit"
import { t } from "../texts"
import { setLang } from "../texts/all"
import { LANGS, type Lang } from "../texts/languages"
import { comes, triggerName } from "./names"
import { drawnThing, know, ownThings, privateOf } from "./own-things"
import { Preview } from "./preview"
import { Outfits } from "./outfits"
import { ProgressCard } from "./progress-card"
import { Flag, Select } from "./select"
import { OfferPage, ThingPage, Things, type Offer } from "./things"
import { Tiles } from "./tiles"
import { TriggerPage, Triggers } from "./triggers"
import { useAppState } from "./use-app-state"
import { useLight } from "./use-light"
import { Wardrobe } from "./wardrobe"

const SIZES: readonly Size[] = ["small", "normal", "large"]

type Page = "main" | "when" | "triggers" | "trigger" | "things" | "thing" | "offer" | "more"

/** The trigger whose page it is: null is a new one. */
interface AtTrigger {
  id: TriggerId | null
  /** Its code to begin with. */
  start?: string
  from: "when" | "triggers" | "thing"
  /** The thing that gets the new one. */
  wearer?: AccessoryId
  /** What was typed as its name. */
  name?: string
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
  // What was tried on comes off when its page is left for good. When the window is closed, the app itself sees to it.
  useEffect(() => {
    if (!session) return
    return () => {
      if (session.id && session.tried > Date.now()) void invoke("end_trial", { id: session.id })
      session.tried = 0
    }
  }, [session])
  const [, redraw] = useReducer((count: number) => count + 1, 0)
  /** Where the page of a thing was opened from. */
  const [thingFrom, setThingFrom] = useState<"things" | "when">("things")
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
    if (to === "thing" || to === "trigger") return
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
  const goThing = (id: DrawnId | null, thing: OwnThing, from = thingFrom) => {
    setThingFrom(from)
    setSession(
      createSession(id, thing, {
        save: (id, thing) => invoke<DrawnId>("save_thing", { id, thing }),
        drop: (id, only) => invoke("delete_thing", { id, only }),
        isWorn: (id) => !!latest.current.rules.find((rule) => rule.id === id)?.when.length || !!privateOf(id),
        onMade: redraw,
        onFailed: (error) => {
          setUnsaved(error)
          if (error === null) setDraft(false)
        },
      }),
    )
    setPage("thing")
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
      if (writing.current) throw t.settings.triggerFirst
      if (!(await finish(working.current))) throw t.settings.drawingFirst
      setOffer({ ...offer, text })
      go("offer")
      setFailure(null)
    } catch (e) {
      setFailure(String(e))
    }
  }
  /** Saves the trigger whose page it is. */
  const keeper = useRef<() => Promise<boolean>>(async () => false)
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
  setLang(state.lang)
  know(state)

  const { configError, buds, bluetooth, inputAllowed, playingApps, update, check } = state
  const triggers = state.triggers.map((trigger) => ({ ...trigger, name: triggerName(trigger.id, state.triggers) }))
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
  const active = activeOf(state)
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
            <p>{update.installing ? t.settings.installing(update.version) : t.settings.newer(update.version)}</p>
            {update.error && <p className="hint">{t.settings.notUpdated} {update.error}</p>}
          </div>
          <div className="arrows">
            {update.error && <button onClick={() => void run("open_releases")}>{t.settings.download}</button>}
            <button className="primary" disabled={update.installing} onClick={() => void run("install_update")}>
              {update.error ? t.settings.again : t.settings.update}
            </button>
          </div>
        </section>
      )}
      {!inputAllowed && (
        <section className="notice">
          <p>{t.settings.noKeys}</p>
          <button className="primary" onClick={() => void run("request_input")}>{t.allow}</button>
        </section>
      )}
      {error && (
        <section className="notice error" role="alert">
          <p>{configError ? t.settings.badConfig : t.settings.failed}</p>
          <code>{error}</code>
        </section>
      )}
      {unsaved !== null && (
        <section className="notice error" role="alert">
          <p>{t.settings.notSaved}</p>
          <code>{unsaved}</code>
        </section>
      )}
    </>
  )
  // Whoever presses it twice has not said that it can be lost.
  const back = (title: string, to: Page = "main", leave = () => (draft ? setDraft("asked") : go(to))) => (
    <header>
      <button onClick={leave}>{t.settings.back}</button>
      <h1>{title}</h1>
    </header>
  )
  const asked = (leave: () => void, keep?: () => Promise<boolean>) =>
    draft === "asked" && (
      <section className="notice" role="alert">
        <p>{t.settings.unsaved}</p>
        <div className="arrows">
          {keep && (
            <button className="primary" onClick={() => void keep().then((over) => over && leave())}>
              {t.triggers.save}
            </button>
          )}
          <button className="danger" onClick={leave}>
            {t.settings.leave}
          </button>
        </div>
      </section>
    )

  if (page === "triggers")
    return (
      <main key={page} className="page">
        {back(t.settings.triggers)}
        {notices}
        <fieldset disabled={configError !== null}>
          <Triggers triggers={triggers} config={config} onChange={save} onOpen={(id) => goTrigger({ id, from: "triggers" })} />
        </fieldset>
      </main>
    )

  if (page === "trigger") {
    const { id, start, from, wearer, name } = at
    const off = config.triggersOff ?? []
    const saved = (own: OwnId) => {
      if (!wearer) return setAt({ id: own, from })
      save({ accessories: toggleEvent(config.accessories, wearer, own) })
      go(from)
    }
    return (
      <main key={`${id} ${start}`} className="page">
        {back(triggers.find((trigger) => trigger.id === id)?.name ?? t.newTrigger, from)}
        {asked(() => go(from), () => keeper.current())}
        {notices}
        <TriggerPage
          id={id}
          start={start}
          name={name}
          off={off.some((other) => other === id)}
          onOff={(asleep) => save({ triggersOff: asleep ? [...off, id as OwnId] : off.filter((other) => other !== id) })}
          keeper={keeper}
          triggers={triggers}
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
        {back(t.settings.when)}
        {notices}
        <fieldset disabled={configError !== null}>
          <section>
            <p className="hint">{t.settings.whenRules}</p>
            <AccessoryList
              rules={config.accessories}
              triggers={triggers}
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
              onNew={(wearer, name) => goTrigger({ id: null, from: "when", wearer, name })}
              onEdit={(id) => {
                setAt({ id: null, from: "when", wearer: id })
                goThing(id, drawnThing(id, opened)!, "when")
              }}
              onBluetooth={() => void run("request_bluetooth")}
            />
          </section>
        </fieldset>
      </main>
    )

  if (page === "things")
    return (
      <main key={page} className="page">
        {back(t.settings.things)}
        {notices}
        <fieldset disabled={configError !== null}>
          <Things things={state.things} broken={state.brokenThings} rules={config.accessories} triggers={triggers} skin={skin} opened={opened} comes={inWords} onOpen={(id) => goThing(id, drawnThing(id, opened)!, "things")} onNew={(thing) => goThing(null, thing, "things")} onFile={(text) => void look(Promise.resolve(text))} onError={setFailure} />
        </fieldset>
      </main>
    )

  if (page === "thing" && session) {
    const leaveThing = () => void finish(session).then((over) => (over ? go(thingFrom) : setDraft("asked")))
    return (
      <main key={page} className="page">
        {back((session.id && drawnThing(session.id, opened)?.name) ?? session.now.name, thingFrom, () => (session.adding ? setDraft("asked") : leaveThing()))}
        {session.adding
          ? asked(() => {
              session.adding = null
              leaveThing()
            }, session.adding)
          : unsaved !== null &&
            asked(() => {
              session.stopped = true
              go(thingFrom)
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
            triggers={triggers}
            system={system}
            onRules={(accessories) => save({ accessories })}
            opened={opened}
            comes={inWords}
            skin={skin}
            onTrigger={(name) => session.id && goTrigger({ id: null, from: "thing", wearer: session.id, name })}
            onRestored={(id) => goThing(id, drawnThing(id, opened) ?? session.now)}
            // One of the app's is still there, as it came.
            onDeleted={(id) => (isOwn(id) ? go(thingFrom) : goThing(id, withOpen(id, readyOf(id as ThingId), opened)))}
            onError={setFailure}
          />
        </fieldset>
      </main>
    )
  }

  if (page === "offer" && offer)
    return (
      <main key={page} className="page">
        {back(t.settings.offer, "things")}
        {notices}
        <fieldset disabled={configError !== null}>
          <OfferPage
            offer={offer}
            triggers={triggers}
            skin={skin}
            onAdd={() =>
              invoke<OwnId>("add_kitty", { text: offer.text }).then(
                (id) => {
                  setFailure(null)
                  go("things")
                  goThing(id, offer.thing, "things")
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
        {back(t.settings.more)}
        {notices}
        <fieldset disabled={configError !== null}>
          <section>
            <h2>{t.settings.sound}</h2>
            <p className="hint">{t.settings.soundHint}</p>
            <ul className="apps">
              {playing.map((id) => (
                <li key={id}>
                  <code>{id}</code>
                  <button onClick={() => save(setIgnored(config, id, true))}>{t.settings.ignore}</button>
                </li>
              ))}
              {config.audio.ignore.map((id) => (
                <li key={id} className="off">
                  <code>{id}</code>
                  <button onClick={() => save(setIgnored(config, id, false))}>{t.settings.heed}</button>
                </li>
              ))}
              {playing.length === 0 && <li className="hint">{t.settings.silence}</li>}
            </ul>
          </section>
        </fieldset>
        <fieldset disabled={configError !== null}>
          <ClaudeCode on={config.mcp} onChange={(mcp) => save({ mcp })} />
        </fieldset>
        {!progress.all && <Everything onOpen={() => void run("open_all")} />}
      </main>
    )

  return (
    <main key={page} className={left.current ? "page home" : "home"}>
      {notices}
      <ProgressCard progress={progress} prizes={prizes} dressed={{ wear: drawnAs(today, on, buds, opened, ownThings()), things: state.things, looks: stylesOf(today), orders: state.orders }} skin={skin} />
      <fieldset disabled={configError !== null}>
        <Wardrobe rules={config.accessories} worn={on} active={active} triggers={triggers} prizes={prizes} opened={opened} comes={inWords} skin={skin} onChange={(accessories) => save({ accessories })} />
        <Outfits config={config} active={active} opened={opened} skinOf={(color) => skinOf(color, system)} onChange={save} />
      </fieldset>
      <Link title={t.settings.when} onGo={() => (setAt({ id: null, from: "when" }), go("when"))}>
        {t.settings.whenHint}
      </Link>
      <Link title={t.settings.triggers} onGo={() => go("triggers")}>
        {t.settings.triggersHint}
      </Link>
      <Link title={t.settings.things} onGo={() => go("things")}>
        {t.settings.thingsHint}
      </Link>
      <fieldset disabled={configError !== null}>
        <section>
          <Tiles<Color>
            label={t.settings.cat}
            name="color"
            value={config.color}
            tiles={COLORS.map((id) => ({ id, title: t.colors[id], picture: <Preview {...skinOf(id, system)} /> }))}
            onPick={(color) => save({ color })}
          />
          <Select<Size> label={t.settings.size} value={config.size} options={SIZES.map((id) => ({ id, name: t.settings.sizes[id] }))} onPick={(size) => save({ size })} />
          {/* Whoever picks the language of the system goes on with the system: the app sees to it. */}
          <Select<Lang>
            label={t.settings.language}
            value={config.language === "system" ? state.systemLang : config.language}
            options={LANGS.map((id) => ({ id, name: t.languages[id], picture: <Flag lang={id} />, mark: id === state.systemLang ? t.settings.asSystem : undefined }))}
            onPick={(language) => save({ language })}
          />
          <label className="line">
            <input type="checkbox" checked={config.clickThrough} onChange={() => save({ clickThrough: !config.clickThrough })} />
            {t.settings.clickThrough}
          </label>
          <p className="hint under">{t.settings.clickThroughHint}</p>
          <label className="line">
            <input type="checkbox" checked={config.autostart} onChange={() => save({ autostart: !config.autostart })} />
            {t.settings.autostart}
          </label>
          <label className="line">
            <input type="checkbox" checked={config.clipboard} onChange={() => save({ clipboard: !config.clipboard })} />
            {t.settings.clipboard}
          </label>
          <p className="hint under">{t.settings.clipboardHint}</p>
          {config.clipboard && state.shotsDenied && (
            <div className="line choice">
              {t.settings.shotsDenied}
              <button onClick={() => void run("request_shots")}>{t.allow}</button>
            </div>
          )}
          {config.clipboard && !state.shotsDenied && state.shotsWait && (
            <div className="line choice">
              {t.settings.shotsWait}
              <button onClick={() => void run("instant_shots")}>{t.settings.instantShots}</button>
            </div>
          )}
          <label className="line">
            <input type="checkbox" checked={config.hidden} onChange={() => save({ hidden: !config.hidden })} />
            {t.settings.hidden}
          </label>
          <p className="hint under">{t.settings.hiddenHint}</p>
        </section>
      </fieldset>
      <Link title={t.settings.more} onGo={() => go("more")}>
        {progress.all ? t.settings.moreHintOpen : t.settings.moreHint}
      </Link>
      <footer className="hint">
        <p role="status">
          LittleKitty {__VERSION__}. {update ? t.settings.newer(update.version) : t.settings.checks[check]}
        </p>
        {update ? (
          <button
            className="primary"
            disabled={update.installing}
            onClick={() => {
              void run("install_update")
              // How it goes is told at the top.
              scrollTo({ top: 0, behavior: "smooth" })
            }}
          >
            {t.settings.update}
          </button>
        ) : (
          <button disabled={check === "checking"} onClick={() => void run("check_update")}>
            {t.settings.checkUpdate}
          </button>
        )}
      </footer>
    </main>
  )
}
