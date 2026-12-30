import { useState } from "react"

import { Code } from "@/components/code"
import { Tabs } from "@/components/choice"
import { Button } from "@/components/ui/button"
import type { Lang } from "@/lib/highlight"
import { codeFor, useSystem } from "@/lib/system"
import { docs } from "@/texts/docs"
import { cn } from "cn"
import { example, type Example } from "./examples"

export const langOf = (name: string) => name.split(".").at(-1) as Lang
/** What an example is called in the app's folder. */
export const nameOf = (name: Example) => (name === "desk.json" ? "my-night.json" : name === "friday.lua" ? "my-weekend.lua" : name === "coffee.lua" ? "my-mug.lua" : `my-${name}`)
/** More rows than these are folded. */
const FEW = 9

/** The files of a demo; a long one shows its beginning first. */
export function Files({ names }: { names: readonly Example[] }) {
  const t = docs()
  const [name, setName] = useState(names[0])
  const [open, setOpen] = useState(false)
  const text = codeFor(useSystem(), example(name))
  const long = text.trimEnd().split("\n").length > FEW
  return (
    <div className="relative border-t">
      <Code
        code={text}
        lang={langOf(name)}
        title={<Tabs label={t.files} of={Object.fromEntries(names.map((name) => [name, nameOf(name)]))} value={name} onPick={(next) => setName(next as Example)} />}
        bare
        className={cn(long && (open ? "max-h-[36rem] pb-14" : "max-h-40 overflow-hidden"))}
      />
      {long && (
        <div className={cn("pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-center pb-3", !open && "h-28 bg-linear-to-t from-card to-transparent")}>
          <Button variant="outline" size="sm" className="pointer-events-auto dark:bg-background" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? t.hideCode : t.showCode}
          </Button>
        </div>
      )}
    </div>
  )
}
