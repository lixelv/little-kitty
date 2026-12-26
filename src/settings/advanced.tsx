import { useState } from "react"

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
