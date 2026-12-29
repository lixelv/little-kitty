import { ArrowLeft, ArrowRight, Check, ChevronRight, Copy, Menu, X } from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"

import { Switches } from "@/components/switches"
import { Button } from "@/components/ui/button"
import { useSystem } from "@/lib/system"
import { lang, t as site } from "@/texts"
import { docs, type Group, type Page } from "@/texts/docs"
import { cn } from "cn"
import { Blocks } from "./blocks"
import { markdownOf } from "./markdown"
import { PageLink, Rich } from "./rich"
import { hrefOf, toAnchor, useSlug } from "./route"
import { Search } from "./search"

const REPOSITORY = "https://github.com/lixelv/little-kitty"

function PagesOf({ group: { title, folded, pages }, slug, onPick }: { group: Group; slug: string; onPick?: () => void }) {
  const inside = pages.some((page) => page.slug === slug)
  const [open, setOpen] = useState(!folded || inside)
  // Whoever comes to one of its pages by a link sees where it is.
  const [was, setWas] = useState(inside)
  if (was !== inside) {
    setWas(inside)
    if (inside) setOpen(true)
  }
  const here = useRef<HTMLAnchorElement>(null)
  useEffect(() => void here.current?.scrollIntoView({ block: "nearest" }), [slug])
  return (
    <div className="pb-6">
      {folded ? (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mb-1 flex w-full items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
          {title}
          <ChevronRight aria-hidden className={cn("size-3.5 transition-transform", open && "rotate-90")} />
        </button>
      ) : (
        <p className="mb-1 px-2.5 text-xs font-medium text-muted-foreground">{title}</p>
      )}
      {open && (
        <ul>
          {pages.map((page) => {
            const current = page.slug === slug
            return (
              <li key={page.slug}>
                <PageLink ref={current ? here : undefined} slug={page.slug} onClick={onPick} aria-current={current ? "page" : undefined} className={cn("block rounded-md px-2.5 py-1.5 text-sm transition-colors hover:bg-muted", current && "bg-muted font-medium")}>
                  {page.title}
                </PageLink>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

const Pages = (props: { slug: string; onPick?: () => void }) => docs().groups.map((group) => <PagesOf key={group.title} group={group} {...props} />)

const headsOf = ({ blocks }: Page) => blocks.flatMap((block) => (typeof block === "string" ? [] : "h2" in block ? [{ id: block.id, title: block.h2, deep: false }] : "h3" in block ? [{ id: block.id, title: block.h3, deep: true }] : []))

/** What is on the page, and where the reader is. */
function Contents({ page }: { page: Page }) {
  const heads = headsOf(page)
  const [now, setNow] = useState("")
  useEffect(() => {
    const look = () => {
      const passed = headsOf(page).filter(({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 120)
      setNow(passed.at(-1)?.id ?? "")
    }
    look()
    addEventListener("scroll", look, { passive: true })
    return () => removeEventListener("scroll", look)
  }, [page])
  if (!heads.length) return null
  return (
    <nav aria-label={docs().contents} className="text-sm">
      <p className="mb-2 text-xs font-medium text-muted-foreground">{docs().contents}</p>
      <ul>
        {heads.map(({ id, title, deep }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={id === now ? "location" : undefined} className={cn("block py-1 text-muted-foreground transition-colors hover:text-foreground", deep && "pl-4", id === now && "text-foreground")}>
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function CopyPage({ page }: { page: Page }) {
  const t = docs()
  const system = useSystem()
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const later = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(later)
  }, [copied])
  const copy = () => navigator.clipboard.writeText(markdownOf(page, `https://little.lixelv.com${hrefOf("")}`, t.heads, system)).then(() => setCopied(true), () => {})
  return (
    <Button variant="secondary" onClick={copy}>
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      {copied ? site.copied : t.copyPage}
    </Button>
  )
}

export function DocsPage() {
  const t = docs()
  const slug = useSlug()
  const menu = useRef<HTMLDialogElement>(null)
  const all = t.groups.flatMap(({ pages }) => pages)
  const at = Math.max(0, all.findIndex((page) => page.slug === slug))
  const [page, before, after] = [all[at], all[at - 1], all[at + 1]]
  useLayoutEffect(() => {
    document.title = page.slug ? `${page.title} · ${t.title}` : t.title
  }, [page, t])
  useEffect(() => {
    // The browser looked for the place in the link before there was one; the fonts still change the heights.
    if (location.hash) void document.fonts.ready.then(toAnchor)
  }, [])
  const closeMenu = () => menu.current?.close()
  return (
    <>
      <header className="sticky top-0 z-20 border-b bg-background">
        <div className="mx-auto flex h-14 max-w-[88rem] items-center gap-2 px-4 sm:px-6">
          <Button variant="ghost" size="icon" aria-label={t.menu} className="-ml-2 lg:hidden" onClick={() => menu.current?.showModal()}>
            <Menu aria-hidden />
          </Button>
          <a href={`/${lang}/`} className="font-semibold tracking-[-0.02em]">{t.home}</a>
          <PageLink slug="" className="ml-4 hidden text-sm text-muted-foreground transition-colors hover:text-foreground sm:block">{site.docs}</PageLink>
          <a href={REPOSITORY} className="ml-3 hidden text-sm text-muted-foreground transition-colors hover:text-foreground sm:block">GitHub</a>
          <div className="ml-auto flex items-center gap-2">
            <Search />
            <Switches />
          </div>
        </div>
      </header>

      <dialog ref={menu} aria-label={t.menu} onClick={(e) => e.target === e.currentTarget && closeMenu()} className="m-0 h-dvh max-h-none w-72 max-w-[85vw] border-r bg-background text-foreground backdrop:bg-black/50">
        <div className="flex h-14 items-center justify-between pr-2 pl-4">
          <span className="font-semibold tracking-[-0.02em]">{t.home}</span>
          <Button variant="ghost" size="icon" aria-label={t.close} onClick={closeMenu}>
            <X aria-hidden />
          </Button>
        </div>
        <nav aria-label={t.menu} className="px-2 pt-2 pb-10"><Pages slug={page.slug} onPick={closeMenu} /></nav>
      </dialog>

      <div className="mx-auto grid max-w-[88rem] grid-cols-[minmax(0,1fr)] px-4 sm:px-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[14rem_minmax(0,1fr)_14rem]">
        <nav aria-label={t.menu} className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] overflow-y-auto pt-8 pr-2 [scrollbar-width:thin] lg:block">
          <Pages slug={page.slug} />
        </nav>
        <main key={page.slug} className="mx-auto w-full max-w-[44rem] min-w-0 pt-10 pb-24">
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-balance [overflow-wrap:anywhere] sm:text-4xl">{page.title}</h1>
            <div className="hidden shrink-0 gap-2 sm:flex">
              <CopyPage page={page} />
              {before && <Button asChild variant="secondary" size="icon"><PageLink slug={before.slug} aria-label={`${t.before}: ${before.title}`} title={before.title}><ArrowLeft aria-hidden /></PageLink></Button>}
              {after && <Button asChild variant="secondary" size="icon"><PageLink slug={after.slug} aria-label={`${t.after}: ${after.title}`} title={after.title}><ArrowRight aria-hidden /></PageLink></Button>}
            </div>
          </div>
          <p className="mt-3 text-lg text-pretty text-muted-foreground"><Rich>{page.lead}</Rich></p>
          <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-5">
            <Blocks of={page.blocks} />
          </div>
          <nav aria-label={t.menu} className="mt-16 flex flex-wrap justify-between gap-3">
            {before && <Button asChild variant="secondary" size="lg"><PageLink slug={before.slug}><ArrowLeft aria-hidden /> {before.title}</PageLink></Button>}
            {after && <Button asChild variant="secondary" size="lg" className="ml-auto"><PageLink slug={after.slug}>{after.title} <ArrowRight aria-hidden /></PageLink></Button>}
          </nav>
        </main>
        <div className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] overflow-y-auto pt-12 pb-10 xl:block">
          <Contents page={page} />
        </div>
      </div>
    </>
  )
}
