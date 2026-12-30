import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"

import type { Plugin } from "vite"

import { LANGS } from "../src/texts/languages"
import { ALL } from "./src/texts/docs/all"

const SITE = "https://little.lixelv.com"
const PAGE = new RegExp(`^/(${LANGS.join("|")})/docs/[a-z0-9-]+/?(?=$|\\?)`)
const escaped = (text: string) => text.replaceAll("`", "").replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;")

/** Every page of the documentation is an HTML file with its own title: `docs/index.html` of the language with other words in its head. */
export function docsPages(): Plugin {
  return {
    name: "docs-pages",
    configureServer({ middlewares }) {
      middlewares.use((req, _, next) => {
        req.url = req.url?.replace(PAGE, "/$1/docs/index.html")
        next()
      })
    },
    writeBundle({ dir }) {
      for (const [lang, docs] of Object.entries(ALL)) {
        const first = readFileSync(path.join(dir!, lang, "docs/index.html"), "utf8")
        for (const { slug, title, lead } of docs.groups.flatMap(({ pages }) => pages)) {
          if (!slug) continue
          const [name, about] = [escaped(`${title} · ${docs.title}`), escaped(lead)]
          const html = first
            .replace(/<title>[^<]*/, `<title>${name}`)
            .replace(/(<meta name="description" content=")[^"]*/, `$1${about}`)
            .replace(/(<meta property="og:title" content=")[^"]*/, `$1${name}`)
            .replace(/(<meta property="og:description" content=")[^"]*/, `$1${about}`)
            // Whoever has none of the languages gets the English page: `/docs/` itself is only the first one.
            .replaceAll(new RegExp(`${SITE}/((?:[a-z]{2}/)?)docs/"`, "g"), (_, to: string) => `${SITE}/${to || "en/"}docs/${slug}/"`)
          mkdirSync(path.join(dir!, lang, "docs", slug), { recursive: true })
          writeFileSync(path.join(dir!, lang, "docs", slug, "index.html"), html)
        }
      }
    },
  }
}
