import { COLORS, skinOf, type Color } from "@app/cat/coats"
import { viewOf } from "@app/cat/portrait"
import { drawnAs, fireIn, type AccessoryId, type EventId, type Look, type Part } from "@app/rules"
import { homeOf } from "@app/settings/edit"
import { bareOf, looksOf, nameOf, PARTS } from "@app/settings/names"
import { useState } from "react"

import { Cat } from "@/components/cat"
import { Portrait } from "@/components/portrait"
import { Tiles } from "@/components/tiles"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { fittingOf, outfit, pick, RULES, setLook, turn } from "@/lib/fitting"
import { useMedia } from "@/lib/use-media"

const EVENTS: { id: EventId; name: string }[] = [
  { id: "new-year", name: "Новый год" },
  { id: "spring", name: "Весна" },
  { id: "summer", name: "Лето" },
  { id: "autumn", name: "Осень" },
  { id: "winter", name: "Зима" },
  { id: "knowledge-day", name: "1 сентября" },
  { id: "halloween", name: "Хэллоуин" },
  { id: "audio-playing", name: "Играет музыка" },
  { id: "video-fullscreen", name: "Видео на весь экран" },
  { id: "focus", name: "«Не беспокоить»" },
  { id: "offline", name: "Нет сети" },
  { id: "drive", name: "Вставлена флешка" },
  { id: "screenshot", name: "Сделан снимок экрана" },
  { id: "airpods-connected", name: "Подключены AirPods" },
]

/** Everything the cat has, to try on. `today` are the events of the calendar that hold now. */
export function FittingRoom({ today }: { today: readonly EventId[] }) {
  const systemLight = useMedia("(prefers-color-scheme: light)")
  const [fitting, setFitting] = useState(() => fittingOf(today))
  const [color, setColor] = useState<Color>("system")
  const [rush, setRush] = useState(0)
  const { on, styles, wear, kind, names } = outfit(fitting)
  const skin = skinOf(color, systemLight)
  const { events } = fitting

  const turned = (next: string[]) => {
    const { id } = EVENTS.find(({ id }) => next.includes(id) !== events.includes(id))!
    setFitting(turn(fitting, id, next.includes(id)))
  }
  const choose = (part: Part, id: AccessoryId) => {
    setFitting(pick(fitting, part, id === "none" ? null : id))
    // How it burns is seen only when it does.
    if (fireIn(id)) setRush(rush + 1)
  }

  return (
    <div className="grid grid-cols-1 overflow-clip rounded-xl border md:grid-cols-[1fr_minmax(17rem,22rem)]">
      {/* The cat is in sight while things are chosen: beside them, or over them on a phone. */}
      <div className="sticky top-0 z-10 border-b bg-card md:static md:order-last md:border-b-0 md:border-l">
        <div className="flex items-stretch md:sticky md:top-0 md:block">
          <div className="flex shrink-0 items-end justify-center border-r px-2 pt-3 min-[360px]:px-3 md:border-r-0 md:border-b md:pt-8">
            <Cat wear={wear} kind={kind} {...skin} rush={rush} playback={events.some((id) => id === "audio-playing" || id === "video-fullscreen") ? "playing" : "none"} className="w-[104px] md:w-[242px]" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-3 px-4 py-3 md:p-5">
            <p aria-live="polite" className="text-sm text-muted-foreground">
              Надето: <span className="text-foreground">{names}</span>
              <span className="motion-reduce:hidden">
                . От быстрой печати: <span className="text-foreground">{kind ? nameOf(`fire-${kind}`).toLowerCase() : "ничего"}</span>
              </span>
            </p>
            <Button variant="outline" disabled={!kind} onClick={() => setRush(rush + 1)} className="h-auto min-h-8 whitespace-normal motion-reduce:hidden">
              Быстро напечатать
            </Button>
          </div>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-8 p-5 sm:p-6">
        <div>
          <p id="events" className="mb-2 font-medium">
            Что происходит
          </p>
          <ToggleGroup type="multiple" variant="outline" aria-labelledby="events" value={[...events]} onValueChange={turned} className="w-full flex-wrap">
            {EVENTS.map(({ id, name }) => (
              <ToggleGroupItem key={id} value={id} className="aria-pressed:border-foreground">
                {name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="mt-2 text-sm text-muted-foreground">Котик сам надевает то, что для этого полагается. Звонки и уведомления музыкой не считаются, AirPods и «Не беспокоить» он замечает только на Mac.</p>
        </div>
        {(Object.keys(PARTS) as Part[]).map((part) => {
          const things = RULES.filter((rule) => rule.id !== "none" && homeOf(rule) === part)
          const now = on.find((id) => RULES.find((rule) => rule.id === id)!.parts.includes(part))
          const here = things.some(({ id }) => id === now)
          const looks = now && here ? looksOf(now) : []
          return (
            <div key={part} className="flex flex-col gap-4">
              <Tiles<AccessoryId>
                label={PARTS[part]}
                name={part}
                wide={part === "fire"}
                value={now === undefined ? "none" : here ? now : null}
                other={now && nameOf(now)}
                tiles={[
                  { id: "none", title: bareOf(part), picture: <Portrait {...skin} whole={part === "fire"} at={viewOf(part)} /> },
                  ...things.map((rule) => ({
                    id: rule.id,
                    title: nameOf(rule.id),
                    picture: <Portrait wear={drawnAs([{ ...rule, style: styles[rule.id] }], [rule.id])} kind={fireIn(rule.id)} whole={part === "fire"} {...skin} />,
                  })),
                ]}
                onPick={(id) => choose(part, id)}
              />
              {now && looks.length > 0 && (
                <div className="border-l pl-4">
                  <Tiles<Look | "">
                    label="Вид"
                    of={nameOf(now).toLowerCase()}
                    name={`${part}-look`}
                    value={styles[now] ?? looks[0].style ?? ""}
                    tiles={looks.map(({ style, title }) => ({ id: style ?? "", title, picture: <Portrait wear={drawnAs([{ id: now, parts: [], when: [], style }], [now])} {...skin} /> }))}
                    onPick={(style) => setFitting(setLook(fitting, now, style || undefined))}
                  />
                </div>
              )}
            </div>
          )
        })}
        <Tiles<Color>
          label="Котик"
          name="color"
          value={color}
          tiles={(Object.keys(COLORS) as Color[]).map((id) => ({ id, title: COLORS[id], picture: <Portrait {...skinOf(id, systemLight)} /> }))}
          onPick={setColor}
        />
      </div>
    </div>
  )
}
