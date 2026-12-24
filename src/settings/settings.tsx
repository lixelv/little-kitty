import { invoke } from "@tauri-apps/api/core"
import { useEffect, useState } from "react"

import { activeEvents, worn, type Config } from "../rules"
import { AccessoryList } from "./accessory-list"
import { setIgnored } from "./edit"
import { useAppState } from "./use-app-state"

const COLORS: Record<Config["color"], string> = { system: "Как в системе", black: "Чёрный", white: "Белый" }

export function Settings() {
  const state = useAppState()
  const [failure, setFailure] = useState<string | null>(null)
  // The file was put right: what was said about it is over.
  useEffect(() => setFailure(null), [state?.configError])
  if (!state) return null

  const { config, configError, events, supported, inputAllowed, playingApps } = state
  const run = (command: string, args?: Record<string, unknown>) =>
    invoke(command, args).then(
      () => setFailure(null),
      (e) => setFailure(String(e)),
    )
  const save = (change: Partial<Config>) => run("save_config", { config: { ...config, ...change } })
  const playing = playingApps.filter((id) => !config.audio.ignore.includes(id))
  const error = configError ?? failure

  return (
    <main>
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
      <fieldset disabled={configError !== null}>
        <section>
          <h2>Аксессуары</h2>
          <p className="hint">Чем выше в списке, тем важнее. Надевается то, у чего выполнено хотя бы одно условие и чьё место не занято.</p>
          <AccessoryList
            rules={config.accessories}
            supported={supported}
            worn={worn(config.accessories, activeEvents(events, new Date()))}
            disabled={configError !== null}
            onChange={(accessories) => save({ accessories })}
          />
        </section>
        <section>
          <h2>Котик</h2>
          <div className="events">
            {(Object.keys(COLORS) as Config["color"][]).map((color) => (
              <label key={color}>
                <input type="radio" name="color" checked={config.color === color} onChange={() => void save({ color })} />
                {COLORS[color]}
              </label>
            ))}
          </div>
          <label>
            <input type="checkbox" checked={config.clickThrough} onChange={() => void save({ clickThrough: !config.clickThrough })} />
            Пропускать клики
          </label>
          <p className="hint">Мышь его не замечает, и перетащить его нельзя.</p>
          <label>
            <input type="checkbox" checked={config.autostart} onChange={() => void save({ autostart: !config.autostart })} />
            Запускать вместе с системой
          </label>
        </section>
        <section>
          <h2>Звук</h2>
          {playing.length === 0 && <p className="hint">Сейчас ничего не играет.</p>}
          <ul className="apps">
            {playing.map((id) => (
              <li key={id}>
                <code>{id}</code>
                <button onClick={() => void save(setIgnored(config, id, true))}>Не считать музыкой</button>
              </li>
            ))}
            {config.audio.ignore.map((id) => (
              <li key={id} className="off">
                <code>{id}</code>
                <button onClick={() => void save(setIgnored(config, id, false))}>Считать музыкой</button>
              </li>
            ))}
          </ul>
        </section>
      </fieldset>
    </main>
  )
}
