import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react"
import { flushSync } from "react-dom"

import type { Skin } from "../cat/coats"
import { asToday, drawnAs, fireIn, isOwn, stylesOf, type AccessoryId, type AccessoryRule, type Active, type Bluetooth, type Buds, type DrawnId, type Opened, type PrizeId, type Trigger, type TriggerId } from "../rules"
import { t } from "../texts"
import { move } from "./edit"
import { nameOf } from "./names"
import { canChange, ownThings, privateOf } from "./own-things"
import { Preview } from "./preview"
import { pickedOf, RuleEdit } from "./rule-edit"
import { useSliding } from "./use-sliding"

interface Props {
  rules: AccessoryRule[]
  triggers: readonly Trigger[]
  /** The line that is open at first: whoever comes back here finds it so. */
  first: AccessoryId | null
  worn: AccessoryId[]
  /** The conditions that hold. */
  active: Active
  buds: Buds
  bluetooth: Bluetooth
  opened: Opened
  /** When a prize comes, in words. */
  comes: (id: PrizeId, brief?: boolean) => string
  /** The white cat is the one that wears them. */
  skin: Skin
  disabled: boolean
  onChange: (rules: AccessoryRule[]) => void
  /** Makes a new trigger for this thing. */
  onNew: (id: AccessoryId, name: string) => void
  /** To the page of the thing, where it is drawn. */
  onEdit: (id: DrawnId) => void
  /** Asks for Bluetooth, to see which AirPod is in an ear. */
  onBluetooth: () => void
}

export function AccessoryList({ rules, triggers, first, worn, active, buds, bluetooth, opened, comes, skin, disabled, onChange, onNew, onEdit, onBluetooth }: Props) {
  const list = useRef<HTMLOListElement>(null)
  /** While a line is dragged: which one, and the list as it would be. */
  const [drag, setDrag] = useState<{ id: AccessoryId; rules: AccessoryRule[] } | null>(null)
  /** The last one that was dropped lies over the others until it has slid home. */
  const [over, setOver] = useState<AccessoryId | null>(null)
  /** The one whose conditions are shown. */
  const [open, setOpen] = useState<AccessoryId | null>(first)
  const shown = drag?.rules ?? rules
  const end = shown.findIndex((r) => r.id === "none")
  const sliding = useSliding(list, shown.map((r) => r.id).join())

  const today = asToday(rules, active, opened)
  const known = (id: TriggerId) => triggers.find((trigger) => trigger.id === id)
  const titleOf = (id: TriggerId) => known(id)?.name ?? id

  useEffect(() => {
    if (first) list.current?.querySelector("[aria-expanded=true]")?.scrollIntoView({ block: "center" })
  }, [first])

  const follow = (e: PointerEvent) => {
    if (!drag) return
    const top = sliding.follow(e.clientY)
    if (top === null) return
    const rows = [...list.current!.children] as HTMLElement[]
    const at = drag.rules.findIndex((r) => r.id === drag.id)
    const middle = (i: number) => rows[i].offsetTop + rows[i].offsetHeight / 2
    // An edge past the middle of a neighbour: the two change places.
    let to = at
    while (to > 0 && top < middle(to - 1)) to--
    while (to < rows.length - 1 && top + rows[at].offsetHeight > middle(to + 1)) to++
    if (to !== at) setDrag({ ...drag, rules: move(drag.rules, at, to) })
  }

  const drop = (keep: boolean) => {
    if (!drag) return
    sliding.drop()
    if (keep && drag.rules.some((r, i) => r.id !== rules[i]?.id)) onChange(drag.rules)
    setDrag(null)
  }

  /** The button goes with its line, and the keyboard with the button. */
  const shift = (e: MouseEvent<HTMLButtonElement>, from: number, to: number) => {
    const button = e.currentTarget
    setOver(rules[from].id)
    flushSync(() => onChange(move(rules, from, to)))
    button.focus()
  }

  /** What there is under a line. */
  const more = (rule: AccessoryRule) => (
    <>
      <RuleEdit rule={rule} rules={rules} triggers={triggers} worn={worn} active={active} opened={opened} comes={comes} skin={skin} onChange={onChange} onNew={(name) => onNew(rule.id, name)} />
      {canChange(rule.id, opened) && (
        <div className="tabs below">
          <button onClick={() => onEdit(rule.id as DrawnId)}>{t.list.edit}</button>
        </div>
      )}
    </>
  )

  return (
    <ol ref={list} className="accessories" onPointerMove={follow} onPointerUp={() => drop(true)} onPointerCancel={() => drop(false)}>
      {shown.map((rule, i) => {
        const locked = rule.id !== "none" && !opened(rule.id)
        return (
          <li key={rule.id} className={[rule.id === "none" ? "divides" : i > end && end >= 0 ? "off" : "", worn.includes(rule.id) && rule.id !== "none" ? "on" : "", drag?.id === rule.id ? "dragged" : "", over === rule.id ? "over" : ""].join(" ")}>
            <span
              className="grip"
              aria-hidden
              onPointerDown={(e) => {
                if (disabled || e.button !== 0) return
                // By the list: a line that changes its place in the page would lose the pointer.
                list.current!.setPointerCapture(e.pointerId)
                sliding.take(e.currentTarget.parentElement!, e.clientY)
                setOver(rule.id)
                setDrag({ id: rule.id, rules })
              }}
            >
              ⠿
            </span>
            <Preview wear={drawnAs(today, [rule.id], "both", opened, ownThings())} looks={stylesOf(today)} kind={fireIn(rule.id)} {...skin} locked={locked} />
            <div className="rule">
              {rule.id === "none" || locked ? (
                <div className="what">
                  <span className="name">{nameOf(rule.id)}</span>
                  <span className="hint">{rule.id === "none" ? t.list.below : isOwn(rule.id) ? t.list.broken : comes(rule.id as PrizeId)}</span>
                </div>
              ) : (
                <button className="what" aria-expanded={open === rule.id} onClick={() => setOpen(open === rule.id ? null : rule.id)}>
                  <span className="name">
                    {nameOf(rule.id)}
                    {worn.includes(rule.id) && <span className="worn">{fireIn(rule.id) ? t.now : t.list.worn[rule.id === "airpods" ? buds : "both"]}</span>}
                  </span>
                  <span className="hint">
                    {[...pickedOf(rule, triggers).filter(known).map(titleOf), ...(privateOf(rule.id)?.triggers ?? []).map(({ name }) => name)].join(", ") || (fireIn(rule.id) ? t.never : t.list.notWorn)}
                  </span>
                </button>
              )}
              {!locked && rule.id !== "none" && open === rule.id && more(rule)}
              {rule.id === "airpods" && !locked && bluetooth !== "allowed" && known("airpods-connected") && (
                <div className="ask">
                  <span className="hint">{t.list.bluetooth}</span>
                  <button onClick={onBluetooth}>{t.allow}</button>
                </div>
              )}
            </div>
            <div className="arrows">
              <button aria-label={t.list.up(nameOf(rule.id))} disabled={i === 0} onClick={(e) => shift(e, i, i - 1)}>
                ↑
              </button>
              <button aria-label={t.list.down(nameOf(rule.id))} disabled={i === shown.length - 1} onClick={(e) => shift(e, i, i + 1)}>
                ↓
              </button>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
