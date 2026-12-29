import type { Clip } from "@app/rules"
import { useEffect, useRef, useState, type DragEvent } from "react"

import { Cat } from "@/components/cat"
import { Panel } from "@/components/panel"
import { Button } from "@/components/ui/button"
import { kindOf } from "@/lib/dropped"
import { useLight } from "@/lib/theme"
import { t } from "@/texts"

const NOTHING: [] = []
const COPIES = ["file", "files", "text"] as const

/** What is copied is in the cat's paws. Real copying, pasting and dropping work here, too. */
export function Pockets() {
  const light = useLight()
  const [clip, setClip] = useState<Clip>({ kind: "none", count: 0, from: "start" })
  const [paste, setPaste] = useState(0)
  const [over, setOver] = useState(false)
  /** Going from one element to another leaves the first after the second is entered. */
  const inside = useRef(0)
  const put = (kind: Clip["kind"], from: Clip["from"]) => setClip(({ count }) => ({ kind, count: count + 1, from }))

  useEffect(() => {
    const copied = () => getSelection()?.toString() && put("text", "copy")
    addEventListener("copy", copied)
    return () => removeEventListener("copy", copied)
  }, [])

  const drag = (by: number) => (e: DragEvent) => {
    if (!kindOf(e.dataTransfer)) return
    inside.current += by
    setOver(inside.current > 0)
  }
  const drop = (e: DragEvent) => {
    const kind = kindOf(e.dataTransfer)
    if (!kind) return
    // Or else the browser would open the file.
    e.preventDefault()
    inside.current = 0
    setOver(false)
    put(kind, "drop")
  }

  return (
    <Panel
      onDragEnter={drag(1)}
      onDragLeave={drag(-1)}
      onDragOver={(e) => kindOf(e.dataTransfer) && e.preventDefault()}
      onDrop={drop}
      cat={<Cat wear={NOTHING} kind={null} light={light} coat={null} clip={clip} paste={paste} over={over} className="w-[176px] sm:w-[220px]" />}
    >
      <div>
        <p id="copy" className="mb-2 font-medium">
          {t.clipboard.copy}
        </p>
        <div role="group" aria-labelledby="copy" className="flex flex-wrap gap-2">
          {COPIES.map((kind) => (
            <Button key={kind} variant="outline" onClick={() => put(kind, "copy")}>
              {t.clipboard.kinds[kind]}
            </Button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 font-medium">{t.clipboard.andPaste}</p>
        <Button variant="outline" disabled={clip.kind === "none"} onClick={() => setPaste(paste + 1)}>
          {t.clipboard.paste}
        </Button>
      </div>
      <ul className="max-w-prose list-disc space-y-1.5 pl-4 text-sm text-muted-foreground">
        <li>{t.clipboard.hides}</li>
        <li className="pointer-coarse:hidden">{t.clipboard.point}</li>
        <li className="pointer-coarse:hidden">{t.clipboard.drop}</li>
      </ul>
    </Panel>
  )
}
