import { Pause, Play } from "lucide-react"
import { useMemo, useState } from "react"

import { Cat } from "@/components/cat"
import { Panel } from "@/components/panel"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { fittingOf, outfit } from "@/lib/fitting"
import { useLight } from "@/lib/theme"
import { t } from "@/texts"

const PLAYS = ["film", "music"] as const
type Play = (typeof PLAYS)[number]

/** What the cat does when something plays, and when that is paused. */
export function Theatre() {
  const light = useLight()
  const [play, setPlay] = useState<Play>("film")
  const [paused, setPaused] = useState(false)
  // As in the app: a film on a pause is still a film, and music on a pause is silence.
  const { wear } = useMemo(() => outfit(fittingOf(play === "film" ? ["video-fullscreen"] : paused ? [] : ["audio-playing"])), [play, paused])

  return (
    <Panel cat={<Cat wear={wear} kind={null} light={light} coat={null} playback={paused ? "paused" : "playing"} className="w-[176px] sm:w-[220px]" />}>
      <ToggleGroup type="single" variant="outline" spacing={0} aria-label={t.films.what} value={play} onValueChange={(next) => next && (setPlay(next as Play), setPaused(false))}>
        {PLAYS.map((id) => (
          <ToggleGroupItem key={id} value={id}>
            {t.films[id].name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p aria-live="polite" className="min-h-[3lh] max-w-prose text-muted-foreground sm:min-h-[2lh]">
        {t.films[play][paused ? "paused" : "playing"]}
      </p>
      <Button variant="outline" onClick={() => setPaused(!paused)}>
        {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
        {paused ? t.films.resume : t.films.pause}
      </Button>
    </Panel>
  )
}
