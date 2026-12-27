import { invoke } from "@tauri-apps/api/core"
import { listen } from "@tauri-apps/api/event"
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"

import { COLORS, skinOf, type Color } from "../cat/coats"
import { activeEvents, asToday, drawnAs, openedBy, worn, type Check, type Config, type PrizeId, type Size } from "../rules"
import { AccessoryList } from "./accessory-list"
import { Advanced } from "./advanced"
import { setIgnored } from "./edit"
import { comes } from "./names"
import { Preview } from "./preview"
import { Outfits } from "./outfits"
import { ProgressCard } from "./progress-card"
import { Remind } from "./remind"
import { Tiles } from "./tiles"
import { useAppState } from "./use-app-state"
import { useLight } from "./use-light"
import { Wardrobe } from "./wardrobe"

const CHECKS: Record<Check, string> = { idle: "", checking: "Проверяю…", latest: "Это последняя версия.", failed: "GitHub не ответил, попробую ещё раз сам." }

const SIZES: Record<Size, string> = { small: "маленький", normal: "обычный", large: "большой" }

type Page = "main" | "when" | "remind" | "more"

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
  const [page, setPage] = useState<Page>(() => (location.hash === "#remind" ? "remind" : "main"))
  const [failure, setFailure] = useState<string | null>(null)
  /** What was just chosen: shown at once, until the app has it. */
  const [ahead, setAhead] = useState<Config | null>(null)
  // The file was put right: what was said about it is over.
  useEffect(() => setFailure(null), [state?.configError])

  // The menu leads to one of them.
  useEffect(() => {
    const listening = listen<Page>("page", ({ payload }) => setPage(payload))
    return () => void listening.then((stop) => stop())
  }, [])

  /** The main page is found where it was left, the others begin at the top. */
  const left = useRef(0)
  useLayoutEffect(() => {
    // In braces: newer browsers give a promise, and React would take it for a clean-up.
    void scrollTo(0, page === "main" ? left.current : 0)
  }, [page])
  const go = (to: Page) => {
    if (page === "main") left.current = scrollY
    setPage(to)
  }

  const prizes = state?.prizes
  const progress = state?.progress
  const opened = useMemo(() => openedBy(progress ?? { all: true, open: [] }, prizes ?? []), [progress, prizes])
  if (!state || !prizes || !progress) return null

  const { configError, events, buds, bluetooth, supported, inputAllowed, playingApps, update, check } = state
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
  const playing = playingApps.filter((id) => !config.audio.ignore.includes(id))
  const error = configError ?? failure
  const skin = skinOf(config.color, system)
  const active = activeEvents(events, new Date())
  const on = worn(config.accessories, active, opened)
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
    </>
  )
  const back = (title: string) => (
    <header>
      <button onClick={() => go("main")}>‹ Назад</button>
      <h1>{title}</h1>
    </header>
  )

  if (page === "when")
    return (
      <main key={page} className="page">
        {back("Когда что надевать")}
        {notices}
        <fieldset disabled={configError !== null}>
          <section>
            <p className="hint">Чем выше в списке, тем важнее. Надевается то, у чего выполнено хотя бы одно условие и чьё место не занято. Нажми на вещь, чтобы выбрать условия и вид.</p>
            <AccessoryList
              rules={config.accessories}
              supported={supported}
              worn={on}
              active={active}
              buds={buds}
              bluetooth={bluetooth}
              opened={opened}
              comes={inWords}
              skin={skin}
              disabled={configError !== null}
              onChange={(accessories) => save({ accessories })}
              onBluetooth={() => void run("request_bluetooth")}
            />
          </section>
        </fieldset>
      </main>
    )

  if (page === "remind")
    return (
      <main key={page} className="page">
        {back("Напомнить")}
        {notices}
        <Remind timer={state.timer} mac={navigator.userAgent.includes("Mac")} onSet={(minutes, text) => void run("set_timer", { minutes, text })} onStop={() => void run("stop_timer")} />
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
        <Advanced all={progress.all} onOpen={(secret) => invoke<boolean>("open_all", { secret }).catch((e) => (setFailure(String(e)), false))} />
      </main>
    )

  return (
    <main key={page} className={left.current ? "page home" : "home"}>
      {notices}
      <ProgressCard progress={progress} prizes={prizes} wear={drawnAs(asToday(config.accessories, active, opened), on, buds, opened, active.has("offline"))} skin={skin} />
      <fieldset disabled={configError !== null}>
        <Wardrobe rules={config.accessories} worn={on} active={active} prizes={prizes} opened={opened} comes={inWords} skin={skin} onChange={(accessories) => save({ accessories })} />
        <Outfits config={config} active={active} opened={opened} skinOf={(color) => skinOf(color, system)} onChange={save} />
        <Link title="Когда что надевать" onGo={() => go("when")}>
          Праздники, времена года, музыка, порядок и цвета вещей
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
          {config.clipboard && state.shotsWait && (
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
      <Link title="Напомнить" onGo={() => go("remind")}>
        {state.timer ? (state.timer.rang ? "Время вышло" : `Осталось минут: ${state.timer.left}`) : "Песочные часы и слова, которые котик скажет"}
      </Link>
      <Link title="Дополнительно" onGo={() => go("more")}>
        Звук и секрет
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
