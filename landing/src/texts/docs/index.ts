import type { DemoId } from "@/docs/demos"
import type { Example } from "@/docs/examples"
import type { Lang } from "@/lib/highlight"
import { lang } from ".."

/** In every text, what is in backticks is code, and `[words](page#place)` is a link to a page of the documentation. */
export type Block =
  | string
  /** The same `id` in all languages: it is in links. */
  | { h2: string; id: string }
  | { h3: string; id: string }
  | { list: string[] }
  | { steps: { title: string; blocks: Block[] }[] }
  /** A whole file, and what it is called in the app's folder. */
  | { example: Example; file: string }
  | { code: string; lang: Lang; file?: string }
  /** What to write differs, so there is a choice above it. */
  | { mac: string; windows: string; lang: Lang; file?: string }
  | { api: [name: string, type: string, what: string][] }
  | { rows: [code: string, what: string][] }
  | { note: string }
  /** Something to play with, with its files under it. */
  | { demo: DemoId }
  /** Links to pages with what they are about. */
  | { cards: string[] }
  | { show: "canvas" | "things" | "triggers" }

export interface Page {
  /** In the address, the same in all languages; the first page has none. */
  slug: string
  title: string
  /** Also for search engines. */
  lead: string
  blocks: Block[]
}
export interface Group {
  title: string
  /** Only its name is in the menu until somebody opens it, or one of its pages. */
  folded?: true
  pages: Page[]
}

export interface Docs {
  title: string
  home: string
  menu: string
  close: string
  contents: string
  before: string
  after: string
  copyPage: string
  search: string
  searchHint: string
  nothing: string
  showCode: string
  hideCode: string
  files: string
  heads: { name: string; type: string; what: string }
  /** What stands beside the controls of a demo. */
  demo: { returns: string; days: string[]; charging: string; pose: string; coat: string; black: string; white: string; plug: string; online: string; offline: string; hour: string; time: string; day: string; look: string }
  /** Of the picture with the cells. */
  canvas: { label: string; from: string; at: (column: number, row: number, x: number, y: number) => string; point: string }
  things: { id: string; name: string; looks: string }
  groups: Group[]
}

const FILES = import.meta.glob<Record<string, Docs>>("./??/index.ts")
let now: Docs
/** Only of the language of this page: all of them together are ten times as much. Before anything is drawn. */
export async function loadDocs() {
  now = (await FILES[`./${lang}/index.ts`]())[lang]
}
export const docs = () => now
