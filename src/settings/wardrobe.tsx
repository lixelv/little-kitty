import type { Skin } from "../cat/coats"
import { viewOf } from "../cat/portrait"
import { asToday, drawnAs, fireIn, isOwn, stylesOf, type AccessoryId, type AccessoryRule, type Opened, type Part, type Prize, type PrizeId, type Trigger, type TriggerId } from "../rules"
import { choose, chosen, homeOf } from "./edit"
import { bareOf, BECAUSE, nameOf, PARTS } from "./names"
import { Preview } from "./preview"
import { Tiles } from "./tiles"

interface Props {
  rules: AccessoryRule[]
  /** What is on now, and the conditions that hold. */
  worn: AccessoryId[]
  active: ReadonlySet<TriggerId>
  triggers: readonly Trigger[]
  prizes: readonly Prize[]
  opened: Opened
  comes: (id: PrizeId) => string
  skin: Skin
  onChange: (rules: AccessoryRule[]) => void
}

/** For each part of the body one thing that the cat always wears there, and how it burns. */
export function Wardrobe({ rules, worn, active, triggers, prizes, opened, comes, skin, onChange }: Props) {
  const ruleOf = (id: AccessoryId) => rules.find((rule) => rule.id === id)!
  const mine = rules.filter((rule) => rule.id === "none" || opened(rule.id))
  const today = asToday(rules, active, opened)
  /** In the order in which things come; what comes with the seasons is there from the start. */
  const comesAt = (id: AccessoryId) => prizes.findIndex((prize) => prize.id === id)
  return (Object.keys(PARTS) as Part[]).map((part) => {
    const things = rules.filter((rule) => rule.id !== "none" && homeOf(rule) === part && (!isOwn(rule.id) || opened(rule.id))).sort((a, b) => comesAt(a.id) - comesAt(b.id))
    const always = chosen(mine, part)
    const now = worn.find((id) => ruleOf(id).parts.includes(part))
    const why = now && ruleOf(now).when.find((event) => event !== "always" && active.has(event))
    return (
      <section key={part}>
        <Tiles<AccessoryId>
          label={PARTS[part]}
          name={part}
          value={always === null ? "none" : homeOf(ruleOf(always)) === part ? always : null}
          other={always ? nameOf(always) : undefined}
          tiles={[
            { id: "none", title: bareOf(part), picture: <Preview {...skin} whole={part === "fire"} at={viewOf(part)} /> },
            ...things.map((rule) => {
              const locked = !opened(rule.id as PrizeId)
              return { id: rule.id, title: nameOf(rule.id), locked: locked ? comes(rule.id as PrizeId) : undefined, picture: <Preview wear={drawnAs(today, [rule.id], "both", opened)} looks={stylesOf(today)} kind={fireIn(rule.id)} whole={part === "fire"} {...skin} locked={locked} /> }
            }),
          ]}
          onPick={(id) => onChange(choose(rules, part, id === "none" ? null : id))}
        />
        {now && now !== always && (
          <p className="hint now">
            Сейчас здесь «{nameOf(now)}»{why && why !== "always" && `, потому что ${isOwn(why) ? `включён триггер «${triggers.find(({ id }) => id === why)?.name ?? why}»` : BECAUSE[why]}`}.
          </p>
        )}
      </section>
    )
  })
}
