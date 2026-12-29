import { Search as Glass } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { docs } from "@/texts/docs"
import { go, hrefOf } from "./route"
import { PageLink } from "./rich"

/** The page where a word stands in the title or in a heading comes before one that only mentions it. */
function find(asked: string) {
  const words = asked.toLowerCase().split(/\s+/).filter(Boolean)
  const has = (text: string) => words.every((word) => text.toLowerCase().includes(word))
  const pages = docs().groups.flatMap((group) => group.pages.map((page) => ({ group: group.title, page })))
  if (!words.length) return pages.map(({ group, page }) => ({ slug: page.slug, id: "", title: page.title, under: group }))
  const heads = pages.flatMap(({ page }) => page.blocks.flatMap((block) => (typeof block === "string" ? [] : "h2" in block ? [{ page, id: block.id, title: block.h2 }] : "h3" in block ? [{ page, id: block.id, title: block.h3 }] : [])))
  const first = pages.filter(({ page }) => has(page.title)).map(({ group, page }) => ({ slug: page.slug, id: "", title: page.title, under: group }))
  const then = heads.filter(({ title }) => has(title)).map(({ page, id, title }) => ({ slug: page.slug, id, title, under: page.title }))
  const last = pages.filter(({ page }) => !has(page.title) && has(`${page.lead} ${JSON.stringify(page.blocks)}`)).map(({ page }) => ({ slug: page.slug, id: "", title: page.title, under: page.lead }))
  return [...first, ...then, ...last].slice(0, 30)
}

export function Search() {
  const t = docs()
  const dialog = useRef<HTMLDialogElement>(null)
  const [asked, setAsked] = useState("")
  const found = find(asked)
  const close = () => dialog.current?.close()
  useEffect(() => {
    const open = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey)) return
      e.preventDefault()
      if (!dialog.current?.open) dialog.current?.showModal()
    }
    addEventListener("keydown", open)
    return () => removeEventListener("keydown", open)
  }, [])
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label={t.search}
        className="flex h-8 items-center gap-2 rounded-lg border px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:w-52"
      >
        <Glass aria-hidden className="size-4" />
        <span className="hidden md:inline">{t.search}</span>
        <kbd className="ml-auto hidden font-mono text-xs md:inline">{/Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K"}</kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label={t.search}
        onClose={() => setAsked("")}
        onClick={(e) => e.target === e.currentTarget && close()}
        className="mx-auto mt-[12vh] w-[min(34rem,calc(100vw-2rem))] rounded-xl border bg-popover text-popover-foreground shadow-2xl backdrop:bg-black/50"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const [first] = found
            if (!first) return
            close()
            go(hrefOf(first.slug, first.id))
          }}
          className="flex items-center gap-3 border-b px-4"
        >
          <Glass aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <input autoFocus value={asked} onChange={(e) => setAsked(e.target.value)} placeholder={t.searchHint} aria-label={t.search} className="h-12 w-full bg-transparent outline-none placeholder:text-muted-foreground" />
        </form>
        <ul className="max-h-[min(24rem,60vh)] overflow-y-auto p-2">
          {found.map(({ slug, id, title, under }) => (
            <li key={`${slug}#${id}`}>
              <PageLink slug={slug} id={id} onClick={close} className="block rounded-lg px-3 py-2 outline-none hover:bg-muted focus-visible:bg-muted">
                <span className="block text-sm font-medium">{title}</span>
                <span className="line-clamp-1 text-sm text-muted-foreground">{under.replaceAll("`", "")}</span>
              </PageLink>
            </li>
          ))}
          {!found.length && <li className="px-3 py-6 text-center text-sm text-muted-foreground">{t.nothing}</li>}
        </ul>
      </dialog>
    </>
  )
}
