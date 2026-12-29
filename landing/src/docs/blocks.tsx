import { looksOf, named } from "@app/settings/names"
import { t as app } from "@app/texts"
import { ArrowRight, Info } from "lucide-react"
import type { ReactNode } from "react"

import { Tabs } from "@/components/choice"
import { Code } from "@/components/code"
import { RULES } from "@/lib/fitting"
import { chooseSystem, codeFor, SYSTEMS, useSystem, type System } from "@/lib/system"
import { t as site } from "@/texts"
import { docs, type Block } from "@/texts/docs"
import { CanvasMap } from "./canvas-map"
import { Demo } from "./demo"
import { BUILT_IN, example } from "./examples"
import { langOf } from "./files"
import { PageLink, Rich } from "./rich"

function Table({ heads, rows, wide }: { heads: string[]; rows: ReactNode[][]; wide?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className={`w-full text-left text-sm ${wide ? "min-w-[38rem]" : "min-w-[30rem]"}`}>
        <thead className="bg-card">
          <tr>
            {heads.map((head) => (
              <th key={head} className="px-4 py-2.5 font-medium">{head}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y border-t">
          {rows.map((cells, i) => (
            <tr key={i} className="align-top">
              {cells.map((cell, k) => (
                <td key={k} className="px-4 py-2.5 leading-6 text-muted-foreground">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
const mono = (text: string) => <span className="font-mono text-[13px] text-foreground">{text}</span>

/** What a script may call the app's own things. */
function Things() {
  const t = docs().things
  const looks = (id: (typeof RULES)[number]["id"]) => (id === "wifi" ? ["on", "off", "back"] : looksOf(id).flatMap(({ style }) => style ?? []))
  return <Table heads={[t.id, t.name, t.looks]} rows={RULES.filter(({ id }) => id !== "none").map(({ id }) => [mono(id), named(id), mono(looks(id).join(", "))])} />
}

function Triggers() {
  return (
    <div className="divide-y rounded-lg border">
      {Object.entries(BUILT_IN).map(([id, text]) => (
        <details key={id} className="group">
          <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-3 px-4 py-3">
            <span className="font-medium">{app.events[id as keyof typeof app.events]}</span>
            <span className="font-mono text-[13px] text-muted-foreground">{id}</span>
          </summary>
          <div className="border-t">
            <Code code={text} lang="lua" title={`${id}.lua`} bare />
          </div>
        </details>
      ))}
    </div>
  )
}

export function Blocks({ of }: { of: readonly Block[] }) {
  return of.map((block, i) => <Shown key={i} block={block} />)
}

function Shown({ block }: { block: Block }): ReactNode {
  const t = docs()
  const system = useSystem()
  if (typeof block === "string") return <p className="leading-7 text-muted-foreground"><Rich>{block}</Rich></p>
  if ("h2" in block)
    return (
      <h2 id={block.id} className="mt-8 scroll-mt-20 text-2xl font-semibold tracking-[-0.02em] text-balance">
        <a href={`#${block.id}`}>{block.h2}</a>
      </h2>
    )
  if ("h3" in block)
    return (
      <h3 id={block.id} className="mt-3 scroll-mt-20 text-lg font-medium tracking-[-0.01em]">
        <a href={`#${block.id}`}>{block.h3}</a>
      </h3>
    )
  if ("mac" in block) {
    const picker = <Tabs label={site.install.system} of={SYSTEMS} value={system} onPick={(next) => chooseSystem(next as System)} />
    return <Code code={block[system]} lang={block.lang} title={picker} />
  }
  if ("demo" in block) return <Demo id={block.demo} />
  if ("example" in block) return <Code code={codeFor(system, example(block.example))} lang={langOf(block.example)} title={block.file} className="max-h-[36rem]" />
  if ("code" in block) return <Code code={codeFor(system, block.code)} lang={block.lang} title={block.file} />
  if ("api" in block) return <Table wide heads={[t.heads.name, t.heads.type, t.heads.what]} rows={block.api.map(([name, type, what]) => [mono(name), <span className="font-mono text-[13px]">{type}</span>, <Rich>{what}</Rich>])} />
  if ("rows" in block) return <Table heads={[t.heads.name, t.heads.what]} rows={block.rows.map(([code, what]) => [mono(code), <Rich>{what}</Rich>])} />
  if ("note" in block)
    return (
      <aside className="flex gap-3 rounded-lg border bg-card px-4 py-3 text-sm leading-6 text-muted-foreground">
        <Info aria-hidden className="mt-1 size-4 shrink-0 text-foreground" />
        <p><Rich>{block.note}</Rich></p>
      </aside>
    )
  if ("cards" in block) {
    const pages = t.groups.flatMap(({ pages }) => pages)
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {block.cards.map((slug) => {
          const page = pages.find((page) => page.slug === slug)!
          return (
            <PageLink key={slug} slug={slug} className="group flex flex-col gap-1 rounded-lg border p-4 transition-colors hover:bg-card">
              <span className="flex items-center justify-between font-medium">
                {page.title}
                <ArrowRight aria-hidden className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </span>
              <span className="text-sm text-muted-foreground">{page.lead}</span>
            </PageLink>
          )
        })}
      </div>
    )
  }
  if ("steps" in block)
    return (
      <ol className="ml-3.5 border-l pl-7">
        {block.steps.map(({ title, blocks }, i) => (
          <li key={title} className="relative pb-8 last:pb-0">
            <span aria-hidden className="absolute -left-[calc(1.75rem+0.9375rem)] grid size-7.5 place-items-center rounded-full border-4 border-background bg-muted font-mono text-xs">{i + 1}</span>
            <h3 className="pt-0.5 font-medium">{title}</h3>
            {blocks.length > 0 && <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-4"><Blocks of={blocks} /></div>}
          </li>
        ))}
      </ol>
    )
  if ("show" in block) return { canvas: <CanvasMap />, things: <Things />, triggers: <Triggers /> }[block.show]
  return (
    <ul className="ml-5 list-disc space-y-2 leading-7 text-muted-foreground">
      {block.list.map((item) => (
        <li key={item}><Rich>{item}</Rich></li>
      ))}
    </ul>
  )
}
