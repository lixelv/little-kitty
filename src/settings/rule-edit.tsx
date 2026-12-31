import { useState } from "react"

import type { Skin } from "../cat/coats"
import { drawnAs, isOwn, lookOn, ownDays, type AccessoryId, type AccessoryRule, type Active, type Look, type Opened, type PrizeId, type Trigger, type TriggerId } from "../rules"
import { t } from "../texts"
import { Combo } from "./combo"
import { move, setStyle, toggleEvent, winner } from "./edit"
import { looksOf, nameOf } from "./names"
import { ownThings, privateOn } from "./own-things"
import { Preview } from "./preview"
import { Tiles } from "./tiles"

/** One of the app's that this system does not have is not shown at all, one of the user's own whose file is gone is. */
export const pickedOf = (rule: AccessoryRule, triggers: readonly Trigger[]) => rule.when.filter((id) => isOwn(id) || triggers.some((trigger) => trigger.id === id))

interface TriggersProps {
  label: string
  /** What is chosen now. */
  when: readonly TriggerId[]
  triggers: readonly Trigger[]
  /** There is a box for "always" beside it. */
  noAlways?: boolean
  onToggle: (id: TriggerId) => void
  /** Makes a new one; it gets what was typed. */
  onNew: (name: string) => void
}

/** The triggers of a thing: the user's own come first. */
export function TriggerPicker({ label, when, triggers, noAlways, onToggle, onNew }: TriggersProps) {
  const known = (id: TriggerId) => triggers.find((trigger) => trigger.id === id)
  const shown = (id: TriggerId) => !(noAlways && id === "always")
  return (
    <Combo
      label={label}
      placeholder={t.list.add}
      choices={triggers.filter(({ id }) => shown(id)).sort((a, b) => Number(isOwn(b.id)) - Number(isOwn(a.id))).map(({ id, name }) => ({ id, name, mark: isOwn(id) ? t.list.mine : undefined }))}
      picked={when.filter(shown).map((id) => ({ id, name: known(id)?.name ?? t.list.gone(id), gone: !known(id) }))}
      onToggle={onToggle}
      more={{ title: `+ ${t.newTrigger}`, onPick: onNew }}
    />
  )
}

interface Props {
  rule: AccessoryRule
  rules: readonly AccessoryRule[]
  triggers: readonly Trigger[]
  worn: readonly AccessoryId[]
  /** The conditions that hold. */
  active: Active
  opened: Opened
  /** When a prize comes, in words. */
  comes: (id: PrizeId, brief?: boolean) => string
  skin: Skin
  noAlways?: boolean
  onChange: (rules: AccessoryRule[]) => void
  onNew: (name: string) => void
}

/** When a thing is worn and how it looks then: its triggers, and its looks if it has more than one. */
export function RuleEdit({ rule, rules, triggers, worn, active, opened, comes, skin, noAlways, onChange, onNew }: Props) {
  /** The day whose look is chosen; undefined is any other. What is chosen should be seen on the cat at once. */
  const [day, setDay] = useState<TriggerId | undefined>(() => {
    const now = ownDays(rule).find((event) => active.has(event))
    return now && rule.styles?.[now] !== undefined ? now : undefined
  })
  const titleOf = (id: TriggerId) => triggers.find((trigger) => trigger.id === id)?.name ?? id
  const looks = looksOf(rule.id)
  const picked = pickedOf(rule, triggers)
  // One condition needs no look of its own, unless it has one already.
  const days = ownDays(rule).filter((event) => picked.includes(event) && (rule.when.length > 1 || rule.styles?.[event] !== undefined))
  const on = days.find((event) => event === day)
  const look = lookOn(rule, on, opened)
  const wanted = rule.when.some((event) => active.has(event)) || !!privateOn(rule.id)
  const over = wanted ? winner(rules, worn, rule.id) : undefined
  return (
    <>
      <TriggerPicker label={t.list.when(nameOf(rule.id))} when={picked} triggers={triggers} noAlways={noAlways} onToggle={(id) => onChange(toggleEvent(rules, rule.id, id))} onNew={onNew} />
      {over && (
        <div className="line choice wrap">
          <span className="hint">{t.wardrobe.instead(nameOf(over))}</span>
          <button onClick={() => onChange(move(rules, rules.indexOf(rule), rules.findIndex(({ id }) => id === over)))}>{t.list.raise}</button>
        </div>
      )}
      {looks.length > 0 && days.length > 0 && (
        <div className="events days" role="radiogroup" aria-label={t.list.days}>
          <span className="hint">{t.list.dayHint}</span>
          {[undefined, ...days].map((event) => (
            <label key={event ?? ""}>
              <input type="radio" name={`day-${rule.id}`} checked={on === event} onChange={() => setDay(event)} />
              {event ? titleOf(event) : t.list.usually}
            </label>
          ))}
        </div>
      )}
      {looks.length > 0 && (
        <Tiles<Look | "">
          label={t.list.look}
          name={`style-${rule.id}`}
          // A locked one, from an older version, is worn as the plain one.
          value={(look && looks.some(({ style }) => style === look) && (isOwn(rule.id) || opened(`${rule.id}-${look}` as PrizeId)) ? look : looks[0].style) ?? ""}
          tiles={looks.map(({ style, title }) => {
            const prize = (style ? `${rule.id}-${style}` : rule.id) as PrizeId
            const locked = !isOwn(rule.id) && !opened(prize)
            return { id: style ?? "", title, locked: locked ? comes(prize, true) : undefined, picture: <Preview wear={drawnAs([{ ...rule, style }], [rule.id], undefined, undefined, ownThings())} looks={{ [rule.id]: style }} {...skin} locked={locked} /> }
          })}
          onPick={(style) => onChange(setStyle(rules, rule.id, style || undefined, on))}
        />
      )}
    </>
  )
}
