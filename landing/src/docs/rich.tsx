import { Fragment, type ComponentProps, type MouseEvent } from "react"

import { cn } from "cn"
import { go, hrefOf } from "./route"

interface LinkProps extends Omit<ComponentProps<"a">, "href"> {
  slug: string
  id?: string
}

/** To a page of the documentation, without loading everything again. */
export function PageLink({ slug, id, onClick, ...rest }: LinkProps) {
  const href = hrefOf(slug, id)
  const follow = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    go(href)
  }
  return <a href={href} onClick={follow} {...rest} />
}

/** `code` and [words](page#place), or a link that leads out of here. */
export const PIECES = /(`[^`]*`|\[[^\]]+\]\([^)]+\))/
export const LINK = /^\[([^\]]+)\]\(([^)]+)\)$/

export function Rich({ children }: { children: string }) {
  return children.split(PIECES).map((piece, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{piece}</Fragment>
    if (piece.startsWith("`"))
      return (
        <code key={i} className="rounded-[4px] bg-muted px-1 py-0.5 font-mono text-[0.875em] text-foreground [overflow-wrap:anywhere]">
          {piece.slice(1, -1)}
        </code>
      )
    const [, words, to] = LINK.exec(piece)!
    const look = "font-medium text-foreground underline decoration-muted-foreground/50 underline-offset-4 transition-colors hover:decoration-foreground"
    if (to.startsWith("https:")) return <a key={i} href={to} className={look}>{words}</a>
    const [slug, id] = to.split("#")
    return <PageLink key={i} slug={slug} id={id} className={cn(look)}>{words}</PageLink>
  })
}
