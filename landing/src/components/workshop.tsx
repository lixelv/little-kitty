import type { AllOrders, OwnId } from "@app/rules"
import { useEffect, useMemo, useState } from "react"

import { Cat } from "@/components/cat"
import { Choice, Tabs } from "@/components/choice"
import { Code } from "@/components/code"
import { Panel } from "@/components/panel"
import { example, THINGS } from "@/docs/examples"
import { codeFor, useSystem } from "@/lib/system"
import { useLight } from "@/lib/theme"
import { t } from "@/texts"
import { cn } from "cn"

const EXAMPLES = { coding: "cap", battery: "battery", lamp: "lamp" } as const
type Id = keyof typeof EXAMPLES
const EDITOR = "com.microsoft.VSCode"
const FRONTS = { mac: { [EDITOR]: "VS Code", "com.apple.Safari": "Safari" }, windows: { [EDITOR]: "VS Code", "com.apple.Safari": "Edge" } }

/**
 * Things and triggers that are not the app's own. The scripts themselves are not run here: the cat does what they do in the app,
 * which `crates/cat-core/tests/docs.rs` checks.
 */
export function Workshop() {
  const light = useLight()
  const system = useSystem()
  const [id, setId] = useState<Id>("coding")
  const [drawing, setDrawing] = useState(false)
  const [front, setFront] = useState(EDITOR)
  const [level, setLevel] = useState(60)
  const [online, setOnline] = useState(true)
  const [blinks, setBlinks] = useState(0)

  // As in lamp.lua: a second after the network is back.
  useEffect(() => {
    if (online && id === "lamp") {
      const later = setTimeout(() => setBlinks((n) => n + 1), 1000)
      return () => clearTimeout(later)
    }
  }, [online, id])

  const thing: OwnId = `my-${EXAMPLES[id]}`
  const on = id !== "coding" || front === EDITOR
  const wear = useMemo(() => (on ? [thing] : []), [on, thing])
  const own = useMemo(() => {
    const orders: AllOrders = {
      "my-battery": { look: null, fill: level / 100, play: null },
      "my-lamp": { look: online ? null : "off", fill: null, play: blinks ? ["blink", blinks] : null },
    }
    return { things: THINGS, orders }
  }, [level, online, blinks])
  const files = { lua: `my-${id}.lua`, json: `${thing}.json` }

  return (
    <Panel cat={<Cat wear={wear} own={own} kind="red" light={light} coat={null} className="w-[176px] sm:w-[220px]" />} className="lg:grid-cols-[minmax(15rem,20rem)_1fr]">
      <Choice label={t.extend.example} of={t.extend.examples} value={id} onPick={(next) => setId(next as Id)} />
      <div className="flex min-h-14 flex-col gap-2">
        <p className="text-sm text-muted-foreground">{t.extend.try[id]}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {id === "coding" && <Choice label="system.apps.front" of={FRONTS[system]} value={front} onPick={setFront} />}
          {id === "battery" && (
            <label className="flex h-8 items-center gap-3 font-mono text-sm">
              <input type="range" min={0} max={100} value={level} aria-label="system.battery.level" onChange={(e) => setLevel(+e.target.value)} className="w-40 accent-foreground" />
              {(level / 100).toFixed(2)}
            </label>
          )}
          {id === "lamp" && <Choice label="system.network.online" of={t.extend.network} value={online ? "on" : "off"} onPick={(next) => setOnline(next === "on")} />}
          <p aria-live="polite" className="flex items-center gap-2 font-mono text-sm">
            <span aria-hidden className={cn("size-2 rounded-full", on ? "bg-success" : "bg-muted-foreground/50")} />
            return {String(on)}
          </p>
        </div>
      </div>
      <Code
        code={codeFor(system, example(drawing ? `${EXAMPLES[id]}.json` : `${id}.lua`))}
        lang={drawing ? "json" : "lua"}
        className="h-60"
        title={<Tabs label={t.extend.file} of={files} value={drawing ? "json" : "lua"} onPick={(kind) => setDrawing(kind === "json")} />}
      />
    </Panel>
  )
}
