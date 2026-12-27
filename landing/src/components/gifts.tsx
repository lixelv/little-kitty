import { asWorn } from "@app/cat/gift"
import { fireIn, type Prize } from "@app/rules"
import { nameOf } from "@app/settings/names"
import { useState } from "react"

import { Cat } from "@/components/cat"
import { Portrait } from "@/components/portrait"
import { Tiles } from "@/components/tiles"
import { Button } from "@/components/ui/button"
import { LADDER, lasting } from "@/lib/ladder"
import { useMedia } from "@/lib/use-media"

type Thing = (typeof LADDER)[number]["things"][number]

/** What typing opens. The one that is picked comes to the cat in a box, as in the app. */
export function Gifts() {
  const light = useMedia("(prefers-color-scheme: light)")
  // Every box has a cat of its own: the next one does not wait until this one is over.
  const [{ gift, turn }, setGift] = useState<{ gift: Prize | null; turn: number }>({ gift: null, turn: 0 })
  const tier = LADDER.find(({ rarity }) => rarity === gift?.rarity)
  const thing = tier?.things.find(({ id }) => id === gift?.id)
  const give = (next: Prize) => setGift({ gift: next, turn: turn + 1 })

  return (
    <div className="grid grid-cols-1 overflow-clip rounded-xl border md:grid-cols-[1fr_minmax(17rem,22rem)]">
      <div className="sticky top-0 z-10 border-b bg-card md:static md:order-last md:border-b-0 md:border-l">
        <div className="flex h-full items-stretch md:flex-col">
          <div className="flex shrink-0 items-end justify-center border-r px-2 pt-3 min-[360px]:px-3 md:flex-1 md:border-r-0 md:border-b md:pt-8">
            <Cat key={turn} wear={[]} kind={null} light={light} coat={null} gift={gift} className="w-[104px] md:w-[242px]" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-3 px-4 py-3 md:flex-none md:p-5">
            <p aria-live="polite" className="text-sm text-muted-foreground">
              {thing && tier ? (
                <>
                  <span className="text-foreground">{nameOf(thing.id)}</span>. {tier.one}, через {lasting(thing.at)} печати.
                </>
              ) : (
                "Выбери вещь, и котик получит её в коробке."
              )}
            </p>
            <Button variant="outline" disabled={!gift} onClick={() => gift && give(gift)} className="h-auto min-h-8 whitespace-normal motion-reduce:hidden">
              Ещё раз
            </Button>
          </div>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-6 p-5 sm:p-6">
        {LADDER.map(({ rarity, name, things }) => (
          <Tiles<Thing["id"]>
            key={rarity}
            label={name}
            name="gift"
            value={things.find(({ id }) => id === gift?.id)?.id ?? null}
            other={`от ${from(things[0].at)} до ${things.at(-1)!.at / 60} часов`}
            tiles={things.map(({ id }) => ({ id, title: nameOf(id), picture: <Portrait wear={fireIn(id) ? [] : asWorn(id)} kind={fireIn(id)} light={light} coat={null} /> }))}
            onPick={(id) => give({ id, rarity, at: things.find((one) => one.id === id)!.at })}
          />
        ))}
      </div>
    </div>
  )
}

/** «от 15 минут до 2 часов», but «от 4 до 14 часов». */
const from = (minutes: number) => (minutes < 60 ? lasting(minutes) : minutes / 60)
