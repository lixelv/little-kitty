import { activeEvents } from "@app/rules"
import { ArrowRight, Check } from "lucide-react"
import { useCallback, useState, type ReactNode } from "react"

import { version } from "../../package.json"

import { Cat, type Trick } from "@/components/cat"
import { DownloadButton } from "@/components/download-button"
import { Emotions } from "@/components/emotions"
import { FittingRoom } from "@/components/fitting-room"
import { Gifts } from "@/components/gifts"
import { Pockets } from "@/components/pockets"
import { Skins } from "@/components/skins"
import { Switches } from "@/components/switches"
import { Theatre } from "@/components/theatre"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Workshop } from "@/components/workshop"
import { downloadUrl } from "@/lib/download"
import { fittingOf, outfit } from "@/lib/fitting"
import { chooseSystem, HERE, SYSTEMS, useSystem, type System } from "@/lib/system"
import { useLight } from "@/lib/theme"
import { lang, t } from "@/texts"
import { cn } from "cn"

const FILES: Record<System, string | null> = { mac: downloadUrl(import.meta.env.VITE_MAC_DOWNLOAD_URL), windows: downloadUrl(import.meta.env.VITE_WINDOWS_DOWNLOAD_URL) }
const NEWS = "https://github.com/lixelv/little-kitty/releases/latest"
const WIDTH = "mx-auto w-full max-w-5xl px-5 sm:px-8"

/** By the date, as in the app: in December it wears the hat. */
const TODAY = [...activeEvents([], new Date())]
const { wear: WEAR, kind: KIND } = outfit(fittingOf(TODAY))

/** What there is to do with it, and what cannot be done with a finger or when nothing should move. */
const TRICKS: readonly { id: Trick; className?: string }[] = [{ id: "type" }, { id: "look" }, { id: "ear" }, { id: "pet" }, { id: "burn", className: "motion-reduce:hidden" }]

function Hero() {
  // The other way round than in the app: here the page itself is behind the cat, and a black one is lost on black.
  const light = !useLight()
  const [done, setDone] = useState<ReadonlySet<Trick>>(new Set())
  const onTrick = useCallback((trick: Trick) => setDone((old) => (old.has(trick) ? old : new Set(old).add(trick))), [])

  return (
    <header className="relative">
      <Switches className={cn(WIDTH, "absolute inset-x-0 top-3")}>
        <Button asChild variant="ghost">
          <a href={`/${lang}/docs/`}>{t.docs}</a>
        </Button>
      </Switches>
      {/* The line under this block is the desk the cat sits at. */}
      <div className="border-b">
        <div className={cn(WIDTH, "grid items-end gap-x-12 pt-20 sm:pt-14 md:min-h-[min(78svh,44rem)] md:grid-cols-[1fr_auto]")}>
          <div className="md:self-center md:pb-8">
            <h1 className="text-5xl font-semibold tracking-[-0.03em] sm:text-7xl lg:text-8xl">LittleKitty</h1>
            <p className="mt-4 max-w-md text-xl text-balance text-muted-foreground sm:text-2xl">{t.lead}</p>
            <Downloads of={HERE} />
            <p className="mt-4 text-sm text-muted-foreground">
              {t.needs[HERE ?? "either"]}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t.version(version)}{" "}
              <a href={NEWS} className="text-foreground underline underline-offset-4">
                {t.news}
              </a>
            </p>
          </div>
          <Cat wear={WEAR} kind={KIND} light={light} coat={null} onTrick={onTrick} className="w-[198px] justify-self-center md:w-[330px] lg:w-[374px]" />
        </div>
      </div>
      <ul className={cn(WIDTH, "grid gap-x-8 gap-y-6 py-8 sm:grid-cols-2 lg:grid-cols-5")}>
        {TRICKS.map(({ id, className }) => {
          const { mouse, touch, what } = t.tricks[id]
          return (
          <li key={id} className={cn(className, !touch && "pointer-coarse:hidden")}>
            <p className="flex items-center gap-1.5 font-medium">
              <span className={cn(touch && "pointer-coarse:hidden")}>{mouse}</span>
              {touch && <span className="hidden pointer-coarse:inline">{touch}</span>}
              {done.has(id) && <Check aria-label={t.done} className="size-4 text-success" />}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{id === "burn" && KIND === "snow" ? t.burnSnow : what}</p>
          </li>
          )
        })}
      </ul>
    </header>
  )
}

function Coats() {
  return (
    <Section title={t.coats.title} lead={t.coats.lead}>
      <Skins />
      <p className="mt-8 max-w-prose text-sm text-muted-foreground">{t.coats.more}</p>
    </Section>
  )
}

function Faces() {
  return (
    <Section title={t.faces.title} lead={t.faces.lead}>
      <Emotions />
      <p className="mt-4 max-w-prose text-sm text-muted-foreground">
        {t.faces.more}
      </p>
    </Section>
  )
}

function Films() {
  return (
    <Section title={t.films.title} lead={t.films.lead}>
      <Theatre />
    </Section>
  )
}

function Clipboard() {
  return (
    <Section title={t.clipboard.title} lead={t.clipboard.lead}>
      <Pockets />
      <p className="mt-4 max-w-prose text-sm text-muted-foreground">
        {t.clipboard.more}
      </p>
    </Section>
  )
}

function More() {
  return (
    <Section title={t.more.title} lead={t.more.lead}>
      <Facts of={t.more.facts} className="sm:grid-cols-2 lg:grid-cols-3" />
    </Section>
  )
}

function Fitting() {
  return (
    <Section title={t.fitting.title} lead={t.fitting.lead}>
      <FittingRoom today={TODAY} />
      <p className="mt-4 max-w-prose text-sm text-muted-foreground">
        {t.fitting.more}
      </p>
    </Section>
  )
}

function Extend() {
  return (
    <Section title={t.extend.title} lead={t.extend.lead}>
      <Workshop />
      <p className="mt-4 mb-12 max-w-prose text-sm text-muted-foreground">{t.extend.more}</p>
      <Facts of={t.extend.facts} className="sm:grid-cols-2" />
      <Button asChild size="lg" className="mt-10">
        <a href={`/${lang}/docs/`}>
          {t.extend.docs}
          <ArrowRight aria-hidden data-icon="inline-end" />
        </a>
      </Button>
    </Section>
  )
}

function Prizes() {
  return (
    <Section title={t.prizes.title} lead={t.prizes.lead}>
      <Gifts />
      <p className="mt-4 max-w-prose text-sm text-muted-foreground">
        {t.prizes.more}
      </p>
    </Section>
  )
}

function Privacy() {
  return (
    <Section title={t.privacy.title} lead={t.privacy.lead}>
      <Facts of={t.privacy.facts} className="md:grid-cols-2" />
    </Section>
  )
}

function Facts({ of, className }: { of: readonly { title: string; text: string }[]; className: string }) {
  return (
    <dl className={cn("grid gap-8", className)}>
      {of.map(({ title, text }) => (
        <div key={title}>
          <dt className="font-medium">{title}</dt>
          <dd className="mt-2 text-muted-foreground">{text}</dd>
        </div>
      ))}
    </dl>
  )
}

function Install() {
  const system = useSystem()
  return (
    <Section title={t.install.title} lead={t.install.lead}>
      <ToggleGroup type="single" variant="outline" spacing={0} aria-label={t.install.system} value={system} onValueChange={(next) => next && chooseSystem(next as System)} className="mb-6">
        {Object.entries(SYSTEMS).map(([id, name]) => (
          <ToggleGroupItem key={id} value={id}>
            {name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <ol className="divide-y border-y">
        {t.install[system].map(({ title, text }, i) => (
          <li key={title} className="grid gap-x-8 gap-y-1 py-6 md:grid-cols-[1.5rem_16rem_1fr]">
            <span aria-hidden className="font-mono text-muted-foreground">
              {i + 1}
            </span>
            <h3 className="font-medium">{title}</h3>
            <p className="max-w-prose text-muted-foreground">{text}</p>
          </li>
        ))}
      </ol>
      <Downloads of={system} />
    </Section>
  )
}

/** Only the file for this system. A phone has neither, so there both are named. */
function Downloads({ of }: { of: System | null }) {
  const systems = of ? [of] : (["mac", "windows"] as const)
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      {systems.map((system) => (
        <DownloadButton key={system} system={system} url={FILES[system]} />
      ))}
    </div>
  )
}

function Section({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return (
    <section className="border-t">
      <div className={cn(WIDTH, "py-16 sm:py-24")}>
        <h2 className="text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">{title}</h2>
        <p className="mt-3 mb-10 max-w-xl text-lg text-pretty text-muted-foreground">{lead}</p>
        {children}
      </div>
    </section>
  )
}

export function App() {
  return (
    <main>
      <Hero />
      <Coats />
      <Faces />
      <Films />
      <Clipboard />
      <Fitting />
      <Extend />
      <Prizes />
      <More />
      <Privacy />
      <Install />
    </main>
  )
}
