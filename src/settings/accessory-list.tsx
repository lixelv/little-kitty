import { useRef, useState, type PointerEvent } from "react"

import type { AccessoryId, AccessoryRule, EventId, HeadphoneStyle } from "../rules"
import { move, setStyle, toggleEvent } from "./edit"

const NAMES: Record<AccessoryId, string> = { airpods: "AirPods", headphones: "Наушники", "santa-hat": "Новогодняя шапка", none: "Ничего", crown: "Корона" }
const EVENTS: Record<EventId, string> = { always: "Всегда", "new-year": "Новый год", "audio-playing": "Играет музыка", "airpods-connected": "AirPods подключены" }
const STYLES: Record<HeadphoneStyle, string> = { max: "AirPods Max", mono: "Минимализм" }

interface Props {
  rules: AccessoryRule[]
  supported: EventId[]
  worn: AccessoryId[]
  disabled: boolean
  onChange: (rules: AccessoryRule[]) => Promise<void>
}

export function AccessoryList({ rules, supported, worn, disabled, onChange }: Props) {
  const list = useRef<HTMLOListElement>(null)
  /** While a line is dragged: which one, and the list as it would be. */
  const [drag, setDrag] = useState<{ id: AccessoryId; rules: AccessoryRule[] } | null>(null)
  const shown = drag?.rules ?? rules
  const end = shown.findIndex((r) => r.id === "none")

  const follow = (e: PointerEvent) => {
    if (!drag) return
    const at = drag.rules.findIndex((r) => r.id === drag.id)
    const middles = [...list.current!.children].map((row) => {
      const { top, height } = row.getBoundingClientRect()
      return top + height / 2
    })
    // Past the middle of a neighbour the two change places.
    let to = at
    while (to > 0 && e.clientY < middles[to - 1]) to--
    while (to < middles.length - 1 && e.clientY > middles[to + 1]) to++
    if (to !== at) setDrag({ ...drag, rules: move(drag.rules, at, to) })
  }

  const drop = () => {
    if (!drag) return
    // Shown until the app has the new order, or the old one would flash.
    const changed = drag.rules.some((r, i) => r.id !== rules[i]?.id)
    if (changed) void onChange(drag.rules).finally(() => setDrag(null))
    else setDrag(null)
  }

  return (
    <ol ref={list} className="accessories" onPointerMove={follow} onPointerUp={drop} onPointerCancel={() => setDrag(null)}>
      {shown.map((rule, i) => (
        <li key={rule.id} className={[i > end && end >= 0 ? "off" : "", drag?.id === rule.id ? "dragged" : ""].join(" ")}>
          <span
            className="grip"
            aria-hidden
            onPointerDown={(e) => {
              if (disabled || e.button !== 0) return
              // By the list: a line that changes its place in the page would lose the pointer.
              list.current!.setPointerCapture(e.pointerId)
              setDrag({ id: rule.id, rules })
            }}
          >
            ⠿
          </span>
          <div className="rule">
            <div className="name">
              {NAMES[rule.id]}
              {worn.includes(rule.id) && <span className="worn">надето</span>}
            </div>
            {rule.id === "none" ? (
              <div className="hint">Всё, что ниже, котик не надевает</div>
            ) : (
              <div className="events">
                {supported.map((event) => (
                  <label key={event}>
                    <input type="checkbox" checked={rule.when.includes(event)} onChange={() => void onChange(toggleEvent(rules, rule.id, event))} />
                    {EVENTS[event]}
                  </label>
                ))}
              </div>
            )}
            {rule.id === "headphones" && (
              <div className="events">
                {(Object.keys(STYLES) as HeadphoneStyle[]).map((style) => (
                  <label key={style}>
                    <input type="radio" name="style" checked={(rule.style ?? "max") === style} onChange={() => void onChange(setStyle(rules, style))} />
                    {STYLES[style]}
                  </label>
                ))}
              </div>
            )}
          </div>
          <div className="arrows">
            <button aria-label={`${NAMES[rule.id]}: выше`} disabled={i === 0} onClick={() => void onChange(move(rules, i, i - 1))}>
              ↑
            </button>
            <button aria-label={`${NAMES[rule.id]}: ниже`} disabled={i === shown.length - 1} onClick={() => void onChange(move(rules, i, i + 1))}>
              ↓
            </button>
          </div>
        </li>
      ))}
    </ol>
  )
}
