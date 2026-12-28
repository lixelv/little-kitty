import { invoke } from "@tauri-apps/api/core"
import { useEffect, useState } from "react"

/** Claude Code draws things and writes triggers, if the user lets it. */
export function ClaudeCode({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const [command, setCommand] = useState("")
  useEffect(() => void invoke<string>("mcp_command").then((command) => setCommand(command ?? ""), () => {}), [])
  return (
    <section>
      <h2>Claude Code</h2>
      <label className="line">
        <input type="checkbox" checked={on} onChange={() => onChange(!on)} />
        Разрешить рисовать вещи и писать триггеры
      </label>
      <p className="hint under">Попроси его нарисовать вещь, и она появится в «Моих вещах». Менять он может только твои вещи и триггеры, а прежнюю версию можно вернуть. Клавиши, буфер обмена и открытые программы он не видит.</p>
      {on && (
        <>
          <p className="below">Один раз выполни в терминале:</p>
          <pre className="said">{command}</pre>
        </>
      )}
    </section>
  )
}

/** The secret that opens everything. It is only compared, and written nowhere. */
export function Advanced({ all, onOpen }: { all: boolean; onOpen: (secret: string | null) => Promise<boolean> }) {
  const [secret, setSecret] = useState("")
  const [wrong, setWrong] = useState(false)
  if (all)
    return (
      <section>
        <h2>Открыто всё</h2>
        <p className="hint">Минуты считаются дальше. Можно вернуться к тому, что открыто печатью.</p>
        <button className="below" onClick={() => void onOpen(null)}>
          Вернуть как было
        </button>
      </section>
    )
  return (
    <section>
      <h2>Секрет</h2>
      <p className="hint">Кто его знает, получает все вещи сразу.</p>
      <form
        className="below"
        onSubmit={(e) => {
          e.preventDefault()
          void onOpen(secret).then((right) => {
            setWrong(!right)
            setSecret("")
          })
        }}
      >
        <input type="password" aria-label="Секрет" autoComplete="off" value={secret} onChange={(e) => (setSecret(e.target.value), setWrong(false))} />
        <button disabled={!secret.trim()}>Открыть</button>
      </form>
      {wrong && (
        <p className="hint" role="alert">
          Не подходит.
        </p>
      )}
    </section>
  )
}
