import { createPainter, CatFire, COLS, ROWS, type Accessory } from "@app/cat/cat-art"
import { createOwn } from "@app/cat/own"
import { POSES, posed, type Pose } from "@app/cat/poses"
import type { AllOrders } from "@app/rules"
import { t as app } from "@app/texts"
import { useEffect, useMemo, useRef, useState } from "react"

import { Cat } from "@/components/cat"
import { Choice } from "@/components/choice"
import { Button } from "@/components/ui/button"
import { useSystem } from "@/lib/system"
import { useLight } from "@/lib/theme"
import { docs } from "@/texts/docs"
import { cn } from "cn"
import { demoOf, WORLD, type Control, type DemoId, type World } from "./demos"
import { THINGS } from "./examples"
import { Files } from "./files"

/** By their ids on macOS: `codeFor` puts those of Windows into what is shown. */
const FRONTS = {
  mac: { "com.microsoft.VSCode": "VS Code", "com.apple.dt.Xcode": "Xcode", "com.apple.Safari": "Safari" },
  windows: { "com.microsoft.VSCode": "VS Code", "com.apple.dt.Xcode": "Visual Studio", "com.apple.Safari": "Edge" },
}
const NO_ORDERS: AllOrders = {}
/** As in stick.lua. */
const FRESH_MS = 5000
const clockOf = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`

/** The cat as a model: it stays in one pose, and only the thing moves. */
function Model({ wear, orders, pose, light, className }: { wear: Accessory; orders: AllOrders; pose: Pose; light: boolean; className: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const [paint, fire, live] = [createPainter(canvas.current!.getContext("2d")!), new CatFire(), createOwn()]
    const looks = Object.fromEntries(Object.entries(orders).map(([id, { look }]) => [id, look ?? undefined]))
    let tick = 40
    const draw = () => {
      const view = { state: "idle" as const, tick: ++tick, since: 100, look: [0, 0] as const, press: null, ears: [false, false] as const, fire: null, light, wear: [wear], ...posed(pose, tick, fire) }
      paint(live(view, THINGS, looks, orders, performance.now()))
    }
    draw()
    const timer = setInterval(draw, 100)
    return () => clearInterval(timer)
  }, [wear, orders, pose, light])
  return <canvas ref={canvas} width={COLS} height={ROWS} role="img" aria-label={app.poses[pose]} className={cn("block [image-rendering:pixelated]", className)} />
}

function Slider({ name, value, shown, max, step, onPick }: { name: string; value: number; shown: string; max: number; step: number; onPick: (value: number) => void }) {
  return (
    <label className="flex h-8 items-center gap-3 text-sm">
      <span className="text-muted-foreground">{name}</span>
      <input type="range" min={0} max={max} step={step} value={value} onChange={(e) => onPick(+e.target.value)} className="w-36 accent-foreground" />
      <span className="w-11 font-mono tabular-nums">{shown}</span>
    </label>
  )
}

function Knob({ of, world, change }: { of: Control; world: World; change: (what: Partial<World>) => void }) {
  const t = docs().demo
  const system = useSystem()
  switch (of) {
    case "hour":
      return <Slider name={t.hour} value={world.minutes} shown={clockOf(world.minutes)} max={23 * 60} step={60} onPick={(minutes) => change({ minutes })} />
    case "time":
      return <Slider name={t.time} value={world.minutes} shown={clockOf(world.minutes)} max={24 * 60 - 15} step={15} onPick={(minutes) => change({ minutes })} />
    case "weekday":
      return <Choice label={t.day} of={Object.fromEntries(t.days.map((day, i) => [i + 1, day]))} value={String(world.weekday)} onPick={(day) => change({ weekday: +day })} />
    case "front":
      return <Choice label="system.apps.front" of={FRONTS[system]} value={world.front} onPick={(front) => change({ front })} />
    case "playback":
      return <Choice label="system.media.playback" of={{ none: "none", playing: "playing", paused: "paused" }} value={world.playback} onPick={(playback) => change({ playback: playback as World["playback"] })} />
    case "battery":
      return <Slider name="level" value={world.level * 100} shown={world.level.toFixed(2)} max={100} step={1} onPick={(level) => change({ level: level / 100 })} />
    case "charging":
      return (
        <label className="flex h-8 items-center gap-2 text-sm">
          <input type="checkbox" checked={world.charging} onChange={(e) => change({ charging: e.target.checked })} className="size-4 accent-foreground" />
          {t.charging}
        </label>
      )
    case "network":
      return <Choice label="system.network.online" of={{ on: t.online, off: t.offline }} value={world.online ? "on" : "off"} onPick={(on) => change({ online: on === "on" })} />
    case "stick":
      return (
        <Button variant="outline" disabled={world.fresh} onClick={() => change({ fresh: true })}>
          {t.plug}
        </Button>
      )
    case "lamp":
      return (
        <>
          <Choice label={t.look} of={{ usual: "look(nil)", off: 'look("off")' }} value={world.look ?? "usual"} onPick={(look) => change({ look: look === "usual" ? null : look })} className="font-mono" />
          <Button variant="outline" className="font-mono" onClick={() => change({ plays: world.plays + 1 })}>
            play("blink")
          </Button>
        </>
      )
    case "bandana":
      return <Choice label={t.look} of={{ red: "red", blue: "blue", green: "green" }} value={world.look ?? "red"} onPick={(look) => change({ look })} className="font-mono" />
    case "pose":
      return <Choice label={t.pose} of={Object.fromEntries(POSES.filter((pose) => pose !== "burns").map((pose) => [pose, app.poses[pose]]))} value={world.pose} onPick={(pose) => change({ pose: pose as Pose })} />
    case "coat":
      return <Choice label={t.coat} of={{ black: t.black, white: t.white }} value={world.light ? "white" : "black"} onPick={(coat) => change({ light: coat === "white" })} />
  }
}

/** A live cat with what its script sees, and the files of the example under it. */
export function Demo({ id }: { id: DemoId }) {
  const demo = demoOf(id)
  const page = useLight()
  const [chosen, setWorld] = useState<World>(() => ({ ...WORLD, ...demo.start }))
  // The cat is of the page's color, and it stands on grey, so either is seen.
  const light = chosen.light ?? page
  const world = useMemo(() => ({ ...chosen, light }), [chosen, light])
  const { fresh, online } = world
  const change = (what: Partial<World>) => setWorld((world) => ({ ...world, ...what }))
  useEffect(() => {
    if (!fresh) return
    const later = setTimeout(() => change({ fresh: false }), FRESH_MS)
    return () => clearTimeout(later)
  }, [fresh])
  // As in lamp.lua: a second after the network is back.
  const [wasOff, setWasOff] = useState(false)
  if (!online && !wasOff) setWasOff(true)
  useEffect(() => {
    if (!online || !wasOff) return
    const later = setTimeout(() => {
      setWasOff(false)
      setWorld((world) => ({ ...world, plays: world.plays + 1 }))
    }, 1000)
    return () => clearTimeout(later)
  }, [online, wasOff])

  const says = demo.returns?.(world)
  const on = demo.always || says !== false
  const wear = typeof demo.wear === "function" ? demo.wear(world) : demo.wear
  const list = useMemo(() => (on ? [wear] : []), [on, wear])
  const own = useMemo(() => ({ things: THINGS, orders: demo.orders?.(world) ?? NO_ORDERS }), [demo, world])
  const size = "w-[154px] sm:w-[176px]"
  return (
    <figure className="overflow-clip rounded-xl border">
      <div className="flex justify-center bg-neutral-200 px-4 pt-6 dark:bg-neutral-800">
        {demo.controls.includes("pose") ? <Model wear={wear} orders={own.orders} pose={world.pose} light={light} className={size} /> : <Cat wear={list} own={own} kind="red" light={light} coat={null} className={size} />}
      </div>
      {(demo.controls.length > 0 || says !== undefined) && (
        <div className="flex min-h-14 flex-wrap items-center gap-x-5 gap-y-2 border-t px-4 py-3">
          {demo.controls.map((of) => (
            <Knob key={of} of={of} world={world} change={change} />
          ))}
          {says !== undefined && (
            <p aria-live="polite" className="flex items-center gap-2 font-mono text-sm sm:ml-auto">
              <span aria-hidden className={cn("size-2 rounded-full", says ? "bg-success" : "bg-muted-foreground/50")} />
              {docs().demo.returns} {String(says)}
            </p>
          )}
        </div>
      )}
      <Files names={demo.files} />
    </figure>
  )
}
