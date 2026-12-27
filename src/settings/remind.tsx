import { useState } from "react"

import type { Timer } from "../rules"

const LINK = "mkdir -p ~/.local/bin && ln -sf /Applications/LittleKitty.app/Contents/MacOS/LittleKitty ~/.local/bin/littlekitty"
const LONGEST = 24 * 60
/** As in `timer.rs`. */
const WORDS = 80

const minutes = (n: number) => {
  const [ten, hundred] = [n % 10, n % 100]
  return `${n} ${ten === 1 && hundred !== 11 ? "минуту" : ten >= 2 && ten <= 4 && (hundred < 12 || hundred > 14) ? "минуты" : "минут"}`
}

/** When and what the cat is to remind of; there is one timer. */
export function Remind({ timer, mac, onSet, onStop }: { timer: Timer | null; mac: boolean; onSet: (minutes: number, text: string | null) => void; onStop: () => void }) {
  const [wait, setWait] = useState("10")
  const [text, setText] = useState("")
  const [copied, setCopied] = useState(false)
  const n = Number(wait)
  const right = Number.isInteger(n) && n >= 1 && n <= LONGEST
  return (
    <>
      <section>
        <p className="hint">Рядом с клавиатурой встанут песочные часы. Когда время выйдет, котик подпрыгнет и будет ждать, пока ты на него не нажмёшь или не остановишь таймер в меню.</p>
        <form
          className="remind"
          onSubmit={(e) => {
            e.preventDefault()
            if (!right) return
            onSet(n, text.trim() || null)
            setText("")
          }}
        >
          <label>
            Через сколько минут
            <input type="number" min={1} max={LONGEST} step={1} required value={wait} onChange={(e) => setWait(e.target.value)} />
          </label>
          <label>
            О чём
            <input type="text" maxLength={WORDS} placeholder="Можно не писать" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <button disabled={!right}>{timer ? "Поставить вместо прежнего" : "Напомнить"}</button>
        </form>
      </section>
      {timer && (
        <section className="notice">
          <p role="status">
            {timer.rang ? "Время вышло" : `Осталось ${timer.left > 1 ? minutes(timer.left) : "меньше минуты"}`}
            {timer.text ? `: ${timer.text}` : "."}
          </p>
          <button onClick={onStop}>Остановить</button>
        </section>
      )}
      {mac && (
        <section>
          <h2>Из терминала</h2>
          <p className="hint">
            Команда <code>littlekitty in 10m чай</code> ставит то же самое. Чтобы она появилась, один раз выполни в терминале эту строку. Папка <code>~/.local/bin</code> должна быть в <code>PATH</code>.
          </p>
          <code className="command">{LINK}</code>
          <button className="below" onClick={() => void navigator.clipboard.writeText(LINK).then(() => setCopied(true))}>
            {copied ? "Скопировано" : "Скопировать"}
          </button>
        </section>
      )}
    </>
  )
}
