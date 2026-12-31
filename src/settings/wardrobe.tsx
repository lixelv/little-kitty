import type { Skin } from "../cat/coats"
import { viewOf } from "../cat/portrait"
import { asToday, drawnAs, fireIn, isOwn, stylesOf, type AccessoryId, type AccessoryRule, type Active, type Opened, type Part, type Prize, type PrizeId, type Trigger } from "../rules"
import { cameAt, choose, chosen, homeOf, wornOn } from "./edit"
import { t } from "../texts"
import { bareOf, nameOf } from "./names"
import { ownThings, privateOn } from "./own-things"
import { Preview } from "./preview"
import { Tiles } from "./tiles"

interface Props {
  rules: AccessoryRule[]
  /** What is on now, and the conditions that hold. */
  worn: AccessoryId[]
  active: Active
  triggers: readonly Trigger[]
  prizes: readonly Prize[]
  opened: Opened
  comes: (id: PrizeId) => string
  skin: Skin
  onChange: (rules: AccessoryRule[]) => void
}

/** What is on a part of the body now, if that is not what was chosen for it, and why. */
export function Instead({ part, chosen, rules, worn, active, triggers }: Pick<Props, "active" | "triggers"> & { part: Part; chosen: AccessoryId | null; rules: readonly AccessoryRule[]; worn: readonly AccessoryId[] }) {
  const now = wornOn(rules, worn, part)
  if (!now || now === chosen) return null
  const why = rules.find((rule) => rule.id === now)!.when.find((event) => event !== "always" && active.has(event))
  const own = why ? isOwn(why) && (triggers.find(({ id }) => id === why)?.name ?? why) : privateOn(now)
  return (
    <p className="hint now">
      {t.wardrobe.instead(nameOf(now), own ? t.wardrobe.ownTrigger(own) : why && why !== "always" && !isOwn(why) ? t.because[why] : undefined)}
    </p>
  )
}

/** For each part of the body one thing that the cat always wears there, and how it burns. */
export function Wardrobe({ rules, worn, active, triggers, prizes, opened, comes, skin, onChange }: Props) {
  const ruleOf = (id: AccessoryId) => rules.find((rule) => rule.id === id)!
  const mine = rules.filter((rule) => rule.id === "none" || opened(rule.id))
  const today = asToday(rules, active, opened)
  /** In the order in which things come; what comes with the seasons is there from the start. Never by the list: that changes with a choice, and they would jump away from the pointer. */
  const comesAt = (id: AccessoryId) => prizes.findIndex((prize) => prize.id === id)
  return (Object.keys(t.parts) as Part[]).map((part) => {
    const things = rules.filter((rule) => rule.id !== "none" && homeOf(rule) === part && (!isOwn(rule.id) || opened(rule.id))).sort((a, b) => comesAt(a.id) - comesAt(b.id) || cameAt(a.id) - cameAt(b.id) || a.id.localeCompare(b.id))
    const always = chosen(mine, part)
    return (
      <section key={part}>
        <Tiles<AccessoryId>
          label={t.parts[part]}
          name={part}
          value={always === null ? "none" : homeOf(ruleOf(always)) === part ? always : null}
          other={always ? nameOf(always) : undefined}
          tiles={[
            { id: "none", title: bareOf(part), picture: <Preview {...skin} whole={part === "fire"} at={viewOf(part)} /> },
            ...things.map((rule) => {
              const locked = !opened(rule.id as PrizeId)
              return { id: rule.id, title: nameOf(rule.id), locked: locked ? comes(rule.id as PrizeId) : undefined, picture: <Preview wear={drawnAs(today, [rule.id], "both", opened, ownThings())} looks={stylesOf(today)} kind={fireIn(rule.id)} whole={part === "fire"} {...skin} locked={locked} /> }
            }),
          ]}
          onPick={(id) => onChange(choose(rules, part, id === "none" ? null : id))}
        />
        <Instead part={part} chosen={always} rules={rules} worn={worn} active={active} triggers={triggers} />
      </section>
    )
  })
}
