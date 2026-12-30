import { useSyncExternalStore } from "react"
import { flushSync } from "react-dom"

import { LANGS } from "@app/texts/languages"
import { lang } from "@/texts"

/** Every page of the documentation is a file of its own, with the same script: between them only the address changes. */
const PAGE = new RegExp(`^/(?:${LANGS.join("|")})/docs/(?:([a-z0-9-]+)/?)?$`)
const MOVED = "docs-moved"

export const hrefOf = (slug: string, id = "") => `/${lang}/docs/${slug && `${slug}/`}${id && `#${id}`}`
export const slugOf = (path: string) => PAGE.exec(path)?.[1] ?? ""

function listen(tell: () => void) {
  addEventListener("popstate", tell)
  addEventListener(MOVED, tell)
  return () => {
    removeEventListener("popstate", tell)
    removeEventListener(MOVED, tell)
  }
}
export const useSlug = () => useSyncExternalStore(listen, () => slugOf(location.pathname))

export function toAnchor() {
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  else scrollTo(0, 0)
}
export function go(href: string) {
  history.pushState(null, "", href)
  flushSync(() => void dispatchEvent(new Event(MOVED)))
  toAnchor()
}
