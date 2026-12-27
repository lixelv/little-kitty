import { Pause, Play } from "lucide-react"
import { useMemo, useState } from "react"

import { Cat } from "@/components/cat"
import { Panel } from "@/components/panel"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { fittingOf, outfit } from "@/lib/fitting"
import { useMedia } from "@/lib/use-media"

const PLAYS = {
  film: { name: "Фильм на весь экран", playing: "Котик в 3D-очках и с ведром попкорна. Ест он не спеша, пока ты ничего не печатаешь.", paused: "Очки на лбу, попкорн ждёт. Продолжишь смотреть, и он тоже." },
  music: { name: "Музыка", playing: "Котик в наушниках. Звонки и уведомления он за музыку не считает.", paused: "Музыка встала, и наушники он снял." },
}
type Play = keyof typeof PLAYS

/** What the cat does when something plays, and when that is paused. */
export function Theatre() {
  const light = useMedia("(prefers-color-scheme: light)")
  const [play, setPlay] = useState<Play>("film")
  const [paused, setPaused] = useState(false)
  // As in the app: a film on a pause is still a film, and music on a pause is silence.
  const { wear } = useMemo(() => outfit(fittingOf(play === "film" ? ["video-fullscreen"] : paused ? [] : ["audio-playing"])), [play, paused])

  return (
    <Panel cat={<Cat wear={wear} kind={null} light={light} coat={null} playback={paused ? "paused" : "playing"} className="w-[176px] sm:w-[220px]" />}>
      <ToggleGroup type="single" variant="outline" spacing={0} aria-label="Что играет" value={play} onValueChange={(next) => next && (setPlay(next as Play), setPaused(false))}>
        {Object.entries(PLAYS).map(([id, { name }]) => (
          <ToggleGroupItem key={id} value={id}>
            {name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p aria-live="polite" className="min-h-[3lh] max-w-prose text-muted-foreground sm:min-h-[2lh]">
        {PLAYS[play][paused ? "paused" : "playing"]}
      </p>
      <Button variant="outline" onClick={() => setPaused(!paused)}>
        {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
        {paused ? "Продолжить" : "Пауза"}
      </Button>
    </Panel>
  )
}
